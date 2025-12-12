# Firestore Setup Instructions

## SMS Gateway Configuration

This document provides step-by-step instructions for setting up the Firestore database configuration required for SMS functions.

---

## Prerequisites

- Access to Firebase Console
- Appropriate permissions to create/edit Firestore collections and documents

---

## Setup Steps

### 1. Access Firestore Database

1. Navigate to the [Firebase Console](https://console.firebase.google.com/)
2. Select your project
3. Click on **Firestore Database** in the left sidebar
4. If you haven't created a database yet, click **Create database** and follow the prompts

### 2. Create the Collection

1. In Firestore Database, click on **Start collection** (or **Add collection** if you already have collections)
2. Enter the collection ID: `settings`
3. Click **Next**

### 3. Create the Document

1. For the first document, enter the Document ID: `sms_gateway`
2. Click **Auto-ID** is NOT needed - manually enter `sms_gateway`

### 4. Add Fields

Add the following fields to the `sms_gateway` document:

| Field Name | Type | Value |
|------------|------|-------|
| `provider` | string | `twilio` |
| `twilioAccountSid` | string | `TWILIO_ACCOUNT_SID_PLACEHOLDER` |
| `twilioAuthToken` | string | `<<< ADD MANUALLY - DO NOT COMMIT >>>` |
| `twilioFromPhone` | string | `+1XXXXXXXXXX` |
| `skyetelSid` | string | `` (empty string) |
| `skyetelSecret` | string | `` (empty string) |
| `skyetelFromPhone` | string | `` (empty string) |

#### Detailed Field Entry:

1. **provider**
   - Click **Add field**
   - Field name: `provider`
   - Type: `string`
   - Value: `twilio`

2. **twilioAccountSid**
   - Click **Add field**
   - Field name: `twilioAccountSid`
   - Type: `string`
   - Value: `TWILIO_ACCOUNT_SID_PLACEHOLDER`

3. **twilioAuthToken** ⚠️ **SENSITIVE**
   - Click **Add field**
   - Field name: `twilioAuthToken`
   - Type: `string`
   - Value: `<<< ADD YOUR ACTUAL TWILIO AUTH TOKEN HERE >>>`
   - ⚠️ **IMPORTANT**: This is sensitive information. Add it manually and never commit it to version control.

4. **twilioFromPhone**
   - Click **Add field**
   - Field name: `twilioFromPhone`
   - Type: `string`
   - Value: `+1XXXXXXXXXX` (Replace with your actual Twilio phone number, e.g., `+15551234567`)

5. **skyetelSid**
   - Click **Add field**
   - Field name: `skyetelSid`
   - Type: `string`
   - Value: `` (leave empty)

6. **skyetelSecret**
   - Click **Add field**
   - Field name: `skyetelSecret`
   - Type: `string`
   - Value: `` (leave empty)

7. **skyetelFromPhone**
   - Click **Add field**
   - Field name: `skyetelFromPhone`
   - Type: `string`
   - Value: `` (leave empty)

### 5. Save the Document

1. After adding all fields, click **Save**
2. Verify all fields are correctly entered

---

## Document Structure

The final document structure in Firestore should look like this:

```
settings (collection)
  └── sms_gateway (document)
      ├── provider: "twilio"
      ├── twilioAccountSid: "TWILIO_ACCOUNT_SID_PLACEHOLDER"
      ├── twilioAuthToken: "<<<YOUR_ACTUAL_TOKEN>>>"
      ├── twilioFromPhone: "+1XXXXXXXXXX"
      ├── skyetelSid: ""
      ├── skyetelSecret: ""
      └── skyetelFromPhone: ""
```

---

## Usage

This document is read by all SMS functions to retrieve configuration settings. The functions will:

1. Read from `settings/sms_gateway`
2. Check the `provider` field to determine which SMS service to use
3. Use the corresponding credentials (Twilio or Skyetel)

---

## Security Notes

⚠️ **IMPORTANT SECURITY CONSIDERATIONS:**

1. **Never commit sensitive credentials** to version control (Git, etc.)
2. **Firestore Security Rules**: Ensure your Firestore security rules restrict access to this document:
   ```javascript
   match /settings/{document=**} {
     allow read, write: if false; // Only allow server-side access
   }
   ```
3. **Environment-specific values**: Use different values for development, staging, and production environments
4. **Rotate credentials regularly**: Change your API keys and tokens periodically for security
5. **Audit access**: Monitor who has access to your Firebase project and Firestore database

---

## Troubleshooting

### Functions can't read the document
- Verify the collection name is exactly `settings` (case-sensitive)
- Verify the document name is exactly `sms_gateway` (case-sensitive)
- Check Firestore security rules allow Cloud Functions to read the document

### SMS not sending
- Verify `twilioAuthToken` is set correctly (no extra spaces)
- Verify `twilioFromPhone` is in E.164 format (e.g., `+15551234567`)
- Check Twilio account has sufficient balance
- Review Cloud Function logs for error messages

---

## Additional Configuration

### To switch to Skyetel:

1. Update the `provider` field to `skyetel`
2. Fill in the Skyetel credentials:
   - `skyetelSid`
   - `skyetelSecret`
   - `skyetelFromPhone`

### To add more providers:

1. Add new fields for the provider's credentials
2. Update the `provider` field to match the new provider name
3. Update your Cloud Functions code to handle the new provider

---

## Backup

Consider exporting this configuration regularly:

```bash
# Using Firebase CLI
firebase firestore:export gs://your-bucket-name/firestore-backup
```

---

*Document Path: `settings/sms_gateway`*
*Last Updated: December 2025*

