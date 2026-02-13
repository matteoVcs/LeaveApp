import { createServerClient } from '@supabase/ssr'
import { NextResponse } from 'next/server'

export async function middleware(request) {
  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => request.cookies.set(name, value))
          response = NextResponse.next({
            request: {
              headers: request.headers,
            },
          })
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  const {
    data: { user },
  } = await supabase.auth.getUser()

  const url = request.nextUrl.clone()

  // 1. Si l'utilisateur est connecté et va sur "/" ou "/login" -> Vers Dashboard
  if (user && (url.pathname === '/' || url.pathname === '/login')) {
    url.pathname = '/dashboard'
    return NextResponse.redirect(url)
  }

  // 2. Si l'utilisateur n'est pas connecté et tente d'accéder au dashboard (ou admin/manager)
  if (!user && (url.pathname.startsWith('/dashboard') || url.pathname.startsWith('/admin') || url.pathname.startsWith('/manager'))) {
    url.pathname = '/login'
    return NextResponse.redirect(url)
  }

  // 3. Gestion des droits (Roles)
  if (user) {
    // Si on est sur une route admin, on vérifie le rôle
    if (url.pathname.startsWith('/admin')) {
      const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .single()

      // Si pas admin ni RH -> unauthorized
      // Note: vérifier si 'hr' a accès à admin ou juste manager, j'assume admin/hr ici comme avant
      if (profile && !['hr', 'admin'].includes(profile.role)) {
        // Redirection vers dashboard ou page d'erreur
        url.pathname = '/dashboard'
        return NextResponse.redirect(url)
      }
    }
  }

  return response
}

export const config = {
  matcher: ['/', '/login', '/dashboard/:path*', '/admin/:path*', '/manager/:path*'],
}
