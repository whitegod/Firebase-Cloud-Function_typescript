
# Firebase Cloud Functions - Two-Way SMS Communication

Complete two-way SMS system using Firebase Cloud Functions (2nd Gen) and Twilio.

---

## ✅ **PRODUCTION READY**

Both functions deployed and fully operational!

---

## 🎯 Features

✨ **Inbound SMS/MMS** - Customers can text and send images  
✨ **Outbound SMS/MMS** - Send messages and images from your app  
✨ **Phone Lookup** - Supports document IDs and direct phone numbers  
✨ **Loop Prevention** - Prevents infinite SMS loops  
✨ **Auto-Normalization** - Handles all US phone formats  
✨ **Media Support** - Send/receive images, videos, and documents  

---

## 🚀 Quick Start

### Send SMS from Your App
```javascript
// Create message in Firestore
await db.collection('messages').add({
  type: 'SMS',
  senderId: 'employee-123',
  recipientId: '+17202301234',  // or document ID
  content: 'Your appointment is confirmed!',
  timestamp: new Date().toISOString(),
  read: false
});
// SMS sends automatically!
```

### Send MMS (with Image) from Your App
```javascript
// Create message with image in Firestore
await db.collection('messages').add({
  type: 'SMS',
  senderId: 'employee-123',
  recipientId: '+17202301234',  // or document ID
  content: 'Check out this image!',
  mediaUrl: 'https://example.com/image.jpg',  // Image URL
  timestamp: new Date().toISOString(),
  read: false
});
// MMS sends automatically with image!
```

### Receive SMS/MMS from Customers
When customers reply to your Twilio number:
1. Webhook receives the message (and images if sent)
2. Finds customer by phone number
3. Saves to Firestore `messages` collection (with `mediaUrl` if MMS)
4. Appears in your app instantly

---

## 📋 System Info

| Component | Details |
|-----------|---------|
| **Webhook URL** | `https://receivesms-34wzksauuq-uc.a.run.app` |
| **Twilio Phone** | +1 (720) 784-8333 |
| **Node Runtime** | 20 |
| **Functions Region** | us-central1 |

---

## 📚 Documentation

- **PRODUCTION_READY.md** - Complete system overview
- **MMS_SUPPORT.md** - 📸 Image/media messaging guide
- **WEBHOOK_CONFIGURATION_GUIDE.md** - 🔗 Frontend webhook setup UI
- **QUICK_REFERENCE.md** - Quick commands & URLs
- **FIRESTORE_SETUP_INSTRUCTIONS.md** - Database setup
- **TWILIO_WEBHOOK_SETUP.md** - Webhook configuration
- **TESTING_GUIDE.md** - Test scenarios
- **TROUBLESHOOTING.md** - Common issues

## 📁 Project Structure

```
Project/
├── functions/
│   ├── src/
│   │   └── index.ts           # Main function code
│   ├── package.json
│   ├── tsconfig.json
│   └── .eslintrc.js
├── FIRESTORE_SETUP_INSTRUCTIONS.md    # Firestore configuration guide
├── TWILIO_WEBHOOK_SETUP.md            # Twilio webhook setup guide
├── PRIVATE_CREDENTIALS.md              # 🔒 Your credentials (not in Git)
└── README.md
```

## 🔧 Functions

### 📥 `receiveSms` (Inbound SMS)

**Type:** HTTPS onRequest (2nd Gen)  
**Region:** us-central1  
**Purpose:** Receives incoming SMS from Twilio webhook

**Functionality:**
- Accepts POST requests from Twilio
- Extracts sender phone number and message content
- Normalizes phone numbers to E.164 format
- Finds matching customer/lead/job by phone
- Saves message to Firestore `messages` collection
- Returns TwiML response to Twilio

**URL:** `https://us-central1-YOUR-PROJECT-ID.cloudfunctions.net/receiveSms`

---

### 📤 `sendSmsOnMessageCreate` (Outbound SMS)

**Type:** Firestore Trigger (2nd Gen)  
**Region:** us-central1  
**Purpose:** Sends SMS when message documents are created

**Functionality:**
- Triggers on `messages/{messageId}` document creation
- Sends SMS only if `type === 'SMS'`
- Prevents loops (ignores if senderId is a phone number)
- Loads Twilio config from Firestore
- Sends SMS via Twilio REST API
- Updates message with Twilio SID and delivery status

