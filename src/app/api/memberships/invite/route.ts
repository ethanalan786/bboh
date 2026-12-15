import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { sendMembershipInviteEmail, sendMembershipNotificationEmail } from '@/lib/email'
import crypto from 'crypto'

// POST /api/memberships/invite - Send a membership invite
export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session || !['ADMIN', 'FRONT_DESK'].includes(session.user.role as string)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await req.json()
    const { email, membershipId, name } = body

    if (!email || !membershipId) {
      return NextResponse.json({ error: 'Email and membership ID are required' }, { status: 400 })
    }

    // Check if membership exists
    const membership = await prisma.membership.findUnique({
      where: { id: membershipId }
    })

    if (!membership) {
      return NextResponse.json({ error: 'Membership not found' }, { status: 404 })
    }

    // Check if invite already exists for this email
    const existingInvite = await prisma.membershipInvite.findUnique({
      where: { email }
    })

    if (existingInvite) {
      // Update existing invite if expired
      if (existingInvite.status === 'EXPIRED' || existingInvite.expiresAt < new Date()) {
        await prisma.membershipInvite.update({
          where: { id: existingInvite.id },
          data: {
            status: 'REVOKED'
          }
        })
      } else {
        return NextResponse.json({ error: 'An active invite already exists for this email' }, { status: 400 })
      }
    }

    // Generate unique token
    const token = crypto.randomBytes(32).toString('hex')
    const expiresAt = new Date()
    expiresAt.setDate(expiresAt.getDate() + 5) // 5 days expiry

    // Create invite
    const invite = await prisma.membershipInvite.create({
      data: {
        email,
        token,
        membershipId,
        invitedBy: session.user.id,
        name,
        status: 'PENDING',
        expiresAt
      }
    })

    // Send email
    const inviteLink = `${process.env.NEXT_PUBLIC_APP_URL}/member-setup?token=${token}`
    const membershipTypeLabel = getMembershipTypeLabel(membership.membershipType)
    const priceLabel = `$${membership.finalPrice}`

    await sendMembershipInviteEmail(
      email,
      inviteLink,
      membershipTypeLabel,
      priceLabel,
      session.user.name || undefined
    )

    // Send notification to admins if enabled
    const settings = await prisma.settings.findFirst()
    if (settings?.membershipNotificationsEnabled) {
      const membershipTypeLabel = getMembershipTypeLabel(membership.membershipType)
      
      // Get admin/inventory users
      const adminUsers = await prisma.user.findMany({
        where: {
          role: { in: ['ADMIN', 'INVENTORY'] },
          isActive: true
        },
        select: {
          email: true
        }
      })

      // Parse additional email recipients from settings
      let additionalEmails: string[] = []
      if (settings.membershipEmailRecipients) {
        try {
          additionalEmails = JSON.parse(settings.membershipEmailRecipients)
        } catch (e) {
          console.error('Error parsing membership email recipients:', e)
        }
      }

      // Combine admin emails with additional recipients
      const allRecipients = [
        ...adminUsers.map(u => u.email),
        ...additionalEmails
      ].filter(email => email) // Remove empty strings

      // Send email to each recipient
      for (const recipientEmail of allRecipients) {
        try {
          await sendMembershipNotificationEmail(
            recipientEmail,
            email,
            name || 'Pending setup',
            membershipTypeLabel,
            session.user.name || undefined
          )
        } catch (error) {
          console.error(`Error sending notification to ${recipientEmail}:`, error)
        }
      }
    }

    return NextResponse.json({ success: true, invite })
  } catch (error) {
    console.error('Error sending membership invite:', error)
    return NextResponse.json({ error: 'Failed to send membership invite' }, { status: 500 })
  }
}

function getMembershipTypeLabel(type: string): string {
  const labels: Record<string, string> = {
    'DAY_PASS': 'Day Pass',
    'WEEK_PASS': 'Week Pass',
    'TWO_WEEKS_PASS': '2 Weeks Pass',
    'ONE_MONTH': 'One Month',
    'THREE_MONTHS': 'Three Months',
    'ELECTRO': 'Electro Membership',
    'VIP': 'VIP Membership'
  }
  return labels[type] || type
}
