import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { runCashCountReminderCheck } from '@/lib/cash-count-reminder-scheduler'

// POST - Manually trigger cash count reminder check
export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions)

    if (!session || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const result = await runCashCountReminderCheck()

    return NextResponse.json({ 
      success: true, 
      message: 'Cash count reminder check completed',
      result 
    })
  } catch (error) {
    console.error('Error running cash count reminder check:', error)
    return NextResponse.json(
      { error: 'Failed to run cash count reminder check', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    )
  }
}