**Trigger:** `onDocumentCreated('messages/{messageId}')`

## 📚 Setup Guides

### Getting Started
1. **[Firestore Setup Instructions](FIRESTORE_SETUP_INSTRUCTIONS.md)** - Configure SMS gateway settings
2. **[Twilio Webhook Setup](TWILIO_WEBHOOK_SETUP.md)** - Connect Twilio to receiveSms function
3. **[Deployment Guide](DEPLOYMENT_GUIDE.md)** - Deploy both functions

### Feature Guides
4. **[Phone Lookup Guide](PHONE_LOOKUP_GUIDE.md)** - Customize recipient matching
5. **[Outbound SMS Guide](OUTBOUND_SMS_GUIDE.md)** - Send SMS from your app
6. **[Two-Way SMS Summary](TWO_WAY_SMS_SUMMARY.md)** - Complete system overview

## 🔐 Configuration

### Firestore Document: `settings/sms_gateway`

```
settings/
  └── sms_gateway/
      ├── provider: "twilio"
      ├── twilioAccountSid: "AC25affe..."
      ├── twilioAuthToken: "your-auth-token"
      └── twilioFromPhone: "+17207848333"
```

### Message Schema

```typescript
interface Message {
  id?: string;
  type: 'SMS' | 'Internal';
  senderId: string;              // Phone number OR user ID
  recipientId: string;           // User ID OR phone number
  content: string;               // Message text
  timestamp: string;             // ISO 8601 format
  read: boolean;                 // Read status
  twilioMessageSid?: string;     // Twilio message ID (added by functions)
  twilioStatus?: string;         // Delivery status (added by functions)
}
```

**Direction Detection:**
- **Inbound:** `senderId` = phone number, `recipientId` = user/customer ID
- **Outbound:** `senderId` = user ID, `recipientId` = phone number

## 🧪 Testing

### Test Locally with Emulator

```bash
cd functions
npm run serve
```

### Test with curl

```bash
curl -X POST http://localhost:5001/YOUR-PROJECT-ID/us-central1/receiveSms \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "From=%2B15551234567" \
  -d "Body=Test%20message"
```

### Send Real SMS

Send an SMS to your Twilio number: `+17207848333`

## 📊 Monitoring

### View Logs

```bash
# Real-time logs
firebase functions:log --only receiveSms

# Follow logs
firebase functions:log --only receiveSms --follow
```

### Twilio Logs

Check webhook delivery in Twilio Console:
- Monitor → Logs → Webhooks

## 🛠️ Development

### Build

```bash
cd functions
npm run build
```

### Lint

```bash
npm run lint
```

### Fix Linting Issues

```bash
npm run lint:fix
```

## 🔒 Security

- ✅ Credentials stored in `PRIVATE_CREDENTIALS.md` (gitignored)
- ✅ `.gitignore` prevents committing sensitive files
- ⚠️ Add Twilio signature validation for production
- ⚠️ Configure Firestore security rules

## 📦 Dependencies

- `firebase-admin`: ^12.0.0
- `firebase-functions`: ^4.5.0 (2nd Gen)
- Node.js: 18

## 🚨 Troubleshooting

### Function not receiving webhooks
- Verify Twilio webhook URL is correct
- Check function is deployed: `firebase functions:list`

### Messages not saving to Firestore
- Check Firestore security rules allow Cloud Function writes
- Verify `messages` collection exists

### No recipient found
- Ensure phone numbers in DB match E.164 format
- Check `findRecipientIdByPhone()` implementation

### Build errors
- Delete `functions/node_modules` and run `npm install`
- Clear build cache: `rm -rf functions/lib`

## 📝 Notes

- Phone numbers are normalized to E.164 format (+15551234567)
- Function returns 200 even on errors to prevent Twilio retries
- `findRecipientIdByPhone()` searches customers, leads, and jobs collections
- Empty TwiML response means no auto-reply SMS sent

## 📞 Support

- Firebase Docs: https://firebase.google.com/docs/functions
- Twilio Docs: https://www.twilio.com/docs/sms/twiml

---

*Project: SMS Webhook Handler*  
*Last Updated: December 2025*

