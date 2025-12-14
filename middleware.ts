import { withAuth } from "next-auth/middleware"
import { NextResponse } from "next/server"

export default withAuth(
  function middleware(req) {
    const token = req.nextauth.token
    const isAuth = !!token
    const isAuthPage = req.nextUrl.pathname.startsWith('/auth')

    if (isAuthPage) {
      if (isAuth) {
        // Redirect authenticated users away from auth pages
        const role = token.role as string
        if (role === 'admin') {
          return NextResponse.redirect(new URL('/admin', req.url))
        } else if (role === 'agent') {
          return NextResponse.redirect(new URL('/agent', req.url))
        } else {
          return NextResponse.redirect(new URL('/', req.url))
        }
      }
      return null
    }

    // Protect admin routes
    if (req.nextUrl.pathname.startsWith('/admin')) {
      if (!isAuth || token.role !== 'admin') {
        return NextResponse.redirect(new URL('/auth/signin', req.url))
      }
    }

    // Protect agent routes
    if (req.nextUrl.pathname.startsWith('/agent')) {
      if (!isAuth || token.role !== 'agent') {
        return NextResponse.redirect(new URL('/auth/signin', req.url))
      }
    }
  },
  {
    callbacks: {
      authorized: ({ token, req }) => {
        // This runs before the middleware function above
        // If token exists, user is considered authorized for auth pages
        // For protected routes, the middleware function above will handle it
        return true
      },
    },
  }
)

export const config = {
  matcher: [
    '/admin/:path*',
    '/agent/:path*',
    '/auth/:path*',
  ],
}
