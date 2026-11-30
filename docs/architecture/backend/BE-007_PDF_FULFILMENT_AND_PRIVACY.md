# BE-007 — Paid PDF Fulfilment, Preview Consistency and Transient Content Lifecycle

**Squad:** Backend + Database  
**Status:** PROPOSED — temporary recovery storage requires Security and owner approval  
**Date:** 2026-11-30  
**Implementation:** Not started

## 1. Non-negotiable requirements

- Complete PDF is generated only after independently verified captured payment and active entitlement.
- Preview must be partial and must not expose the complete paid artifact.
- Preview and final PDF must use the same canonical composition rules/version.
- Customer answers and PDF bytes are not permanently stored by default.
- No answer text or PDF content in PostgreSQL business tables, logs, analytics, creator/admin reports or URLs.
- A paid customer can retry fulfilment without paying again.
- Closing a browser tab must not destroy the durable paid entitlement.
- A generation/network failure must not change a paid order to unpaid/failed.
- Refund/chargeback entitlement treatment follows approved Payments/owner policy.

## 2. Current-state migration issue

The existing frontend creates the complete PDF in the browser through jsPDF:
- downloadPdf() builds the complete letter and calls pdf.save().
- shareLetter() builds the complete PDF Blob and shares it, with download fallback.

Both paths bypass payment. They must be removed/disabled in the paid product. A frontend-only paywall is not a security boundary because the full PDF-generation code is shipped to the browser.

The existing question bank, recipient interpolation and three visual styles may be reused. The full-PDF renderer must move to the backend.

## 3. Canonical content model

The customer session contains:
- recipient_type
- recipient_name
- template_id (Classic, Romantic Blush or Minimal)
- question_bank_version
- exactly seven selected question IDs
- answer map keyed by selected question ID
- optional user edits to assembled letter, only if UI/UX and owner retain this feature

The server validates:
- exactly seven unique question IDs from an approved bank version
- recipient type allowlist
- trimmed and bounded recipient name
- bounded answer length (current UI uses 1,200 characters per answer; final limit is cross-squad decision)
- only selected question IDs have answers
- valid template ID
- control characters and unsafe filename input are normalized/rejected

Answers are content, not commands. Treat them as untrusted plain text. Escape/encode all PDF text; do not interpret HTML, Markdown, script or file paths from answers.

## 4. Preview and final consistency

### 4.1 Canonical composition service

Create one backend letter-composition specification/service:
1. Load an immutable question bank version.
2. Resolve the seven selected prompt IDs.
3. Interpolate recipient name.
4. Pair prompts with non-empty answers.
5. Apply approved ordering and omission rules.
6. Generate a canonical content representation.
7. Render preview and final PDF from that representation.

Do not maintain separate business logic for preview and PDF. Template styling may differ, but text content/order must match.

The current frontend allows editing the complete generated letter in a textarea. This is a product decision that UI/UX/owner must resolve:
- Option A: remove full-letter freeform editing in V1 and retain answer editing before preview.
- Option B: allow an explicit bounded final-letter override submitted with fulfilment, and include it in the preview fingerprint and PDF.
Do not silently drop user edits or allow the preview to show different content from the paid PDF.

### 4.2 Partial preview boundary

VISION requires a partial preview but leaves exact content boundary OPEN. UI/UX proposed first two Q&A pairs as one option; it is not locked. Backend contract must enforce the owner-approved boundary server-side. Never return the complete letter in a hidden field, HTML payload, source map, API response or browser bundle before payment.

### 4.3 Preview token

Preview endpoint returns a short-lived signed token containing only:
- version
- canonical content fingerprint
- question-bank/composition version
- template ID
- issued/expiry timestamps
- random nonce

Do not embed raw answers or recipient name in the token. On order creation, bind fingerprint and version to the order. On fulfilment, resubmit the payload and recompute fingerprint; reject mismatches. The token does not grant paid entitlement.

## 5. Fulfilment sequence

    flowchart TD
      A[Customer answers seven prompts] --> B[Frontend keeps transient local session]
      B --> C[Backend validates and returns partial preview + signed fingerprint token]
      C --> D[Customer sees ₹10 price]
      D --> E[Create fixed-price order]
      E --> F[Squad 3 verifies captured payment]
      F --> G[Squad 1 atomically grants entitlement]
      G --> H[Customer requests fulfilment with order capability + content]
      H --> I[Backend validates entitlement and content fingerprint]
      I --> J[Canonical letter composer]
      J --> K[Backend PDF renderer]
      K --> L[No-store PDF stream]
      L --> M[Record metadata-only attempt; preserve retry entitlement]

