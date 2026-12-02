export async function api(path, options = {}) {
  const headers = new Headers(options.headers || {})
  const response = await fetch(path, { ...options, headers, credentials: 'include' })
  const body = await response.json().catch(() => null)
  const data = body && typeof body === 'object' && 'data' in body ? body.data : body
  const error = body && typeof body === 'object' ? body.error : null
  return { ok: response.ok, status: response.status, data, error }
}
