import * as admin from 'firebase-admin';
import { onRequest } from 'firebase-functions/v2/https';
import { onDocumentCreated } from 'firebase-functions/v2/firestore';

// Configuration Constants
const CONFIG = {
  // Firebase Functions region
  REGION: 'us-central1',

  // Phone number settings
  DEFAULT_COUNTRY_CODE: '1', // US country code

  // Firestore collections
  COLLECTIONS: {
    MESSAGES: 'messages',
    CUSTOMERS: 'customers',
    LEADS: 'leads',
    JOBS: 'jobs',
    SETTINGS: 'settings',
  },

  // Firestore documents
  DOCUMENTS: {
    SMS_GATEWAY: 'sms_gateway',
  },

  // Phone field names to check
  PHONE_FIELDS: ['phone', 'phoneNumber'],
} as const;

// Initialize Firebase Admin
admin.initializeApp();

// Message interface
export interface Message {
  id?: string;
  type: 'SMS' | 'Internal';
  senderId: string;
  recipientId: string;
  content: string;
  timestamp: string;
  read: boolean;
  twilioMessageSid?: string;
  twilioStatus?: string;
  mediaUrl?: string | string[]; // URL(s) for MMS images/videos
}

// SMS Gateway configuration interface
export interface SmsGatewayConfig {
  provider: 'twilio' | 'skyetel' | 'none';
  twilioAccountSid: string;
  twilioAuthToken: string;
  twilioFromPhone: string;
  skyetelSid: string;
  skyetelSecret: string;
  skyetelFromPhone: string;
}

/**
 * Normalizes a phone number to E.164 format
 * Handles various phone number formats and strips invalid leading digits
 *
 * @param {string} raw - Raw phone number string
 * @return {string | null} Normalized phone number in E.164 format (+1XXXXXXXXXX) or null if invalid
 */
function normalizePhoneNumber(raw: string): string | null {
  if (!raw) return null;

  // Remove all non-digits
  let digits = raw.replace(/\D/g, '');

  // If empty after removing non-digits, return null
  if (!digits) return null;

  // Handle various formats:

  // 1. If 10 digits, assume US and add +1
  if (digits.length === 10) {
    return `+${CONFIG.DEFAULT_COUNTRY_CODE}${digits}`;
  }

  // 2. If 11 digits starting with 1 (US country code)
  if (digits.length === 11 && digits.startsWith(CONFIG.DEFAULT_COUNTRY_CODE)) {
    return `+${digits}`;
  }

  // 3. If more than 11 digits, try stripping leading 1s or other invalid digits
  // Example: "1764951638744" -> strip until we get valid format
  if (digits.length > 11) {
    // Try removing leading digits until we get 10 or 11 digits
    while (digits.length > 11) {
      digits = digits.substring(1);
    }

    // Now check if it's valid
    if (digits.length === 10) {
      return `+${CONFIG.DEFAULT_COUNTRY_CODE}${digits}`;
    }
    if (digits.length === 11 && digits.startsWith(CONFIG.DEFAULT_COUNTRY_CODE)) {
      return `+${digits}`;
    }
  }

  // 4. If less than 10 digits, invalid
  if (digits.length < 10) {
    return null;
  }

  return null; // invalid phone
}

/**
 * Checks if a string looks like a phone number
 * Used to detect phone numbers and avoid SMS loops
 * Only accepts 10 or 11 digit numbers (US phone numbers)
 *
 * @param {string} str - String to check
 * @return {boolean} True if string looks like a phone number
 */
function isPhoneNumber(str: string): boolean {
  // Check if string starts with + or contains only digits and common phone separators
  const phonePattern = /^[+\d\s\-().]+$/;
  const digitCount = (str.match(/\d/g) || []).length;

  // MUST be exactly 10 or 11 digits (US phone numbers only)
  // Rejects document IDs (13+ digits) and short numbers
  return phonePattern.test(str) && (digitCount === 10 || digitCount === 11);
}

/**
 * Loads SMS gateway configuration from Firestore
 * Reads from settings/sms_gateway document
 *
 * @return {Promise<SmsGatewayConfig>} SMS gateway configuration
 * @throws Error if configuration not found or invalid
 */
async function getSmsConfig(): Promise<SmsGatewayConfig> {
  const db = admin.firestore();

  try {
    // Read configuration document
    const configDoc = await db
      .collection(CONFIG.COLLECTIONS.SETTINGS)
      .doc(CONFIG.DOCUMENTS.SMS_GATEWAY)
      .get();

    if (!configDoc.exists) {
      throw new Error('SMS gateway configuration not found in settings/sms_gateway');
    }

    const config = configDoc.data() as SmsGatewayConfig;

    // Validate required fields based on provider
    if (!config.provider) {
      throw new Error('SMS gateway provider not specified');
    }

    if (config.provider === 'twilio') {
      if (!config.twilioAccountSid || !config.twilioAuthToken || !config.twilioFromPhone) {
        throw new Error('Incomplete Twilio configuration');
      }
    } else if (config.provider === 'skyetel') {
      if (!config.skyetelSid || !config.skyetelSecret || !config.skyetelFromPhone) {
        throw new Error('Incomplete Skyetel configuration');
      }
    } else if (config.provider === 'none') {
      throw new Error('SMS provider is set to "none" - SMS disabled');
    }

    return config;
  } catch (error) {
    console.error('Error loading SMS gateway config:', error);
    throw error;
  }
}