Payment verification and entitlement grant must precede the PDF renderer. The PDF renderer cannot set an order paid or grant entitlement.

## 6. Transient content and paid recovery design

### 6.1 The recovery conflict

The existing app stores answers in sessionStorage, which is scoped to a tab/session and is not sufficient for reliable recovery after tab closure. At the same time, VISION prohibits permanent storage of letter content by default and requires paid entitlement to survive browser closure.

A direct in-memory-only server stream is insufficient: if the response is lost or the browser closes before the first fulfilment request, the backend has no content from which to regenerate the PDF.

### 6.2 Recommended layered recovery proposal

**Layer A — browser-local draft**
- Store the current answer draft in IndexedDB (or an equally scoped browser-local store) so refresh/tab closure in the same browser does not immediately destroy the user's work.
- Keep data local until fulfilment is required.
- Clear the draft after confirmed successful delivery or when the user explicitly clears/resets it.
- Do not put answers in URL, local analytics, logs or third-party scripts.
- Browser-local storage is not a secure vault; XSS and shared-device risks remain. Security must approve data-at-rest/clearance UX and the privacy notice.
- Clearing site data, changing device/browser or storage eviction can still destroy the local draft.

**Layer B — short-lived encrypted server recovery payload**
- On the first post-payment fulfilment request, validate the order capability and entitlement, validate the signed preview token/fingerprint, then place a minimized payload in a dedicated encrypted transient-content store.
- Store only encrypted content, keyed by an opaque order-scoped key; no answers/PDF in financial PostgreSQL tables.
- Set a strict TTL (24 hours proposed, OPEN for owner/Security approval).
- Use envelope encryption with a server-side managed key/KMS or approved secret; do not use a hard-coded key.
- Restrict store access to the fulfilment service; do not expose store credentials to frontend.
- Subsequent retry may omit answers and re-use the temporary encrypted payload after order-capability and entitlement checks.
- Keep payload only long enough for recovery; delete on expiry and according to the approved lifecycle. If deletion on first successful stream is chosen, it can reduce retry reliability; recommended retention is bounded TTL to allow a re-download window.
- If the store is unavailable, allow a same-browser client resubmission from IndexedDB; return retryable error otherwise.
- Never assume Render local filesystem or process memory is durable across restarts or multiple instances.

The transient store provider is intentionally not selected. A managed TTL key-value store or encrypted object store with enforceable lifecycle may be evaluated. Provider selection, region, encryption, access policy, deletion evidence and cost require approval.

### 6.3 Recovery behaviour matrix

| Failure | Recovery |
|---|---|
| User refreshes before payment | Restore browser-local draft |
| Tab closes before payment | Restore from browser-local draft if retained |
| Payment succeeds; tab closes before first PDF request | Paid entitlement persists; browser-local draft resubmits on return |
| First fulfilment request reaches server, PDF render fails | Retry using encrypted temporary payload |
| PDF generated but network response drops | Retry from temporary payload during TTL |
| User returns within approved TTL | Verify order capability + entitlement, regenerate/stream |
| Temporary store expires/unavailable | Ask customer to resubmit local draft; entitlement remains |
| Browser storage cleared and no server payload was submitted | Entitlement remains, but original content cannot be recovered; support cannot reconstruct answers |
| Full refund/chargeback | Apply approved entitlement revocation policy |
| Partial refund | Behaviour OPEN until owner/Payments policy |

This design provides practical same-browser retry while minimizing server retention. It cannot guarantee content recovery after a user clears browser data before the first fulfilment submission; no-account, no-content-retention constraints make that impossible without an alternative customer-controlled recovery mechanism. This limitation must be disclosed accurately.

## 7. PDF rendering and delivery

### 7.1 Renderer

Proposed server-side renderer: Python ReportLab, subject to a small technical spike after implementation authorization. Rationale:
- Generates PDF directly in memory using BytesIO.
- Supports deterministic A4 layout, pagination and embedded fonts.
- Avoids shipping full document-generation logic to browser.
- Can reproduce the existing three design themes through shared design tokens.

