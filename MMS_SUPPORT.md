# 📸 MMS (Image/Media) Support

## ✅ MMS Support Added

Your SMS system now supports sending and receiving images, videos, and other media files via MMS!

---

## 🎯 What Was Added

### **1. Updated Message Interface**
```typescript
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
  mediaUrl?: string | string[];  // NEW: URL(s) for MMS images/videos
}
```

### **2. Incoming MMS Support**
- Captures media URLs from Twilio webhook
- Supports multiple media files per message
- Stores media URLs in Firestore

### **3. Outgoing MMS Support**
- Reads `mediaUrl` from Firestore message
- Passes media URLs to Twilio API
- Supports single or multiple media files

---

## 📤 Sending MMS (Outgoing)

### **Send Single Image:**
```javascript
await db.collection('messages').add({
  type: 'SMS',
  senderId: 'employee-123',
  recipientId: '+17202301234',
  content: 'Check out this image!',
  mediaUrl: 'https://example.com/image.jpg',  // Single image
  timestamp: new Date().toISOString(),
  read: false
});
```

### **Send Multiple Images:**
```javascript
await db.collection('messages').add({
  type: 'SMS',
  senderId: 'employee-123',
  recipientId: '+17202301234',
  content: 'Here are the photos',
  mediaUrl: [  // Multiple images
    'https://example.com/image1.jpg',
    'https://example.com/image2.jpg',
    'https://example.com/image3.jpg'
  ],
  timestamp: new Date().toISOString(),
  read: false
});
```

### **Send Image with Document ID:**
```javascript
await db.collection('messages').add({
  type: 'SMS',
  senderId: 'employee-123',
  recipientId: '1764955309409',  // Customer document ID
  content: 'Your appointment details',
  mediaUrl: 'https://storage.googleapis.com/your-bucket/appointment.jpg',
  timestamp: new Date().toISOString(),
  read: false
});
```

---

## 📥 Receiving MMS (Incoming)

### **How It Works:**
1. Customer sends MMS to your Twilio number
2. Twilio webhook delivers message with media URLs
3. Function extracts `MediaUrl0`, `MediaUrl1`, etc.
4. Saves message to Firestore with `mediaUrl` field

### **Firestore Document Example:**
```json
{
  "type": "SMS",
  "senderId": "+17202301234",
  "recipientId": "customer-doc-id",
  "content": "Here's the photo you requested",
  "mediaUrl": "https://api.twilio.com/2010-04-01/Accounts/AC.../Messages/MM.../Media/ME...",
  "timestamp": "2025-12-05T18:00:00Z",
  "read": false
}
```

---

## 🎨 Supported Media Types

### **Twilio MMS Supports:**
- **Images:** JPG, PNG, GIF
- **Videos:** MP4, 3GP
- **Audio:** MP3, OGG, AMR
- **Documents:** PDF, VCF

### **File Size Limits:**
- **Maximum size:** 5 MB per file
- **Maximum files:** 10 media files per message (carrier dependent)

---

## 📋 Media URL Requirements

### **For Outgoing MMS:**
Media URLs must be:
- ✅ Publicly accessible (HTTPS recommended)
- ✅ Direct file URLs (not HTML pages)
- ✅ Supported media type
- ✅ Under 5 MB per file

### **Examples:**
```
✅ https://storage.googleapis.com/bucket/image.jpg
✅ https://your-cdn.com/files/document.pdf
✅ https://example.com/media/video.mp4
❌ https://example.com/page-with-image.html  (not direct URL)
❌ http://insecure-url.com/image.jpg  (use HTTPS)
```

---

## 🔍 How It Works Technically

### **Incoming MMS Flow:**
```
1. Customer sends MMS to +1 (720) 784-8333
2. Twilio receives MMS
3. Twilio webhooks to: receiveSms function
   POST data includes:
   - Body: "text content"
   - NumMedia: "2"
   - MediaUrl0: "https://..."
   - MediaUrl1: "https://..."
4. Function extracts all media URLs
5. Function saves to Firestore with mediaUrl field
6. Message appears in your app with images
```

### **Outgoing MMS Flow:**
```
1. App creates message in Firestore with mediaUrl
2. sendSmsOnMessageCreate function triggers
3. Function reads mediaUrl from message
4. Function calls Twilio API with:
   - Body: "text content"
   - MediaUrl: "https://..." (can be multiple)
5. Twilio sends MMS to customer
6. Customer receives text + images
```

---

## 💡 Usage Examples

### **Example 1: Send Appointment Reminder with Map**
```javascript
const message = {
  type: 'SMS',
  senderId: 'system',
  recipientId: lead.id,
  content: 'Your appointment tomorrow at 2 PM. See map for location.',
  mediaUrl: 'https://maps.googleapis.com/maps/api/staticmap?...',
  timestamp: new Date().toISOString(),
  read: false
};
await db.collection('messages').add(message);
```

