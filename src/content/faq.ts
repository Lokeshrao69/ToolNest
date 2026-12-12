import type { FaqItem } from '@/registry/types'

/** Site-wide questions for /faq. Answers must stay true for every published tool. */
export const generalFaq: FaqItem[] = [
  {
    q: 'Is UsePDFTools really free?',
    a: 'Yes. Every tool is free to use, with no account, no watermark and no daily limit. There are no ads; the site is supported by optional donations.',
  },
  {
    q: 'Are my files uploaded to a server?',
    a: 'No. Every tool currently on UsePDFTools processes your files inside your browser tab, using JavaScript, WebAssembly and your browser’s own image codecs. Files are never sent over the network, and closing the tab discards them. You can check this yourself: open your browser’s developer tools, select the Network tab and use any tool.',
  },
  {
    q: 'Do I need to create an account or install anything?',
    a: 'No. Open a tool and use it. If you want, you can install UsePDFTools as an app from your browser’s menu, but that is optional.',
  },
  {
    q: 'Is there a file size limit?',
    a: 'There is no fixed upload limit, because nothing is uploaded. The practical limit is your device’s memory: files of a few hundred megabytes work on most computers but can be slow, or fail, on phones with little memory. The tools warn you about very large jobs, and a few have a safety limit, such as 50 MB for the JSON tools.',
  },
  {
    q: 'Does UsePDFTools work offline?',
    a: 'Mostly. After your first visit, the pages and the code for most tools are cached by your browser, so they keep working without an internet connection. PDF tools work offline once you have used one while online, because the PDF engine is downloaded the first time it is needed. Each tool page shows whether it works offline.',
  },
  {
    q: 'Which browsers are supported?',
    a: 'Current versions of Chrome, Edge, Firefox and Safari, on desktop and mobile. Some image formats, such as HEIC and AVIF, depend on what your browser can decode or encode; options your browser can’t handle are disabled rather than failing.',
  },
  {
    q: 'Do you track me?',
    a: 'There are no ads, no advertising trackers and no cookies. Depending on where the site is hosted, cookie-free analytics may count page views. They never receive your files or what you type into a tool. The privacy policy lists exactly what is collected.',
  },
  {
    q: 'Can I use the results commercially?',
    a: 'Yes. Files you create with UsePDFTools are yours, and the terms of use allow personal and commercial use.',
  },
]
