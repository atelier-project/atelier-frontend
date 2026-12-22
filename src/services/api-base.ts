export const apiBase = (import.meta.env.VITE_API_BASE_URL ??
  (import.meta.env.DEV && ['localhost', '127.0.0.1'].includes(location.hostname) ? 'http://' + location.hostname + ':8080' : '')).trim().replace(/\/+$/, '')
