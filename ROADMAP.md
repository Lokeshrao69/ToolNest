# Roadmap

Tools ship only when they are reliable and tested. Until then they stay out of the registry, so nothing unfinished is ever listed.

## Done
- **Phase 1 – Foundation:** registry, design system, homepage, search and command palette, categories, dark mode, favorites and recents.
- **Phase 2 – Flagship tools:** Merge, Split and Compress PDF, PDF↔image, image compress/resize/convert, QR code, JSON formatter, ZIP creator, word counter.
- **Phase 5 – Differentiation (for current tools):** tool chaining, smart file suggestions, device-aware processing, PWA with offline support.
- **Phase 6 (partial):** prerendered SEO, CSP and headers, Lighthouse checks, CI, documentation.

## Next
1. **Cross-browser:** add Firefox and WebKit to Playwright, and check the image encoder fallbacks in Safari.
2. **PDF, Phase 3/4:** rotate, reorder, delete or extract pages (a shared page-grid component), page numbers, watermark, text extraction (pdf.js), metadata viewer/remover, page-level reorder in Merge, OCR (Tesseract.js, lazy-loaded with language data), PDF comparison.
3. **Image:** EXIF viewer/remover, crop, rotate/flip, colour picker and palette, Base64, watermark, favicon generator, pixelate/blur, social media sizes, GIF maker, OCR, background removal (needs a lightweight model with a compatible licence, lazy-loaded).
4. **Video/audio:** FFmpeg.wasm (single-thread core as the fallback; multithreading needs `Cross-Origin-Opener-Policy: same-origin` plus `Cross-Origin-Embedder-Policy: require-corp`, applied only to `/video/*` and `/audio/*`), with progress, cancellation and device warnings. Waveform trimming via Web Audio.
5. **Files:** ZIP extractor (limits on path traversal, entry count and decompressed size), hashes (SubtleCrypto), CSV↔JSON (Papa Parse), file comparison, duplicate finder, batch rename.
6. **Text/developer:** case converter, find and replace, diff, Markdown preview (DOMPurify), YAML/XML/HTML/CSS/JS/SQL formatters (Prettier standalone, lazy-loaded), Base64/URL encoding, JWT decoder (clearly "does not verify the signature"), UUID, timestamps, regex tester, cron builder, HTTP status codes, colour converter.
7. **Calculators/generators:** percentage, age, date difference, GPA/CGPA (configurable scales), EMI, discount, GST, tip/split, unit and storage converters, aspect ratio, password generator (`crypto.getRandomValues`), random number/name picker, barcode, palette and gradient generators.
8. **Launch:** set `VITE_SITE_URL`/`VITE_REPO_URL`, connect Cloudflare Pages, submit the sitemap to search engines.
