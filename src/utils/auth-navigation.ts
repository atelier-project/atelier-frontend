const homeRoute = '/'

function safeReturnTo(route: string | null) {
  if (!route || route.startsWith('//') || route.includes('#')) return homeRoute
  if (['/login', '/signup', '/reset-password'].some((page) => route === page || route.startsWith(`${page}?`))) return homeRoute
  if (route.startsWith('/') || /^[a-z-]+$/.test(route)) return route
  return homeRoute
}

export function authReturnTo(query: string) {
  return safeReturnTo(new URLSearchParams(query).get('returnTo'))
}

export function authHref(page: 'login' | 'signup' | 'reset-password', returnTo = location.hash.slice(1)) {
  return `#/${page}?returnTo=${encodeURIComponent(safeReturnTo(returnTo))}`
}
