import { useEffect, useMemo, useState } from 'react'
import { Download, Eye, EyeOff } from 'lucide-react'
import type { ToolProps } from '@/tools/types'
import { contrastRatio, emailPayload, isDarker, normalizeUrl, phonePayload, wifiPayload, type QrMode, type WifiFields } from '@/lib/qr'
import { downloadBlob } from '@/lib/download'
import { Button } from '@/components/ui/Button'
import { Checkbox, Label, Segmented, SelectField, Slider, TextField, inputClass } from '@/components/ui/Field'
import { Notice } from '@/components/ui/Notice'
import { cn } from '@/lib/cn'

type Ecc = 'L' | 'M' | 'Q' | 'H'

export default function QrCode({ preset }: ToolProps) {
  const [mode, setMode] = useState<QrMode>(preset.mode === 'wifi' ? 'wifi' : 'url')
  const [url, setUrl] = useState('')
  const [text, setText] = useState('')
  const [wifi, setWifi] = useState<WifiFields>({ ssid: '', password: '', security: 'WPA', hidden: false })
  const [showPw, setShowPw] = useState(false)
  const [email, setEmail] = useState({ to: '', subject: '', body: '' })
  const [phone, setPhone] = useState('')
  const [fg, setFg] = useState('#111111')
  const [bg, setBg] = useState('#ffffff')
  const [size, setSize] = useState(512)
  const [margin, setMargin] = useState(2)
  const [ecc, setEcc] = useState<Ecc>('M')
  const [svg, setSvg] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const payload = useMemo(() => {
    switch (mode) {
      case 'url':
        return normalizeUrl(url)
      case 'text':
        return text
      case 'wifi':
        return wifi.ssid ? wifiPayload(wifi) : ''
      case 'email':
        return email.to.trim() ? emailPayload(email.to, email.subject, email.body) : ''
      case 'phone':
        return phone.replace(/[^\d+]/g, '').length >= 3 ? phonePayload(phone) : ''
    }
  }, [mode, url, text, wifi, email, phone])

  const options = useMemo(() => ({ errorCorrectionLevel: ecc, margin, color: { dark: fg, light: bg } }), [ecc, margin, fg, bg])

  useEffect(() => {
    if (!payload) {
      setSvg(null)
      setError(null)
      return
    }
    let alive = true
    const t = setTimeout(async () => {
      try {
        const QR = await import('qrcode')
        const out = await QR.toString(payload, { ...options, type: 'svg' })
        if (alive) {
          setSvg(out)
          setError(null)
        }
      } catch (err) {
        if (!alive) return
        setSvg(null)
        const msg = err instanceof Error ? err.message : ''
        setError(/too big|amount of data/i.test(msg) ? 'Too much content for one QR code. Shorten it, or lower the error correction level.' : 'This content can’t be encoded as a QR code.')
      }
    }, 120)
    return () => {
      alive = false
      clearTimeout(t)
    }
  }, [payload, options])

  const ratio = contrastRatio(fg, bg)
  const inverted = !isDarker(fg, bg)
  const svgUrl = svg ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}` : undefined
  const fileBase = mode === 'wifi' ? `wifi-${wifi.ssid || 'network'}`.replace(/[^\w-]+/g, '-') : 'qr-code'

  async function downloadPng() {
    const QR = await import('qrcode')
    const dataUrl = await QR.toDataURL(payload, { ...options, width: size, type: 'image/png' })
    const blob = await (await fetch(dataUrl)).blob()
    downloadBlob(blob, `${fileBase}.png`)
  }

  function downloadSvg() {
    if (svg) downloadBlob(new Blob([svg], { type: 'image/svg+xml' }), `${fileBase}.svg`)
  }

  return (
    <div className="grid lg:grid-cols-[1fr_22rem]">
      <div className="min-w-0 space-y-5 border-border p-4 sm:p-6 lg:border-r">
        <Segmented<QrMode>
          label="Content"
          value={mode}
          onChange={setMode}
          options={[
            { value: 'url', label: 'Link' },
            { value: 'text', label: 'Text' },
            { value: 'wifi', label: 'Wi-Fi' },
            { value: 'email', label: 'Email' },
            { value: 'phone', label: 'Phone' },
          ]}
        />
        {mode === 'url' && <TextField label="Website address" type="url" inputMode="url" placeholder="example.com/page" value={url} onChange={(e) => setUrl(e.target.value)} autoFocus />}
        {mode === 'text' && (
          <div>
            <Label htmlFor="qr-text" hint={`${text.length} characters`}>
              Text
            </Label>
            <textarea id="qr-text" rows={4} className={cn(inputClass, 'h-auto py-2')} value={text} onChange={(e) => setText(e.target.value)} placeholder="Any text" />
          </div>
        )}
        {mode === 'wifi' && (
          <div className="space-y-4">
            <TextField label="Network name (SSID)" value={wifi.ssid} onChange={(e) => setWifi({ ...wifi, ssid: e.target.value })} autoComplete="off" />
            <SelectField label="Security" value={wifi.security} onChange={(e) => setWifi({ ...wifi, security: e.target.value as WifiFields['security'] })}>
              <option value="WPA">WPA / WPA2 / WPA3</option>
              <option value="WEP">WEP (old)</option>
              <option value="nopass">None (open network)</option>
            </SelectField>
            {wifi.security !== 'nopass' && (
              <div>
                <Label htmlFor="wifi-pw">Password</Label>
                <div className="relative">
                  <input
                    id="wifi-pw"
                    type={showPw ? 'text' : 'password'}
                    autoComplete="off"
                    className={cn(inputClass, 'pr-10')}
                    value={wifi.password}
                    onChange={(e) => setWifi({ ...wifi, password: e.target.value })}
                  />
                  <button type="button" onClick={() => setShowPw((s) => !s)} className="absolute top-1/2 right-1 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-muted hover:text-fg" aria-label={showPw ? 'Hide password' : 'Show password'}>
                    {showPw ? <EyeOff className="h-4 w-4" aria-hidden /> : <Eye className="h-4 w-4" aria-hidden />}
                  </button>
                </div>
              </div>
            )}
            <Checkbox label="Hidden network" description="Tick if the network doesn’t broadcast its name." checked={wifi.hidden} onChange={(v) => setWifi({ ...wifi, hidden: v })} />
          </div>
        )}
        {mode === 'email' && (
          <div className="space-y-4">
            <TextField label="Email address" type="email" value={email.to} onChange={(e) => setEmail({ ...email, to: e.target.value })} />
            <TextField label="Subject" hint="optional" value={email.subject} onChange={(e) => setEmail({ ...email, subject: e.target.value })} />
            <div>
              <Label htmlFor="qr-body" hint="optional">
                Message
              </Label>
              <textarea id="qr-body" rows={3} className={cn(inputClass, 'h-auto py-2')} value={email.body} onChange={(e) => setEmail({ ...email, body: e.target.value })} />
            </div>
          </div>
        )}
        {mode === 'phone' && <TextField label="Phone number" type="tel" inputMode="tel" placeholder="+1 555 010 0000" value={phone} onChange={(e) => setPhone(e.target.value)} />}

        <details className="group rounded-xl border border-border">
          <summary className="cursor-pointer list-none px-4 py-3 text-sm font-medium [&::-webkit-details-marker]:hidden">
            Style and error correction <span className="text-muted group-open:hidden">— optional</span>
          </summary>
          <div className="grid gap-4 border-t border-border p-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="fg">Code colour</Label>
              <div className="flex items-center gap-2">
                <input id="fg" type="color" value={fg} onChange={(e) => setFg(e.target.value)} className="h-10 w-12 cursor-pointer rounded-lg border border-border-strong bg-surface p-1" />
                <span className="font-mono text-sm text-muted">{fg}</span>
              </div>
            </div>
            <div>
              <Label htmlFor="bgc">Background</Label>
              <div className="flex items-center gap-2">
                <input id="bgc" type="color" value={bg} onChange={(e) => setBg(e.target.value)} className="h-10 w-12 cursor-pointer rounded-lg border border-border-strong bg-surface p-1" />
                <span className="font-mono text-sm text-muted">{bg}</span>
              </div>
            </div>
            <SelectField label="Error correction" value={ecc} onChange={(e) => setEcc(e.target.value as Ecc)}>
              <option value="L">Low (7%) — densest data</option>
              <option value="M">Medium (15%) — recommended</option>
              <option value="Q">Quartile (25%)</option>
              <option value="H">High (30%) — most robust</option>
            </SelectField>
            <Slider label="Quiet zone (margin)" min={0} max={8} value={margin} onChange={setMargin} format={(v) => `${v} modules`} />
            <Slider label="PNG size" className="sm:col-span-2" min={128} max={2048} step={64} value={size} onChange={setSize} format={(v) => `${v}×${v} px`} />
          </div>
        </details>
      </div>

      <aside className="space-y-4 border-t border-border p-4 sm:p-6 lg:border-t-0" aria-label="QR code preview">
        <div className="checker mx-auto flex aspect-square max-w-xs items-center justify-center overflow-hidden rounded-xl border border-border">
          {svgUrl ? (
            <img src={svgUrl} alt="QR code preview" className="h-full w-full" />
          ) : (
            <p className="px-6 text-center text-sm text-muted">{error ? '' : 'Your QR code will appear here as you type.'}</p>
          )}
        </div>
        {error && (
          <Notice tone="danger" role="alert">
            {error}
          </Notice>
        )}
        {svg && (ratio < 3 || inverted) && (
          <Notice tone="warning" title="This code may be hard to scan">
            {inverted ? 'Many scanners expect a dark code on a light background.' : `Contrast is low (${ratio.toFixed(1)}:1). Aim for at least 4:1.`}
          </Notice>
        )}
        {svg && margin < 2 && <Notice tone="info">A margin of at least 2 modules helps phones find the code.</Notice>}
        <div className="grid grid-cols-2 gap-2">
          <Button variant="primary" disabled={!svg} onClick={() => void downloadPng()}>
            <Download className="h-4 w-4" aria-hidden /> PNG
          </Button>
          <Button variant="secondary" disabled={!svg} onClick={downloadSvg}>
            <Download className="h-4 w-4" aria-hidden /> SVG
          </Button>
        </div>
        {payload && mode !== 'wifi' && (
          <p className="text-xs break-all text-muted">
            Encodes: <span className="font-mono">{payload}</span>
          </p>
        )}
        {mode === 'wifi' && <p className="text-xs text-muted">Test the code with your phone before printing it.</p>}
      </aside>
    </div>
  )
}
