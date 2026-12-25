// This file is meant to be imported in a server-side context
// to initialize background services when the server starts

import { startWeeklyReportScheduler } from './weekly-report-scheduler'
import { startInviteExpiryScheduler } from './invite-expiry-scheduler'
import { startCashCountReminderScheduler } from './cash-count-reminder-scheduler'
import { prisma } from './prisma'

export async function initializeServerServices() {
  try {
    // Start the invite expiry scheduler (always runs)
    startInviteExpiryScheduler()
    console.log('Invite expiry scheduler initialized')

    // Start the cash count reminder scheduler (always runs)
    startCashCountReminderScheduler()
    console.log('Cash count reminder scheduler initialized')

    // Check if weekly reports are enabled in settings
    const settings = await (prisma as any).settings.findFirst()

    if (settings?.weeklyReportEnabled) {
      // Start the weekly report scheduler
      startWeeklyReportScheduler()
      console.log('Weekly report scheduler initialized')
    } else {
      console.log('Weekly reports are disabled in settings')
    }
  } catch (error) {
    console.error('Error initializing server services:', error)
  }
}