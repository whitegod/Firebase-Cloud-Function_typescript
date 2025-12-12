# 🧪 SMS/MMS Testing Guide

Complete guide to test your two-way SMS/MMS system.

---

## 🎯 Quick Test Checklist

```
☐ Test 1: Send SMS (Text Only)
☐ Test 2: Send MMS (Text + Image)
☐ Test 3: Receive SMS (Customer → You)
☐ Test 4: Receive MMS (Customer sends image)
☐ Test 5: Document ID Lookup
☐ Test 6: Multiple Images
```

---

## 📤 Test 1: Send SMS (Text Only)

### **Step 1: Open Firestore Console**
```
https://console.firebase.google.com/project/energy-armor/firestore
```

### **Step 2: Create Test Message**
1. Navigate to `messages` collection
2. Click "**Add document**"
3. Leave document ID **auto-generated**
4. Add these fields:

| Field | Type | Value |
|-------|------|-------|
| `type` | string | `SMS` |
| `senderId` | string | `test-employee-123` |
| `recipientId` | string | `+17207848333` *(YOUR phone)* |
| `content` | string | `Test SMS from Firebase!` |
| `timestamp` | string | `2025-12-05T19:00:00Z` |
| `read` | boolean | `false` |

5. Click "**Save**"

### **Step 3: Check Your Phone**
- **Expected:** You receive SMS within 5-10 seconds

### **Step 4: Check Firestore**
1. Refresh the document you created
2. **Expected new fields:**
   - `twilioMessageSid`: `SM...`
   - `twilioStatus`: `queued` or `sent`

### **✅ Success Criteria:**
- SMS received on your phone
- Firestore document updated with Twilio status

---

## 📸 Test 2: Send MMS (Text + Image)

### **Step 1: Get a Public Image URL**

**Option A: Use a test image**
```
https://picsum.photos/800/600
```

**Option B: Upload to Firebase Storage**
1. Go to Firebase Console → Storage
2. Upload an image
3. Make it public or get a signed URL
4. Copy the URL

**Option C: Use your own server**
- Must be publicly accessible
- Must be HTTPS
- Must be direct image URL

### **Step 2: Create MMS Message in Firestore**
1. Navigate to `messages` collection
2. Click "**Add document**"
3. Auto-generate ID
4. Add these fields:

| Field | Type | Value |
|-------|------|-------|
| `type` | string | `SMS` |
| `senderId` | string | `test-employee-123` |
| `recipientId` | string | `+17207848333` *(YOUR phone)* |
| `content` | string | `Test MMS with image!` |
| `mediaUrl` | string | `https://picsum.photos/800/600` |
| `timestamp` | string | `2025-12-05T19:05:00Z` |
| `read` | boolean | `false` |

5. Click "**Save**"

### **Step 3: Check Your Phone**
- **Expected:** You receive MMS with text AND image

### **Step 4: Check Firestore**
1. Refresh the document
2. **Expected:**
   - `twilioMessageSid`: `SM...`
   - `twilioStatus`: `queued` or `sent`

### **✅ Success Criteria:**
- MMS received on your phone
- Image displays correctly
- Text and image both visible

---

## 📥 Test 3: Receive SMS (Incoming)

### **Step 1: Send SMS to Your Twilio Number**
- From any phone, send SMS to: **+1 (720) 784-8333**
- Message content: `Test incoming SMS`

### **Step 2: Check Firestore**
1. Open `messages` collection
2. Sort by timestamp (newest first)
3. **Expected:** New document appears with:
   - `type`: `SMS`
   - `senderId`: Your phone number (normalized to E.164)
   - `recipientId`: Customer/lead/job document ID
   - `content`: `Test incoming SMS`
   - `read`: `false`

### **Step 3: Check Function Logs**
```powershell
firebase functions:log --project energy-armor
```

**Expected logs:**
```
Received SMS from: +1XXXXXXXXXX Content: Test incoming SMS
Found match in customers using field phone
Message saved successfully: [document-id]
```

