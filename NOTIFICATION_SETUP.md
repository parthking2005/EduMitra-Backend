# Notification System Setup

## Overview

The notification system supports WhatsApp messaging via Twilio. When Twilio credentials are not configured, the system runs in "stub mode" where messages are logged to the console instead of being sent.

## Features

- ✅ WhatsApp notifications for homework/announcements
- ✅ WhatsApp notifications for attendance (absent students)
- ✅ WhatsApp notifications for fee creation/updates
- ✅ Scheduled fee reminders (cron job)
- ✅ Fee summary notifications
- ✅ Bulk messaging support

## Setup Instructions

### 1. Stub Mode (Default - No Setup Required)

By default, the system runs in stub mode. All WhatsApp messages will be logged to the console. This is perfect for development and testing.

### 2. Enable Real WhatsApp Messages (Twilio)

To enable real WhatsApp messages:

#### Step 1: Get Twilio Account

1. Sign up for a Twilio account at https://www.twilio.com
2. Get your Account SID and Auth Token from the Twilio Console
3. Set up a WhatsApp Sandbox or get a WhatsApp Business API number

#### Step 2: Configure Environment Variables

Add the following to your `.env` file:

```env
# Twilio Configuration
TWILIO_ACCOUNT_SID=your_account_sid_here
TWILIO_AUTH_TOKEN=your_auth_token_here
TWILIO_WHATSAPP_FROM=whatsapp:+14155238886
```

**Note:** 
- `TWILIO_WHATSAPP_FROM` should be in the format `whatsapp:+1234567890`
- For testing, you can use Twilio's WhatsApp Sandbox number
- For production, you need a WhatsApp Business API number

#### Step 3: Install Twilio Package

The Twilio package is already included in `package.json`. If you need to reinstall:

```bash
npm install twilio
```

#### Step 4: Restart Server

Restart your server for the changes to take effect:

```bash
npm run dev
```

### 3. WhatsApp Sandbox Setup (Testing)

For testing purposes, you can use Twilio's WhatsApp Sandbox:

1. Go to Twilio Console → Messaging → Try it out → Send a WhatsApp message
2. Follow the instructions to join the sandbox
3. Use the sandbox number as `TWILIO_WHATSAPP_FROM`
4. Users need to send a join code to the sandbox number first

### 4. Production Setup

For production, you need:

1. **WhatsApp Business API Account** - Apply through Twilio
2. **Verified Business Profile** - Complete Twilio's verification process
3. **Approved Phone Number** - Get a number approved for WhatsApp messaging

## Cron Job Configuration

The system includes a scheduled job for fee reminders.

### Environment Variables

```env
# Enable/disable cron jobs
ENABLE_CRON=true

# Cron schedule (default: every hour)
NOTIFICATION_CRON=0 * * * *

# Days before due date to send reminder
REMINDER_DAYS_BEFORE=3
```

### Cron Schedule Format

The `NOTIFICATION_CRON` uses standard cron syntax:
- `0 * * * *` - Every hour at minute 0
- `0 9 * * *` - Every day at 9 AM
- `0 9 * * 1` - Every Monday at 9 AM
- `*/30 * * * *` - Every 30 minutes

### Manual Trigger

You can manually trigger fee reminders via API:

```bash
POST /api/notifications/trigger
Authorization: Bearer <admin_token>
```

## Notification Types

### 1. Homework/Announcement Notifications

**When:** Teacher creates homework/announcement with `sendNow: true` (default)

**Recipients:** All parents of students in the batch

**Message Format:**
```
📚 Homework/Notice

Dear [Parent Name],

New homework/notice has been assigned for [Student Name]:

Title: [Title]
Description: [Description]

Please ensure your child completes it on time.

Thank you,
EduMitra
```

### 2. Attendance Notifications

**When:** Teacher marks a student as absent

**Recipients:** Parent of the absent student