/**
 * Gets phone number for a recipient by their ID
 * Searches in jobs, leads, and customers collections
 * Checks both "phone" and "phoneNumber" fields
 *
 * @param {string} recipientId - Document ID to search for
 * @return {Promise<string | null>} Phone number if found, null otherwise
 */
async function getPhoneForRecipient(recipientId: string): Promise<string | null> {
  const db = admin.firestore();

  // Collections to search with their possible phone field names
  const collections = [
    CONFIG.COLLECTIONS.JOBS,
    CONFIG.COLLECTIONS.LEADS,
    CONFIG.COLLECTIONS.CUSTOMERS,
  ];
  const phoneFields = CONFIG.PHONE_FIELDS;

  try {
    // Search each collection
    for (const collectionName of collections) {
      try {
        // Get document by ID
        const docRef = db.collection(collectionName).doc(recipientId);
        const doc = await docRef.get();

        if (doc.exists) {
          const data = doc.data();

          // Check each possible phone field
          for (const fieldName of phoneFields) {
            const phoneValue = data?.[fieldName];

            if (phoneValue && typeof phoneValue === 'string') {
              console.log(`Found phone for ${recipientId} in ${collectionName}.${fieldName}`);
              return phoneValue;
            }
          }

          // Document found but no phone field
          console.warn(`Document ${recipientId} found in ${collectionName} but no phone number`);
          return null;
        }
      } catch (docError) {
        console.debug(`Error checking ${collectionName}/${recipientId}:`, docError);
        // Continue to next collection
      }
    }

    // Document not found in any collection
    console.warn(`No document found with ID: ${recipientId}`);
    return null;
  } catch (error) {
    console.error('Error getting phone for recipient:', error);
    return null;
  }
}

/**
 * Finds recipient ID by phone number
 * Searches in customers, leads, and jobs collections
 * Checks both "phone" and "phoneNumber" fields
 * Normalizes phone numbers before comparison
 *
 * @param {string} phone - Phone number to search for
 * @return {Promise<string | null>} Document ID if found, null otherwise
 */
async function findRecipientIdByPhone(phone: string): Promise<string | null> {
  const db = admin.firestore();
  const normalizedPhone = normalizePhoneNumber(phone);

  if (!normalizedPhone) {
    console.warn('Invalid phone number format:', phone);
    return null;
  }

  // Collections to search with their possible phone field names
  const searchConfigs = [
    { collection: CONFIG.COLLECTIONS.CUSTOMERS, fields: CONFIG.PHONE_FIELDS },
    { collection: CONFIG.COLLECTIONS.LEADS, fields: CONFIG.PHONE_FIELDS },
    { collection: CONFIG.COLLECTIONS.JOBS, fields: CONFIG.PHONE_FIELDS },
  ];

  try {
    // Search each collection
    for (const config of searchConfigs) {
      for (const fieldName of config.fields) {
        try {
          // Query by exact match first
          const snapshot = await db.collection(config.collection)
            .where(fieldName, '==', normalizedPhone)
            .limit(1)
            .get();

          if (!snapshot.empty) {
            console.log(`Found match in ${config.collection} using field ${fieldName}`);
            return snapshot.docs[0].id;
          }
        } catch (fieldError) {
          // Field might not exist or not indexed, continue to next field
          console.debug(`Field ${fieldName} not found in ${config.collection}:`, fieldError);
        }
      }

      // If no exact match, try fetching all docs and comparing normalized values
      // This is a fallback for cases where phone numbers are stored in different formats
      try {
        const allDocs = await db.collection(config.collection).limit(100).get();

        for (const doc of allDocs.docs) {
          const data = doc.data();

          // Check each possible phone field
          for (const fieldName of config.fields) {
            const docPhone = data[fieldName];
            if (docPhone && typeof docPhone === 'string') {
              const normalizedDocPhone = normalizePhoneNumber(docPhone);
              if (normalizedDocPhone && normalizedDocPhone === normalizedPhone) {
                console.log(`Found match in ${config.collection} after normalization (field: ${fieldName})`);
                return doc.id;
              }
            }
          }
        }
      } catch (scanError) {
        console.debug(`Error scanning ${config.collection}:`, scanError);
      }
    }

    // No match found in any collection
    console.warn('No recipient found for phone:', normalizedPhone);
    return null;
  } catch (error) {
    console.error('Error finding recipient by phone:', error);
    return null;
  }
}