### **✅ Success Criteria:**
- Message appears in Firestore
- Customer found by phone number
- No errors in logs

---

## 📸 Test 4: Receive MMS (Incoming with Image)

### **Step 1: Send MMS to Your Twilio Number**
- From any phone that supports MMS
- Send a picture message to: **+1 (720) 784-8333**
- Include text: `Test incoming MMS`
- Attach an image

### **Step 2: Check Firestore**
1. Open `messages` collection
2. Find the newest document
3. **Expected fields:**
   - `type`: `SMS`
   - `senderId`: Your phone number
   - `recipientId`: Customer/lead/job ID
   - `content`: `Test incoming MMS`
   - `mediaUrl`: Twilio media URL (starts with `https://api.twilio.com/...`)
   - `read`: `false`

### **Step 3: Test Media URL**
1. Copy the `mediaUrl` value
2. Paste into browser
3. **Expected:** Image displays (may require Twilio auth)

### **Step 4: Check Function Logs**
```powershell
firebase functions:log --project energy-armor
```

**Expected logs:**
```
Received MMS from: +1XXXXXXXXXX Content: Test incoming MMS Media: 1
Found match in customers using field phone
Message saved successfully: [document-id]
```

### **✅ Success Criteria:**
- Message appears with `mediaUrl` field
- Media URL is valid
- Customer found correctly

---

## 🔍 Test 5: Document ID Lookup

### **Step 1: Find a Real Customer/Lead/Job**
1. Open Firestore
2. Go to `customers`, `leads`, or `jobs` collection
3. Pick a document that has a `phone` or `phoneNumber` field
4. Copy the document ID

### **Step 2: Create Message with Document ID**
1. Navigate to `messages` collection
2. Click "**Add document**"
3. Add fields:

| Field | Type | Value |
|-------|------|-------|
| `type` | string | `SMS` |
| `senderId` | string | `test-employee-123` |
| `recipientId` | string | `1764955309409` *(document ID you copied)* |
| `content` | string | `Test with document ID lookup!` |
| `timestamp` | string | `2025-12-05T19:10:00Z` |
| `read` | boolean | `false` |

4. Click "**Save**"

### **Step 3: Check Function Logs**
```powershell
firebase functions:log --project energy-armor
```

**Expected logs:**
```
Looking up phone number for recipient: 1764955309409
Found phone for 1764955309409 in leads.phone
Found phone number: +1XXXXXXXXXX
Sending SMS via twilio
SMS sent successfully
```

### **Step 4: Verify SMS Sent**
- Check Firestore for `twilioMessageSid` and `twilioStatus`
- Optionally, check recipient's phone

### **✅ Success Criteria:**
- Function looks up document ID
- Finds phone number
- Sends SMS successfully

---

## 🖼️ Test 6: Multiple Images

### **Step 1: Create Message with Multiple Images**
1. Navigate to `messages` collection
2. Click "**Add document**"
3. Add fields:

| Field | Type | Value |
|-------|------|-------|
| `type` | string | `SMS` |
| `senderId` | string | `test-employee-123` |
| `recipientId` | string | `+17207848333` |
| `content` | string | `Multiple images test!` |
| `timestamp` | string | `2025-12-05T19:15:00Z` |
| `read` | boolean | `false` |

4. For `mediaUrl` field:
   - **Type:** array
   - **Click "Add item"** for each URL
   - Add 2-3 image URLs:
     ```
     https://picsum.photos/800/600?random=1
     https://picsum.photos/800/600?random=2
     https://picsum.photos/800/600?random=3
     ```

5. Click "**Save**"

### **Step 2: Check Your Phone**
- **Expected:** You receive MMS with multiple images

### **Step 3: Check Function Logs**
```powershell
firebase functions:log --project energy-armor
```

