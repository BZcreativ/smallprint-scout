# SmallPrint Scout — "Wait, what am I signing?"

**Built for #BuildHybridAI 2026** · **Firebase AI Logic** + **Gemini Nano** + **Gemini with Google Search Grounding**

- **Live App:** <https://smallprint-scout.web.app>
- **Source & Chrome Extension (`v0.1.4`):** <https://github.com/BZcreativ/smallprint-scout>
- **License:** Apache-2.0

---

## The Problem

People click **"Agree"** in four seconds because subscription agreements, free trials, and privacy notices bury auto-renewals, fee increases, cancellation barriers, and AI training rights thousands of words deep — while pasting private agreements into a cloud AI leaks personal details.

---

## Hybrid Privacy Architecture (`Firebase AI Logic`)

| Path | `InferenceMode` | Privacy Guarantee |
|---|---|---|
| **Private Scan (Default)** | `ONLY_ON_DEVICE` (Gemini Nano in Chrome 139+) | Agreement text **never leaves the device** (0 network requests for the scan). |
| **Redacted Cloud Scan** | `PREFER_ON_DEVICE` / Cloud Fallback (`gemini-3.8-flash` → `gemini-3.5-flash-lite`) | Client masks emails, cards, phones, postcodes, IDs & names first (`[REDACTED_…]`); prices & deadlines stay intact for approval. |
| **Grounded Research** | `ONLY_IN_CLOUD` + Google Search Grounding | Approved, redacted clauses checked against **UK** (CRA 2015 / DMCC 2024) or **US** (FTC / ROSCA) guidance with live web sources. |

```mermaid
flowchart LR
  Input["Web Page / Extension v0.1.4 / Local PDF"] --> Route{"Gemini Nano Ready?"}
  Route -- "Yes (Default)" --> Local["ONLY_ON_DEVICE (Gemini Nano)"]
  Route -- "Cloud Choice / No Nano" --> Gate["Local PII Redaction Gate + User Approval"]
  Gate --> Cloud["Firebase AI Logic Cloud (App Check + Remote Config)"]
  Local --> Verify["Client Quote Verifier + Criticality Meter"]
  Cloud --> Verify
  Verify --> Research["ONLY_IN_CLOUD + Google Search Grounding"]
  Verify -. "Summary labels only (optional sign-in)" .-> DB["Cloud Firestore (Strict Security Rules)"]
```

---

## Key Capabilities

- **Verbatim Quote Verification + Show in Text:** Every finding is checked word-for-word against your original document on the client, with `<mark>` context highlighting or an honest **Unverified quote** badge.
- **Chrome Side-Panel Extension (`v0.1.4`):** Opt-in per-site auto-detection (EN/FR/DE/ES/IT heuristics) inside a closed Shadow DOM overlay, fetching linked HTML & **PDF** policies (extracted 100% locally via `pdfjs-dist`).
- **Criticality Meter, Audit Report & Action Drafts:** 3-segment risk banner, one-click Markdown report copy, and editable **Cancel / Clarify / Negotiate** drafts.
- **Zero-Secret Storage:** Protected by Firebase App Check (`reCAPTCHA Enterprise` limited-use tokens), Remote Config (`cloud_model`), and immutable Firestore rules storing **only** summary labels (`overallRisk`, `categories`, `findingCount`, `route`).

> **Disclaimer:** *SmallPrint Scout provides informational contract triage, not legal advice. Always check the original document and official consumer guidance.*
