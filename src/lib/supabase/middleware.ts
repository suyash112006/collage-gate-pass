import { NextResponse, type NextRequest } from 'next/server'
import { NEON_AUTH_COOKIE, verifySessionToken } from '@/lib/neon/auth'
import { dbQuery } from '@/lib/neon/pool'
import { ensureNeonSchemaAndSeed } from '@/lib/neon/schema-and-seed'

export async function updateSession(request: NextRequest) {
  const response = NextResponse.next({ request })
  const pathname = request.nextUrl.pathname

  const isAuthRoute =
    pathname === '/student/login' ||
    pathname === '/student/signup' ||
    pathname === '/student/forgot-password' ||
    pathname === '/tg/login' ||
    pathname === '/tg/signup' ||
    pathname === '/tg/forgot-password' ||
    pathname === '/hod/login' ||
    pathname === '/hod/signup' ||
    pathname === '/guard/login' ||
    pathname === '/guard/signup'

  const isStudentRoute = (pathname === '/student' || pathname.startsWith('/student/')) && !isAuthRoute
  const isTgRoute = (pathname === '/tg' || pathname.startsWith('/tg/')) && !isAuthRoute
  const isHodRoute = (pathname === '/hod' || pathname.startsWith('/hod/')) && !isAuthRoute
  const isGuardRoute = (pathname === '/guard' || pathname.startsWith('/guard/')) && !isAuthRoute

  if (!isStudentRoute && !isTgRoute && !isHodRoute && !isGuardRoute && !isAuthRoute) {
    return response
  }

  const token = request.cookies.get(NEON_AUTH_COOKIE)?.value
  const session = verifySessionToken(token)

  if (isStudentRoute || isTgRoute || isHodRoute || isGuardRoute) {
    if (!session) {
      if (pathname === '/student/blocked') {
        return response
      }
      const url = request.nextUrl.clone()
      url.pathname = isStudentRoute
        ? '/student/login'
        : isTgRoute
        ? '/tg/login'
        : isHodRoute
        ? '/hod/login'
        : '/guard/login'
      return NextResponse.redirect(url)
    }

    if (isStudentRoute) {
      if (session.role !== 'student') {
        const url = request.nextUrl.clone()
        url.pathname = '/unauthorized'
        return NextResponse.redirect(url)
      }

      await ensureNeonSchemaAndSeed()
      const stuRes = await dbQuery<{ status: string }>(
        'SELECT status FROM public.students WHERE user_id = $1 LIMIT 1',
        [session.uid]
      )
      const status = stuRes.rows[0]?.status || 'UNDER_REVIEW'
      const isStatusRoute =
        pathname === '/student/under-review' ||
        pathname === '/student/blocked' ||
        pathname === '/student/declined'

      if (status === 'UNDER_REVIEW' && pathname !== '/student/under-review') {
        const url = request.nextUrl.clone()
        url.pathname = '/student/under-review'
        return NextResponse.redirect(url)
      } else if (status === 'BLOCKED' && pathname !== '/student/blocked') {
        const url = request.nextUrl.clone()
        url.pathname = '/student/blocked'
        return NextResponse.redirect(url)
      } else if (status === 'DECLINED' && pathname !== '/student/declined') {
        const url = request.nextUrl.clone()
        url.pathname = '/student/declined'
        return NextResponse.redirect(url)
      } else if (status === 'APPROVED' && isStatusRoute) {
        const url = request.nextUrl.clone()
        url.pathname = '/student/dashboard'
        return NextResponse.redirect(url)
      }
    } else if (isTgRoute || isHodRoute || isGuardRoute) {
      const expected = isTgRoute ? 'tg' : isHodRoute ? 'hod' : 'guard'
      if (session.role !== expected) {
        const url = request.nextUrl.clone()
        url.pathname = '/unauthorized'
        return NextResponse.redirect(url)
      }
    }
  }

  if (isAuthRoute && session) {
    const isLoginRoute =
      pathname === '/student/login' ||
      pathname === '/tg/login' ||
      pathname === '/hod/login' ||
      pathname === '/guard/login'
    if (isLoginRoute) {
      return response
    }

    const url = request.nextUrl.clone()
    if (session.role === 'tg') {
      url.pathname = '/tg/dashboard'
    } else if (session.role === 'hod') {
      url.pathname = '/hod/dashboard'
    } else if (session.role === 'guard') {
      url.pathname = '/guard/dashboard'
    } else if (session.role === 'student') {
      await ensureNeonSchemaAndSeed()
      const stuRes = await dbQuery<{ status: string }>(
        'SELECT status FROM public.students WHERE user_id = $1 LIMIT 1',
        [session.uid]
      )
      const status = stuRes.rows[0]?.status || 'UNDER_REVIEW'
      if (status === 'UNDER_REVIEW') url.pathname = '/student/under-review'
      else if (status === 'BLOCKED') url.pathname = '/student/blocked'
      else if (status === 'DECLINED') url.pathname = '/student/declined'
      else url.pathname = '/student/dashboard'
    } else {
      return response
    }
    return NextResponse.redirect(url)
  }

  return response
}
