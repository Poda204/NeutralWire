/**
 * stats-format.ts — pure formatting helpers for the monthly visitor counter.
 * Kept free of Firebase/Next imports so they can be unit-tested with bun test.
 */

/** UTC month key, e.g. "2026-12". */
export function monthKey(now: number = Date.now()): string {
  return new Date(now).toISOString().slice(0, 7)
}

/** Human label for a month key, e.g. "December 2026". Bad input is returned as-is. */
export function labelForMonth(month: string): string {
  try {
    return new Intl.DateTimeFormat('en', {
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    }).format(new Date(`${month}-01T00:00:00Z`))
  } catch {
    return month
  }
}

/** Coerce a stored count to a non-negative whole number. */
export function readCount(value: unknown): number {
  const n = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0
}

export interface VisitRequestLike {
  headers?: Headers | Record<string, string | string[] | undefined>
  url?: string
}

function readVisitHeader(req: VisitRequestLike, name: string): string {
  const hs = req?.headers
  if (!hs) return ''
  if (typeof (hs as Headers).get === 'function') {
    return (hs as Headers).get(name) || ''
  }
  const target = name.toLowerCase()
  const record = hs as Record<string, string | string[] | undefined>
  for (const [key, val] of Object.entries(record)) {
    if (key.toLowerCase() !== target) continue
    return Array.isArray(val) ? val[0] || '' : val || ''
  }
  return ''
}

function parseUrlHost(value: string): string {
  try {
    const parsed = new URL(value)
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return ''
    return parsed.host.toLowerCase()
  } catch {
    return ''
  }
}

function collectAllowedHosts(req: VisitRequestLike): Set<string> {
  const hosts = new Set<string>()
  const addHost = (raw: string) => {
    for (const part of raw.split(',')) {
      const cleaned = part.trim().toLowerCase()
      if (cleaned) hosts.add(cleaned)
    }
  }
  addHost(readVisitHeader(req, 'x-forwarded-host'))
  addHost(readVisitHeader(req, 'host'))
  if (req.url) {
    const urlHost = parseUrlHost(req.url)
    if (urlHost) hosts.add(urlHost)
  }
  if (hosts.size === 0) {
    hosts.add('neutralwire.org')
    hosts.add('www.neutralwire.org')
  } else if (hosts.has('neutralwire.org') || hosts.has('www.neutralwire.org')) {
    hosts.add('neutralwire.org')
    hosts.add('www.neutralwire.org')
  }
  return hosts
}

/**
 * True when a stats POST looks like a same-origin browser ping from this site.
 * Rejects cross-site or originless POSTs (for example headless scripts or
 * direct API hits) without touching Firebase.
 */
export function isSameOriginVisit(req: VisitRequestLike): boolean {
  try {
    if (!req || !req.headers) return false

    const secFetchSite = readVisitHeader(req, 'sec-fetch-site')
      .trim()
      .toLowerCase()
    if (
      secFetchSite &&
      secFetchSite !== 'same-origin' &&
      secFetchSite !== 'same-site'
    ) {
      return false
    }

    const allowedHosts = collectAllowedHosts(req)
    const origin = readVisitHeader(req, 'origin').trim()
    if (origin) {
      if (origin.toLowerCase() === 'null') return false
      const originHost = parseUrlHost(origin)
      return Boolean(originHost && allowedHosts.has(originHost))
    }

    const referer = readVisitHeader(req, 'referer').trim()
    if (!referer) return false
    const refererHost = parseUrlHost(referer)
    return Boolean(refererHost && allowedHosts.has(refererHost))
  } catch {
    return false
  }
}
