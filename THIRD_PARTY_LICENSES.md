# Third-party licences

Runtime code shipped to browsers. All licences are permissive and compatible with commercial use. Run `npm ls --omit=dev` to see the exact dependency tree.

| Package | Version | Licence | Used for |
|---|---|---|---|
| react, react-dom | 19.3.1 | MIT | UI |
| react-router | 8.5.4 | MIT | Routing |
| lucide-react | 1.89.0 | ISC | Icons |
| @cantoo/pdf-lib (fork of pdf-lib) | 2.11.1 | MIT | Creating and modifying PDFs, decryption |
| ↳ culori · node-html-better-parser · tslib | — | MIT · MIT · 0BSD | pdf-lib dependencies |
| pdfjs-dist (Mozilla pdf.js) | 6.5.438 | Apache-2.0 | Rendering PDFs (thumbnails, PDF→image, strong compression). Its bundled CMaps and standard fonts carry their own permissive licences (see `node_modules/pdfjs-dist/LICENSE` and the files in `cmaps/` and `standard_fonts/`) |
| fflate | 0.8.4 | MIT | ZIP creation |
| qrcode | 1.5.4 | MIT | QR codes |
| ↳ dijkstrajs · pngjs | — | MIT | qrcode dependencies |
| @vercel/analytics | 2.0.1 | MIT | Page-view counting on Vercel deployments (loads Vercel's script from the same domain) |
| @fontsource-variable/geist (Geist by Vercel) | 5.3.1 | SIL OFL 1.1 | UI typeface |

Development-only tools (Vite, TypeScript, Tailwind CSS, Vitest, Playwright, ESLint) are not shipped to users. `npm audit --omit=dev` reported 0 vulnerabilities on 2026-12-10.