/**
 * Receives SMS from Twilio webhook
 * 2nd Gen Firebase Function
 */
export const receiveSms = onRequest(
  {
    cors: true,
    region: CONFIG.REGION,
    invoker: 'public', // Allow Twilio webhooks without authentication
  },
  async (req, res) => {
    // Only accept POST requests
    if (req.method !== 'POST') {
      res.status(405).send('Method Not Allowed');
      return;
    }

    try {
      // Extract data from Twilio webhook
      const fromPhone = req.body.From;
      const messageBody = req.body.Body || ''; // Body can be empty for MMS-only messages
      const numMedia = parseInt(req.body.NumMedia || '0', 10);

      // Validate required fields
      if (!fromPhone) {
        console.error('Missing required field: From');
        res.status(400).send('Missing required field: From');
        return;
      }

      // Normalize phone number
      const normalizedPhone = normalizePhoneNumber(fromPhone);

      if (!normalizedPhone) {
        console.error('Invalid phone number format:', fromPhone);
        res.status(400).send('Invalid phone number format');
        return;
      }

      // Extract media URLs if present (MMS support)
      const mediaUrls: string[] = [];
      for (let i = 0; i < numMedia; i++) {
        const mediaUrl = req.body[`MediaUrl${i}`];
        if (mediaUrl) {
          mediaUrls.push(mediaUrl);
        }
      }

      const messageType = numMedia > 0 ? 'MMS' : 'SMS';
      console.log(`Received ${messageType} from:`, normalizedPhone,
        'Content:', messageBody,
        'Media:', mediaUrls.length > 0 ? mediaUrls : 'none');

      // Find recipient ID by phone number
      const recipientId = await findRecipientIdByPhone(normalizedPhone);

      if (!recipientId) {
        console.warn('No recipient found for phone number:', normalizedPhone);
        // Still respond to Twilio with success to prevent retries
        res.status(200).send('<?xml version="1.0" encoding="UTF-8"?><Response></Response>');
        return;
      }

      // Create message object
      const message: Message = {
        type: 'SMS',
        senderId: normalizedPhone,
        recipientId,
        content: messageBody,
        timestamp: new Date().toISOString(),
        read: false,
      };

      // Add media URLs if present
      if (mediaUrls.length > 0) {
        message.mediaUrl = mediaUrls.length === 1 ? mediaUrls[0] : mediaUrls;
      }

      // Save message to Firestore
      const db = admin.firestore();
      const messageRef = await db.collection(CONFIG.COLLECTIONS.MESSAGES).add(message);

      console.log('Message saved successfully:', messageRef.id);

      // Respond to Twilio with TwiML (empty response = no reply SMS)
      res.status(200)
        .contentType('text/xml')
        .send('<?xml version="1.0" encoding="UTF-8"?><Response></Response>');
    } catch (error) {
      console.error('Error processing SMS:', error);

      // Still return 200 to Twilio to prevent retries for system errors
      // Twilio will retry on non-200 responses
      res.status(200)
        .contentType('text/xml')
        .send('<?xml version="1.0" encoding="UTF-8"?><Response></Response>');
    }
  }
);

/**
 * Sends SMS when a new message is created in Firestore
 * 2nd Gen Firebase Function - Firestore Trigger
 *
 * Triggers on: messages/{messageId} document creation
 *
 * Logic:
 * 1. Read the newly created message
 * 2. Only send if type === 'SMS'
 * 3. Only send if senderId is NOT a phone number (avoid loops)
 * 4. Load SMS gateway config from Firestore
 * 5. Send SMS via Twilio REST API
 * 6. Update message with Twilio SID and status
 */
