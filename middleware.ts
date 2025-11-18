import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;
  
  // Handle /?page=n redirects
  if (pathname === '/' && searchParams.has('page')) {
    const pageParam = searchParams.get('page');
    const page = parseInt(pageParam || '1', 10);
    
    // Build new URL without page param
    const newSearchParams = new URLSearchParams();
    searchParams.forEach((value, key) => {
      if (key !== 'page') {
        newSearchParams.set(key, value);
      }
    });
    
    // If page <= 1, redirect to / without page param
    if (page <= 1) {
      const queryString = newSearchParams.toString();
      const newUrl = queryString ? `/?${queryString}` : '/';
      return NextResponse.redirect(new URL(newUrl, request.url), 308);
    }
    
    // If page > 1, redirect to /page/n with other params preserved
    const queryString = newSearchParams.toString();
    const newUrl = queryString 
      ? `/page/${page}?${queryString}` 
      : `/page/${page}`;
    return NextResponse.redirect(new URL(newUrl, request.url), 308);
  }
  
  // Handle /companies?page=n redirects
  if (pathname === '/companies' && searchParams.has('page')) {
    const pageParam = searchParams.get('page');
    const page = parseInt(pageParam || '1', 10);
    
    // Build new URL without page param
    const newSearchParams = new URLSearchParams();
    searchParams.forEach((value, key) => {
      if (key !== 'page') {
        newSearchParams.set(key, value);
      }
    });
    
    // If page <= 1, redirect to /companies without page param
    if (page <= 1) {
      const queryString = newSearchParams.toString();
      const newUrl = queryString ? `/companies?${queryString}` : '/companies';
      return NextResponse.redirect(new URL(newUrl, request.url), 308);
    }
    
    // If page > 1, redirect to /companies/page/n with other params preserved
    const queryString = newSearchParams.toString();
    const newUrl = queryString 
      ? `/companies/page/${page}?${queryString}` 
      : `/companies/page/${page}`;
    return NextResponse.redirect(new URL(newUrl, request.url), 308);
  }
  
  // Handle /remote-jobs/[slug]?page=n redirects
  if (pathname.startsWith('/remote-jobs/') && searchParams.has('page')) {
    // Extract slug from pathname (e.g., /remote-jobs/javascript -> javascript)
    const slugMatch = pathname.match(/^\/remote-jobs\/([^\/]+)$/);
    if (slugMatch) {
      const slug = slugMatch[1];
      const pageParam = searchParams.get('page');
      const page = parseInt(pageParam || '1', 10);
      
      // Build new URL without page param
      const newSearchParams = new URLSearchParams();
      searchParams.forEach((value, key) => {
        if (key !== 'page') {
          newSearchParams.set(key, value);
        }
      });
      
      // If page <= 1, redirect to /remote-jobs/[slug] without page param
      if (page <= 1) {
        const queryString = newSearchParams.toString();
        const newUrl = queryString 
          ? `/remote-jobs/${slug}?${queryString}` 
          : `/remote-jobs/${slug}`;
        return NextResponse.redirect(new URL(newUrl, request.url), 308);
      }
      
      // If page > 1, redirect to /remote-jobs/[slug]/page/n with other params preserved
      const queryString = newSearchParams.toString();
      const newUrl = queryString 
        ? `/remote-jobs/${slug}/page/${page}?${queryString}` 
        : `/remote-jobs/${slug}/page/${page}`;
      return NextResponse.redirect(new URL(newUrl, request.url), 308);
    }
  }
  
  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    '/((?!api|_next/static|_next/image|favicon.ico).*)',
  ],
};

