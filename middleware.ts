import { getToken } from "next-auth/jwt"
import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"

export async function middleware(req: NextRequest) {
  const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET })
  const isAuth = !!token
  const isAuthPage = req.nextUrl.pathname.startsWith('/auth') ||
                     req.nextUrl.pathname.startsWith('/forgotpassword')
  const isMemberLoginPage = req.nextUrl.pathname === '/auth/member-login'
  const isDashboardPage = req.nextUrl.pathname.startsWith('/dashboard')
  const isHomePage = req.nextUrl.pathname === '/'
  const isAdminPage = req.nextUrl.pathname.startsWith('/dashboard/admin')
  const isFrontDeskPage = req.nextUrl.pathname.startsWith('/dashboard/front-desk-role')
  const isEmployeePage = req.nextUrl.pathname.startsWith('/dashboard/employee')
  const isMemberPortal = req.nextUrl.pathname.startsWith('/member-portal')

  // Member portal requires MEMBER role authentication
  if (isMemberPortal) {
    if (!isAuth) {
      // Redirect to member login if not authenticated
      return NextResponse.redirect(new URL('/auth/member-login', req.url))
    }
    // If authenticated but not a MEMBER, redirect to appropriate dashboard
    const userRole = token?.role as string
    if (userRole !== 'MEMBER') {
      if (userRole === 'ADMIN') {
        return NextResponse.redirect(new URL('/dashboard/admin', req.url))
      }
      return NextResponse.redirect(new URL('/dashboard/front-desk-role', req.url))
    }
  }

  // Redirect authenticated users away from auth pages
  // Member login page redirects to member portal, other auth pages to dashboard
  if (isAuth && isAuthPage) {
    if (isMemberLoginPage) {
      return NextResponse.redirect(new URL('/member-portal', req.url))
    }
    return NextResponse.redirect(new URL('/dashboard', req.url))
  }

  // Redirect unauthenticated users from ALL dashboard pages to login
  if (!isAuth && isDashboardPage) {
    return NextResponse.redirect(new URL('/auth/login', req.url))
  }

  // Role-based access control
  if (isAuth && isDashboardPage) {
    const userRole = token?.role as string

    // Prevent non-admin users from accessing admin pages
    if (isAdminPage && userRole !== 'ADMIN') {
      return NextResponse.redirect(new URL('/dashboard/front-desk-role', req.url))
    }

    // Prevent admin users from accessing front-desk or employee pages
    // Exception: allow admins to view front-desk page with view=front-desk parameter
    if (isFrontDeskPage && userRole === 'ADMIN') {
      const viewParam = req.nextUrl.searchParams.get('view')
      if (viewParam !== 'front-desk') {
        return NextResponse.redirect(new URL('/dashboard/admin', req.url))
      }
    }

    // Prevent admin users from accessing employee pages
    if (isEmployeePage && userRole === 'ADMIN') {
      return NextResponse.redirect(new URL('/dashboard/admin', req.url))
    }

    // Prevent non-employee users from accessing employee pages
    if (isEmployeePage && userRole !== 'FRONT_DESK') {
      // Redirect admins to admin dashboard, others to front-desk
      if (userRole === 'ADMIN') {
        return NextResponse.redirect(new URL('/dashboard/admin', req.url))
      }
      return NextResponse.redirect(new URL('/dashboard/front-desk-role', req.url))
    }

    // BISTRO role - redirect to admin dashboard with bistro view
    if (userRole === 'BISTRO') {
      // Allow bistro users to access admin pages
      if (!isAdminPage) {
        return NextResponse.redirect(new URL('/dashboard/admin?view=bistro', req.url))
      }
    }
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (all API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder
     */
    '/((?!api|_next/static|_next/image|favicon.ico|public).*)',
  ],
}
