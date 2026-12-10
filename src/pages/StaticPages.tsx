import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { site } from '@/config/site'
import { tools } from '@/registry'

function Page({ title, lead, children }: { title: string; lead?: string; children: ReactNode }) {
  return (
    <article className="mx-auto max-w-3xl px-4 pt-12 sm:px-6">
      <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
      {lead && <p className="mt-3 text-lg leading-8 text-muted">{lead}</p>}
      <div className="prose-et mt-6">{children}</div>
    </article>
  )
}

const LAST_UPDATED = '10 December 2026'

export function About() {
  return (
    <Page
      title="About EverythingTool"
      lead="A free collection of everyday utilities that respects your time and your files."
    >
      <p>
        Most “free online tool” sites make you upload files to a server you know nothing about, wait in a queue, dodge pop-ups,
        and then ask you to sign up to download the result. EverythingTool takes a different approach: wherever it is technically
        possible, the work happens inside your own browser.
      </p>
      <h2>Principles</h2>
      <ul>
        <li><strong>Free</strong> — no subscriptions, no paywalled features, no watermarks and no artificial limits.</li>
        <li><strong>Private</strong> — files are processed on your device for every tool marked “Processed on your device”. Today that is all {tools.length} tools.</li>
        <li><strong>No account</strong> — favorites and recent tools are stored in your browser, not on a server.</li>
        <li><strong>Fast</strong> — pages are pre-rendered and tiny; heavy engines load only for the tools that need them.</li>
        <li><strong>Honest</strong> — each tool says what it does, what it can’t do, and how it treats your data.</li>
      </ul>
      <h2>How it works</h2>
      <p>
        EverythingTool is a static website. Your browser downloads the code for a tool — for example the PDF engine used by
        Merge PDF — and then runs it locally. Images are encoded with the codecs already built into your browser, PDFs are handled
        by the open-source pdf.js and pdf-lib libraries, and ZIP files by fflate. Because nothing is uploaded, results are often
        faster than server-based tools too.
      </p>
      <h2>What’s coming</h2>
      <p>
        Video, audio, OCR and background removal tools are being built. They will only be listed once they work reliably. Tools
        are added to the site when they are finished — never as placeholders.
      </p>
      {site.repoUrl && (
        <>
          <h2>Open source</h2>
          <p>
            The source code is available on <a href={site.repoUrl}>GitHub</a>. Bug reports and contributions are welcome.
          </p>
        </>
      )}
    </Page>
  )
}

