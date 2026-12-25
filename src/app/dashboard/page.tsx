import { redirect } from 'next/navigation'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { headers } from 'next/headers'

export default async function DashboardPage() {
  const session = await getServerSession(authOptions)

  if (!session) {
    redirect('/auth/login')
  }

  const role = session.user?.role

  // Check if user has a member profile (staff can also be members)
  const member = await prisma.member.findFirst({
    where: {
      OR: [
        { userId: session.user.id },
        { email: session.user.email }
      ]
    }
  })

  // Check if user came from member login (by checking the referrer header)
  const headersList = await headers()
  const referrer = headersList.get('referer') || ''

  // If user has a member profile and came from member login, redirect to member portal
  if (member && referrer.includes('/auth/member-login')) {
    redirect('/member-portal')
  }

  if (role === 'ADMIN') {
    redirect('/dashboard/admin')
  } else if (role === 'FRONT_DESK') {
    redirect('/dashboard/front-desk-role')
  } else if (role === 'INVENTORY') {
    redirect('/dashboard/front-desk-role')
  } else {
    redirect('/member-portal')
  }
}