### **Example 2: Send Invoice PDF**
```javascript
const message = {
  type: 'SMS',
  senderId: 'accounting',
  recipientId: customer.id,
  content: 'Your invoice is attached',
  mediaUrl: 'https://storage.googleapis.com/invoices/12345.pdf',
  timestamp: new Date().toISOString(),
  read: false
};
await db.collection('messages').add(message);
```

### **Example 3: Receive Job Site Photos**
```javascript
// Customer sends photos of job site via MMS
// Firestore document automatically created:
{
  "type": "SMS",
  "senderId": "+17202301234",
  "recipientId": "job-doc-id",
  "content": "Here are the site photos",
  "mediaUrl": [
    "https://api.twilio.com/.../Media/ME001",
    "https://api.twilio.com/.../Media/ME002",
    "https://api.twilio.com/.../Media/ME003"
  ],
  "timestamp": "2025-12-05T18:00:00Z",
  "read": false
}
// Your app can download and display these images
```

---

## 🧪 Testing MMS

### **Test Outgoing MMS:**
1. Create a message in Firestore with `mediaUrl`
2. Use a publicly accessible image URL (e.g., from your storage)
3. Check that customer receives MMS with image
4. Verify message updates with Twilio status

### **Test Incoming MMS:**
1. Send MMS with image to your Twilio number
2. Check Firestore `messages` collection
3. Verify `mediaUrl` field contains Twilio media URL
4. Download and verify media URL works

---

## 📝 Frontend Integration

### **Display Received MMS:**
```typescript
// React/TypeScript example
function MessageDisplay({ message }: { message: Message }) {
  const hasMedia = message.mediaUrl && message.mediaUrl.length > 0;
  const mediaUrls = Array.isArray(message.mediaUrl) 
    ? message.mediaUrl 
    : [message.mediaUrl];
  
  return (
    <div className="message">
      <p>{message.content}</p>
      {hasMedia && (
        <div className="media-gallery">
          {mediaUrls.map((url, index) => (
            <img 
              key={index}
              src={url} 
              alt={`Media ${index + 1}`}
              className="message-media"
            />
          ))}
        </div>
      )}
    </div>
  );
}
```

### **Send MMS from UI:**
```typescript
async function sendMMS(
  recipientId: string, 
  content: string, 
  imageFile: File
) {
  // 1. Upload image to your storage
  const imageUrl = await uploadToStorage(imageFile);
  
  // 2. Create message with mediaUrl
  await db.collection('messages').add({
    type: 'SMS',
    senderId: currentUserId,
    recipientId: recipientId,
    content: content,
    mediaUrl: imageUrl,
    timestamp: new Date().toISOString(),
    read: false
  });
}
```

---

## ⚠️ Important Notes

### **Twilio Media URLs:**
- Incoming MMS media URLs from Twilio expire after a period
- Download and store important media files permanently
- Use Twilio's Media API to retrieve media before expiration

### **Carrier Support:**
- Not all carriers support MMS
- Some carriers have different file size limits
- Test with your target audience's carriers

### **Costs:**
- MMS messages cost more than SMS
- Check Twilio pricing: ~$0.02-$0.08 per MMS (varies by carrier)
- Incoming MMS also charges for each media file

---

## 🔒 Security Considerations

### **Media URL Validation:**
```typescript
function isValidMediaUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' && 
           (parsed.host.includes('your-domain.com') || 
            parsed.host.includes('storage.googleapis.com'));
  } catch {
    return false;
  }
}
```

### **Best Practices:**
- ✅ Validate media URLs before sending
- ✅ Use HTTPS for all media URLs
- ✅ Store media in secure, authenticated storage
- ✅ Scan uploaded files for malware
- ✅ Set appropriate file size limits
- ✅ Implement rate limiting

---

## ✅ Summary

**MMS Support Includes:**
- ✅ Receive images/videos/files from customers
- ✅ Send images/videos/files to customers
- ✅ Support for multiple media files per message
- ✅ Automatic media URL extraction from Twilio
- ✅ Full integration with existing SMS system
- ✅ Works with document ID lookup
- ✅ No breaking changes to existing SMS functionality

**New Message Field:**
- `mediaUrl?: string | string[]` - Single URL or array of URLs

**Both Functions Updated:**
- ✅ `receiveSms` - Captures incoming media
- ✅ `sendSmsOnMessageCreate` - Sends outgoing media

---

**Your SMS system now supports full MMS (multimedia messaging)!** 📸

Date: December 5, 2025  
Feature: MMS Support  
Status: ✅ DEPLOYED