export function Privacy() {
  const hostName = site.hosting === 'vercel' ? 'Vercel' : site.hosting === 'cloudflare' ? 'Cloudflare Pages' : 'our web host'
  const short =
    site.analytics
      ? 'your files stay on your device, and we only count page views, without cookies.'
      : 'your files stay on your device, and we don’t track you.'
  return (
    <Page title="Privacy policy" lead={`Last updated ${LAST_UPDATED}. Short version: ${short}`}>
      <h2>Your files</h2>
      <p>
        Every tool currently on EverythingTool processes files <strong>locally in your browser</strong>. When you add a PDF, image or
        any other file, it is read into this browser tab’s memory and processed there. It is not uploaded, stored or logged by us,
        and it disappears when you close or reload the tab.
      </p>
      <p>
        If a future tool needs a server (for example, because a browser cannot do the job), its page will say so clearly before you
        add a file, and it will not be labelled “Processed on your device”.
      </p>
      <h2>Text you type</h2>
      <p>
        Text entered into tools such as the JSON Formatter, Word Counter or QR Code Generator (including Wi-Fi passwords) stays in the
        page. It is not transmitted, saved or logged.
      </p>
      <h2>What is stored in your browser</h2>
      <p>EverythingTool uses your browser’s localStorage — not cookies — for three things:</p>
      <ul>
        <li><code>et:favorites</code> — the tools you starred;</li>
        <li><code>et:recent</code> — the last few tools you opened;</li>
        <li><code>et:theme</code> — light, dark or system theme.</li>
      </ul>
      <p>
        These never leave your device. You can remove them at any time from the <Link to="/favorites">Favorites page</Link> (“Clear
        favorites, history and preferences”) or by clearing site data in your browser.
      </p>
      <p>
        To make tools work offline, a service worker also keeps a copy of the website’s own pages and code in your browser’s cache.
        It never stores your files or anything you type. Clearing site data in your browser removes it too.
      </p>
      <h2>Analytics and tracking</h2>
      {site.analytics === 'vercel' ? (
        <p>
          To learn which tools people use, we count page views with <strong>Vercel Web Analytics</strong>. It sets no cookies and
          doesn’t track you across websites. For each page view it records the page address (without anything after a “?”, so
          search terms are never sent), the referring website, your browser, operating system, device type and approximate country.
          It never receives your files, text you type or anything you create with a tool. There are no advertising or other tracking
          scripts.
        </p>
      ) : site.analytics === 'cloudflare' ? (
        <p>
          To learn which tools people use, we count page views with <strong>Cloudflare Web Analytics</strong>. It sets no cookies,
          doesn’t use local storage and doesn’t track you across websites. For each page view it records the page address (on the
          All tools page this can include the words you searched for), the referring website, your browser, operating system, device type, approximate country and how fast the page loaded. It
          never receives your files, text you type or anything you create with a tool. There are no advertising or other tracking
          scripts.
        </p>
      ) : (
        <p>
          EverythingTool contains <strong>no analytics, advertising or tracking scripts</strong> and sets no cookies.
        </p>
      )}
      <h2>Hosting</h2>
      <p>
        The website is served by {hostName}. Like any web host, it processes standard technical information — such as your IP
        address, browser type and the pages requested — to deliver the site and protect it from abuse. This happens under{' '}
        {hostName}’s own privacy policy; we do not receive your files through it, because files are never sent.
      </p>
      <h2>Third-party code</h2>
      <p>
        All code, fonts and processing engines are served from this website. No resources are loaded from third-party CDNs
        {site.analytics === 'cloudflare' ? ', apart from Cloudflare’s analytics script described above' : ''}. The open-source
        libraries we use are listed in the project’s third-party licence file.
      </p>
      {site.supportUrl && (
        <p>
          The “Buy me a coffee” links open buymeacoffee.com, a separate website with its own privacy policy. Nothing is loaded from it
          unless you click one.
        </p>
      )}
      <h2>Children</h2>
      <p>EverythingTool does not knowingly collect any personal information from anyone, including children.</p>
      <h2>Changes and contact</h2>
      <p>
        If this policy changes, the date at the top will change too.{' '}
        {site.feedbackUrl ? (
          <>
            Questions? <a href={site.feedbackUrl}>Get in touch</a>.
          </>
        ) : null}
      </p>
    </Page>
  )
}

export function Terms() {
  return (
    <Page title="Terms of use" lead={`Last updated ${LAST_UPDATED}.`}>
      <h2>Using EverythingTool</h2>
      <p>
        EverythingTool is free to use for personal and commercial purposes. You don’t need an account. By using the site you agree to
        these terms.
      </p>
      <h2>Your content</h2>
      <p>
        You keep all rights to the files and text you process. Because processing happens on your device, we never receive them. You
        are responsible for having the right to use, convert or modify the content you work with, and for complying with the law
        when you do.
      </p>
      <h2>No warranty</h2>
      <p>
        The tools are provided “as is”, without warranty of any kind. We work hard to make them reliable, but we cannot guarantee
        that every file will be processed correctly. <strong>Always keep a copy of your original files</strong>, especially before
        relying on a converted or compressed version.
      </p>
      <h2>Limitation of liability</h2>
      <p>
        To the extent permitted by law, EverythingTool and its contributors are not liable for any loss or damage arising from the
        use of the site, including loss of data.
      </p>
      <h2>Acceptable use</h2>
      <p>Don’t attempt to disrupt the service, and don’t use it to process content you have no right to process.</p>
      <h2>Changes</h2>
      <p>These terms may be updated. The date above shows when they last changed.</p>
    </Page>
  )
}