Alternative: HTML/CSS-to-PDF renderer if design fidelity requires it; evaluate deployment/native dependency and security costs before selecting. Do not introduce both renderers without a clear need.

### 7.2 Layout and content QA

- A4 page dimensions.
- Preserve existing Classic, Romantic Blush and Minimal design direction.
- Embed a licensed font with Unicode coverage for expected names/answers.
- Wrap long text and paginate safely.
- Handle empty answers according to approved composition rules.
- Ensure page number/footer does not overlap content.
- Normalize unsafe filename characters; use a generic safe filename by default.
- Test long names, emoji, punctuation, multiline text, non-Latin characters and maximum-length answers.
- No remote asset fetches during rendering.
- Avoid arbitrary HTML rendering from user content.

### 7.3 Streaming

Preferred V1: synchronous in-memory generation and streaming, bounded by answer size, page count, execution timeout and concurrency limit.

Response headers:
- Content-Type: application/pdf
- Content-Disposition: attachment; filename="tellthem-letter.pdf"
- Cache-Control: no-store, private, max-age=0
- Pragma: no-cache
- X-Content-Type-Options: nosniff

Never use a public bucket or permanent URL. If PDF bytes are temporarily spooled to disk due renderer constraints, use a private per-request directory, restrictive permissions, generated filenames, no shared public volume, and cleanup in finally/worker cleanup; document that crash cleanup still needs a TTL sweeper.

## 8. Security controls and data handling

- Entitlement check on every PDF request.
- Order capability required; public order ID is not authorization.
- No answer or PDF in request logs, traces, crash reports or analytics.
- Redact request bodies on preview/fulfilment routes.
- Set no-store headers on preview and PDF responses where appropriate.
- Validate content size and rate-limit expensive render requests.
- Limit concurrent renders to protect CPU/memory.
- Escape all text; no arbitrary HTML or remote file path resolution.
- No raw content in admin audit snapshots.
- Temporary content encryption at rest and in transit.
- TTL and deletion job monitored; failure triggers alert.
- Security reviews browser IndexedDB and transient store design.
- No third-party analytics script should execute with access to answer state.

## 9. Entitlement and retry contract

Entitlement is a durable order-linked record:
- Created only after verified captured payment.
- One record per order.
- Remains active after successful download so retry is possible.
- Revoked only under approved full-refund/chargeback rules.
- Expiry window is OPEN; no arbitrary short expiry should undermine paid recovery.

A fulfilment attempt records metadata only:
- attempt ID
- order ID
- started/completed timestamp
- status (started/succeeded/failed)
- sanitized error code
- request correlation ID

Never record answer payload, PDF bytes, full recipient name or access token in attempt metadata.

## 10. Cross-squad dependencies

- UI/UX: decide whether full-letter editing remains; implement partial preview; browser draft recovery; paid status and retry screens; no direct jsPDF path.
- Payments: define captured-payment event, refund/chargeback impact on entitlement, payment status refresh.
- Security: approve browser-local storage, order capability, temporary encrypted store, TTL, encryption/key management, cache headers and log redaction.
- Orchestra/owner: approve preview boundary, content recovery limitation, TTL, renderer choice and support copy.

## 11. Open decisions

1. Preview boundary (first two Q&A pairs is only a proposal).
2. Retain or remove freeform full-letter editor.
3. Temporary encrypted content store provider and 24-hour proposed TTL.
4. Whether browser IndexedDB is acceptable for transient answer recovery.
5. Entitlement lifetime and download retry window.
6. Full/partial refund and chargeback entitlement effects.
7. PDF renderer and font licensing.
8. Production domain/cookie strategy for anonymous order capability.
9. Support procedure if browser data is cleared before content reaches temporary store.

## 12. Acceptance criteria for BE-007

- No full PDF can be generated or shared from the browser before/after payment.
- Server checks verified payment entitlement for every PDF request.
- Preview is partial and exact boundary is an owner decision.
- Preview and PDF use the same versioned composition logic.
- Answer/PDF content is absent from financial tables, logs and analytics.
- PDF is streamed with no-store headers and safe filename.
- Generation failures do not alter paid order state.
- Retry works using same-browser draft and/or approved encrypted TTL payload.
- Paid entitlement survives browser closure.
- Temporary content has explicit encryption, TTL and deletion controls if approved.
- Limitations after browser-data deletion are documented honestly.
