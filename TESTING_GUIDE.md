# 🧪 Testing Guide - SMS System

Complete test scenarios to verify your two-way SMS system works correctly.

---

## 📋 Test Overview

| Test | Purpose | Functions Tested |
|------|---------|------------------|
| Test 1 | Incoming SMS creates Firestore document | receiveSms |
| Test 2 | Outgoing SMS document triggers Twilio send | sendSmsOnMessageCreate |
| Test 3 | Loop protection works | sendSmsOnMessageCreate |
| Test 4 | System auto-SMS triggers outgoing | sendSmsOnMessageCreate |

---

## 🧪 Test 1: Incoming SMS Creates Firestore Document

### Purpose
Verify that when a customer sends an SMS to your Twilio number, the `receiveSms` function:
- Receives the webhook from Twilio
- Normalizes the phone number
- Saves a message document to Firestore
- Returns 200 OK to Twilio

---

### Prerequisites
- [ ] `receiveSms` function deployed
- [ ] Twilio webhook configured correctly
- [ ] Firestore database accessible
- [ ] Test phone number ready

---

### Test Steps

**Step 1:** Send SMS from your phone
```
From: Your personal phone (e.g., +15551234567)
To: Your Twilio number (+17207848333)
Message: "Test 1: Incoming SMS"
```

**Step 2:** Wait 2-5 seconds for processing

**Step 3:** Check Firestore Database
1. Open Firebase Console
2. Navigate to Firestore Database
3. Open `messages` collection
4. Look for newest document

---

### Expected Result

**Firestore Document Created:**
```json
{
  "type": "SMS",
  "senderId": "+15551234567",           // Your phone in E.164 format
  "recipientId": "customer_abc123",     // Customer ID (if found) or null
  "content": "Test 1: Incoming SMS",
  "timestamp": "2025-12-05T10:30:00.000Z",
  "read": false,
  "twilioMessageSid": "SM1234567890abcdef..."  // Twilio message ID
}
```

---

### Verification Steps

**1. Check Firestore:**
- [ ] Document exists in `messages` collection
- [ ] `type` field is `"SMS"`
- [ ] `senderId` is your phone number (with + prefix)
- [ ] `recipientId` exists (customer ID or null)
- [ ] `content` matches your message
- [ ] `timestamp` is recent
- [ ] `read` is `false`
- [ ] `twilioMessageSid` exists

**2. Check Firebase Logs:**
```bash
firebase functions:log --only receiveSms --limit 10
```

**Expected log output:**
```
Received SMS from: +15551234567 Content: Test 1: Incoming SMS
Looking up phone number for recipient...
Found match in customers using field phone
Message saved successfully: [message-id]
```

**3. Check Twilio Logs:**
1. Twilio Console → Monitor → Logs → Webhooks
2. Look for recent POST to your function URL
3. Verify status: `200 OK`

---

### Success Criteria

✅ **PASS if:**
- Document created in Firestore within 5 seconds
- All fields populated correctly
- Firebase logs show successful processing
- Twilio webhook shows 200 OK

❌ **FAIL if:**
- No document created
- Missing fields
- Error in logs
- Twilio webhook shows error

---

### Troubleshooting

**Issue: No document created**
- Check Twilio webhook is configured correctly
- Verify function URL matches deployed function
- Check Firebase logs for errors
- Test function directly with curl

**Issue: senderId not normalized**
- Should start with `+`
- Should be all digits (no spaces/dashes)
- Example: `+15551234567` not `(555) 123-4567`

---

## 🧪 Test 2: Outgoing SMS Document Triggers Twilio Send

### Purpose
Verify that when you create a message document in Firestore, the `sendSmsOnMessageCreate` function:
- Triggers on document creation
- Detects it's an outgoing message (senderId is NOT a phone)
- Sends SMS via Twilio API
- Updates document with Twilio status

---

### Prerequisites
- [ ] `sendSmsOnMessageCreate` function deployed
- [ ] SMS gateway config in Firestore (`settings/sms_gateway`)
- [ ] Test phone number ready
- [ ] Firestore accessible

---

