import cron from 'node-cron';
import type { ScheduledTask } from 'node-cron';
import { prisma } from './prisma';

// Store the scheduled task
let scheduledTask: ScheduledTask | null = null;

// Function to revoke expired invites
export async function revokeExpiredInvites() {
  try {
    console.log('Checking for expired employee invites...');

    const now = new Date();

    // Find all PENDING invites that have expired
    const expiredInvites = await prisma.employeeInvite.findMany({
      where: {
        status: 'PENDING',
        expiresAt: {
          lt: now
        }
      }
    });

    if (expiredInvites.length === 0) {
      console.log('No expired invites found.');
      return { revoked: 0 };
    }

    // Revoke all expired invites
    const revokedInvites = await prisma.employeeInvite.updateMany({
      where: {
        id: {
          in: expiredInvites.map(invite => invite.id)
        },
        status: 'PENDING'
      },
      data: {
        status: 'EXPIRED'
      }
    });

    console.log(`Revoked ${revokedInvites.count} expired invites.`);

    return { revoked: revokedInvites.count };
  } catch (error) {
    console.error('Error revoking expired invites:', error);
    throw error;
  }
}

// Function to start the scheduler
export function startInviteExpiryScheduler() {
  if (scheduledTask) {
    console.log('Invite expiry scheduler is already running.');
    return;
  }

  // Run every day at midnight (00:00)
  scheduledTask = cron.schedule('0 0 * * *', async () => {
    console.log('Running scheduled invite expiry check...');
    await revokeExpiredInvites();
  });

  console.log('Invite expiry scheduler started. Runs daily at midnight.');
}

// Function to stop the scheduler
export function stopInviteExpiryScheduler() {
  if (scheduledTask) {
    scheduledTask.stop();
    scheduledTask = null;
    console.log('Invite expiry scheduler stopped.');
  }
}

// Function to run immediately (for testing or manual trigger)
export async function runInviteExpiryCheck() {
  return await revokeExpiredInvites();
}
