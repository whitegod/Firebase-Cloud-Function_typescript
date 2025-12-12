# 📱 Two-Way SMS - Quick Reference

## 🎯 System Status
✅ **PRODUCTION READY** - All features working

---

## 🔗 Important URLs

| Resource | URL |
|----------|-----|
| **Webhook** | `https://receivesms-34wzksauuq-uc.a.run.app` |
| **Firebase Console** | https://console.firebase.google.com/project/energy-armor |
| **Firestore** | https://console.firebase.google.com/project/energy-armor/firestore |
| **Function Logs** | https://console.firebase.google.com/project/energy-armor/functions/logs |
| **Twilio Console** | https://console.twilio.com/ |

---

## 📋 Configuration

### Firestore: `settings/sms_gateway`
```json
{
  "provider": "twilio",
  "twilioAccountSid": "TWILIO_ACCOUNT_SID_PLACEHOLDER",
  "twilioAuthToken": "5bd43a9c8e6664d455d86522de295c47",
  "twilioFromPhone": "+17207848333"
}
```

### Twilio Webhook
- **Phone:** +1 (720) 784-8333
- **Webhook URL:** `https://receivesms-34wzksauuq-uc.a.run.app`
- **Method:** POST

---

## 💬 Send SMS/MMS

### Option 1: SMS with Direct Phone Number
```javascript
await db.collection('messages').add({
  type: 'SMS',
  senderId: 'employee-123',
  recipientId: '+17202301234',  // Phone number
  content: 'Your message here',
  timestamp: new Date().toISOString(),
  read: false
});
```

### Option 2: SMS with Customer/Lead/Job ID
```javascript
await db.collection('messages').add({
  type: 'SMS',
  senderId: 'employee-123',
  recipientId: '1764955309409',  // Document ID
  content: 'Your message here',
  timestamp: new Date().toISOString(),
  read: false
});
```

### Option 3: MMS with Image
```javascript
await db.collection('messages').add({
  type: 'SMS',
  senderId: 'employee-123',
  recipientId: '+17202301234',  // Phone number or document ID
  content: 'Check out this image!',
  mediaUrl: 'https://example.com/image.jpg',  // Image URL
  timestamp: new Date().toISOString(),
  read: false
});
```

---

## 📥 Receive SMS

**Automatic!** When customer replies:
1. Webhook receives SMS
2. Finds customer by phone
3. Saves to `messages` collection
4. Appears in your app

---

## 🔧 Commands

### View Logs
```bash
firebase functions:log --project energy-armor
```

### Deploy Functions
```bash
cd "D:\GoingOn\Firebase Cloud function\Project"
firebase deploy --only functions --project energy-armor
```

### Build Locally
```bash
cd functions
npm run build
```

---

## 🐛 Troubleshooting

| Issue | Solution |
|-------|----------|
| SMS not sending | Check Firestore `settings/sms_gateway` config |
| SMS not received | Verify Twilio webhook URL |
| Phone lookup fails | Ensure document has `phone` or `phoneNumber` field |
| Invalid phone error | Phone must be 10 or 11 digits |

---

## 📊 Phone Number Formats

| Input | Output |
|-------|--------|
| `7207848333` | `+17207848333` |
| `(720) 784-8333` | `+17207848333` |
| `720-784-8333` | `+17207848333` |
| `17207848333` | `+17207848333` |
| `+17207848333` | `+17207848333` |

---

## ✅ Features

- ✅ Inbound SMS/MMS (Customer → App)
- ✅ Outbound SMS/MMS (App → Customer)
- ✅ Image/media support
- ✅ Phone number normalization
- ✅ Document ID lookup
- ✅ Loop prevention
- ✅ Multi-collection search
- ✅ Error handling

---

## 📚 Documentation

- **PRODUCTION_READY.md** - Complete system overview
- **MMS_SUPPORT.md** - 📸 Image/media messaging guide
- **FIRESTORE_SETUP_INSTRUCTIONS.md** - Database setup
- **TESTING_GUIDE.md** - Test scenarios
- **TROUBLESHOOTING.md** - Common issues

---

**Everything you need at a glance!** 🚀
