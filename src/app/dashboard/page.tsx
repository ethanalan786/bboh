import { redirect } from 'next/navigation'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

export default async function DashboardPage() {
  const session = await getServerSession(authOptions)

  if (!session) {
    redirect('/auth/login')
  }

  const role = session.user?.role

  if (role === 'ADMIN') {
    redirect('/dashboard/admin')
  } else if (role === 'FRONT_DESK') {
    redirect('/dashboard/front-desk-role')
  } else {
    redirect('/dashboard/front-desk-role')
  }
}