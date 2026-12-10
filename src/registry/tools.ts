import type { ToolMeta } from './types'

const PDF_ENGINE = 'PDF engine (about 1.5 MB) is downloaded from this site the first time you use the tool'
const IMAGE_INPUTS = ['JPG', 'PNG', 'WebP', 'GIF (first frame)', 'BMP', 'AVIF¹', 'HEIC¹']

const pdfPrivacyFaq = {
  q: 'Are my PDFs uploaded to a server?',
  a: 'No. The PDF is read and processed by JavaScript running in your browser tab. Nothing about the file is sent over the network, and closing the tab discards it.',
}
const imagePrivacyFaq = {
  q: 'Are my images uploaded?',
  a: 'No. Images are decoded and re-encoded inside your browser using its built-in image codecs. They never leave your device.',
}
const signedPdfFaq = {
  q: 'What happens to digitally signed PDFs?',
  a: 'Any change to a signed PDF invalidates its signature, because the signature covers the exact bytes of the original file. Toolnest warns you when it detects a signature so you can keep the original if the signature matters.',
}
const encryptedPdfFaq = {
  q: 'Can I use password-protected PDFs?',
  a: 'Yes, if you know the password. You will be asked for it, and it is only used locally to open the file. The output file is not password-protected.',
}

export const tools: ToolMeta[] = [
  // ───────────────────────────── PDF ─────────────────────────────
  {
    id: 'pdf-merge',
    category: 'pdf',
    slug: 'merge',
    name: 'Merge PDF',
    description: 'Combine several PDFs into one document, in the order you choose.',
    intro: 'Combine multiple PDF files into a single document. Drag to put them in order, then merge. Pages keep their original quality.',
    icon: 'files',
    keywords: ['combine', 'join', 'append', 'concatenate', 'pdf merger', 'put together', 'documents', 'unite'],
    component: 'pdf-merge',
    processing: 'local',
    formats: { input: ['PDF'], output: ['PDF'] },
    accepts: ['application/pdf'],
    engine: PDF_ENGINE,
    offlineReady: false,
    popular: true,
    related: ['pdf-split', 'pdf-compress', 'jpg-to-pdf', 'pdf-to-jpg'],
    useCases: [
      'Combine a contract, its appendices and a signed cover page into one file before emailing it.',
      'Join monthly statements or invoices into a single PDF for your accountant or an application.',
      'Put lecture handouts or chapters together so you can read or print them in one go.',
    ],
    added: '2026-12-10',
    seo: {
      title: 'Merge PDF online free — combine PDF files without signup',
      description:
        'Combine PDF files into one in seconds. Free, no signup, no watermark, and your files are merged in your browser — never uploaded.',
    },
    howTo: [
      'Add two or more PDF files by dropping them on the page or choosing them from your device.',
      'Put the files in order by dragging them, or with the up and down buttons.',
      'Select “Merge PDFs” and download the combined document.',
    ],
    faq: [
      pdfPrivacyFaq,
      {
        q: 'Does merging reduce quality?',
        a: 'No. Pages are copied as they are — text stays selectable and images are not recompressed.',
      },
      {
        q: 'Is there a limit on the number of files?',
        a: 'There is no artificial limit. The practical limit is your device’s memory: merging hundreds of megabytes of PDFs works on most computers but may be slow on older phones.',
      },
      {
        q: 'Will form fields and bookmarks survive?',
        a: 'Page content, links and annotations are kept. Document-level bookmarks (outlines) and interactive form logic are not merged, so fillable forms may stop working in the combined file.',
      },
      encryptedPdfFaq,
      signedPdfFaq,
    ],
  },
  {
    id: 'pdf-split',
    category: 'pdf',
    slug: 'split',
    name: 'Split PDF',
    description: 'Split a PDF into separate files by page range, or extract the pages you need.',
    intro: 'Split one PDF into several smaller files — every page on its own, custom ranges, fixed-size chunks, or just the pages you pick.',
    icon: 'scissors',
    keywords: ['separate', 'divide', 'extract pages', 'cut', 'break apart', 'pdf splitter', 'page range', 'save pages'],
    component: 'pdf-split',
    processing: 'local',
    formats: { input: ['PDF'], output: ['PDF', 'ZIP of PDFs'] },
    accepts: ['application/pdf'],
    engine: PDF_ENGINE,
    offlineReady: false,
    popular: true,
    related: ['pdf-merge', 'pdf-compress', 'pdf-to-jpg'],
    useCases: [
      'Send only the pages someone needs, such as one chapter of a report or the signature page of a contract.',
      'Break a large scanned document into smaller files that fit a portal’s or an email’s size limit.',
      'Separate a combined scan of several receipts or forms into one PDF per document.',
    ],
    added: '2026-12-10',
    seo: {
      title: 'Split PDF online free — extract pages from PDF',
      description:
        'Split a PDF by page ranges, into single pages or fixed chunks, or extract selected pages. Free, private and processed in your browser.',
    },
    howTo: [
      'Choose the PDF you want to split.',
      'Pick a mode: custom ranges (for example 1-3, 5, 8-10), every N pages, one file per page, or selected pages.',
      'Select “Split PDF”. One output file downloads directly; several are bundled into a ZIP.',
    ],
    faq: [
      pdfPrivacyFaq,
      {
        q: 'How do I write page ranges?',
        a: 'Separate ranges with commas. “1-3, 5, 8-10” produces three files: pages 1–3, page 5 and pages 8–10. Each range becomes its own PDF.',
      },
      {
        q: 'Does splitting reduce quality?',
        a: 'No. Pages are copied without re-rendering, so text stays selectable and images keep their resolution.',
      },
      encryptedPdfFaq,
      signedPdfFaq,
    ],
  },
  {
    id: 'pdf-compress',
    category: 'pdf',
    slug: 'compress',
    name: 'Compress PDF',
    description: 'Make a PDF smaller, with an honest choice between lossless and strong compression.',
    intro: 'Reduce the file size of a PDF. Choose lossless structural optimisation, or strong compression that turns pages into images — and see exactly how much you saved.',
    icon: 'minimize',
    keywords: ['reduce size', 'shrink', 'smaller', 'optimize', 'make smaller', 'pdf compressor', 'reduce pdf', 'email size', 'decrease'],
    component: 'pdf-compress',
    processing: 'local',
    formats: { input: ['PDF'], output: ['PDF'] },
    accepts: ['application/pdf'],
    engine: PDF_ENGINE,
    offlineReady: false,
    popular: true,
    related: ['pdf-merge', 'pdf-split', 'image-compress'],
    useCases: [
      'Get a PDF under an email or upload size limit (many portals cap uploads at a few megabytes).',
      'Shrink scanned documents, where every page is a large photo, before archiving or sharing them.',
      'Make a slide deck exported as PDF quicker to open on a phone.',
    ],
    added: '2026-12-10',
    seo: {
      title: 'Compress PDF online free — reduce PDF file size privately',
      description:
        'Reduce PDF file size in your browser. Lossless optimisation or strong compression, with an honest before-and-after size. No upload, no signup.',
    },
    howTo: [
      'Choose one or more PDF files.',
      'Pick a method. “Optimise structure” is lossless. “Strong compression” re-renders each page as a JPEG image at the resolution you choose.',
      'Select “Compress” and compare the original and new sizes before downloading.',
    ],
    faq: [
      pdfPrivacyFaq,
      {
        q: 'What is the difference between the two methods?',
        a: 'Structural optimisation rewrites the file more compactly (compressed object streams) without touching content — the savings are usually modest. Strong compression renders every page to a JPEG image, which can shrink scanned or image-heavy PDFs dramatically but removes selectable text, links and form fields.',
      },
      {
        q: 'Why did my file barely shrink?',
        a: 'Many PDFs are already well compressed. Lossless optimisation cannot shrink images inside the file. If size matters more than selectable text, try strong compression with a lower resolution.',
      },
      {
        q: 'Can the result be larger than the original?',
        a: 'Yes, occasionally — for example when a text-only PDF is rasterised. Toolnest shows both sizes and tells you when the original is smaller, so you can simply keep it.',
      },
      encryptedPdfFaq,
      signedPdfFaq,
    ],
  },
  {
    id: 'pdf-to-jpg',
    category: 'pdf',
    slug: 'to-jpg',
    name: 'PDF to JPG',
    description: 'Turn PDF pages into JPG images at the resolution you need.',
    intro: 'Convert each page of a PDF into a JPG image. Pick the pages, resolution and quality, then download one image or a ZIP.',
    icon: 'file-image',
    keywords: ['pdf to jpeg', 'pdf to image', 'convert pdf', 'pdf pages to pictures', 'export pdf as image', 'pdf screenshot'],
    component: 'pdf-to-image',
    preset: { format: 'jpeg' },
    processing: 'local',
    formats: { input: ['PDF'], output: ['JPG'] },
    accepts: ['application/pdf'],
    engine: PDF_ENGINE,
    offlineReady: false,
    popular: false,
    related: ['pdf-to-png', 'jpg-to-pdf', 'image-compress'],
    useCases: [
      'Share a page of a PDF, such as a flyer or a chart, in a chat app or on social media that doesn’t show PDFs.',
      'Insert a PDF page as a picture into a presentation or document.',
      'Create preview images of every page of a document.',
    ],
    added: '2026-12-10',
    seo: {
      title: 'PDF to JPG converter — free, high quality, no upload',
      description:
        'Convert PDF pages to JPG images at up to 300 DPI. Choose pages and quality, download as images or ZIP. Runs entirely in your browser.',
    },
    howTo: [
      'Choose a PDF file.',
      'Select the pages to convert and a resolution (150 DPI suits screens, 300 DPI suits printing).',
      'Select “Convert” and download the images individually or as a ZIP.',
    ],
    faq: [
      pdfPrivacyFaq,
      {
        q: 'JPG or PNG — which should I choose?',
        a: 'JPG produces much smaller files and is ideal for photos and scans. PNG is lossless and keeps text and line art perfectly sharp, but files are larger.',
      },
      {
        q: 'Which resolution should I use?',
        a: '72–96 DPI is enough for previews, 150 DPI for on-screen reading, and 300 DPI for printing. Higher resolutions use much more memory.',
      },
      encryptedPdfFaq,
    ],
  },
  {
    id: 'pdf-to-png',
    category: 'pdf',
    slug: 'to-png',
    name: 'PDF to PNG',
    description: 'Convert PDF pages to lossless PNG images.',
    intro: 'Convert PDF pages to PNG images with crisp, lossless text and lines. Pick the pages and resolution, then download.',
    icon: 'file-image',
    keywords: ['pdf to image', 'convert pdf', 'lossless', 'pdf pages to png', 'transparent'],
    component: 'pdf-to-image',
    preset: { format: 'png' },
    processing: 'local',
    formats: { input: ['PDF'], output: ['PNG'] },
    accepts: ['application/pdf'],
    engine: PDF_ENGINE,
    offlineReady: false,
    related: ['pdf-to-jpg', 'png-to-pdf', 'image-compress'],
    useCases: [
      'Export diagrams, charts or text-heavy pages with crisp edges and no JPG compression artefacts.',
      'Get page images to edit in an image editor, where lossless quality matters.',
      'Capture a page of a certificate or form as a sharp image for your records.',
    ],
    added: '2026-12-10',
    seo: {
      title: 'PDF to PNG converter — free and lossless, no upload',
      description:
        'Convert PDF pages into sharp PNG images in your browser. Choose pages and DPI, download individually or as a ZIP. Free, no signup.',
    },
    howTo: [
      'Choose a PDF file.',
      'Select the pages and a resolution.',
      'Select “Convert” and download the PNG images.',
    ],
    faq: [
      pdfPrivacyFaq,
      {
        q: 'Why are PNG files larger than JPG?',
        a: 'PNG is lossless: every pixel is stored exactly. That keeps text razor-sharp but produces bigger files, especially at high resolutions.',
      },
      encryptedPdfFaq,
    ],
  },
  {
    id: 'jpg-to-pdf',
    category: 'pdf',
    slug: 'jpg-to-pdf',
    name: 'JPG to PDF',
    description: 'Combine photos and scans into a single PDF without recompressing them.',
    intro: 'Turn JPG images into a PDF. JPGs are embedded as they are — no recompression — so the PDF keeps the original image quality.',
    icon: 'images',
    keywords: ['image to pdf', 'jpeg to pdf', 'photo to pdf', 'pictures to pdf', 'scan to pdf', 'convert images'],
    component: 'image-to-pdf',
    processing: 'local',
    formats: { input: ['JPG', 'PNG', 'WebP', 'GIF', 'BMP'], output: ['PDF'] },
    accepts: ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/bmp'],
    engine: 'PDF writer (about 0.5 MB) is downloaded from this site the first time you use the tool',
    offlineReady: false,
    popular: true,
    related: ['png-to-pdf', 'pdf-merge', 'image-compress'],
    useCases: [
      'Turn phone photos of paper documents, receipts or ID pages into one PDF.',
      'Submit photos to an application form or portal that only accepts PDF uploads.',
      'Collect a series of photos, such as a handwritten assignment, into a single document in the right order.',
    ],
    added: '2026-12-10',
    seo: {
      title: 'JPG to PDF converter — free, no upload, original quality',
      description:
        'Convert JPG images to a PDF in your browser. Reorder pages, choose A4, Letter or fit-to-image. No recompression, no watermark, no signup.',
    },
    howTo: [
      'Add your images. You can mix JPG, PNG, WebP, GIF and BMP.',
      'Drag them into the right order and choose a page size, orientation and margin.',
      'Select “Create PDF” and download it.',
    ],
    faq: [
      imagePrivacyFaq,
      {
        q: 'Are my photos recompressed?',
        a: 'JPG and PNG files are embedded unchanged. Other formats (WebP, GIF, BMP) and JPGs that rely on a rotation flag are converted to a standard format first so they display correctly.',
      },
      {
        q: 'Which page size should I pick?',
        a: '“Fit to image” makes each page exactly the size of its image. Choose A4 or Letter when you plan to print or submit the document somewhere that expects standard pages.',
      },
    ],
  },
  {
    id: 'png-to-pdf',
    category: 'pdf',
    slug: 'png-to-pdf',
    name: 'PNG to PDF',
    description: 'Convert PNG screenshots and graphics into a PDF, losslessly.',
    intro: 'Convert PNG images into a PDF document. PNGs are embedded losslessly, so screenshots and diagrams stay sharp.',
    icon: 'images',
    keywords: ['image to pdf', 'screenshot to pdf', 'png pdf', 'convert png'],
    component: 'image-to-pdf',
    processing: 'local',
    formats: { input: ['PNG', 'JPG', 'WebP', 'GIF', 'BMP'], output: ['PDF'] },
    accepts: ['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/bmp'],
    engine: 'PDF writer (about 0.5 MB) is downloaded from this site the first time you use the tool',
    offlineReady: false,
    related: ['jpg-to-pdf', 'pdf-to-png', 'pdf-merge'],
    useCases: [
      'Combine screenshots into one PDF for a bug report, a tutorial or a record of an online purchase.',
      'Turn diagrams or scanned pages saved as PNG into a document that is easy to print.',
      'Send several images as one attachment instead of many separate files.',
    ],
    added: '2026-12-10',
    seo: {
      title: 'PNG to PDF converter — free, lossless, no upload',
      description:
        'Convert PNG images to PDF in your browser. Lossless embedding, custom page order and size. Free with no watermark or signup.',
    },
    howTo: [
      'Add one or more PNG images (other common formats work too).',
      'Arrange them and choose page size and margins.',
      'Select “Create PDF” and download it.',
    ],
    faq: [
      imagePrivacyFaq,
      {
        q: 'Is transparency preserved?',
        a: 'Yes. Transparent areas stay transparent in the PDF and show the page colour (normally white) behind them.',
      },
      {
        q: 'What happens to transparent areas?',
        a: 'The PNG is embedded as it is, transparency included, so transparent areas show the white PDF page behind them.',
      },
    ],
  },

  // ───────────────────────────── Images ─────────────────────────────
  {
    id: 'image-compress',
    category: 'image',
    slug: 'compress',
    name: 'Compress Image',
    description: 'Shrink JPG, PNG and WebP images with a live before-and-after comparison.',
    intro: 'Reduce image file size with a quality slider, live before-and-after comparison and optional target size. Batch compress and download everything as a ZIP.',
    icon: 'minimize',
    keywords: ['reduce image size', 'make photo smaller', 'shrink picture', 'optimize image', 'image compressor', 'reduce kb', 'compress jpeg', 'compress png', 'smaller file'],
    component: 'image-process',
    preset: { mode: 'compress' },
    processing: 'local',
    formats: { input: IMAGE_INPUTS, output: ['JPG', 'WebP', 'PNG', 'AVIF¹'] },
    accepts: ['image/*'],
    offlineReady: true,
    popular: true,
    related: ['image-resize', 'image-convert', 'webp-converter', 'jpg-to-pdf'],
    useCases: [
      'Reduce photo sizes before putting them on a website, so pages load faster.',
      'Meet the upload limits of job portals, exam forms or government sites that require images under a certain size, such as 100 KB.',
      'Send many photos by email or chat without hitting attachment limits.',
    ],
    added: '2026-12-10',
    seo: {
      title: 'Compress images online free — reduce JPG, PNG, WebP size',
      description:
        'Reduce image file size without uploading. Quality slider, before/after preview, target file size and batch ZIP download. Free, no signup.',
    },
    howTo: [
      'Add one or more images — drop them, choose them, or paste from the clipboard.',
      'Adjust the quality slider and output format while watching the live preview. Optionally set a maximum file size.',
      'Download each image, or all of them as a ZIP.',
    ],
    faq: [
      imagePrivacyFaq,
      {
        q: 'Will compression reduce quality?',
        a: 'JPG, WebP and AVIF compression is lossy: a lower quality setting gives a smaller file with more visible artefacts. Around 75–85% is usually indistinguishable from the original. Use the comparison slider to check.',
      },
      {
        q: 'Why doesn’t my PNG get much smaller?',
        a: 'PNG is lossless, so re-saving it as PNG rarely helps. Converting to WebP (which supports transparency) or JPG usually cuts the size dramatically.',
      },
      {
        q: 'What does the target size option do?',
        a: 'It searches for the highest quality that fits under the size you set. If even the lowest quality is too large, the image is scaled down step by step and you are told the new dimensions.',
      },
      {
        q: 'Is metadata (EXIF, GPS location) kept?',
        a: 'No. Re-encoding removes EXIF data, including camera details and GPS location. The image’s orientation is applied first so it still displays the right way up.',
      },
    ],
  },
  {
    id: 'image-resize',
    category: 'image',
    slug: 'resize',
    name: 'Resize Image',
    description: 'Change image dimensions by pixels or percentage, one image or many.',
    intro: 'Resize images to exact pixel dimensions or by percentage. Keep the aspect ratio, process a batch at once and download them as a ZIP.',
    icon: 'scaling',
    keywords: ['change size', 'scale', 'dimensions', 'pixels', 'make picture smaller', 'enlarge', 'shrink photo', 'width height', 'image resizer'],
    component: 'image-process',
    preset: { mode: 'resize' },
    processing: 'local',
    formats: { input: IMAGE_INPUTS, output: ['JPG', 'PNG', 'WebP', 'AVIF¹'] },
    accepts: ['image/*'],
    offlineReady: true,
    popular: true,
    related: ['image-compress', 'image-convert', 'jpg-to-pdf'],
    useCases: [
      'Resize a photo to the exact pixel size a form, a marketplace listing or a profile picture requires.',
      'Scale large camera photos down for a blog or website so they load quickly.',
      'Resize a batch of product images to the same width in one go.',
    ],
    added: '2026-12-10',
    seo: {
      title: 'Resize image online free — by pixels or percentage',
      description:
        'Resize JPG, PNG and WebP images by pixels or percentage, with aspect ratio lock and batch ZIP download. Private and free — no upload.',
    },
    howTo: [
      'Add the images you want to resize.',
      'Enter a width and/or height in pixels, or a percentage. Keep “Lock aspect ratio” on to avoid stretching.',
      'Download the resized images individually or as a ZIP.',
    ],
    faq: [
      imagePrivacyFaq,
      {
        q: 'Will resizing make my image blurry?',
        a: 'Shrinking keeps images sharp — Toolnest downsizes in several high-quality steps. Enlarging beyond the original size cannot add detail, so large upscales look soft.',
      },
      {
        q: 'What happens when I lock the aspect ratio?',
        a: 'Images are scaled to fit within the width and height you enter, so they are never stretched. Unlock it to force exact dimensions.',
      },
    ],
  },
  {
    id: 'image-convert',
    category: 'image',
    slug: 'convert',
    name: 'Image Converter',
    description: 'Convert between JPG, PNG, WebP and AVIF in one step.',
    intro: 'Convert images between JPG, PNG, WebP and (where your browser supports it) AVIF. Batch convert and download as a ZIP.',
    icon: 'repeat',
    keywords: ['change format', 'convert png to jpeg', 'jpeg to png', 'webp to jpg', 'heic to jpg', 'avif', 'format converter', 'save as'],
    component: 'image-process',
    preset: { mode: 'convert' },
    processing: 'local',
    formats: { input: IMAGE_INPUTS, output: ['JPG', 'PNG', 'WebP', 'AVIF¹'] },
    accepts: ['image/*'],
    offlineReady: true,
    popular: true,
    related: ['jpg-to-png', 'png-to-jpg', 'webp-converter', 'image-compress'],
    useCases: [
      'Convert iPhone HEIC photos to JPG so they open everywhere (in browsers that can decode HEIC, such as Safari).',
      'Convert images to WebP or AVIF for a website, for smaller files at similar quality.',
      'Turn a WebP image saved from the web into a JPG or PNG that older apps can open.',
    ],
    added: '2026-12-10',
    seo: {
      title: 'Image converter — convert JPG, PNG, WebP, AVIF free',
      description:
        'Convert images between JPG, PNG, WebP and AVIF in your browser. Batch conversion, transparency handling, ZIP download. No upload, no signup.',
    },
    howTo: [
      'Add your images.',
      'Choose the output format and, for JPG/WebP/AVIF, a quality level.',
      'Download the converted files individually or as a ZIP.',
    ],
    faq: [
      imagePrivacyFaq,
      {
        q: 'What happens to transparency when converting to JPG?',
        a: 'JPG cannot store transparency, so transparent areas are filled with a background colour you choose (white by default).',
      },
      {
        q: 'Can I convert HEIC or AVIF?',
        a: 'Opening them depends on your browser: Safari can open HEIC, and most current browsers can open AVIF. Saving as AVIF is offered only when your browser can encode it.',
      },
    ],
  },
  {
    id: 'jpg-to-png',
    category: 'image',
    slug: 'jpg-to-png',
    name: 'JPG to PNG',
    description: 'Convert JPG photos to lossless PNG.',
    intro: 'Convert JPG images to PNG. PNG is lossless, so no further quality is lost — useful for editing, or when a site requires PNG.',
    icon: 'repeat',
    keywords: ['jpeg to png', 'convert jpg', 'png converter'],
    component: 'image-process',
    preset: { mode: 'convert', to: 'image/png' },
    processing: 'local',
    formats: { input: ['JPG', 'and other images'], output: ['PNG'] },
    accepts: ['image/*'],
    offlineReady: true,
    related: ['png-to-jpg', 'image-convert', 'image-compress'],
    useCases: [
      'Get a PNG when an app, template or print service only accepts PNG files.',
      'Avoid further quality loss when you will edit and re-save an image several times.',
      'Prepare an image for editing in a program where you plan to add transparency later.',
    ],
    added: '2026-12-10',
    seo: {
      title: 'JPG to PNG converter — free, batch, no upload',
      description: 'Convert JPG to PNG in your browser. Batch convert and download as ZIP. Free, private, no signup or watermark.',
    },
    howTo: ['Add your JPG images.', 'They are converted to PNG automatically.', 'Download them individually or as a ZIP.'],
    faq: [
      imagePrivacyFaq,
      {
        q: 'Will converting to PNG improve quality?',
        a: 'No. Converting stops further quality loss, but it cannot restore detail already lost in the JPG. PNG files are also usually larger than the JPG.',
      },
      {
        q: 'Does converting JPG to PNG improve quality?',
        a: 'No. PNG is lossless, so it keeps the image exactly as it is now, but it cannot restore detail that JPG compression already removed. The PNG file is usually larger than the JPG.',
      },
    ],
  },
  {
    id: 'png-to-jpg',
    category: 'image',
    slug: 'png-to-jpg',
    name: 'PNG to JPG',
    description: 'Convert PNG images to smaller JPG files.',
    intro: 'Convert PNG images to JPG for much smaller files. Pick a quality level and a background colour for transparent areas.',
    icon: 'repeat',
    keywords: ['png to jpeg', 'change png to jpeg', 'convert png', 'jpg converter'],
    component: 'image-process',
    preset: { mode: 'convert', to: 'image/jpeg' },
    processing: 'local',
    formats: { input: ['PNG', 'and other images'], output: ['JPG'] },
    accepts: ['image/*'],
    offlineReady: true,
    related: ['jpg-to-png', 'image-compress', 'image-convert'],
    useCases: [
      'Shrink large PNG photos, which are often several times smaller as JPG.',
      'Upload images to sites that only accept JPG.',
      'Flatten a transparent PNG onto a background colour of your choice for documents and printing.',
    ],
    added: '2026-12-10',
    seo: {
      title: 'PNG to JPG converter — free, batch, no upload',
      description:
        'Convert PNG to JPG in your browser with adjustable quality and background colour for transparency. Batch ZIP download, no signup.',
    },
    howTo: ['Add your PNG images.', 'Choose the quality and a background colour for transparent areas.', 'Download the JPG files.'],
    faq: [
      imagePrivacyFaq,
      {
        q: 'What happens to transparent areas?',
        a: 'JPG has no transparency, so transparent pixels are filled with the background colour you pick — white by default.',
      },
      {
        q: 'What happens to transparent areas?',
        a: 'JPG cannot store transparency, so transparent areas are filled with a background colour. White is the default, and you can pick another colour in the settings.',
      },
    ],
  },
  {
    id: 'webp-converter',
    category: 'image',
    slug: 'webp-converter',
    name: 'WebP Converter',
    description: 'Convert images to WebP for faster websites.',
    intro: 'Convert JPG and PNG images to WebP — often 25–35% smaller than JPG at similar visual quality, with transparency support.',
    icon: 'repeat',
    keywords: ['to webp', 'webp', 'convert to webp', 'web images', 'page speed', 'jpg to webp', 'png to webp'],
    component: 'image-process',
    preset: { mode: 'convert', to: 'image/webp' },
    processing: 'local',
    formats: { input: IMAGE_INPUTS, output: ['WebP'] },
    accepts: ['image/*'],
    offlineReady: true,
    related: ['image-compress', 'image-convert', 'image-resize'],
    useCases: [
      'Convert website images to WebP to make pages lighter and faster to load.',
      'Convert many JPG and PNG files to WebP at once and download them as a ZIP.',
      'Compare the WebP version with the original, side by side and by file size, before switching.',
    ],
    added: '2026-12-10',
    seo: {
      title: 'WebP converter — convert JPG and PNG to WebP free',
      description:
        'Convert JPG and PNG to WebP in your browser for smaller, faster-loading images. Quality control, batch processing, no upload.',
    },
    howTo: ['Add your images.', 'Adjust the quality if you like — 80% is a good default.', 'Download the WebP files.'],
    faq: [
      imagePrivacyFaq,
      {
        q: 'Do all browsers support WebP?',
        a: 'All current major browsers display WebP. Saving WebP also needs browser support, which some browsers (notably Safari) lack. The tool checks this when it opens and tells you if your browser can’t produce WebP.',
      },
      {
        q: 'Can every app open WebP images?',
        a: 'All current major browsers display WebP. Some older desktop programs and a few upload forms still don’t accept it, so keep the original file for those.',
      },
    ],
  },

  // ───────────────────────────── Generators ─────────────────────────────
  {
    id: 'qr-code',
    category: 'generators',
    slug: 'qr-code',
    name: 'QR Code Generator',
    description: 'Create QR codes for links, text, email and phone numbers. PNG or SVG.',
    intro: 'Create a QR code for a link, text, email address or phone number. Customise colours and size, and download a PNG or a scalable SVG. Codes never expire and contain no tracking redirect.',
    icon: 'qr-code',
    keywords: ['qr', 'qrcode', 'barcode', 'link to qr', 'url qr', 'scan code', 'make qr'],
    component: 'qr-code',
    processing: 'local',
    formats: { output: ['PNG', 'SVG'] },
    offlineReady: true,
    popular: true,
    related: ['wifi-qr-code', 'image-compress'],
    useCases: [
      'Link a printed poster, menu or flyer to a web page.',
      'Share an email address or phone number that people can scan instead of typing.',
      'Add a code to slides or a business card that points to your portfolio.',
    ],
    added: '2026-12-10',
    seo: {
      title: 'QR code generator free — no signup, no expiry, PNG & SVG',
      description:
        'Create QR codes for URLs, text, email and phone. Custom colours, error correction, PNG and SVG download. Codes never expire and have no tracking.',
    },
    howTo: [
      'Choose what the code should contain and fill in the details.',
      'Adjust the colours, size and error correction level. The preview updates as you type.',
      'Download as PNG for documents and websites, or SVG for print.',
    ],
    faq: [
      {
        q: 'Do these QR codes expire?',
        a: 'No. The code contains your content directly — there is no redirect service in between, so it keeps working forever and nobody tracks the scans.',
      },
      {
        q: 'What is error correction?',
        a: 'It lets a code still scan when part of it is damaged or covered. Higher levels are more robust but produce denser codes. “Medium” suits most uses.',
      },
      {
        q: 'Why does my coloured code not scan?',
        a: 'Scanners need strong contrast, with a dark code on a light background. The generator warns you when your colours may be hard to scan.',
      },
    ],
  },
  {
    id: 'wifi-qr-code',
    category: 'generators',
    slug: 'wifi-qr-code',
    name: 'Wi-Fi QR Code',
    description: 'Let guests join your Wi-Fi by scanning a code.',
    intro: 'Create a QR code that connects phones to your Wi-Fi network without typing the password. Your password is only used in this tab to draw the code.',
    icon: 'wifi',
    keywords: ['wifi qr', 'wireless', 'network password', 'guest wifi', 'share wifi'],
    component: 'qr-code',
    preset: { mode: 'wifi' },
    processing: 'local',
    formats: { output: ['PNG', 'SVG'] },
    offlineReady: true,
    related: ['qr-code'],
    useCases: [
      'Let guests join your home Wi-Fi by scanning a code instead of typing a long password.',
      'Print a Wi-Fi code for a café, office or holiday rental.',
      'Share a network without reading the password aloud.',
    ],
    added: '2026-12-10',
    seo: {
      title: 'Wi-Fi QR code generator — share Wi-Fi without typing',
      description:
        'Generate a QR code that joins phones to your Wi-Fi network. Works on iPhone and Android. Your password never leaves your browser.',
    },
    howTo: [
      'Enter the network name (SSID), password and security type.',
      'Check the preview, then download or print the code.',
      'Guests open their camera app, point it at the code and tap to join.',
    ],
    faq: [
      {
        q: 'Is my Wi-Fi password sent anywhere?',
        a: 'No. The code is drawn by JavaScript in your browser; the password is not transmitted or stored.',
      },
      {
        q: 'Which phones can scan it?',
        a: 'The built-in camera apps on iOS 11+ and most Android phones recognise Wi-Fi QR codes.',
      },
      {
        q: 'Which phones can scan a Wi-Fi QR code?',
        a: 'The camera apps on current iPhones and most Android phones recognise Wi-Fi QR codes and offer to join the network. Older phones may need a QR scanner app.',
      },
    ],
  },

  // ───────────────────────────── Developer ─────────────────────────────
  {
    id: 'json-formatter',
    category: 'developer',
    slug: 'json-formatter',
    name: 'JSON Formatter',
    description: 'Pretty-print, validate and minify JSON with precise error locations.',
    intro: 'Format messy JSON into readable, indented text. Errors are pinpointed by line and column. Nothing you paste leaves your browser.',
    icon: 'braces',
    keywords: ['json beautifier', 'pretty print', 'json viewer', 'format json', 'indent json', 'json lint'],
    component: 'json-formatter',
    preset: { mode: 'format' },
    processing: 'local',
    formats: { input: ['JSON'], output: ['JSON'] },
    accepts: ['application/json', '.json'],
    offlineReady: true,
    popular: true,
    related: ['json-validator', 'json-minifier'],
    useCases: [
      'Make a minified API response readable while debugging.',
      'Tidy up a configuration file with consistent indentation before committing it.',
      'Sort object keys alphabetically to make two JSON documents easier to compare.',
    ],
    added: '2026-12-10',
    seo: {
      title: 'JSON formatter & beautifier online — private, no upload',
      description:
        'Format and pretty-print JSON with 2/4-space or tab indentation, key sorting and exact error locations. Runs locally in your browser.',
    },
    howTo: [
      'Paste JSON into the input box, or open a .json file.',
      'Choose an indentation style and whether to sort keys.',
      'Copy the formatted result or download it as a file.',
    ],
    faq: [
      {
        q: 'Is my JSON sent to a server?',
        a: 'No. Parsing and formatting happen in your browser with the built-in JSON parser. That makes it safe for API responses containing tokens or personal data.',
      },
      {
        q: 'Does it support comments or trailing commas?',
        a: 'No — those are not valid JSON. The validator reports exactly where they are so you can remove them.',
      },
      {
        q: 'Are large numbers preserved?',
        a: 'Numbers beyond JavaScript’s safe integer range (about 9 quadrillion) lose precision when parsed. The tool warns you when it detects them.',
      },
    ],
  },
  {
    id: 'json-validator',
    category: 'developer',
    slug: 'json-validator',
    name: 'JSON Validator',
    description: 'Check whether JSON is valid and find the exact line and column of errors.',
    intro: 'Validate JSON and see exactly where it breaks. The validator shows the line, column and the offending text.',
    icon: 'check-check',
    keywords: ['validate json', 'json lint', 'json checker', 'is json valid', 'json error', 'syntax check'],
    component: 'json-formatter',
    preset: { mode: 'validate' },
    processing: 'local',
    formats: { input: ['JSON'] },
    accepts: ['application/json', '.json'],
    offlineReady: true,
    related: ['json-formatter', 'json-minifier'],
    useCases: [
      'Find the exact line and column of the error when an app refuses to load a JSON config file.',
      'Check JSON copied from documentation or a chat before using it in code.',
      'Catch common mistakes such as trailing commas, single quotes or comments, which JSON does not allow.',
    ],
    added: '2026-12-10',
    seo: {
      title: 'JSON validator — find syntax errors by line and column',
      description:
        'Validate JSON instantly and locate syntax errors by line and column. Private: your data is checked in your browser and never uploaded.',
    },
    howTo: ['Paste your JSON or open a file.', 'The result appears as you type.', 'Fix the highlighted location and check again.'],
    faq: [
      {
        q: 'What counts as valid JSON?',
        a: 'Valid JSON follows RFC 8259: double-quoted strings and keys, no trailing commas, no comments, and only true, false, null, numbers, strings, arrays and objects.',
      },
      {
        q: 'Is my data private?',
        a: 'Yes. Validation runs in your browser; nothing is transmitted.',
      },
      {
        q: 'Does it accept JSON with comments (JSONC) or JSON5?',
        a: 'No. It checks strict JSON as defined in RFC 8259, which is what most APIs and parsers expect. Comments, trailing commas and single quotes are reported as errors, with their position.',
      },
    ],
  },
  {
    id: 'json-minifier',
    category: 'developer',
    slug: 'json-minifier',
    name: 'JSON Minifier',
    description: 'Strip whitespace from JSON to make it as compact as possible.',
    intro: 'Remove all unnecessary whitespace from JSON to make payloads and config files smaller. See how many bytes you saved.',
    icon: 'fold-horizontal',
    keywords: ['minify json', 'compact json', 'compress json', 'json one line', 'remove whitespace'],
    component: 'json-formatter',
    preset: { mode: 'minify' },
    processing: 'local',
    formats: { input: ['JSON'], output: ['JSON'] },
    accepts: ['application/json', '.json'],
    offlineReady: true,
    related: ['json-formatter', 'json-validator'],
    useCases: [
      'Reduce the size of JSON embedded in a web page, a request body or a configuration value.',
      'Put JSON on a single line for an environment variable or a command-line argument.',
      'Remove whitespace from data files before shipping them.',
    ],
    added: '2026-12-10',
    seo: {
      title: 'JSON minifier — compact JSON online, privately',
      description: 'Minify JSON by removing whitespace and see the bytes saved. Runs in your browser — free, private and instant.',
    },
    howTo: ['Paste JSON or open a file.', 'The minified version appears instantly.', 'Copy it or download it.'],
    faq: [
      {
        q: 'Does minifying change my data?',
        a: 'No. Only whitespace between tokens is removed; keys, values and order stay the same.',
      },
      {
        q: 'Does minifying change my data?',
        a: 'No. Only whitespace between values is removed; keys, values and their order stay the same. One caveat applies to every JavaScript-based JSON tool: integers larger than 2⁵³ lose precision, and the tool warns you when it finds one.',
      },
    ],
  },

  // ───────────────────────────── Files ─────────────────────────────
  {
    id: 'zip-creator',
    category: 'file',
    slug: 'zip-creator',
    name: 'ZIP Creator',
    description: 'Bundle files and folders into a ZIP archive without uploading them.',
    intro: 'Create a ZIP archive from files and whole folders. Choose a compression level and download — everything happens on your device.',
    icon: 'archive',
    keywords: ['zip files', 'compress files', 'make zip', 'archive', 'bundle', 'zip folder', 'create zip'],
    component: 'zip-creator',
    processing: 'local',
    formats: { input: ['Any file'], output: ['ZIP'] },
    accepts: ['*'],
    offlineReady: true,
    popular: false,
    related: ['image-compress', 'pdf-compress'],
    useCases: [
      'Send many files as a single email attachment or upload.',
      'Keep a whole folder’s structure intact when you share it.',
      'Bundle files into one archive for backup.',
    ],
    added: '2026-12-10',
    seo: {
      title: 'Create ZIP files online free — zip files and folders',
      description:
        'Zip files and folders in your browser with adjustable compression. Nothing is uploaded. Free, no signup, no size limits beyond your device.',
    },
    howTo: [
      'Add files, or choose a whole folder (its structure is kept).',
      'Name the archive and pick a compression level.',
      'Select “Create ZIP” and download it.',
    ],
    faq: [
      {
        q: 'Are my files uploaded?',
        a: 'No. The archive is built in your browser’s memory and downloaded directly.',
      },
      {
        q: 'Why didn’t my photos or videos get smaller?',
        a: 'JPG, MP4, PDF and similar formats are already compressed, so ZIP can’t shrink them much. ZIP is most effective on text, documents and uncompressed data.',
      },
      {
        q: 'How large can the archive be?',
        a: 'The archive is built in memory, so the limit is your device’s RAM. Up to a few gigabytes works on most computers; phones may struggle above a few hundred megabytes.',
      },
    ],
  },

  // ───────────────────────────── Text ─────────────────────────────
  {
    id: 'word-counter',
    category: 'text',
    slug: 'word-counter',
    name: 'Word Counter',
    description: 'Count words, characters, sentences and paragraphs as you type.',
    intro: 'Count words, characters, sentences and paragraphs instantly, with reading and speaking time estimates. Works with any language.',
    icon: 'letter-text',
    keywords: ['count words', 'word count', 'essay length', 'reading time', 'how many words', 'text statistics'],
    component: 'word-counter',
    preset: { focus: 'words' },
    processing: 'local',
    offlineReady: true,
    popular: false,
    related: ['character-counter', 'json-formatter'],
    useCases: [
      'Check an essay, assignment or article against a word limit.',
      'Estimate how long a speech or presentation script takes to read aloud.',
      'Count sentences and paragraphs while editing for readability.',
    ],
    added: '2026-12-10',
    seo: {
      title: 'Word counter — count words and characters online, free',
      description:
        'Count words, characters, sentences and paragraphs instantly, plus reading time and keyword density. Private: your text stays in your browser.',
    },
    howTo: ['Type or paste your text.', 'Statistics update instantly as you type.', 'Use the keyword list to spot overused words.'],
    faq: [
      {
        q: 'How are words counted?',
        a: 'Words are found with your browser’s language-aware text segmenter (Intl.Segmenter), so languages without spaces, such as Japanese or Chinese, are counted sensibly. Numbers count as words; punctuation does not.',
      },
      {
        q: 'How is reading time estimated?',
        a: 'It assumes 238 words per minute for silent reading and 150 for speaking aloud — typical adult averages. Your own pace may differ, so treat it as an estimate.',
      },
      {
        q: 'Is my text saved or sent anywhere?',
        a: 'No. The text exists only in this page; nothing is stored or transmitted.',
      },
    ],
  },
  {
    id: 'character-counter',
    category: 'text',
    slug: 'character-counter',
    name: 'Character Counter',
    description: 'Count characters with and without spaces, and check social media limits.',
    intro: 'Count characters with and without spaces, and see at a glance whether your text fits common limits such as posts, meta descriptions and SMS.',
    icon: 'type',
    keywords: ['count characters', 'letter count', 'character limit', 'tweet length', 'sms length', 'meta description length'],
    component: 'word-counter',
    preset: { focus: 'characters' },
    processing: 'local',
    offlineReady: true,
    related: ['word-counter'],
    useCases: [
      'Keep social media posts, ad copy or SMS messages within character limits.',
      'Check page titles and meta descriptions before publishing a website.',
      'Count characters with or without spaces for forms that limit either.',
    ],
    added: '2026-12-10',
    seo: {
      title: 'Character counter — count characters online, free',
      description:
        'Count characters with or without spaces and check limits for X/Twitter, SMS, meta descriptions and more. Instant and private.',
    },
    howTo: ['Type or paste your text.', 'Watch the counters and limit bars update as you type.'],
    faq: [
      {
        q: 'Do emoji count as one character?',
        a: 'The main count treats each visible symbol (grapheme), including most emoji, as one character. Some platforms count emoji as two, so the tool also shows the UTF-16 length that many of them use.',
      },
      {
        q: 'Is my text private?',
        a: 'Yes. Counting happens in your browser and nothing is transmitted or saved.',
      },
      {
        q: 'How are emoji counted?',
        a: 'As people see them: an emoji such as 👍🏽 counts as one character, even though it is made of several code points. The UTF-16 length that some platforms count instead is shown separately.',
      },
    ],
  },
]
