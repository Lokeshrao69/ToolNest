/**
 * Guides: original, practical articles about tasks the site's tools solve. Content is plain data
 * (no HTML strings), rendered by GuidePage. Only add a guide when it is genuinely useful and links
 * to tools that exist; every `tools` id is checked by the unit tests.
 */
export interface GuideSection {
  heading: string
  paragraphs?: string[]
  /** Rendered as an ordered list. */
  steps?: string[]
  /** Rendered as an unordered list. */
  points?: string[]
  /** Optional call to action: a tool id. */
  tool?: string
}

export interface Guide {
  slug: string
  title: string
  /** Meta description and card text. */
  description: string
  published: string
  updated?: string
  /** Tool ids used in or relevant to the guide (linked at the end). */
  tools: string[]
  intro: string
  sections: GuideSection[]
}

export const guides: Guide[] = [
  {
    slug: 'compress-pdf-without-losing-quality',
    title: 'How to compress a PDF without losing too much quality',
    description:
      'Why some PDFs are huge, which compression method suits which document, and how to shrink a PDF in your browser without uploading it.',
    published: '2026-12-10',
    tools: ['pdf-compress', 'pdf-split', 'image-compress', 'jpg-to-pdf'],
    intro:
      'A PDF is a container. Whether it can be made much smaller depends on what is inside it, so the first step is to understand where the size comes from.',
    sections: [
      {
        heading: 'Where the size of a PDF comes from',
        points: [
          'Scanned pages and photos: each page is stored as an image, often at a high resolution. These files are usually the biggest and shrink the most.',
          'Embedded fonts: documents exported from word processors often include whole font files.',
          'Document structure: page objects, bookmarks and metadata. This part is usually small, but older or badly written PDF software stores it inefficiently.',
        ],
      },
      {
        heading: 'Two kinds of compression',
        paragraphs: [
          'Lossless compression rewrites the file more efficiently without changing what you see. Text stays selectable, links keep working and nothing is resampled. It is always safe, but the saving is often modest, and sometimes there is nothing to save.',
          'Lossy compression renders every page as an image at a lower resolution and stores it as JPG. It can shrink scanned documents dramatically, but the text is no longer selectable or searchable, and links and form fields are lost. Use it for scans and for documents you only need to view or print, not for forms or contracts you still need to edit.',
        ],
      },
      {
        heading: 'How to compress a PDF with UsePDFTools',
        steps: [
          'Open Compress PDF and add your file. It is read by your browser and is not uploaded.',
          'Start with the lossless option and check the size of the result.',
          'If it is still too big and the document is a scan or a print-only document, choose strong compression and a resolution. 150 DPI is good for reading on screen; choose 200 DPI if people will print it.',
          'Compare the size shown for the result with your limit, then download.',
        ],
        tool: 'pdf-compress',
      },
      {
        heading: 'When compression is not enough',
        points: [
          'Send only the pages that matter: Split PDF can extract a range of pages into a new, smaller file.',
          'If you are creating the PDF from photos, compress the photos first, then turn them into a PDF with JPG to PDF.',
          'If the file has to stay editable, ask whoever created it to export it again with “reduce file size” or a lower image quality setting in the original program.',
        ],
      },
    ],
  },
  {
    slug: 'jpg-png-webp-which-format',
    title: 'JPG, PNG or WebP? How to choose the right image format',
    description:
      'What JPG, PNG and WebP are each good at, when converting helps (and when it doesn’t), and how to convert images in your browser for free.',
    published: '2026-12-10',
    tools: ['jpg-to-png', 'png-to-jpg', 'webp-converter', 'image-convert', 'image-compress'],
    intro:
      'Picking the right image format can make a file several times smaller or noticeably sharper. Here is a practical way to choose.',
    sections: [
      {
        heading: 'The short version',
        points: [
          'JPG: photos. Small files, no transparency, and some quality is lost each time it is saved.',
          'PNG: screenshots, logos, diagrams and anything with transparency or sharp edges. Lossless, but photos become large.',
          'WebP: websites. Smaller than JPG and PNG at similar quality, with transparency support. All current browsers show it, but some older programs can’t open it.',
        ],
      },
      {
        heading: 'What converting can and cannot do',
        paragraphs: [
          'Converting a JPG to PNG does not bring back detail that JPG compression has already removed; it only stops further loss and usually makes the file bigger. It is useful when an app or print service requires PNG, or when you will edit and re-save an image many times.',
          'Converting a PNG photo to JPG often makes it many times smaller. Transparent areas cannot be kept, so they are filled with a background colour you choose.',
        ],
      },
      {
        heading: 'How to convert images with UsePDFTools',
        steps: [
          'Open the converter for your target format, for example JPG to PNG or PNG to JPG, or the general Image Converter.',
          'Add one image or a whole batch. Images are converted by your browser and are not uploaded.',
          'For JPG and WebP output, adjust the quality if needed and compare the result with the original using the slider.',
          'Download images one by one or all at once as a ZIP.',
        ],
        tool: 'image-convert',
      },
      {
        heading: 'Tips',
        points: [
          'For a website, WebP at a quality of about 75–85 is a good starting point for photos.',
          'Keep the original file. Converting back and forth between lossy formats loses a little quality every time.',
          'If a file is too big rather than the wrong format, compress it instead of converting it.',
        ],
      },
    ],
  },
  {
    slug: 'get-image-under-upload-size-limit',
    title: 'How to reduce a photo to 100 KB or any upload limit',
    description:
      'Application forms and portals often reject photos over 50, 100 or 200 KB. Here is how to reduce an image to a target size while keeping it as sharp as possible.',
    published: '2026-12-10',
    tools: ['image-compress', 'image-resize', 'image-convert'],
    intro:
      'Exam registrations, job portals and government forms often require a photo or a scanned signature under a specific size. Phone photos are usually several megabytes, so they need to be reduced.',
    sections: [
      {
        heading: 'Size depends on two things',
        paragraphs: [
          'The file size of a photo depends mostly on its dimensions in pixels and on how strongly it is compressed. A 4000 × 3000 photo can’t reach 100 KB with good quality, but the same photo at 1200 × 900 can do so easily.',
          'So when the limit is tight, reduce the dimensions first and then the quality, rather than squeezing a huge image with extreme compression.',
        ],
      },
      {
        heading: 'How to hit a target size with UsePDFTools',
        steps: [
          'Open Compress Image and add your photo. It is processed by your browser and never uploaded.',
          'Choose JPG as the output if the form requires JPG; many forms do.',
          'Enter the limit in “Maximum file size (KB)”, leaving a little margin, for example 95 KB for a 100 KB limit.',
          'The tool searches for the highest quality that fits. If the photo can’t fit at its current size, it is scaled down until it does.',
          'Check the preview, then download.',
        ],
        tool: 'image-compress',
      },
      {
        heading: 'If the form also specifies dimensions',
        paragraphs: [
          'Some forms ask for exact dimensions, such as 600 × 600 pixels. Resize the image to those dimensions first with Resize Image, then compress it to the size limit.',
        ],
        tool: 'image-resize',
      },
      {
        heading: 'Common problems',
        points: [
          'The form says “invalid format”: make sure the file really is a JPG, not a renamed PNG or HEIC. Convert it with the Image Converter.',
          'The photo looks blurry: the limit is very small for its dimensions. Crop away unnecessary background before compressing so more of the budget goes to the face or document.',
        ],
      },
    ],
  },
  {
    slug: 'create-a-qr-code',
    title: 'How to create a QR code that works reliably',
    description:
      'How to make a free QR code for a link, text or Wi-Fi network, how to choose size, colours and error correction, and how to test it before printing.',
    published: '2026-12-10',
    tools: ['qr-code', 'wifi-qr-code'],
    intro:
      'A QR code stores text, usually a web address, in a pattern of squares that phone cameras can read. Making one takes seconds; making one that scans reliably in print takes a little care.',
    sections: [
      {
        heading: 'Static codes don’t expire',
        paragraphs: [
          'Some QR services encode a short link to their own server, which then redirects to your page. If that service stops or starts charging, the printed code stops working. UsePDFTools encodes your content directly in the code, so it works for as long as your link does, with no redirect and no tracking.',
          'The trade-off is that the content can’t be changed after printing. To be able to change the destination later, encode a link on a website you control and redirect it there.',
        ],
      },
      {
        heading: 'How to make a QR code with UsePDFTools',
        steps: [
          'Open the QR Code Generator and choose what to encode: a link, text, email, phone number or Wi-Fi network.',
          'Enter the content. The preview updates as you type.',
          'Optionally change the colours and the error correction level.',
          'Download a PNG for screens and documents, or an SVG for print, which stays sharp at any size.',
        ],
        tool: 'qr-code',
      },
      {
        heading: 'Make it scan reliably',
        points: [
          'Keep strong contrast: a dark code on a light background. Inverted or low-contrast colours fail on many phones; the generator warns you about low contrast.',
          'Leave the quiet zone, the empty margin around the code, intact.',
          'Print it large enough: about 2 × 2 cm is a practical minimum for scanning from close up, and larger for posters read from a distance.',
          'Shorter content makes a simpler code that scans more easily.',
          'Test it with two or three different phones before printing many copies.',
        ],
      },
      {
        heading: 'Wi-Fi codes',
        paragraphs: [
          'A Wi-Fi QR code contains the network name, the password and the security type, so guests can join by scanning. Anyone who can photograph the code can read the password, so only display it where you would also tell people the password.',
        ],
        tool: 'wifi-qr-code',
      },
    ],
  },
  {
    slug: 'format-json-and-fix-errors',
    title: 'How to format JSON and fix the most common JSON errors',
    description:
      'Make JSON readable, find syntax errors by line and column, and fix trailing commas, single quotes, comments and other common mistakes.',
    published: '2026-12-10',
    tools: ['json-formatter', 'json-validator', 'json-minifier'],
    intro:
      'JSON is strict. A single misplaced comma makes the whole document invalid, and error messages such as “Unexpected token” rarely say where the problem is. Here is how to find and fix it quickly.',
    sections: [
      {
        heading: 'Format JSON to make it readable',
        steps: [
          'Paste your JSON into the JSON Formatter, or open a .json file. It is parsed in your browser, so API keys and private data never leave your computer.',
          'Choose the indentation, 2 or 4 spaces or tabs, and optionally sort keys alphabetically.',
          'Copy the result or download it as a file.',
        ],
        tool: 'json-formatter',
      },
      {
        heading: 'The most common errors',
        points: [
          'Trailing commas: [1, 2, 3,] or {"a": 1,} are allowed in JavaScript but not in JSON. Remove the last comma.',
          'Single quotes: JSON strings and keys must use double quotes, as in "name", not ’name’.',
          'Unquoted keys: {name: "x"} must be {"name": "x"}.',
          'Comments: // and /* */ are not part of JSON. Remove them or use a format that allows them, such as JSONC, in tools that support it.',
          'Special values: NaN, Infinity and undefined are not valid JSON. Use null or a string.',
          'Unescaped characters: a line break or a double quote inside a string must be escaped.',
        ],
      },
      {
        heading: 'Find the exact position of an error',
        paragraphs: [
          'The JSON Validator reports the line and column of the first problem and explains the most likely cause, for example a trailing comma. Fix that one, and the next error, if any, is reported.',
        ],
        tool: 'json-validator',
      },
      {
        heading: 'Large numbers',
        paragraphs: [
          'JavaScript, and therefore every browser-based JSON tool, stores numbers as 64-bit floating point. Integers larger than 9,007,199,254,740,991 (2⁵³ − 1), such as some database IDs, lose precision when parsed. UsePDFTools detects this and warns you, so you know not to rely on the reformatted value. APIs often send such IDs as strings for this reason.',
        ],
      },
    ],
  },
]

export function getGuide(slug: string): Guide | undefined {
  return guides.find((g) => g.slug === slug)
}

export const guidePath = (g: Guide) => `/guides/${g.slug}`
