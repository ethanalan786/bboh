import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

// GET /api/settings/membership-notifications - Get membership notification settings
export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const settings = await prisma.settings.findFirst()

    return NextResponse.json({
      membershipNotificationsEnabled: settings?.membershipNotificationsEnabled ?? true,
      membershipEmailRecipients: settings?.membershipEmailRecipients,
      membershipToastEnabled: settings?.membershipToastEnabled ?? true
    })
  } catch (error) {
    console.error('Error fetching membership notification settings:', error)
    return NextResponse.json({ error: 'Failed to fetch settings' }, { status: 500 })
  }
}

// PUT /api/settings/membership-notifications - Update membership notification settings
export async function PUT(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await req.json()
    const { membershipNotificationsEnabled, membershipEmailRecipients, membershipToastEnabled } = body

    const settings = await prisma.settings.findFirst()

    if (settings) {
      const updated = await prisma.settings.update({
        where: { id: settings.id },
        data: {
          ...(membershipNotificationsEnabled !== undefined && { membershipNotificationsEnabled }),
          ...(membershipEmailRecipients !== undefined && { membershipEmailRecipients: JSON.stringify(membershipEmailRecipients) }),
          ...(membershipToastEnabled !== undefined && { membershipToastEnabled })
        }
      })
      return NextResponse.json(updated)
    } else {
      const created = await prisma.settings.create({
        data: {
          membershipNotificationsEnabled: membershipNotificationsEnabled ?? true,
          membershipEmailRecipients: membershipEmailRecipients ? JSON.stringify(membershipEmailRecipients) : undefined,
          membershipToastEnabled: membershipToastEnabled ?? true
        }
      })
      return NextResponse.json(created)
    }
  } catch (error) {
    console.error('Error updating membership notification settings:', error)
    return NextResponse.json({ error: 'Failed to update settings' }, { status: 500 })
  }
}
