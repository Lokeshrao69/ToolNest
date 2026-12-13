export type QrMode = 'url' | 'text' | 'wifi' | 'email' | 'phone'

export interface WifiFields {
  ssid: string
  password: string
  security: 'WPA' | 'WEP' | 'nopass'
  hidden: boolean
}

/** Escapes \ ; , : " in Wi-Fi QR fields, as required by the WIFI: URI scheme. */
export function escapeWifi(value: string): string {
  return value.replace(/([\\;,:"])/g, '\\$1')
}

export function wifiPayload(f: WifiFields): string {
  const parts = [`T:${f.security}`, `S:${escapeWifi(f.ssid)}`]
  if (f.security !== 'nopass') parts.push(`P:${escapeWifi(f.password)}`)
  if (f.hidden) parts.push('H:true')
  return `WIFI:${parts.join(';')};;`
}

export function emailPayload(to: string, subject: string, body: string): string {
  const params = new URLSearchParams()
  if (subject) params.set('subject', subject)
  if (body) params.set('body', body)
  const q = params.toString().replace(/\+/g, '%20')
  return `mailto:${to.trim()}${q ? `?${q}` : ''}`
}

export function phonePayload(phone: string): string {
  return `tel:${phone.replace(/[^\d+*#]/g, '')}`
}

/** Adds https:// to bare domains so phones open them as links. */
export function normalizeUrl(input: string): string {
  const v = input.trim()
  if (!v) return ''
  // Keep anything with a scheme (https:, mailto:, tel: …), but "example.com:8080/page" is a host and port, not a scheme.
  if (/^[a-z][a-z0-9+.-]*:(?!\d+(?:[/?#]|$))/i.test(v)) return v
  return `https://${v}`
}

function luminance(hex: string): number {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex)
  if (!m) return 0
  const n = parseInt(m[1]!, 16)
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => {
    const s = c / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * ch[0]! + 0.7152 * ch[1]! + 0.0722 * ch[2]!
}

/** WCAG contrast ratio between two hex colours (1–21). */
export function contrastRatio(a: string, b: string): number {
  const la = luminance(a)
  const lb = luminance(b)
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05)
}

export function isDarker(a: string, b: string): boolean {
  return luminance(a) < luminance(b)
}
