# Contributing

Thanks for helping. A few principles keep EverythingTool trustworthy:

1. **No uploads by default.** Process data in the browser. If a feature truly needs a server, open an issue first; such tools must be clearly labelled and must not use the "Processed on your device" badge.
2. **No placeholders.** Don't add a tool to `src/registry/tools.ts` until it works and has tests that check real output.
3. **Honest copy.** Descriptions and FAQs must match actual behaviour, including limitations. Never fake statistics or reviews, and never claim lossless processing for something that isn't.
4. **Lazy-load heavy code.** The homepage must never download PDF, video or ML engines.
5. **Accessibility.** Keyboard operable, labelled controls, visible focus, at least 4.5:1 text contrast, and respect for `prefers-reduced-motion`.

## Workflow
```bash
npm install
npm run dev
npm run check   # typecheck, lint, unit tests, build, E2E (run `npx playwright install chromium` once)
```
See [ARCHITECTURE.md](ARCHITECTURE.md#adding-a-tool) for the step-by-step guide to adding a tool. Update [IMPLEMENTATION_STATUS.md](IMPLEMENTATION_STATUS.md) in the same pull request.

## Style
TypeScript strict, no `any` unless justified, small components, and processing logic in `src/lib` (framework-free, unit tested). Name files after what they export.

## Security
Please report vulnerabilities privately, not in public issues.