### Test Steps

**Step 1:** Create message document in Firestore

**Option A: Via Firebase Console**
1. Open Firebase Console → Firestore Database
2. Go to `messages` collection
3. Click "Add document"
4. Document ID: Auto-ID
5. Add fields:
   ```
   Field: type         Type: string    Value: SMS
   Field: senderId     Type: string    Value: test_user
   Field: recipientId  Type: string    Value: +YOUR_PHONE_NUMBER
   Field: content      Type: string    Value: Test 2: Outgoing SMS
   Field: timestamp    Type: string    Value: 2025-12-05T10:00:00Z
   Field: read         Type: boolean   Value: false
   ```
6. Click "Save"

**Option B: Via Firebase SDK (in your app)**
```typescript
import { collection, addDoc } from 'firebase/firestore';

await addDoc(collection(db, 'messages'), {
  type: 'SMS',
  senderId: 'test_user',
  recipientId: '+15551234567',  // Replace with your phone
  content: 'Test 2: Outgoing SMS from Firebase!',
  timestamp: new Date().toISOString(),
  read: false,
});
```

**Step 2:** Wait 2-5 seconds for function trigger

**Step 3:** Check your phone for SMS

---

### Expected Result

**1. SMS Received:**
- You receive SMS on your phone
- From: `+17207848333` (your Twilio number)
- Content: `"Test 2: Outgoing SMS"`

**2. Firestore Document Updated:**
```json
{
  "type": "SMS",
  "senderId": "test_user",              // NOT a phone number
  "recipientId": "+15551234567",        // Your phone
  "content": "Test 2: Outgoing SMS",
  "timestamp": "2025-12-05T10:00:00Z",
  "read": false,
  "twilioMessageSid": "SM9876543210fedcba...",  // Added by function
  "twilioStatus": "queued"                       // Added by function
}
```

---

### Verification Steps

**1. Check Your Phone:**
- [ ] SMS received within 5 seconds
- [ ] Sender is your Twilio number (+17207848333)
- [ ] Content matches what you wrote

**2. Check Firestore Document:**
- [ ] Document has `twilioMessageSid` field
- [ ] Document has `twilioStatus` field (queued/sent/delivered)
- [ ] No `twilioError` field

**3. Check Firebase Logs:**
```bash
firebase functions:log --only sendSmsOnMessageCreate --limit 10
```

**Expected log output:**
```
Message created: [message-id] Type: SMS
Sending to phone number directly: +15551234567
Loading SMS gateway configuration...
SMS configuration loaded: { provider: 'twilio', ... }
Sending SMS via twilio
SMS sent successfully: { provider: 'twilio', sid: 'SM...', status: 'queued' }
```

**4. Check Twilio Dashboard:**
1. Twilio Console → Monitor → Logs → Messages
2. Look for recent outgoing message
3. Verify recipient is your phone
4. Check status (queued → sent → delivered)

---

### Success Criteria

✅ **PASS if:**
- SMS received on your phone
- Document updated with `twilioMessageSid`
- Document updated with `twilioStatus`
- Firebase logs show successful send
- Twilio dashboard shows message

❌ **FAIL if:**
- No SMS received
- Document not updated
- Error in logs
- Message failed in Twilio

---

### Troubleshooting

**Issue: No SMS received**
- Check `senderId` is NOT a phone number
- Verify `type` is `"SMS"` (case-sensitive)
- Check SMS gateway config exists
- Review Firebase logs for errors

**Issue: "No phone number found for recipient"**
- Verify `recipientId` is a valid phone number in E.164 format
- Or verify customer/lead/job ID exists in database

**Issue: "SMS provider is set to 'none'"**
- Check `settings/sms_gateway` document
- Verify `provider` field is `"twilio"` not `"none"`

---

## 🧪 Test 3: Loop Protection Works

### Purpose
Verify that incoming SMS messages (where `senderId` is a phone number) do NOT trigger the outbound SMS function. This prevents infinite loops where:
1. Customer sends SMS → creates message with phone senderId
2. Function would try to send it back
3. Twilio receives and triggers webhook again
4. Loop forever ❌

