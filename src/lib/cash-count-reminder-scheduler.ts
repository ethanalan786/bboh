import cron from 'node-cron';
import type { ScheduledTask } from 'node-cron';
import { prisma } from './prisma';
import { sendCashCountReminderEmail } from './email';

// Store the scheduled task
let scheduledTask: ScheduledTask | null = null;

// Function to check for missing cash counts
export async function checkMissingCashCounts() {
  try {
    console.log('Checking for missing cash counts...');

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Get all FRONT_DESK users
    const frontDeskUsers = await prisma.user.findMany({
      where: {
        role: 'FRONT_DESK',
        isActive: true
      },
      select: {
        id: true,
        name: true,
        email: true
      }
    });

    if (frontDeskUsers.length === 0) {
      console.log('No active front desk users found.');
      return { reminders: 0 };
    }

    // Check if cash count exists for today
    const existingCashCount = await prisma.cashCount.findFirst({
      where: {
        date: {
          gte: today,
          lte: new Date(today.getTime() + 24 * 60 * 60 * 1000 - 1)
        }
      }
    });

    // If cash count exists, no reminder needed
    if (existingCashCount) {
      console.log('Cash count already submitted for today.');
      return { reminders: 0 };
    }

    // Send reminder email to admin for each front desk user who hasn't submitted
    const adminEmail = process.env.ADMIN_EMAIL;
    if (!adminEmail) {
      console.log('ADMIN_EMAIL not configured, skipping reminder emails.');
      return { reminders: 0 };
    }

    let remindersSent = 0;
    for (const user of frontDeskUsers) {
      try {
        await sendCashCountReminderEmail(
          adminEmail,
          user.name || 'Front Desk Staff',
          user.email,
          today.toISOString().split('T')[0]
        );
        remindersSent++;
        console.log(`Sent cash count reminder for user: ${user.name}`);
      } catch (error) {
        console.error(`Error sending reminder for user ${user.name}:`, error);
      }
    }

    console.log(`Sent ${remindersSent} cash count reminder emails.`);
    return { reminders: remindersSent };
  } catch (error) {
    console.error('Error checking missing cash counts:', error);
    throw error;
  }
}

// Function to start the scheduler
export function startCashCountReminderScheduler() {
  if (scheduledTask) {
    console.log('Cash count reminder scheduler is already running.');
    return;
  }

  // Run every day at 8:00 PM (20:00) to check if cash count was submitted
  scheduledTask = cron.schedule('0 20 * * *', async () => {
    console.log('Running scheduled cash count reminder check...');
    await checkMissingCashCounts();
  });

  console.log('Cash count reminder scheduler started. Runs daily at 8:00 PM.');
}

// Function to stop the scheduler
export function stopCashCountReminderScheduler() {
  if (scheduledTask) {
    scheduledTask.stop();
    scheduledTask = null;
    console.log('Cash count reminder scheduler stopped.');
  }
}

// Function to run immediately (for testing or manual trigger)
export async function runCashCountReminderCheck() {
  return await checkMissingCashCounts();
}
