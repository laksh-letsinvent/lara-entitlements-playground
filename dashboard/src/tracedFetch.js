const subscribers = []

export function subscribeToApiCalls(fn) {
  subscribers.push(fn)
  return () => {
    const i = subscribers.indexOf(fn)
    if (i >= 0) subscribers.splice(i, 1)
  }
}

export async function tracedFetch(url, options = {}) {
  const start = performance.now()
  const id = Math.random().toString(36).slice(2, 9)
  const method = options.method || 'GET'
  let requestBody = null
  try { requestBody = options.body ? JSON.parse(options.body) : null } catch {}

  const entry = {
    id, url, method, requestBody,
    status: null, responseBody: null, latencyMs: null, error: null,
    timestamp: new Date(),
  }

  try {
    const res = await fetch(url, options)
    entry.status = res.status
    entry.latencyMs = +(performance.now() - start).toFixed(1)
    try { entry.responseBody = await res.clone().json() } catch {}
    subscribers.forEach(fn => fn({ ...entry }))
    return res
  } catch (e) {
    entry.error = e.message
    entry.latencyMs = +(performance.now() - start).toFixed(1)
    subscribers.forEach(fn => fn({ ...entry }))
    throw e
  }
}