---

### Prerequisites
- [ ] Both functions deployed
- [ ] Test 1 completed (incoming SMS)

---

### Test Steps

**Step 1:** Send incoming SMS (same as Test 1)
```
From: Your phone (+15551234567)
To: Twilio number (+17207848333)
Message: "Test 3: Loop protection check"
```

**Step 2:** Wait 5-10 seconds

**Step 3:** Check that you do NOT receive an SMS back

**Step 4:** Check Firebase logs

---

### Expected Result

**1. Incoming Message Created:**
```json
{
  "type": "SMS",
  "senderId": "+15551234567",        // Phone number (starts with +)
  "recipientId": "customer_abc123",
  "content": "Test 3: Loop protection check",
  "timestamp": "2025-12-05T10:35:00Z",
  "read": false
}
```

**2. Outbound Function Skips This Message:**
- No SMS sent back to you
- Document NOT updated with `twilioMessageSid`
- Logs show message was skipped

---

### Verification Steps

**1. Check Your Phone:**
- [ ] You do NOT receive an SMS back
- [ ] Only one SMS sent (your original)

**2. Check Firestore Document:**
- [ ] Document exists (created by receiveSms)
- [ ] `senderId` is a phone number (starts with +)
- [ ] NO `twilioMessageSid` field (not sent out)
- [ ] NO `twilioStatus` field

**3. Check Firebase Logs:**
```bash
firebase functions:log --only sendSmsOnMessageCreate --limit 20
```

**Expected log output:**
```
Message created: [message-id] Type: SMS
Skipping: senderId is a phone number (incoming SMS, not outgoing)
```

**Key indicator:** Log should say **"Skipping: senderId is a phone number"**

---

### Success Criteria

✅ **PASS if:**
- Incoming message created in Firestore
- NO outbound SMS sent
- Logs show "Skipping: senderId is a phone number"
- No `twilioMessageSid` in document

❌ **FAIL if:**
- SMS sent back to you (loop!)
- Document has `twilioMessageSid`
- Logs don't show skip message

---

### Loop Detection Logic

**The function checks:**
```typescript
if (isPhoneNumber(messageData.senderId)) {
  console.log('Skipping: senderId is a phone number');
  return;  // Exit without sending
}
```

**Phone number patterns detected:**
- `+15551234567` ✅ Detected
- `15551234567` ✅ Detected
- `(555) 123-4567` ✅ Detected
- `555-123-4567` ✅ Detected

**Non-phone patterns (will send):**
- `user_123` ❌ Not phone
- `admin_john` ❌ Not phone
- `customer_abc` ❌ Not phone

---

### Why This Matters

**Without loop protection:**
```
1. Customer sends SMS
   → receiveSms creates document with senderId = "+15551234567"
   
2. sendSmsOnMessageCreate triggers
   → Sends SMS back to "+15551234567"
   
3. Twilio receives SMS
   → Triggers receiveSms webhook
   → Creates new document
   
4. sendSmsOnMessageCreate triggers again
   → Infinite loop! 💥
   
Cost: $1000s in minutes
```

**With loop protection:** ✅ Safe!

---

## 🧪 Test 4: System Auto-SMS Triggers Outgoing

### Purpose
Verify that automated system messages (like order confirmations, reminders, notifications) can trigger SMS sending, even without user interaction.

---

### Prerequisites
- [ ] `sendSmsOnMessageCreate` function deployed
- [ ] Firestore accessible
- [ ] Test phone number ready

---

### Test Steps

**Step 1:** Create a system-generated message

**Scenario A: Order Confirmation**
```typescript
// Simulating order confirmation system
await addDoc(collection(db, 'messages'), {
  type: 'SMS',
  senderId: 'system_order_notifications',  // System sender
  recipientId: '+15551234567',             // Customer phone
  content: 'Your order #12345 is confirmed! Expected delivery: Dec 6',
  timestamp: new Date().toISOString(),
  read: false,
});
```

