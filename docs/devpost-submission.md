# Devpost Submission Copy — SmallPrint Scout (#BuildHybridAI 2026)

Ready-to-paste copy for all fields on the [Devpost submission form](https://firebasehybridaihackathon.devpost.com/). Before hitting final submit, fill in the two remaining live links/metrics marked in brackets (`[ADD RUN 1 SCORE FROM docs/eval-log.md]` and `[ADD YOUTUBE URL AFTER RECORDING]`).

---

## Form Fields

- **Project Name:** `SmallPrint Scout`
- **Tagline (≤60 chars):** `Private-first terms scanner with redacted cloud research` *(56 chars)*
- **Elevator Pitch (short summary):**
  > SmallPrint Scout uses Firebase AI Logic (`ONLY_ON_DEVICE`, `PREFER_ON_DEVICE`, and `ONLY_IN_CLOUD` + Google Search grounding) so everyday consumers can spot hidden auto-renewals, fee hikes, and data-sharing clauses privately in Chrome — escalating to cloud Gemini only after client-side PII masking and explicit approval.
- **Platform:** `Web (Chrome)`
- **Built With:**
  `firebase`, `firebase-ai-logic`, `gemini-nano`, `gemini`, `google-search-grounding`, `firebase-app-check`, `firebase-remote-config`, `cloud-firestore`, `firebase-auth`, `firebase-hosting`, `react`, `typescript`, `vite`, `chrome-extension`, `pdfjs-dist`
- **Links:**
  - **Try it out (Hosted Web App):** `https://smallprint-scout.web.app`
  - **Source Code (GitHub):** `https://github.com/BZcreativ/smallprint-scout`
  - **Chrome Extension Release (`v0.1.4` zip):** `https://github.com/BZcreativ/smallprint-scout/releases/tag/v0.1.4`
  - **Demo Video (YouTube, public, ≤ 3 min):** `[ADD YOUTUBE URL AFTER RECORDING]`

---

## Project Story (Main Description Body)

### Inspiration

Most people click "Agree" in four seconds on gym memberships, SaaS trials, streaming subscriptions, and AI content licences because nobody has time to read 6,000 words of dense terms — and pasting a contract containing your name, address, email, or payment reference into a public cloud chatbot creates its own privacy risk.

We wanted a consumer tool where **private on-device triage is the default** and **cloud AI is opt-in, visibly redacted, and verifiable** rather than a black box.

### What it does

SmallPrint Scout reads subscription agreements, free trials, cookie/consent overlays, and privacy/AI clauses (via paste, local PDF upload, or our companion Chrome side-panel extension) and highlights practical traps:

1. **Private on-device scan (default, `ONLY_ON_DEVICE`):** Runs Gemini Nano directly inside desktop Chrome through Firebase AI Logic. No agreement text leaves the machine, and long policies (up to 120,000 characters) automatically chunk along paragraph boundaries (`chunkText` / `runLongScan`) with risk-signal chunk prioritization.
2. **Transparent Redaction Gate (`redact.ts`):** When the user chooses **Scan with cloud (redacted)** — or uses any browser without Gemini Nano — emails, card numbers, labelled account IDs, phone numbers, postcodes, and labelled names are masked locally as `[REDACTED_…]` while preserving prices, notice windows, and deadlines. An editable preview shows the exact payload and item count before anything is sent.
3. **Verifiable findings & criticality meter:** Returns up to 3 prioritized findings (`HIGH` / `WATCH` / `INFO`) plus extracted **Key dates**, an overall **Criticality meter** banner, **Show in text** `<mark>` source-context highlighting, and **Copy audit report**. Every quote is checked verbatim against the scanned text (`verifyQuotes`), flagging any mismatch with an honest `Unverified quote — check the original` chip instead of presenting hallucinated wording as fact.
4. **Grounded Cloud Research (`ONLY_IN_CLOUD` + Google Search):** Escalates approved, redacted text to Gemini with Google Search grounding for **UK** (Consumer Rights Act 2015 & DMCC Act 2024) or **US** (FTC Act §5, ROSCA & state auto-renewal laws) consumer guidance, rendering four structured Markdown sections, clickable source links, and the Search Suggestions widget in a sandboxed iframe.
5. **Actionable message drafts:** Generates editable **Cancel**, **Clarify**, or **Negotiate** messages on-device or via explicit redacted cloud consent, ready to copy and send.
6. **Companion Chrome Side-Panel Extension (`v0.1.4`):** Offers opt-in per-site auto-detection (`optional_host_permissions`, EN/FR/DE/ES/IT keyword heuristics) that overlays consent popups and policy links using a closed Shadow DOM, fetches linked HTML/PDF policies (`pdfjs-dist`), and feeds selected clauses directly into the hosted app.

*(Disclaimer: SmallPrint Scout is an informational triage tool, not legal advice. Users should always check the original agreement and official consumer guidance.)*

### How we built it

- **Firebase AI Logic (`src/firebase/models.ts`):** Configures explicit single-purpose model handles: `models.local` / `models.localSlim` / `models.draftLocal` (`InferenceMode.ONLY_ON_DEVICE`), `models.hybrid` / `models.draftHybrid` (`InferenceMode.PREFER_ON_DEVICE`), and `models.cloudTriage` / `models.grounded` (`ONLY_IN_CLOUD`, with `{ googleSearch: {} }` for research) plus transient fallback to `gemini-3.5-flash-lite` on timeout, `500`/`502`/`503`/`504`, high demand, or `429`.
- **Same JSON schema across local and cloud (`src/domain/schema.ts`):** Passes `triageSchema` as `responseConstraint` (with `omitResponseConstraintInput: true` and metadata stripped to respect Nano's token budget) on-device and as `responseSchema` in cloud, returning the identical JSON structure and reading `response.inferenceSource` honestly (`ON_DEVICE`, `IN_CLOUD`, or `UNKNOWN`).
- **Firebase App Check (`useLimitedUseAppCheckTokens: true`):** Every AI Logic request attaches a limited-use App Check token backed by reCAPTCHA Enterprise in production (`src/firebase/app.ts`).
- **Firebase Remote Config (`src/firebase/remote-config.ts`):** Fetches `cloud_model` (default `gemini-3.8-flash`) at startup so the cloud model can be updated without redeploying.
- **Firebase Auth + Label-Only Cloud Firestore (`firestore.rules`, `src/firebase/scans.ts`):** Optional Google Sign-In stores only minimal scan labels (`documentType`, `overallRisk`, `categories`, `findingCount`, `route`, `createdAt`) under `users/{uid}/scans`. Strict Security Rules validate every field type and range, keep scans immutable, and ensure no raw contract text or quotes are ever persisted.
- **Performance & Client Architecture (React 19 + TypeScript + Vite):** Route/screen lazy loading, on-demand Firestore and `pdfjs-dist` dynamic imports, and strict TypeScript/domain separation.

### Challenges we ran into

- **On-device token window & schema verbosity:** `Schema#toJSON()` includes OpenAPI metadata (`nullable`, verbose `description`) that inflated Prompt API input usage and triggered `QuotaExceededError`. Stripping constraint metadata plus adding a slim fallback schema (`slimResponseConstraint`) and paragraph-level chunking resolved it.
- **Graceful browser fallback & App Check latency:** Browsers without Chrome 139+ Nano still needed first-class triage, and transient cloud 500/503/high-demand responses or reCAPTCHA token minting can stall single requests. We paired an honest UI route badge (`route-unknown` never masquerades as on-device) with a bounded primary timeout (`35s`), transient cooldown, and `gemini-3.5-flash-lite` fallback within a shared `90s` window.
- **PDF policies & extension CSP boundaries:** Many real Terms links point to PDF files (`application/pdf`, `%PDF-1.3`) that previously pasted raw binary bytes, while clipboard copy inside an extension side-panel iframe was blocked without iframe permissions. We added lazy local `pdfjs-dist` extraction, binary rejection in `validateInput()`, transferable ArrayBuffer messaging, and explicit `allow="language-model; clipboard-write"` iframe permissions in Extension `v0.1.4`.

### Accomplishments that we're proud of

- **127 automated unit & extension tests passing** across 17 Vitest suites (`npm test`), **0 lint warnings/errors** (`oxlint` across 58 files), and strict Firestore Security Rules unit tests covering every summary field.
- **59% initial bundle reduction:** Deferred Firestore and lazy-loaded screens/PDF worker chunks so the initial entry script stays `408.45 kB` (`126.76 kB` gzip) and Vite builds in `~320 ms`.
- **12-case prompt evaluation suite (`?eval=1`):** `[ADD RUN 1 SCORE FROM docs/eval-log.md]` (target: ≥ 10/12 pass across trap, benign-control, and insufficient-excerpt cases, and ≥ 80% verified verbatim quotes).
- **Zero-secret privacy discipline:** Personal contract text never hits Firestore, cloud calls always pass through an inspectable redaction preview, and 100% of GitHub community standards are met.

### What we learned

Designing hybrid AI cleanly is mostly a UX honesty problem: users need to see *which* model actually ran (`response.inferenceSource`), *exactly* what masked payload crosses the boundary before consenting, and *whether* a returned quote genuinely exists verbatim in the source agreement.

### What's next

- Chrome Web Store publication of the companion side-panel extension (`v0.1.4`).
- Multi-document comparison (e.g., comparing revised Terms updates side-by-side locally).
- Additional jurisdiction presets (EU Digital Services / Unfair Contract Terms Directive, California ARL specifics).

### Built during the submission period (11–30 Nov 2026)

Every component in [`BZcreativ/smallprint-scout`](https://github.com/BZcreativ/smallprint-scout) — the pure-TypeScript domain/redaction/quote-verification/PDF engine, Firebase AI Logic hybrid/local/grounded wrappers, React UI screens, Firestore security rules, 12-case evaluation harness, Vitest test suite, Chrome side-panel extension (`v0.1.4`), and documentation — was created during the 11–30 November 2026 hackathon period.

---

## Testing Instructions for Judges (Ready to Paste)

1. **Web App (Works in ANY modern browser — no Chrome flag needed):**
   - Open <https://smallprint-scout.web.app> (desktop Chrome, Safari, or Firefox).
   - Click **Gym membership** (Sample 1) — optionally paste a fake name/email/phone/postcode/card to test PII masking — then click **Scan with cloud (redacted)**.
   - Inspect the **Redaction Gate**: personal identifiers become `[REDACTED_…]` while prices (`£1.00`, `£64.99/month`, `£49.00`) and notice windows remain intact. Click **Confirm & send this text to Google Gemini**.
   - On Results, check the **Google Cloud (redacted text)** route badge, the 3-segment **Criticality meter**, **Show in text** `<mark>` highlight, **Copy audit report**, **Research in cloud** (pick UK or US to view 4 Markdown sections, web sources, and Google Search suggestions), **Draft a message**, and **Upload PDF** (extracts PDF text 100% locally via `pdfjs-dist`).
   - Optionally **Sign in with Google** in the header to store label-only history summaries in Firestore.

2. **Private On-Device Path (Chrome Desktop 139+ with Gemini Nano):**
   - Requires desktop Chrome **139 or newer** with at least 22 GB free disk space.
   - Open `chrome://flags/#prompt-api-for-gemini-nano-multimodal-input`, set it to **Enabled**, and relaunch Chrome.
   - Visit <https://smallprint-scout.web.app> and click **Enable private on-device AI** once to download the on-device model.
   - Open Chrome DevTools **Network** tab, load a sample or PDF, and click **Private Scan**: results display the **On this device** badge while the scan itself makes zero network requests.

3. **Companion Chrome Side-Panel Extension (`v0.1.4`):**
   - Download `smallprint-scout-extension-v0.1.4.zip` from <https://github.com/BZcreativ/smallprint-scout/releases/tag/v0.1.4> and unzip it (or load the repo's `extension/` folder directly).
   - Open `chrome://extensions`, enable **Developer mode**, click **Load unpacked**, and select the unzipped folder containing `manifest.json`.
   - Pin/open the SmallPrint Scout side panel on any signup/terms page, toggle **Auto-detect on this site** (opt-in permission), click **Scan** on a detected Terms/Privacy HTML or PDF link, or highlight text and right-click → **Scan selection**.

4. **12-Case Prompt Evaluation Suite (`?eval=1`):**
   - Open <https://smallprint-scout.web.app/?eval=1> and click **Run the 12 cases on this device** (Nano-enabled Chrome) or **Run the 12 cases in cloud (redacted)**.

---

## Devpost Screenshot Gallery Checklist

Upload these screenshots from `docs/screenshots/` on Devpost:

1. `docs/screenshots/01-input-screen.png` — Input screen with Sample 1 loaded, honest browser capability notice, Upload PDF button, and disclaimer.
2. `docs/screenshots/02-redaction-gate.png` — Redaction Gate showing 5 PII items masked while prices and deadlines remain readable prior to approval.
3. `[ADD 03-results-criticality.png AFTER REAL-BROWSER RUN]` — Results screen with Criticality meter, verified quotes, and **Show in text** `<mark>` highlight.
4. `[ADD 04-cloud-research.png AFTER REAL-BROWSER RUN]` — Grounded UK Cloud Research screen with 4 sections, Web sources, and Google Search suggestions.
5. `[ADD 05-draft-message.png AFTER REAL-BROWSER RUN]` — Editable cancellation/negotiation draft ready to copy.