**Message Format:**
```
📋 Attendance Alert

Dear [Parent Name],

Your child [Student Name] was marked absent on [Date].

If this is incorrect, please contact the school.

Thank you,
EduMitra
```

### 3. Fee Notifications

**When:** Admin creates or updates a fee

**Recipients:** Parent of the student

**Message Format:**
```
💰 Fee Notification

Dear [Parent Name],

A new fee has been added for [Student Name]:

Amount: ₹[Amount]
Due Date: [Date]
Semester: [Semester]
Status: [Pending/Overdue]

Please make the payment before the due date.

Thank you,
EduMitra
```

### 4. Fee Reminders (Scheduled)

**When:** Automatically via cron job (default: every hour)

**Recipients:** Parents of students with pending/overdue fees

**Message Format:**
```
🔔 Fee Reminder - Due Soon/Overdue

Dear [Parent Name],

This is a reminder that the fee for [Student Name] is due in [X] day(s).

Amount: ₹[Amount]
Due Date: [Date]
Semester: [Semester]

Please ensure payment is made before the due date.

Thank you,
EduMitra
```

### 5. Fee Summary

**When:** Manually triggered via API

**Recipients:** Parent of the student

**Message Format:**
```
📊 Fee Summary for [Student Name]

Standard: [Standard]

💰 Total Fees: ₹[Amount]
✅ Paid: ₹[Amount]
⏳ Pending: ₹[Amount]
⚠️ Overdue: ₹[Amount]

📚 Semester-wise Breakdown:

[Semester]:
  Paid: ₹[Amount]
  Pending: ₹[Amount]
  Overdue: ₹[Amount]

⏰ Pending Fees:
  • ₹[Amount] - Due: [Date] (OVERDUE)
  ...

Thank you,
EduMitra
```

## API Endpoints

### Manual Fee Reminder Trigger
```
POST /api/notifications/trigger
Authorization: Bearer <admin_token>
```

### Send Fee Summary
```
POST /api/notifications/fee-summary/:studentId
Authorization: Bearer <admin/teacher_token>
```

## Troubleshooting

### Messages Not Sending

1. **Check Twilio Credentials:**
   - Verify `TWILIO_ACCOUNT_SID` and `TWILIO_AUTH_TOKEN` are correct
   - Check Twilio Console for account status

2. **Check Phone Number Format:**
   - Ensure phone numbers include country code (e.g., `+1234567890`)
   - Verify `TWILIO_WHATSAPP_FROM` format is correct

3. **Check Console Logs:**
   - In stub mode, messages are logged to console
   - Check for error messages

4. **Verify Twilio Account:**
   - Ensure account is active and has credits
   - Check for any restrictions on your account

### Cron Job Not Running

1. **Check Environment Variable:**
   ```env
   ENABLE_CRON=true
   ```

2. **Check Cron Schedule:**
   - Verify `NOTIFICATION_CRON` format is correct
   - Test with manual trigger endpoint

3. **Check Server Logs:**
   - Look for "Starting cron jobs..." message
   - Check for any cron-related errors

## Testing

### Test in Stub Mode

1. Create homework/announcement
2. Mark attendance (absent)
3. Create fee
4. Check console logs for messages

### Test with Twilio

1. Configure Twilio credentials
2. Use WhatsApp Sandbox for testing
3. Send test messages
4. Verify messages are received

## Rate Limiting

The system includes built-in rate limiting:
- 100ms delay between individual messages
- 200ms delay in bulk operations
- Prevents Twilio rate limit errors

## Cost Considerations

- **Twilio WhatsApp Pricing:** Check Twilio's current pricing
- **Sandbox:** Free for testing (limited)
- **Production:** Pay-per-message pricing
- **Optimization:** Bulk messages are sent with delays to avoid rate limits

## Support

For issues or questions:
1. Check Twilio documentation: https://www.twilio.com/docs/whatsapp
2. Review server logs for error messages
3. Test in stub mode first to verify functionality