**Expected logs:**
```
Sending MMS via twilio: { to: '+1...', from: '+1...', media: 'with 3 media file(s)' }
SMS sent successfully: { provider: 'twilio', sid: 'SM...', status: 'queued' }
```

### **✅ Success Criteria:**
- All images received
- Function logs show correct media count
- Firestore updated with status

---

## 🔧 Advanced Testing

### **Test 7: Loop Prevention**
1. Send SMS to your Twilio number: `+1 (720) 784-8333`
2. Check Firestore - message saved with `senderId` as phone number
3. **Expected:** No automatic reply sent back
4. **Check logs for:** `Skipping: senderId is a phone number`

### **Test 8: Invalid Phone Number**
1. Create message with `recipientId: "123"`
2. **Expected:** Message updates with:
   - `twilioStatus: "failed"`
   - `twilioError: "Invalid recipient phone number format"`

### **Test 9: Document Not Found**
1. Create message with `recipientId: "nonexistent-id"`
2. **Expected:** Message updates with:
   - `twilioStatus: "failed"`
   - `twilioError: "No phone number found for recipient"`

---

## 📊 Monitoring Tools

### **Firebase Console Logs**
```
https://console.firebase.google.com/project/energy-armor/functions/logs
```

### **Command Line Logs**
```powershell
# View all logs
firebase functions:log --project energy-armor

# View specific function
firebase functions:log --project energy-armor --only sendSmsOnMessageCreate

# View specific function
firebase functions:log --project energy-armor --only receiveSms
```

### **Twilio Console**
```
https://console.twilio.com/monitor/logs/sms
```
- View all sent/received messages
- Check delivery status
- See error details

---

## ✅ Test Results Checklist

After testing, verify:

```
☑ SMS sent successfully
☑ MMS with single image sent successfully
☑ MMS with multiple images sent successfully
☑ Incoming SMS received and saved
☑ Incoming MMS received with mediaUrl
☑ Document ID lookup works
☑ Loop prevention works
☑ Invalid phone number handling works
☑ Firestore updates with Twilio status
☑ Function logs show correct information
```

---

## 🐛 Troubleshooting

### **SMS Not Received**
1. Check Firestore for `twilioStatus` and `twilioError`
2. Check function logs for errors
3. Check Twilio console for message status
4. Verify phone number format (+1XXXXXXXXXX)
5. Check Twilio account balance

### **MMS Not Received**
1. Verify `mediaUrl` is publicly accessible
2. Test URL in browser
3. Check if URL is HTTPS
4. Verify file size < 5 MB
5. Check carrier supports MMS

### **Incoming Messages Not Saved**
1. Verify Twilio webhook is configured
2. Check webhook URL is correct
3. Test webhook in Twilio console
4. Check function logs for errors
5. Verify customer exists in database

### **Document Lookup Fails**
1. Verify document ID exists
2. Check document has `phone` or `phoneNumber` field
3. Verify phone number format in document
4. Check function logs for search details

---

## 🎯 Quick Test Script

**Copy-paste into Firestore to quickly create test message:**

```json
{
  "type": "SMS",
  "senderId": "test-employee-123",
  "recipientId": "+17207848333",
  "content": "Quick test message!",
  "timestamp": "2025-12-05T19:00:00Z",
  "read": false
}
```

**For MMS, add:**
```json
{
  "mediaUrl": "https://picsum.photos/800/600"
}
```

---

## 📞 Need Help?

**Check logs first:**
```powershell
firebase functions:log --project energy-armor
```

**Common log messages:**
- `Received SMS from: +1...` - Webhook working
- `Found phone for recipient` - Document lookup working
- `SMS sent successfully` - Twilio send working
- `Skipping: senderId is a phone number` - Loop prevention working

**Documentation:**
- **MMS_SUPPORT.md** - Complete MMS guide
- **TROUBLESHOOTING.md** - Common issues
- **PRODUCTION_READY.md** - System overview

---

**Happy testing!** 🧪🚀

Your SMS/MMS system is ready for comprehensive testing!

