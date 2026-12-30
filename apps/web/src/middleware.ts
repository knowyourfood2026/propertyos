import { NextRequest, NextResponse } from 'next/server';

const ROOT_DOMAIN = process.env.NEXT_PUBLIC_SAAS_ROOT_DOMAIN || 'localhost:3000';

export function middleware(request: NextRequest) {
  const host = request.headers.get('host') || ROOT_DOMAIN;
  const hostWithoutPort = host.split(':')[0];
  const rootWithoutPort = ROOT_DOMAIN.split(':')[0];

  const requestHeaders = new Headers(request.headers);

  if (host === ROOT_DOMAIN || hostWithoutPort === rootWithoutPort || hostWithoutPort === `www.${rootWithoutPort}`) {
    requestHeaders.set('x-tenant-mode', 'SAAS_PUBLIC');
    requestHeaders.delete('x-tenant-slug');
    requestHeaders.delete('x-tenant-domain');
  } else if (hostWithoutPort.endsWith(`.${rootWithoutPort}`)) {
    const slug = hostWithoutPort.replace(`.${rootWithoutPort}`, '');
    requestHeaders.set('x-tenant-mode', 'ORG_TENANT');
    requestHeaders.set('x-tenant-slug', slug);
  } else {
    requestHeaders.set('x-tenant-mode', 'ORG_TENANT');
    requestHeaders.set('x-tenant-domain', hostWithoutPort);
  }

  return NextResponse.next({
    request: { headers: requestHeaders },
  });
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