**Scenario B: Appointment Reminder**
```typescript
// Simulating appointment reminder
await addDoc(collection(db, 'messages'), {
  type: 'SMS',
  senderId: 'system_reminders',
  recipientId: 'customer_abc123',  // Customer ID (function will look up phone)
  content: 'Reminder: Your appointment is tomorrow at 2pm',
  timestamp: new Date().toISOString(),
  read: false,
});
```

**Scenario C: Automated Response**
```typescript
// Simulating auto-reply
await addDoc(collection(db, 'messages'), {
  type: 'SMS',
  senderId: 'bot_assistant',
  recipientId: '+15551234567',
  content: 'Thanks for your message! A team member will respond soon.',
  timestamp: new Date().toISOString(),
  read: false,
});
```

**Step 2:** Wait 2-5 seconds

**Step 3:** Check your phone for SMS

---

### Expected Result

**All three scenarios should:**
1. Trigger `sendSmsOnMessageCreate` function
2. Send SMS to recipient
3. Update document with Twilio status

**Key Point:** `senderId` is NOT a phone number, so function processes it!

---

### Verification Steps

**1. Check Your Phone:**
- [ ] SMS received for each scenario
- [ ] Content matches what was sent
- [ ] Sender is Twilio number (+17207848333)

**2. Check Firestore Documents:**

**Scenario A (Order):**
```json
{
  "senderId": "system_order_notifications",  // NOT a phone
  "twilioMessageSid": "SM...",               // Added
  "twilioStatus": "queued"                   // Added
}
```

**Scenario B (Appointment):**
```json
{
  "senderId": "system_reminders",            // NOT a phone
  "recipientId": "customer_abc123",          // Customer ID
  "twilioMessageSid": "SM...",               // Added
  "twilioStatus": "queued"                   // Added
}
```

**Scenario C (Auto-reply):**
```json
{
  "senderId": "bot_assistant",               // NOT a phone
  "twilioMessageSid": "SM...",               // Added
  "twilioStatus": "queued"                   // Added
}
```

**3. Check Firebase Logs:**
```bash
firebase functions:log --only sendSmsOnMessageCreate --limit 30
```

**Expected log output (for each):**
```
Message created: [message-id] Type: SMS
Sending to phone number directly: +15551234567
  OR
Looking up phone number for recipient: customer_abc123
Found phone number: +15551234567
Sending SMS via twilio
SMS sent successfully
```

---

### Success Criteria

✅ **PASS if:**
- All three scenarios send SMS
- Documents updated with Twilio status
- Logs show successful sends
- System senderIds work (not detected as phones)

❌ **FAIL if:**
- Any scenario doesn't send
- Error in logs
- System senderId detected as phone number

---

### Common System Sender IDs

These should all work (NOT detected as phones):

✅ **Valid System IDs:**
- `system`
- `system_notifications`
- `order_bot`
- `reminder_service`
- `auto_responder`
- `customer_success`
- `admin_team`
- `scheduler`
- `webhook_handler`

❌ **Invalid (would be detected as phones):**
- `+15551234567`
- `555-123-4567`
- `(555) 123-4567`
- Any string with 10+ digits

---

## 📊 Complete Test Matrix

| Test | senderId | recipientId | Should Send? | Reason |
|------|----------|-------------|--------------|--------|
| Test 1 | `+15551234567` | `customer_123` | ❌ No | Phone number = incoming |
| Test 2 | `test_user` | `+15551234567` | ✅ Yes | User ID = outgoing |
| Test 3 | `+15551234567` | `customer_123` | ❌ No | Phone number = loop protection |
| Test 4A | `system_orders` | `+15551234567` | ✅ Yes | System ID = outgoing |
| Test 4B | `system_reminders` | `customer_123` | ✅ Yes | System ID + lookup |
| Test 4C | `bot_assistant` | `+15551234567` | ✅ Yes | Bot ID = outgoing |

---

## 🎯 Full System Test (All 4 Tests)

### Run All Tests in Sequence

