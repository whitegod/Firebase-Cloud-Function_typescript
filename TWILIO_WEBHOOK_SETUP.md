# Twilio Webhook Setup for receiveSms Function

## Overview

This guide explains how to configure Twilio to send incoming SMS messages to your Firebase Function.

---

## Prerequisites

- Firebase Functions deployed
- Twilio account with an active phone number
- Your Firebase Function URL

---

## Step 1: Deploy the Function

```bash
cd functions
npm install
npm run build
firebase deploy --only functions:receiveSms
```

After deployment, note the function URL. It will look like:
```
https://us-central1-YOUR-PROJECT-ID.cloudfunctions.net/receiveSms
```

---

## Step 2: Configure Twilio Webhook

### Via Twilio Console:

1. **Log in to Twilio Console**: https://console.twilio.com/
2. **Navigate to Phone Numbers**:
   - Click on "Phone Numbers" in the left sidebar
   - Click on "Manage" → "Active numbers"
   - Click on your phone number: `+17207848333`

3. **Configure Messaging Webhook**:
   - Scroll to the "Messaging" section
   - Under "A MESSAGE COMES IN":
     - Select **Webhook**
     - Enter your Firebase Function URL: `https://us-central1-YOUR-PROJECT-ID.cloudfunctions.net/receiveSms`
     - Select **HTTP POST**
   - Click **Save**

### Via Twilio CLI (Alternative):

```bash
twilio phone-numbers:update "+17207848333" \
  --sms-url="https://us-central1-YOUR-PROJECT-ID.cloudfunctions.net/receiveSms"
```

---

## Step 3: Test the Webhook

### Method 1: Send a Test SMS

Send an SMS to your Twilio number from any phone:
```
To: +17207848333
Message: Test message
```

### Method 2: Use Twilio Test Credentials

Use `curl` to simulate a webhook:

```bash
curl -X POST https://us-central1-YOUR-PROJECT-ID.cloudfunctions.net/receiveSms \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "From=%2B15551234567" \
  -d "Body=Test%20message" \
  -d "MessageSid=SM1234567890abcdef1234567890abcdef" \
  -d "AccountSid=TWILIO_ACCOUNT_SID_PLACEHOLDER" \
  -d "To=%2B17207848333"
```

---

## Twilio Webhook Parameters

Your function receives the following parameters from Twilio:

| Parameter | Description | Example |
|-----------|-------------|---------|
| `From` | Sender's phone number | `+15551234567` |
| `To` | Your Twilio number | `+17207848333` |
| `Body` | Message content | `Hello, this is a test` |
| `MessageSid` | Unique message ID | `SM1234...` |
| `AccountSid` | Your Twilio Account SID | `AC25affe...` |
| `NumMedia` | Number of media files | `0` |

---

## Function Behavior

### What the function does:

1. ✅ Receives POST request from Twilio
2. ✅ Extracts `From` (sender phone) and `Body` (message content)
3. ✅ Normalizes phone number to E.164 format (e.g., `+15551234567`)
4. ✅ Searches for matching customer/lead/job by phone number
5. ✅ Creates a new message document in `messages` collection
6. ✅ Returns TwiML response to Twilio

### Message Document Structure:

```typescript
{
  type: 'SMS',
  senderId: '+15551234567',        // Normalized phone number
  recipientId: 'customer123',      // Found from DB
  content: 'Hello, this is a test',
  timestamp: '2025-12-05T10:30:00.000Z',
  read: false
}
```

---

## Monitoring & Debugging

### View Firebase Function Logs:

```bash
firebase functions:log --only receiveSms
```

### View Twilio Webhook Logs:

1. Go to Twilio Console
2. Navigate to "Monitor" → "Logs" → "Webhooks"
3. Check for any failed webhook attempts

### Common Issues:

| Issue | Solution |
|-------|----------|
| Function not receiving webhooks | Check Twilio webhook URL is correct |
| 405 Method Not Allowed | Ensure Twilio is using POST method |
| 400 Bad Request | Check `From` and `Body` parameters are present |
| No recipient found | Verify phone number exists in customers/leads/jobs |
| Messages not saving | Check Firestore permissions and connection |

---

## Security Considerations

### Optional: Validate Twilio Signature

For production, add signature validation to ensure requests come from Twilio:

```typescript
import * as crypto from 'crypto';

function validateTwilioSignature(req: functions.Request): boolean {
  const signature = req.headers['x-twilio-signature'] as string;
  const url = `https://YOUR-REGION-YOUR-PROJECT-ID.cloudfunctions.net/receiveSms`;
  
  const params = Object.keys(req.body)
    .sort()
    .reduce((acc, key) => acc + key + req.body[key], '');
  
  const hmac = crypto.createHmac('sha1', 'YOUR_TWILIO_AUTH_TOKEN');
  hmac.update(url + params);
  const expectedSignature = hmac.digest('base64');
  
  return signature === expectedSignature;
}
```

### Firestore Security Rules

Ensure your Cloud Functions can write to `messages` collection:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /messages/{messageId} {
      // Allow Cloud Functions to write
      allow write: if request.auth != null || request.auth.token.admin == true;
      allow read: if request.auth != null;
    }
  }
}
```

---

## Environment Variables (Optional)

Store sensitive data in Firebase config:

```bash
firebase functions:config:set twilio.auth_token="5bd43a9c8e6664d455d86522de295c47"
firebase functions:config:set twilio.account_sid="TWILIO_ACCOUNT_SID_PLACEHOLDER"
```

Access in code:
```typescript
const authToken = functions.config().twilio.auth_token;
```

---

## Next Steps

1. ✅ Deploy the function
2. ✅ Configure Twilio webhook
3. ✅ Test with a real SMS
4. ✅ Monitor logs for any issues
5. ✅ Implement `findRecipientIdByPhone()` based on your data structure
6. 🔄 Add signature validation for production
7. 🔄 Set up alerts for webhook failures

---

*Function: `receiveSms`*
*Twilio Phone: `+17207848333`*
*Last Updated: December 2025*

