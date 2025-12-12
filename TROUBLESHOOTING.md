# 🔧 Troubleshooting Guide

Common issues and solutions for the Firebase SMS Webhook system.

---

## 🚨 Common Issues

### Table of Contents
1. [Deployment Issues](#deployment-issues)
2. [Function Not Receiving SMS](#function-not-receiving-sms)
3. [Firestore Issues](#firestore-issues)
4. [Twilio Webhook Errors](#twilio-webhook-errors)
5. [Code/Build Issues](#codebuild-issues)
6. [Authentication Issues](#authentication-issues)
7. [Performance Issues](#performance-issues)

---

## Deployment Issues

### ❌ Error: "Permission denied" during deploy

**Symptoms:**
```
Error: HTTP Error: 403, Permission 'cloudfunctions.functions.create' denied
```

**Solutions:**
```bash
# Solution 1: Re-authenticate
firebase login --reauth

# Solution 2: Check project
firebase projects:list
firebase use YOUR-PROJECT-ID

# Solution 3: Check IAM permissions
# Go to Firebase Console → Project Settings → Users and permissions
# Ensure you have "Editor" or "Owner" role
```

---

### ❌ Error: "Node version not supported"

**Symptoms:**
```
Error: functions.node must be 18
```

**Solutions:**
```bash
# Check current version
node --version

# Install Node 18 (Windows)
# Download from: https://nodejs.org/

# Install Node 18 (macOS/Linux with nvm)
nvm install 18
nvm use 18

# Verify
node --version  # Should show v18.x.x
```

---

### ❌ Error: "Billing not enabled"

**Symptoms:**
```
Error: Your project must be on the Blaze (pay-as-you-go) plan to complete this command
```

**Solutions:**
1. Go to Firebase Console
2. Click "Upgrade" in bottom left
3. Select "Blaze Plan"
4. Enter billing information
5. Set spending limits (optional but recommended)

---

### ❌ Error: "Build failed" - TypeScript compilation errors

**Symptoms:**
```
npm ERR! code 2
Error: build failed
```

**Solutions:**
```bash
# Check for syntax errors
cd functions
npm run lint

# Fix linting issues automatically
npm run lint:fix

# Delete build cache and rebuild
rm -rf lib
npm run build

# Check for specific errors
cat lib/index.js  # Should exist after successful build
```

---

## Function Not Receiving SMS

### ❌ SMS sent but function never executes

**Diagnostic Steps:**
```bash
# 1. Check if function is deployed
firebase functions:list

# 2. Check function logs
firebase functions:log --only receiveSms

# 3. Test function directly
curl -X POST YOUR-FUNCTION-URL \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "From=%2B15551234567" \
  -d "Body=Test"
```

**Common Causes:**

#### Cause 1: Twilio webhook URL incorrect
**Solution:**
1. Go to Twilio Console → Phone Numbers
2. Check "A MESSAGE COMES IN" webhook URL
3. Ensure it matches: `https://us-central1-YOUR-PROJECT-ID.cloudfunctions.net/receiveSms`
4. Ensure method is POST

#### Cause 2: Function not deployed
**Solution:**
```bash
firebase deploy --only functions:receiveSms
```

#### Cause 3: Function region mismatch
**Solution:**
Check function region:
```bash
firebase functions:list
```
Ensure Twilio URL matches the region shown.

---

### ❌ Function executes but no message in Firestore

**Diagnostic Steps:**
```bash
# Check logs for errors
firebase functions:log --only receiveSms

# Look for these patterns:
# - "No recipient found for phone number"
# - "Error processing SMS"
# - "Message saved successfully" (should see this)
```

**Common Causes:**

#### Cause 1: No matching recipient
**Check logs:**
```
receiveSms: No recipient found for phone number: +15551234567
```

**Solution:**
This is expected if the sender's phone isn't in your database.
- Add test data to `customers` collection
- Add a document with field `phone: "+15551234567"`
- Send SMS again

#### Cause 2: Firestore permission denied
**Check logs:**
```
Error: 7 PERMISSION_DENIED: Missing or insufficient permissions
```

**Solution:**
```bash
# Redeploy security rules
firebase deploy --only firestore:rules

# Verify rules allow Cloud Functions to write
# Rules should allow server-side access (Cloud Functions have admin access by default)
```

#### Cause 3: `messages` collection doesn't exist
**Solution:**
- Firestore creates collections automatically
- First message will create the collection
- Check Firestore Console to verify

---

## Firestore Issues

### ❌ Can't read settings document

**Symptoms:**
Function logs show errors reading `settings/sms_gateway`

**Solutions:**
```bash
# 1. Verify document exists
# Go to Firebase Console → Firestore Database
# Navigate to settings → sms_gateway
# Ensure all fields are present

# 2. Check field names (case-sensitive)
# - provider
# - twilioAccountSid
# - twilioAuthToken
# - twilioFromPhone

# 3. Check security rules
firebase deploy --only firestore:rules
```

---

### ❌ Firestore indexes not working

**Symptoms:**
```
Error: The query requires an index
```

**Solutions:**
```bash
# Deploy indexes
firebase deploy --only firestore:indexes

# Wait 2-5 minutes for indexes to build

# Check index status in Firebase Console
# Firestore Database → Indexes tab
```

---

### ❌ Firestore security rules blocking writes

**Symptoms:**
```
Error: Missing or insufficient permissions
```

**Solutions:**
```javascript
// Verify rules in firestore.rules allow Cloud Functions:
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /messages/{messageId} {
      // Cloud Functions have admin access automatically
      allow write: if request.auth != null || true;
    }
  }
}
```

**Deploy:**
```bash
firebase deploy --only firestore:rules
```

---

## Twilio Webhook Errors

### ❌ Twilio shows webhook failed (11200)

**Symptoms:**
Twilio Console → Monitor → Logs shows:
```
Error 11200: HTTP retrieval failure
```

**Solutions:**

#### Check 1: Function URL accessible
```bash
curl -X POST YOUR-FUNCTION-URL \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "From=%2B15551234567" \
  -d "Body=Test"

# Should return:
# <?xml version="1.0" encoding="UTF-8"?><Response></Response>
```

#### Check 2: Function not timing out
```bash
# Check execution time in logs
firebase functions:log --only receiveSms

# Should be < 10 seconds (Twilio timeout)
```

#### Check 3: CORS not blocking
- Cloud Functions 2nd Gen should handle CORS automatically
- Check function configuration has `cors: true`

---

### ❌ Twilio shows 405 Method Not Allowed

**Symptoms:**
Webhook logs show: `405 Method Not Allowed`

**Solution:**
1. Go to Twilio Console → Phone Numbers
2. Check webhook configuration
3. Ensure method is "HTTP POST" (not GET)
4. Save configuration

---

### ❌ Twilio shows 400 Bad Request

**Symptoms:**
Webhook logs show: `400 Bad Request`

**Check logs:**
```bash
firebase functions:log --only receiveSms
```

**Look for:**
```
Missing required fields: From or Body
```

**Solution:**
This usually means Twilio isn't sending the expected data.
- Verify webhook is configured for "A MESSAGE COMES IN"
- Not for "STATUS CALLBACK" or other hooks

---

## Code/Build Issues

### ❌ TypeScript compilation errors

**Symptoms:**
```
error TS2345: Argument of type 'string' is not assignable to parameter of type 'never'
```

**Solutions:**
```bash
# Check TypeScript version
cd functions
npm list typescript

# Should be ^5.2.0

# Update dependencies
npm update

# Clean and rebuild
rm -rf lib node_modules
npm install
npm run build
```

---

### ❌ ESLint errors preventing deploy

**Symptoms:**
```
✖  functions: Finished running predeploy script.
```

**Solutions:**
```bash
cd functions

# Check specific errors
npm run lint

# Auto-fix simple issues
npm run lint:fix

# Ignore specific rules (if needed)
# Edit .eslintrc.js and add to rules:
# "rule-name": "off"
```

---

### ❌ Import errors - cannot find module

**Symptoms:**
```
Error: Cannot find module 'firebase-functions/v2'
```

**Solutions:**
```bash
cd functions

# Reinstall dependencies
rm -rf node_modules package-lock.json
npm install

# Verify versions in package.json:
# "firebase-functions": "^4.5.0"
# "firebase-admin": "^12.0.0"
```

---

## Authentication Issues

### ❌ Firebase login fails

**Symptoms:**
```
Error: Failed to authenticate
```

**Solutions:**
```bash
# Clear credentials
firebase logout

# Login with new session
firebase login --reauth

# If browser doesn't open automatically
firebase login --no-localhost

# Follow the URL and paste the code
```

---

### ❌ Wrong project selected

**Symptoms:**
Deploying to wrong Firebase project

**Solutions:**
```bash
# List all projects
firebase projects:list

# Switch to correct project
firebase use YOUR-PROJECT-ID

# Verify current project
firebase projects:list
# (active project marked with *)

# Set up aliases for easy switching
firebase use --add
# Name it "dev" or "prod"
```

---

## Performance Issues

### ❌ Function execution time too long

**Symptoms:**
```
Function execution took 15000 ms
```

**Diagnostic:**
```bash
# Check logs for timing
firebase functions:log --only receiveSms

# Look for slow operations:
# - Firestore queries taking > 1 second
# - Multiple sequential queries
```

**Solutions:**

#### Optimize database queries
```typescript
// Bad: Multiple sequential queries
const customer = await db.collection('customers').where('phone', '==', phone).get();
const lead = await db.collection('leads').where('phone', '==', phone).get();
const job = await db.collection('jobs').where('phone', '==', phone).get();

// Good: Parallel queries
const [customerSnap, leadSnap, jobSnap] = await Promise.all([
  db.collection('customers').where('phone', '==', phone).limit(1).get(),
  db.collection('leads').where('phone', '==', phone).limit(1).get(),
  db.collection('jobs').where('phone', '==', phone).limit(1).get(),
]);
```

#### Add indexes
```bash
# Ensure indexes are deployed
firebase deploy --only firestore:indexes
```

#### Cache settings
```typescript
// Cache settings document for 5 minutes
let cachedSettings: any = null;
let cacheTime = 0;

async function getSettings() {
  const now = Date.now();
  if (cachedSettings && (now - cacheTime) < 300000) {
    return cachedSettings;
  }
  
  const doc = await db.collection('settings').doc('sms_gateway').get();
  cachedSettings = doc.data();
  cacheTime = now;
  return cachedSettings;
}
```

---

### ❌ High costs / too many function invocations

**Symptoms:**
Firebase bill is higher than expected

**Diagnostic:**
```bash
# Check invocation count
# Go to Firebase Console → Functions → Dashboard
# Check "Invocations" graph
```

**Solutions:**

#### Check for webhook loops
- Ensure function doesn't trigger itself
- Check Twilio isn't retrying excessively

#### Add rate limiting
```typescript
// Track requests per phone number
const requestCounts = new Map<string, number>();

function isRateLimited(phone: string): boolean {
  const count = requestCounts.get(phone) || 0;
  if (count > 10) {
    return true;
  }
  requestCounts.set(phone, count + 1);
  return false;
}
```

#### Set up billing alerts
1. Go to Firebase Console → Usage and billing
2. Click "Details & settings"
3. Set up budget alerts

---

## Emergency Procedures

### 🚨 Function is failing and needs immediate shutdown

**Quick fix - Delete function:**
```bash
# This will stop all SMS processing
firebase functions:delete receiveSms

# Confirm deletion when prompted
```

**Restore Twilio (prevent message loss):**
1. Go to Twilio Console
2. Remove webhook URL temporarily
3. SMS will queue at Twilio for 4 hours

**Fix and redeploy:**
```bash
# Fix the issue in code
# Test locally if possible

# Redeploy
firebase deploy --only functions:receiveSms

# Reconfigure Twilio webhook
```

---

### 🚨 Firestore security breach detected

**Immediate actions:**
```bash
# 1. Restrict all access immediately
# Edit firestore.rules:
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if false;
    }
  }
}

# 2. Deploy immediately
firebase deploy --only firestore:rules

# 3. Review logs
# Firebase Console → Firestore Database → Usage tab
# Look for suspicious activity

# 4. Rotate credentials
# Update Twilio auth token in:
# - Firestore settings/sms_gateway
# - PRIVATE_CREDENTIALS.md
```

---

## Getting Help

### Before asking for help:

1. **Check logs:**
```bash
firebase functions:log --only receiveSms --limit 50
```

2. **Test function directly:**
```bash
curl -X POST YOUR-FUNCTION-URL \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "From=%2B15551234567" \
  -d "Body=Test"
```

3. **Check Twilio webhook logs:**
   - Twilio Console → Monitor → Logs → Webhooks

4. **Verify configuration:**
   - Firestore: `settings/sms_gateway` document
   - Twilio: Webhook URL and method
   - Firebase: Function deployed and active

### Include in support request:

- Error message (full text)
- Firebase logs (last 10-20 lines)
- Twilio webhook logs (if applicable)
- What you've already tried
- When the issue started
- Any recent changes

### Support resources:

- **Firebase Community:** https://firebase.google.com/community
- **Firebase Support:** https://firebase.google.com/support
- **Twilio Support:** https://support.twilio.com
- **Stack Overflow:** Tag with `firebase`, `google-cloud-functions`, `twilio`

---

## Preventive Measures

### Regular maintenance:

```bash
# Weekly: Check for updates
cd functions
npm outdated

# Monthly: Update dependencies
npm update

# After updates, test thoroughly
npm run build
npm run lint
firebase deploy --only functions:receiveSms
```

### Monitoring checklist:

- [ ] Set up Firebase error alerts
- [ ] Set up billing alerts
- [ ] Monitor function execution time
- [ ] Monitor Firestore read/write counts
- [ ] Monitor Twilio delivery rates
- [ ] Review logs weekly for errors

### Backup strategy:

```bash
# Export Firestore data monthly
firebase firestore:export gs://YOUR-BUCKET/firestore-backup-$(date +%Y%m%d)

# Keep function code in Git
git add functions/src/
git commit -m "Backup function code"
git push
```

---

## Quick Diagnostics Script

Copy and run this to check system health:

```bash
#!/bin/bash

echo "=== Firebase SMS Webhook Diagnostics ==="
echo ""

echo "1. Checking Node version..."
node --version

echo ""
echo "2. Checking Firebase CLI..."
firebase --version

echo ""
echo "3. Checking current project..."
firebase projects:list | grep "current"

echo ""
echo "4. Checking deployed functions..."
firebase functions:list

echo ""
echo "5. Checking recent logs..."
firebase functions:log --only receiveSms --limit 5

echo ""
echo "6. Checking build..."
cd functions
npm run build

echo ""
echo "=== Diagnostics Complete ==="
```

Save as `diagnose.sh`, make executable (`chmod +x diagnose.sh`), and run (`./diagnose.sh`).

---

*Keep this guide handy for when things go wrong!* 🔧

*Most issues can be resolved in < 15 minutes with this guide.*