```bash
# Test 1: Incoming SMS
1. Send SMS to Twilio number
2. Verify Firestore document created
3. Verify NOT sent back (loop protection)

# Test 2: Outgoing SMS  
4. Create message with user senderId
5. Verify SMS received
6. Verify document updated

# Test 3: Loop Protection
7. Check Test 1 message was NOT sent back
8. Verify logs show "Skipping: senderId is a phone number"

# Test 4: System Auto-SMS
9. Create message with system senderId
10. Verify SMS received
11. Verify works for phone & customer ID recipients
```

---

## 📋 Test Results Checklist

### Overall System Health

- [ ] ✅ Test 1: PASS - Incoming SMS creates document
- [ ] ✅ Test 2: PASS - Outgoing SMS sends
- [ ] ✅ Test 3: PASS - Loop protection works
- [ ] ✅ Test 4: PASS - System auto-SMS works

### Function Status

- [ ] `receiveSms` deployed and working
- [ ] `sendSmsOnMessageCreate` deployed and working
- [ ] Twilio webhook configured correctly
- [ ] SMS gateway config exists
- [ ] No errors in logs
- [ ] All test messages delivered

---

## 🐛 Common Issues & Solutions

### Issue: Test 1 fails (no document created)

**Possible causes:**
1. Twilio webhook not configured
2. Function not deployed
3. Webhook URL incorrect
4. Function URL requires authentication

**Solutions:**
- Verify Twilio webhook URL matches function URL exactly
- Redeploy: `firebase deploy --only functions:receiveSms`
- Check Twilio webhook logs for error details

---

### Issue: Test 2 fails (no SMS received)

**Possible causes:**
1. `senderId` is a phone number (loop protection active)
2. `type` is not "SMS"
3. SMS gateway config missing
4. Invalid phone number

**Solutions:**
- Use non-phone senderId: `"test_user"` not `"+15551234567"`
- Verify `type: "SMS"` (case-sensitive)
- Check `settings/sms_gateway` document exists
- Use E.164 phone format: `+15551234567`

---

### Issue: Test 3 fails (SMS sent back - loop!)

**Possible causes:**
1. `isPhoneNumber()` function not detecting phones correctly
2. Function logic bypassed
3. Two different message documents

**Solutions:**
- Check Firebase logs for "Skipping" message
- Verify senderId starts with + or contains 10+ digits
- Review function code for `isPhoneNumber()` check

---

### Issue: Test 4 fails (system SMS not sending)

**Possible causes:**
1. System senderId detected as phone number
2. RecipientId not found
3. Function error

**Solutions:**
- Use clear system ID: `"system"` not `"5551234567"`
- For customer ID recipients, verify document exists
- Check Firebase logs for detailed error

---

## 📊 Expected Performance

| Test | Expected Time | Firestore Ops | Twilio API Calls |
|------|---------------|---------------|------------------|
| Test 1 | 1-3 seconds | 2 reads, 1 write | 0 (incoming) |
| Test 2 | 2-5 seconds | 1 read, 2 writes | 1 (outgoing) |
| Test 3 | 1-3 seconds | 2 reads, 1 write | 0 (skipped) |
| Test 4 | 2-5 seconds | 1-3 reads, 2 writes | 1 (outgoing) |

---

## 🎯 Success Summary

**Your system is working correctly if:**

✅ Incoming SMS creates Firestore documents  
✅ Outgoing SMS documents send via Twilio  
✅ Loop protection prevents infinite loops  
✅ System messages trigger SMS sending  
✅ All tests pass without errors  
✅ Logs show successful processing  
✅ Twilio dashboard shows messages  

**🎉 Congratulations! Your SMS system is fully functional!**

---

## 📚 Related Documentation

- [COMPLETE_DEPLOYMENT_GUIDE.md](COMPLETE_DEPLOYMENT_GUIDE.md) - Deployment instructions
- [TROUBLESHOOTING.md](TROUBLESHOOTING.md) - Fix common issues
- [TWO_WAY_SMS_SUMMARY.md](TWO_WAY_SMS_SUMMARY.md) - System overview
- [OUTBOUND_SMS_GUIDE.md](OUTBOUND_SMS_GUIDE.md) - Outbound SMS details

---

*Complete testing guide - Run all 4 tests to verify system health*