export const sendSmsOnMessageCreate = onDocumentCreated(
  {
    document: `${CONFIG.COLLECTIONS.MESSAGES}/{messageId}`,
    region: CONFIG.REGION,
  },
  async (event) => {
    const messageId = event.params.messageId;
    const messageData = event.data?.data() as Message;

    try {
      console.log('Message created:', messageId, 'Type:', messageData.type);

      // Only process SMS type messages
      if (messageData.type !== 'SMS') {
        console.log('Skipping non-SMS message (type: Internal)');
        return;
      }

      // Check if senderId is a phone number (to avoid loops)
      if (isPhoneNumber(messageData.senderId)) {
        console.log('Skipping: senderId is a phone number (incoming SMS, not outgoing)');
        return;
      }

      // Load SMS gateway configuration from Firestore
      const config = await getSmsConfig();

      // Get recipient phone number
      // recipientId can be either a phone number or a document ID (customer/lead/job)
      let toPhone: string | null;

      if (isPhoneNumber(messageData.recipientId)) {
        // recipientId is already a phone number
        toPhone = normalizePhoneNumber(messageData.recipientId);
        if (!toPhone) {
          console.error('Invalid recipient phone number:', messageData.recipientId);
          await event.data?.ref.update({
            twilioStatus: 'failed',
            twilioError: 'Invalid recipient phone number format',
          });
          return;
        }
        console.log('Sending to phone number directly:', toPhone);
      } else {
        // recipientId is a document ID - look up the phone number
        console.log('Looking up phone number for recipient:', messageData.recipientId);
        const phone = await getPhoneForRecipient(messageData.recipientId);

        if (!phone) {
          console.error('No phone number found for recipient:', messageData.recipientId);
          await event.data?.ref.update({
            twilioStatus: 'failed',
            twilioError: 'No phone number found for recipient',
          });
          return;
        }

        toPhone = normalizePhoneNumber(phone);

        if (!toPhone) {
          console.error('Invalid phone number format for recipient:', phone);
          await event.data?.ref.update({
            twilioStatus: 'failed',
            twilioError: 'Invalid phone number format',
          });
          return;
        }
        console.log('Found phone number:', toPhone);
      }

      // Determine provider and credentials
      let fromPhone: string | null;
      let apiUrl: string;
      let authHeader: string;
      let requestBody: URLSearchParams;

      if (config.provider === 'twilio') {
        fromPhone = normalizePhoneNumber(config.twilioFromPhone);
        if (!fromPhone) {
          console.error('Invalid Twilio from phone number:', config.twilioFromPhone);
          await event.data?.ref.update({
            twilioStatus: 'failed',
            twilioError: 'Invalid Twilio from phone number in configuration',
          });
          return;
        }
        apiUrl = `https://api.twilio.com/2010-04-01/Accounts/${config.twilioAccountSid}/Messages.json`;
        authHeader = 'Basic ' + Buffer.from(
          `${config.twilioAccountSid}:${config.twilioAuthToken}`
        ).toString('base64');

        // Build request parameters
        requestBody = new URLSearchParams({
          To: toPhone,
          From: fromPhone,
          Body: messageData.content,
        });

        // Add media URL(s) for MMS support
        if (messageData.mediaUrl) {
          const mediaUrls = Array.isArray(messageData.mediaUrl) ?
            messageData.mediaUrl :
            [messageData.mediaUrl];

          // Twilio accepts multiple MediaUrl parameters
          mediaUrls.forEach((url) => {
            requestBody.append('MediaUrl', url);
          });
        }
      } else if (config.provider === 'skyetel') {
        fromPhone = normalizePhoneNumber(config.skyetelFromPhone);
        if (!fromPhone) {
          console.error('Invalid Skyetel from phone number:', config.skyetelFromPhone);
          await event.data?.ref.update({
            twilioStatus: 'failed',
            twilioError: 'Invalid Skyetel from phone number in configuration',
          });
          return;
        }
        // Skyetel API implementation would go here
        // This is a placeholder - actual Skyetel API may differ
        console.error('Skyetel provider not yet implemented');
        return;
      } else {
        console.error('Unknown SMS provider:', config.provider);
        return;
      }

      // Log message type (SMS or MMS)
      const messageType = messageData.mediaUrl ? 'MMS' : 'SMS';
      const mediaInfo = messageData.mediaUrl ?
        `with ${Array.isArray(messageData.mediaUrl) ? messageData.mediaUrl.length : 1} media file(s)` :
        '';

      console.log(`Sending ${messageType} via ${config.provider}:`, {
        to: toPhone,
        from: fromPhone,
        content: messageData.content.substring(0, 50) + '...',
        media: mediaInfo || 'none',
      });

      // Send SMS via REST API
      // Using fetch API (built-in to Node.js 18+)
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Authorization': authHeader,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: requestBody,
      });

      const responseData = await response.json() as {
        sid?: string;
        status?: string;
        message?: string;
      };

      if (response.ok) {
        // Update message with provider SID and status
        await event.data?.ref.update({
          twilioMessageSid: responseData.sid,
          twilioStatus: responseData.status,
        });

        console.log('SMS sent successfully:', {
          provider: config.provider,
          sid: responseData.sid,
          status: responseData.status,
        });
      } else {
        console.error('SMS API error:', responseData);

        // Update message with error status
        await event.data?.ref.update({
          twilioStatus: 'failed',
          twilioError: responseData.message || 'Unknown error',
        });
      }
    } catch (error) {
      console.error('Error sending SMS:', error);

      // Update message with error status
      try {
        await event.data?.ref.update({
          twilioStatus: 'error',
          twilioError: error instanceof Error ? error.message : 'Unknown error',
        });
      } catch (updateError) {
        console.error('Failed to update message with error status:', updateError);
      }
    }
  }
);

