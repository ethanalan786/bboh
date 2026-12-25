# Cash Count Email Notifications

This document describes the email notification system for daily cash count submissions.

## Overview

The system now sends two types of email notifications:

1. **Daily Cash Count Report** - Sent to the admin (Whitney) when a front desk user submits their cash count
2. **Missing Cash Count Reminder** - Sent to the admin if a front desk user forgets to submit their cash count by 8:00 PM

## Configuration

### Environment Variables

Ensure the following environment variables are set in your `.env` file:

```env
# Admin email to receive notifications
ADMIN_EMAIL=whitney@burnbox.com

# SMTP configuration (already configured)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
SMTP_FROM=noreply@burnbox.com
```

## How It Works

### 1. Daily Cash Count Report Email

When a front desk user submits their cash count (via the cash count page), an email is automatically sent to the admin with:

- Staff member's name
- Date of the cash count
- Total amount counted
- Status (counted or not counted)

**When:** Immediately after the cash count is saved

**To:** ADMIN_EMAIL (configured in .env)

### 2. Missing Cash Count Reminder Email

If no cash count has been submitted by 8:00 PM, the system checks all active FRONT_DESK users and sends a reminder email to the admin for each user who hasn't submitted.

**When:** Daily at 8:00 PM (20:00)

**To:** ADMIN_EMAIL (configured in .env)

**Includes:**
- Staff member's name
- Staff member's email
- Date of missing cash count

## Scheduler

The cash count reminder scheduler runs automatically when the server starts. It's initialized in `src/lib/server-init.ts` alongside other schedulers.

### Manual Trigger

Admins can manually trigger the reminder check via API:

```bash
POST /api/cash-count/reminder
```

This requires admin authentication.

## Files Modified/Created

### Modified Files

1. **src/lib/email.ts**
   - Added `sendCashCountSubmittedEmail()` function
   - Added `sendCashCountReminderEmail()` function

2. **src/app/api/cash-count/route.ts**
   - Added email notification trigger on cash count submission

3. **src/lib/server-init.ts**
   - Added cash count reminder scheduler initialization

### New Files

1. **src/lib/cash-count-reminder-scheduler.ts**
   - Scheduler logic for checking missing cash counts
   - Functions: `checkMissingCashCounts()`, `startCashCountReminderScheduler()`, `stopCashCountReminderScheduler()`, `runCashCountReminderCheck()`

2. **src/app/api/cash-count/reminder/route.ts**
   - API endpoint for manual trigger of reminder check

## Email Templates

Both email templates follow the Burn Box brand design with:
- Black/green brand stripe
- Burn Box logo
- Clean, professional layout
- Mobile-responsive design

## Testing

To test the email notifications:

1. **Test submission email:**
   - Log in as a FRONT_DESK user
   - Submit a cash count
   - Check the admin email for the notification

2. **Test reminder email:**
   - Ensure no cash count is submitted for the current day
   - Call the manual trigger API: `POST /api/cash-count/reminder`
   - Check the admin email for the reminder

## Customization

### Change Reminder Time

Edit `src/lib/cash-count-reminder-scheduler.ts`:

```typescript
// Change from '0 20 * * *' (8:00 PM) to desired time
// Cron format: minute hour day month day-of-week
scheduledTask = cron.schedule('0 21 * * *', async () => { // 9:00 PM
```

### Add More Recipients

To send to multiple admins, modify the email sending logic:

```typescript
const adminEmails = process.env.ADMIN_EMAILS?.split(',') || [process.env.ADMIN_EMAIL]
for (const email of adminEmails) {
  await sendCashCountSubmittedEmail(email, ...)
}
```

## Troubleshooting

### Emails not sending

1. Check SMTP credentials in `.env`
2. Verify `ADMIN_EMAIL` is set correctly
3. Check server logs for email errors
4. Ensure `nodemailer` is installed (should be in package.json)

### Scheduler not running

1. Check that `initializeServerServices()` is called on server startup
2. Look for "Cash count reminder scheduler initialized" in server logs
3. Verify `node-cron` is installed

### Reminder sent even when cash count submitted

1. Verify the date comparison logic in `checkMissingCashCounts()`
2. Check timezone settings on the server
3. Ensure cash count is being saved with the correct date
