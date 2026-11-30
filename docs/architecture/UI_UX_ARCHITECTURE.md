# TellThem UI/UX Architecture Handoff

**Document ID:** TT-UI-ARCH-001  
**Squad:** 2 — UI/UX  
**Version:** 1.0  
**Date:** 2026-11-30  
**Status:** Architecture handoff — proposed; pending Orchestra and owner review  
**Source baseline:** `main` at execution start  
**Implementation:** NOT AUTHORIZED

> This document completes the UI-001 through UI-009 architecture assignment. It is a design and integration contract, not an implementation authorization. Product decisions marked PROPOSED or OPEN do not become locked through this document.

## 0. Authority, scope and terminology

Follow the authority order in `VISION.md`: explicit owner decisions, VISION, Orchestra-approved ADRs, approved squad specifications, then implementation details. V1 remains a personalised romantic letter product: one visitor, one recipient, exactly seven romantic questions, free creation, partial preview, ₹10 for one complete PDF, verified payment before fulfilment, no customer account, and 35% gross creator commission on eligible attributed purchases.

UI/UX owns presentation, interaction, accessibility, customer-facing request needs and UI acceptance. UI/UX does not own payment verification, entitlement, server-side price, referral attribution, commission arithmetic, data persistence design or security approval.

Status vocabulary: LOCKED = source-of-truth decision; PROPOSED = recommendation; OPEN = owner/Orchestra decision required; DEFERRED = outside V1. This document uses “must” for requirements already imposed by VISION/assignment and “should” for recommendations.

## 1. Current repository audit (UI-001)

### 1.1 Inspected baseline

The following files were read from the latest `main` branch before authoring this handoff:

- `VISION.md`
- `orchestra/ORCHESTRA.md`
- `orchestra/UI_UX.md`
- `task-reports/UI_UX_REPORTS.md`
- `README.md`
- `package.json`
- `vite.config.js`
- `index.html`
- `src/App.jsx`
- `src/styles.css`
- `src/data/questions.json`
- `docs/QUESTION_ENGINE_SPEC.md`
- `docs/TELLTHEM_PRODUCT_UX_BLUEPRINT.md`

Observed stack: React 19.1, Vite 6, JavaScript/JSX, jsPDF 3.0.1, GitHub Pages project-site base `/TellThem/`. No router, API client, test script, payment SDK or backend integration is declared in `package.json`. Existing app stages are local React state rather than addressable routes.

### 1.2 Existing UI and capability inventory

| Area | Existing behavior observed | V1 migration treatment |
|---|---|---|
| Brand/home | TellThem header, emotional hero, CTA, visit counter, recipient selection, name field, style picker, how-it-works | KEEP / REFINE; explain free creation and ₹10 unlock transparently |
| Recipient | Boyfriend, Girlfriend, Partner, Someone special | KEEP as current baseline; owner may approve copy refinements |
| Name | Required by start flow; maxLength 40 | KEEP; define server-compatible validation with Backend |
| Letter style | Classic, Romantic Blush, Minimal | REUSE as visual themes if PDF team confirms server renderer parity |
| Question selection | Fisher–Yates shuffle, seven questions selected from 70 | KEEP the exactly-seven invariant; test selection and deterministic fixtures |
| Personalisation | `{{name}}` replacement | KEEP; escape/render names as text, never HTML |
| Answers | React state and sessionStorage | REVIEW; temporary client handling only, never URL/analytics/logs |
| Recent sets | localStorage stores up to 15 question-set signatures | REVIEW / optional removal; not required for paid fulfilment |
| Skip behavior | Every question can be skipped; empty answers omitted from letter | PROPOSED preserve optional answers unless owner changes |
| Progress | Question number, answered count, progress bar, seven dots | KEEP / improve semantic announcements |
| Editing | Back navigation; preview textarea edits the entire letter | CHANGE: answer review/edit before preview; no full-letter preview editor before payment |
| Preview | Complete letter text appears in textarea | REMOVE / REPLACE with server-approved partial content only |
| PDF | jsPDF creates complete PDF in browser | REMOVE client-side paid-artifact generation from customer bundle |
| Download/share | Direct download and Web Share API expose complete PDF without payment | REMOVE as paid fulfilment bypass; post-payment download only |
| Privacy/about | In-app privacy and about stages | UPDATE to reflect transient backend processing, payment metadata and actual retention |
| Analytics | Optional GoatCounter visit count | KEEP only aggregate non-sensitive analytics after privacy review |
| Footer | Privacy and About links | ADD Terms, Refunds, Support/Contact once owner supplies approved policy and details |

### 1.3 Critical current-state findings

1. `downloadPdf()` calls `makePdf(letter,...)` and saves a full PDF directly in the browser.
2. `shareLetter()` builds the same complete PDF blob and invokes the native share sheet, with direct-download fallback.
3. The `preview` stage exposes the entire generated letter in an editable textarea before any payment.
4. The app has no checkout, order, payment-status, entitlement, PDF recovery, creator or admin experience.
5. `sessionStorage` stores recipient, recipient name, question objects, answers and step. The existing privacy copy accurately describes this legacy behavior, but it must be revised when the paid flow is introduced.
6. The existing GoatCounter integration is a site visit counter; it is not evidence of a complete event analytics implementation.
7. The Vite config uses `base: "/TellThem/"`; all future route/deep-link behavior must be verified against GitHub Pages hosting.
8. No automated test command or test framework appears in the inspected package manifest.

### 1.4 Reuse / modify / remove matrix

| Asset | Decision | Notes |
|---|---|---|
| React 19 + Vite | KEEP | VISION baseline |
| Warm editorial stationery visual system | KEEP / REFINE | Existing CSS palette: paper `#FBF8F4`, ink `#282321`, accent `#A6535B`, soft accent `#F4E7E5` |
| Playfair Display + DM Sans | KEEP / validate | Existing index.html font loading; provide fallbacks |
| Recipient choices | KEEP / owner review | No expansion beyond romantic scope |
| 70 romantic prompts | KEEP / content review | Exactly seven selected per session; review wording provenance before public launch |
| Question personalisation | KEEP | Text-safe interpolation |
| Question navigation/progress | KEEP / improve | Add robust validation and accessible announcements |
| Three letter styles | REUSE conditionally | Backend PDF output must visually match approved preview |
| jsPDF client generation | REMOVE from paid fulfilment path | Backend owns final PDF; client bundle must not expose a full-PDF bypass |
| Full editable preview | REMOVE | Replace with partial preview |
| Direct pre-payment download/share | REMOVE | No complete artifact until backend entitlement |
| Session answer persistence | REASSESS | Data minimization and Security approval; do not silently persist longer |
| Recent question-set localStorage | OPTIONAL / REMOVE | Nonessential to purchase; disclose if retained |
| Privacy/about copy | REWRITE | Describe real browser/backend/payment processing |
| GoatCounter visit count | CONDITIONAL KEEP | Aggregate only; no personal content or answer-derived events |

### 1.5 V1 frontend architecture constraints

- Keep React + Vite + GitHub Pages unless an approved ADR changes them.
- Use a small API service layer, typed-by-convention request/response models, centralized error mapping and explicit loading states.
- Do not put answer text, recipient name, letter content, recovery secrets or payment credentials in URL path/query, analytics, logs or client error telemetry.
- Do not bundle Razorpay secret keys, webhook secrets, database credentials or backend signing secrets.
- Public checkout key/configuration may be delivered by the Payments-approved backend contract; it is not a secret.
- Never use client price, payment callback, query string, local state or a successful-looking redirect as proof of purchase.
- GitHub Pages is static hosting. API origin, CORS, HTTPS, base path, deep links and payment return URL must be configured and tested as a coordinated deployment contract.

## 2. Product information architecture and sitemap (UI-003)

### 2.1 Customer sitemap

The UI can use client-side stages or routes. The route labels below are logical destinations, not a commitment to expose private state in the URL.

| Logical destination | Purpose | Sensitive URL data allowed? |
|---|---|---|
| `/` | Public homepage / direct or referral entry | Campaign/referral slug only, subject to attribution contract |
| `/create` | Recipient type and name | No name or answers in URL |
| `/questions` | Seven-question flow | No answer data in URL |
| `/review` | Review/edit answers | No answer data in URL |
| `/preview` | Partial letter preview and paywall | No letter content in URL |
| `/checkout` | Checkout handoff | Only opaque non-secret order reference if approved |
| `/payment/return` | Resume authoritative status check after provider return | Provider references are untrusted input; no success inferred |
| `/payment/pending` | Delayed verification | No payment credentials |
| `/payment/failed` | Failure/cancel recovery | No secrets |
| `/download` | Authorized paid PDF delivery | No raw bearer entitlement token in URL |
| `/privacy`, `/terms`, `/refunds`, `/support` | Legal/help content | None |
| `/creators` | Creator programme landing/information | Public slug only |
| `/creator` | Creator's own aggregate reporting, only if self-service approved | Auth/session data never in URL |
| `/admin` | Privileged operational interface | No public access; server authorization required |

The initial pilot may use an admin-managed creator process and admin-generated creator statements. A self-service creator portal is not a V1 prerequisite. Admin routes are not a substitute for backend role enforcement.

### 2.2 Direct customer journey

1. Visitor lands on homepage.
2. Homepage explains TellThem, free creation, seven questions, partial preview and ₹10 complete-PDF price.
3. Visitor selects recipient type and enters recipient name.
4. Visitor completes exactly seven selected romantic questions.
5. Visitor can move backwards, edit and optionally skip prompts according to the approved content rules.
6. Visitor reviews all seven answers and corrects them.
7. Frontend requests a partial preview from the backend under the agreed transient-data contract.
8. Visitor sees only the approved preview content and a clear ₹10 unlock explanation.
9. Visitor can return to edit answers before creating a payment order.
10. Backend creates fixed-price order; frontend launches provider checkout using Payments-approved details.
11. Frontend displays processing/pending while the backend verifies provider state.
12. Only verified paid entitlement leads to PDF delivery.
13. If delivery is delayed or interrupted, visitor follows the recovery process without a mandatory account.

### 2.3 Influencer referral journey

1. Visitor opens a creator's unique referral link.
2. Frontend reads only the opaque referral slug/campaign marker and sends it to Backend referral-resolution API.
3. Backend determines eligibility and issues/sets the approved attribution mechanism; frontend never decides attribution or commission.
4. Customer journey is otherwise identical to the direct journey.
5. Purchase and creator attribution are reconciled by backend order records.
6. Customer UI does not display creator-specific financial internals or customer data.
7. Creator reporting exposes only that creator's aggregate clicks, attributed verified purchases and commission ledger states.

Referral attribution baseline from VISION: last eligible click, 30-day window, same browser/device. Storage, consent, expiry and signed token mechanics remain Backend/Security-owned.

### 2.4 Mermaid journey

```mermaid
flowchart TD
  A[Direct or referral landing] --> B[Recipient selection and name]
  B --> C[Answer exactly seven questions]
  C --> D[Review and edit answers]
  D --> E[Request partial preview]
  E --> F[Preview: introduction and approved visible sections]
  F --> G{Ready to unlock?}
  G -- Edit --> D
  G -- Continue --> H[Create ₹10 order on backend]
  H --> I[Launch payment provider checkout]
  I --> J[Backend status verification]
  J --> K{Verified paid entitlement?}
  K -- No / pending --> L[Pending, failed or recovery UI]
  L --> J
  K -- Yes --> M[Authorized PDF delivery]
  M --> N[Download / retry]
```

## 3. Customer screens and wireframe specifications (UI-003, UI-005, UI-006, UI-007, UI-009)

### 3.1 Screen inventory

| ID | Screen | Required content and actions | Key states |
|---|---|---|---|
| C01 | Homepage | Emotional proposition, how it works, free creation/₹10 disclosure, privacy reassurance, CTA, FAQ, footer links | default, referral context |
| C02 | Recipient selection | Current romantic recipient choices; accessible selected state | none selected, selected |
| C03 | Recipient name | Label, name field, validation, continue | empty, valid, invalid |
| C04 | Question step | One prompt, recipient-personalised wording, progress, textarea, previous/next/skip | empty, dirty, valid, validation, loading |
| C05 | Question review | Seven question/answer rows with edit actions; unanswered items visibly marked | complete, optional blanks |
| C06 | Preview loading | Honest loading message while backend creates preview | loading, timeout, error |
| C07 | Partial letter preview | Genuine introduction + approved visible Q&A pairs; letter styling; edit answers link | ready, stale, error |
| C08 | Locked remainder/paywall | Clear locked indicator, what is included, ₹10 total, CTA | locked, order creation |
| C09 | Checkout handoff | Item, fixed total ₹10, provider handoff, privacy/support links | ready, launching, blocked |
| C10 | Payment processing | Neutral waiting state; no success promise | processing |
| C11 | Payment pending / verification delayed | Explain confirmation delay, status check, safe wait/recovery | pending, polling, timeout |
| C12 | Payment failed | Explain not confirmed, status reconciliation before retry | failed, retry eligible |
| C13 | Payment cancelled | Explain checkout was closed/cancelled; re-check order status before retry | cancelled, status unknown |
| C14 | Payment success | Only backend-confirmed paid entitlement; explain PDF availability | verified, fulfilment pending |
| C15 | PDF processing | Paid purchase acknowledged; explain document preparation delay | generating, retryable error |
| C16 | PDF download | Authorized download CTA, share where supported, support and retry | ready, downloading, failed |
| C17 | Support / refunds | Payment deducted, pending, duplicate, PDF unavailable, refund policy and contact | article, contact |
| C18 | Privacy / terms | Accurate processing, retention, cookies/storage, third parties, rights and terms | static |
| A01 | Creator landing | Programme, 35% gross commission, eligible purchase disclosure, terms/application/contact | public |
| A02 | Creator dashboard (future/conditional) | Own referral link, clicks, verified purchases, pending/approved/paid commission, payout history | loading, empty, error |
| A03 | Admin overview | Operational totals, exceptions, navigation | loading, empty |
| A04 | Admin affiliate management | Creator status and referral identifier; activation/pause subject to authorization | list, detail, empty |
| A05 | Admin transactions | Order/payment status and reconciliation references | list, filters, empty |
| A06 | Admin commission review | Commission ledger, reversals and approval status | list, review, empty |
| A07 | Admin payout review | Payout records, evidence and audit confirmation | list, detail, empty |

### 3.2 Homepage wireframe

Desktop: centered editorial content area; header; hero with one primary CTA; supporting explanation; three-step section; clearly labeled fictional/sample letter; price statement; privacy and FAQ; footer with Privacy, Terms, Refunds, Support.

Mobile: compact header; one-column hero; full-width CTA; stacked steps; sample preview; ₹10 statement before start; compact FAQ/footer. Do not put essential price disclosure below a long, unrelated page.

Suggested copy (PROPOSED):
- Headline: “Some things are easier to write from the heart.”
- Supporting: “Answer seven thoughtful romantic questions and create a personal letter for someone special.”
- Price disclosure: “Creating your letter is free. Pay ₹10 only when you choose to unlock the complete PDF.”
- CTA: “Create your letter”

Avoid guarantees about the recipient's reaction or relationship outcomes.

### 3.3 Recipient selection and name wireframe

Retain the current four choices pending owner approval: Boyfriend, Girlfriend, Partner, Someone special. Cards must be keyboard operable and expose selected state via semantics, not colour alone. Name field is required for personalised prompts and letter. Existing max length is 40; retain only if Backend and owner approve the same server validation. Trim surrounding whitespace; reject empty-after-trim and unsupported control characters. Render the name as escaped text. Never use it as an HTML fragment, URL, filename or analytics property.

### 3.4 Question flow wireframe and behavior

- One question per step, not a dense seven-field form.
- Show “Question n of 7”, progress bar, and answered count.
- Show recipient-personalised prompt, category/helper copy, bounded textarea, character counter and previous/continue controls.
- Exactly seven question objects are selected for the session; no category selector or extra questionnaire is added in V1.
- Skip behavior is consistent with existing product behavior and must be owner-confirmed; skipped questions remain visibly unanswered in review.
- Previous/next must preserve in-memory answers.
- On final step, navigate to review, not directly to payment.
- Validation distinguishes optional blank from malformed/over-limit input. Do not force emotional disclosure.
- On network failure during preview request, keep answers in memory and offer retry; do not silently clear the form.
- If the page reloads, restore only through an approved session mechanism. Do not promise cross-device or post-tab-close draft recovery.

### 3.5 Review/edit wireframe

Display seven numbered entries, question text, answer or “Not answered”, and an Edit action. Edit returns to the correct step. A “Preview my letter” action requests preview after all edits. Do not expose an entire generated letter on this screen. Review should not duplicate answer content in a hidden DOM element when the user is viewing a different step unless necessary for the visible review.

### 3.6 Partial preview and paywall boundary (UI-005)

**VISION status:** The partial preview is LOCKED as a product requirement; the exact visible boundary is PROPOSED in VISION and requires owner approval. The first-two-question-pairs proposal is not yet a locked decision.

**Squad 2 recommendation:** Show:
1. Letter title/recipient salutation and the actual introduction.
2. First two selected question-answer pairs, using the actual submitted text.
3. A clear visual break and “The rest of your letter is locked”.
4. A concise explanation that payment unlocks the remaining letter content and one complete downloadable PDF.
5. Total price ₹10 (INR), displayed before checkout.
6. Edit answers action.

Do not fake blurred text, placeholder gibberish, fabricated answers or a misleading “complete” preview. Locked area may use neutral decorative placeholders only; no hidden text should exist behind a blur overlay.

**Data boundary:** The preview API response and rendered client state must contain only the approved visible content plus non-sensitive metadata. It must not contain the full letter, hidden Q&A pairs, final PDF bytes, full HTML, base64 content or a client-side template capable of reconstructing the paid artifact from the preview response. Backend must create the final letter/PDF from the authorized purchase context after payment verification. The browser must not be able to unlock by changing a CSS class, React state, route, query parameter or localStorage flag.

**Stale preview:** Any answer/name/style change invalidates the displayed preview. The UI must request a fresh preview before checkout. Backend must bind preview/order to the correct content version or approved transient context.

Proposed paywall copy:
- Heading: “Your letter continues…”
- Body: “You’ve seen the beginning. Unlock the complete personalised letter and download it as a PDF.”
- Price: “One complete PDF — ₹10”
- CTA: “Unlock my complete letter — ₹10”
- Secondary: “Edit my answers”

Do not claim permanent cloud storage, account access or unlimited future downloads unless Backend/Orchestra explicitly approves that product behavior.

### 3.7 Visual system and component specification

Preserve the repository's existing Warm Editorial Stationery direction rather than introducing a competing visual identity.

| Token | Current baseline | Use |
|---|---|---|
| Paper | `#FBF8F4` | page background |
| Surface | `#FFFFFF` | cards/letter sheet |
| Ink | `#282321` | primary text |
| Muted | `#766D68` | secondary text |
| Accent | `#A6535B` | primary CTA / highlights |
| Accent soft | `#F4E7E5` | selected/soft surfaces |
| Border | `#E8DED8` | outlines/dividers |
| Success | `#356B52` | verified/available |
| Danger | `#A33D3D` | failure/validation |
| Warning | Proposed amber with adequate contrast | pending state |

Typography: existing Playfair Display for editorial display and DM Sans for interface/body. Maximum two font families; system fallbacks required. Body text should remain legible at mobile sizes. Avoid thin weights and low-contrast decorative copy.

Spacing/layout: centered content column; form column approximately 40–48rem maximum; letter sheet constrained to a readable measure; responsive padding; visible focus; 44×44 CSS px recommended minimum touch targets; do not depend on hover. Motion is subtle and optional; respect `prefers-reduced-motion`.

Reusable components:
- AppShell, Header, Footer, PrimaryButton, SecondaryButton, InlineNotice
- RecipientOption, RecipientNameField
- QuestionProgress, QuestionStep, AnswerField, CharacterCount
- AnswerReviewList, AnswerReviewItem
- LetterPreview, PreviewSection, LockedLetterNotice, PriceDisclosure
- CheckoutSummary, CheckoutLaunchButton
- PaymentStatusPanel, StatusPollControl, RetryAction
- PdfDeliveryPanel, DownloadAction, ShareAction
- FAQList, SupportLink
- CreatorMetric, ReferralLinkDisplay, CommissionStatusList
- AdminNavigation, AdminTable, FilterBar, EmptyState, LoadingState, ErrorState, ConfirmActionDialog

Components are presentation units; authorization and business decisions remain server-side.

## 4. Seven-question state and validation matrix (UI-004)

### 4.1 Session invariants

- Exactly seven selected question records per session.
- Each selected question has a stable question ID, category and prompt template.
- Personalise the prompt by replacing the approved `{{name}}` placeholder as text.
- Preserve the selected question order throughout review, preview and final PDF.
- No new question is substituted after the user begins answering.
- Answers are associated by question ID, not array index alone.
- No question or answer is added to URL, analytics or error logs.

### 4.2 Per-step state model

| State | Entry condition | UI behavior | Allowed transition |
|---|---|---|---|
| NOT_VISITED | Step not opened | Step indicator neutral | OPEN |
| OPEN_EMPTY | Step opened, no answer | Empty textarea; helper copy | DIRTY, NEXT/SKIP if optional |
| DIRTY | User typed | Update in-memory answer | VALID, OPEN prior/next |
| VALID | Input passes client constraints | Continue enabled | NEXT, PREVIOUS |
| INVALID | Required/length/format constraint fails | Inline text error and focus | DIRTY, VALID |
| SKIPPED | User intentionally leaves optional blank | Mark unanswered in review | EDIT |
| REVIEWED | Answer visible in review | Edit action | OPEN |
| PREVIEW_STALE | Name/answers/style changed after preview | Hide stale preview or mark invalid; disable checkout | PREVIEW_REQUEST |
| PREVIEW_READY | Backend returns permitted preview | Display approved preview only | EDIT, ORDER_CREATE |

### 4.3 Validation matrix

| Field/rule | Proposed client behavior | Backend responsibility |
|---|---|---|
| Recipient type | Must be one of approved enum values | Validate same enum |
| Recipient name | Required; trim; non-empty; existing 40-char maximum subject to approval | Revalidate length and allowed characters |
| Question count | Exactly 7 selected | Verify seven approved IDs for session |
| Question ID | Must match selected session set | Validate session/question membership |
| Answer | Optional/skip behavior requires owner confirmation; preserve existing skip behavior as proposal | Enforce max length and accepted encoding |
| Answer length | Existing UI max 1200 characters; preserve only if backend confirms same unit/limit | Enforce canonical limit (Unicode code point/grapheme definition to be agreed) |
| Whitespace-only | Treat as unanswered | Same rule |
| HTML/script | Display as text; no raw HTML rendering | Store/echo safely if transient payload exists |
| Navigation | Back/forward preserves answers | No server mutation implied by navigation |
| Preview freshness | Any edit invalidates old preview | Bind preview to content version/hash/session |
| Double click | Disable duplicate preview/order submit while request active | Idempotency and duplicate prevention |

**OPEN:** Whether blank answers remain skippable. Existing app allows skipping all questions and omits empty responses from the letter; preserve this unless owner explicitly changes it. Seven questions still appear in every session even if some answers are blank.

## 5. Payment UX contract (UI-006)

### 5.1 UI state machine

The following are presentation states. Canonical payment statuses and transitions must be supplied by Payments/Backend.

```mermaid
stateDiagram-v2
  [*] --> PreviewReady
  PreviewReady --> OrderCreating
  OrderCreating --> CheckoutReady: order created
  OrderCreating --> OrderError: create failed
  OrderError --> OrderCreating: retry with safe idempotency
  CheckoutReady --> CheckoutOpen: provider launched
  CheckoutOpen --> Verifying: callback, redirect or return
  CheckoutOpen --> Cancelled: user closes checkout
  Verifying --> Pending: not final / delayed
  Verifying --> Failed: backend confirms failure
  Verifying --> Paid: backend confirms eligible paid state
  Cancelled --> Verifying: reconcile existing order
  Pending --> Verifying: poll/status refresh
  Failed --> PreviewReady: retry allowed after reconciliation
  Paid --> PdfPreparing
  PdfPreparing --> PdfReady
  PdfPreparing --> FulfilmentDelayed
  FulfilmentDelayed --> PdfPreparing: retry status
  PdfReady --> [*]
```

### 5.2 Required states and customer copy

| UI state | Message and action | Access rule |
|---|---|---|
| Order creating | “Preparing secure checkout…” | No PDF |
| Checkout ready | Show product, ₹10 INR total and provider | No PDF |
| Checkout open | Provider-owned UI; don't overlay misleading success | No PDF |
| Processing | “Confirming your payment. Please wait.” | No PDF |
| Pending | “Your payment is still being confirmed. Check status again shortly.” | No PDF |
| Verification delayed | Explain delay; offer status refresh/support | No PDF |
| Failed | “We couldn't confirm a successful payment.” Offer retry only after reconciliation | No PDF |
| Cancelled | “Checkout was closed. We’ll check whether the payment was completed before you try again.” | No PDF |
| Verified paid | “Payment confirmed.” | Entitlement may be used for authorized PDF |
| PDF processing | “Your payment is confirmed; your letter is being prepared.” | No PDF until delivery endpoint authorizes it |
| PDF ready | “Your complete letter is ready.” Download action | Authorized delivery only |
| PDF delivery error | Keep purchase acknowledged; retry delivery | No entitlement downgrade |
| Refunded/reversed | Explain support/refund state according to approved policy | Backend decides entitlement behavior |

### 5.3 Provider handoff rules

- Frontend asks Backend to create a ₹10 fixed-price order.
- Backend returns the provider-approved checkout launch data and an opaque internal order reference.
- Frontend launches Razorpay Checkout only through the Payments-approved integration.
- Razorpay browser callback is a signal to request backend verification, not proof of payment.
- Redirect query parameters and client-supplied payment identifiers are untrusted until backend validates them.
- Frontend fetches authoritative order/payment state from Backend.
- The UI never writes `paid=true`, calculates commission, grants entitlement or decides refund outcome.
- Retry must reconcile the previous order before creating a new order; UI should not invite rapid repeated clicks.
- Never show card/UPI credentials, signatures, secret keys or raw webhook payloads in UI or logs.

**OPEN cross-squad contract:** Payments must publish canonical statuses, callback semantics, cancellation semantics, verification latency expectations, retry eligibility and refund/chargeback state mapping. Backend must publish order and entitlement response schema. UI maps those canonical states; it must not create a competing payment state machine.

## 6. Paid PDF delivery and accountless recovery (UI-007)

### 6.1 Delivery journey

1. Payment status endpoint confirms eligible paid status and fulfilment entitlement.
2. UI shows a paid confirmation.
3. UI requests the authorized PDF delivery endpoint using the approved order/entitlement context.
4. Backend validates entitlement and streams the PDF or returns a short-lived download capability according to Security-approved design.
5. UI initiates a user-visible download; use a neutral filename such as `tellthem-letter.pdf`, not the recipient name or answers.
6. UI reports completion only when browser download handoff is initiated; do not claim the user saved/opened the file.
7. On network failure, retain a recoverable order reference and retry the authorized delivery operation.
8. A successful payment must remain a successful purchase even if PDF generation or delivery is delayed.

### 6.2 Recovery scenarios

| Scenario | Expected UI behavior | Required backend behavior |
|---|---|---|
| Refresh during checkout | Reconcile existing order before offering retry | Lookup authorized order status |
| Provider return after redirect | Ignore callback as proof; query backend | Verify provider state |
| Tab closed before verification | Recovery entry point; no account requirement | Recover order/entitlement using approved capability |
| Tab closed after payment | Provide a safe way to resume delivery | Retain minimal order/entitlement record for approved period |
| Network lost during download | “Download interrupted” + retry | Regenerate/re-stream same paid artifact without duplicate charge |
| PDF generation delayed | Paid confirmation + processing state | Idempotent fulfilment retry |
| Repeated download click | Disable while request active; allow retry after failure | Authorize each request; prevent abuse |
| Refund/chargeback | Display approved support/status wording | Decide entitlement revocation/restriction per policy |

### 6.3 Accountless recovery design question

No customer account is required. However, recovery after tab close cannot be guaranteed by in-memory state or sessionStorage alone. The system needs a secure accountless recovery capability that is not guessable and does not expose letter content.

Options requiring Backend + Security + Orchestra decision:
- **Option A — short-lived opaque recovery capability:** server-issued high-entropy capability stored in an approved browser persistence mechanism, with expiry, rotation/revocation and no letter content embedded.
- **Option B — customer-held recovery code:** high-entropy receipt/recovery code shown after order creation/verification; customer saves it and presents it to recover status/download. UI must warn the customer to keep it private.
- **Option C — another owner-approved mechanism** that supports recovery without adding a customer account or silently collecting an email address.

Do not implement or promise a recovery method until Security approves its threat model, storage, expiry, rate limiting, replay protection and cross-origin behavior. A raw order ID alone must not authorize PDF access.

### 6.4 Download response and cache UX requirements

- PDF delivery should be HTTPS and authorization-checked server-side.
- Sensitive PDF responses should use restrictive cache headers as Security specifies (recommended `Cache-Control: private, no-store` unless a reviewed short-lived delivery design requires otherwise).
- Do not put signed download secrets in analytics, referrer headers or persistent third-party scripts.
- UI must handle expired capabilities with a recovery/status refresh path, not an unhandled 403.
- Backend should return a clear machine-readable error code and safe customer message key; UI must not render stack traces.

## 7. API integration needs and cross-squad interface matrix

All endpoint names below are **UI proposals**, not existing routes or approved contracts. Backend owns final route names, payload schemas, persistence and error codes. Payments owns provider semantics. Security reviews authorization and leakage.

| UI operation | Proposed method/path | Request needs | Response needs | Owner |
|---|---|---|---|---|
| Resolve referral | POST `/api/v1/referrals/resolve` | referral slug, campaign metadata only | accepted/ignored, opaque attribution context, expiry | Backend + Security |
| Create partial preview | POST `/api/v1/letters/preview` | recipient type/name, exactly seven question IDs and answers, style/content version | preview ID, visible intro + approved visible pairs, price/currency, expiry/version; no hidden content | Backend |
| Refresh preview | POST `/api/v1/letters/preview/refresh` or repeat create | updated transient content, preview reference | fresh partial preview, invalidation/version | Backend |
| Create order | POST `/api/v1/payments/orders` (illustrative) | preview/session reference and idempotency key | internal order ref, provider order ref, fixed amount/currency, public checkout config | Backend + Payments |
| Verify/status | GET `/api/v1/payments/orders/{orderRef}/status` | opaque order reference plus approved capability/context | canonical payment status, entitlement state, PDF status, next-action hints | Backend + Payments |
| Request PDF | POST/GET `/api/v1/letters/{letterRef}/download` (illustrative) | approved order/entitlement capability | authorized PDF stream or short-lived delivery handle | Backend + Security |
| Recover order | Proposed POST `/api/v1/orders/recover` | approved recovery credential | status + allowed next action; never full content unless separately authorized | Backend + Security |
| Creator aggregate | GET `/api/v1/creator/me/summary` | creator-authenticated session | own clicks, verified purchases, commission state totals | Backend + Security |
| Creator referral link | GET `/api/v1/creator/me/referral` | creator-authenticated session | own referral URL/slug | Backend |
| Admin operational views | Admin-only GET routes | authenticated role session, filters | minimum operational data needed | Backend + Security |

### 7.1 API contract requirements for frontend integration

Each response should define:
- stable machine-readable `code`;
- human-safe `message` or frontend message key;
- correlation/request ID that is not a secret;
- canonical state enum;
- retryability and suggested retry delay where appropriate;
- schema version or backward-compatible evolution policy;
- no raw exception, provider signature, secret, answer content in error telemetry.

Frontend API client should:
- use a configured HTTPS API base URL;
- set JSON content type where applicable;
- handle non-2xx responses consistently;
- apply request timeouts and cancellation;
- avoid automatic retries for non-idempotent operations unless idempotency is guaranteed;
- prevent duplicate submits in UI;
- avoid logging request/response bodies containing names or answers;
- handle CORS and credential mode exactly as Security/Backend specify;
- distinguish network error, timeout, validation error, unauthorized, forbidden, conflict, rate limit and server error.

### 7.2 Cross-squad responsibilities

| Squad | UI/UX requires | UI/UX provides |
|---|---|---|
| Backend + Database | Preview schema, question validation, order/status, entitlement, PDF delivery/recovery, creator/admin reporting schemas | Screen flows, field constraints, error UX, request/response needs, empty/loading states |
| Payments | Checkout launch payload, canonical payment states, callback/return contract, verification latency, cancel/retry/refund mapping | Checkout screens, processing/pending/failure/success/cancel/retry UI and test scenarios |
| Security | Data classification, browser storage rules, capability handling, CORS/cache/referrer policy, creator/admin authorization constraints | Data exposure map, privacy-safe event schema, screen-level trust boundaries and abuse UX |
| Orchestra/Owner | Preview boundary, skip behavior, copy/legal policy, support contact, creator pilot operating model, brand decisions | Decision requests, conflicts, risk register, recommendation and evidence |

## 8. Creator and admin pilot UX (UI-008)

### 8.1 Pilot principle

VISION defines an initial 10-creator pilot and allows admin-generated creator statements. Do not build a public self-service affiliate marketplace, multi-level programme or complex payout automation for V1.

### 8.2 Minimum creator-facing experience

**Required for pilot:** public creator information/terms page or onboarding material with clear 35% gross commission statement and unique referral-link instructions. A full self-service dashboard is optional/deferred if admin-managed statements satisfy pilot operations.

If a dashboard is approved:
- authenticated creator landing;
- own referral URL with copy action and accessible confirmation;
- aggregate clicks;
- attributed verified paid purchases;
- pending/approved/paid/reversed commission totals;
- payout history/status;
- programme terms and support link;
- empty/loading/error states.

Never expose customer name, recipient name, answers, PDF content, email, phone, payment credentials or another creator's metrics. Do not imply that clicks guarantee earnings. Show currency and commission basis clearly.

### 8.3 Minimum admin experience

Admin interface should support operational review, not replace backend controls:
- Overview of orders and exceptions.
- Affiliate list with active/paused state.
- Referral attribution reference.
- Payment/order list with provider/internal references and canonical statuses.
- Commission ledger: pending/approved/paid/reversed, linked to eligible order reference.
- Payout review/history with actor, timestamp and audit confirmation.
- Support/refund case lookup using minimal identifiers.

Every privileged action must require backend authorization and audit. UI confirmation dialogs should state the exact action and target. Do not create “mark paid” UI that can bypass Payments/Backend reconciliation or allow a browser-only financial state change.

## 9. Responsive, accessibility and content requirements (UI-009)

### 9.1 Responsive behavior

| Viewport class | Layout behavior |
|---|---|
| 320×568 | Single column; no horizontal scroll; compact header; question and CTA remain usable |
| 360×800 / 390×844 | Mobile-first cards, readable letter, sticky CTA only where it does not obscure content |
| 430×932 | Use available width without stretching reading measure |
| 768×1024 | Tablet centered form/preview; creator/admin cards adapt |
| 1366×768 | Desktop max-width editorial layout; admin sidebar/table |
| 1920×1080 | Preserve max-width; do not stretch text line length |

Text must reflow at 320 CSS px and at 200% zoom without loss of functionality. Avoid fixed heights around question textareas or preview content. Long recipient names and long answers must wrap safely.

### 9.2 Accessibility target

Target WCAG 2.2 AA. This is a target for implementation and verification, not a claim of current conformance.

- Semantic headings, landmarks, forms and buttons.
- Programmatic labels and descriptions for all controls.
- Full keyboard access and visible focus.
- Focus management when changing question steps, dialogs and payment status screens.
- Progress announced with accessible text (e.g. “Question 3 of 7”); progress bar has an accessible name/value.
- Inline validation associated with the affected input; error summary/focus where needed.
- Selected recipient/template states exposed with `aria-pressed` or equivalent semantics.
- Status updates use suitable live regions without repeatedly interrupting users.
- Contrast meets WCAG AA; status is never conveyed by colour alone.
- Minimum touch target 24×24 CSS px under WCAG 2.2 AA, with 44×44 px as the product design recommendation.
- Reduced-motion support; no essential information only in animation.
- Text zoom/reflow and mobile keyboard behavior verified.
- Payment provider handoff and return path keyboard/screen-reader tested.
- Download/share actions have clear accessible names and no automatic launch.
- PDF should use selectable text and readable structure; PDF accessibility is a Backend/PDF renderer dependency and must be tested separately.

### 9.3 Content and tone

- Emotional, warm, respectful and non-manipulative.
- Do not promise a recipient response or relationship outcome.
- Do not use shame, urgency, guilt or pressure to force payment.
- Explain the paid deliverable before checkout.
- Make optional/skipped questions acceptable if that policy is retained.
- Sample letters must be clearly fictional examples, never fabricated testimonials.
- Support/refund language must match owner-approved policy; do not invent guarantees or timelines.

## 10. Privacy-safe analytics proposal (UI-009)

Analytics are optional and must pass Security review. Existing GoatCounter visit counter may remain only for aggregate visit counting if configured and disclosed.

Proposed event allowlist:

| Event | Allowed metadata | Explicitly prohibited |
|---|---|---|
| `landing_view` | page class, coarse source/campaign ID | recipient, answers, letter |
| `create_started` | source class | recipient name, raw referral token |
| `recipient_type_selected` | only if approved as non-sensitive broad aggregate; otherwise omit | name, free text |
| `question_flow_started` | question-bank version, count=7 | question text, question ID if it reveals sensitive content, answers |
| `question_flow_completed` | count=7 | any answer content |
| `preview_requested` | success/failure, latency bucket | preview body, name, answer text |
| `preview_rendered` | status only | rendered letter text |
| `checkout_started` | fixed product code, amount=10, currency=INR | order secret, provider payload |
| `payment_ui_state` | canonical coarse state, provider-independent | signatures, credentials, full payment payload |
| `pdf_delivery_state` | ready/error category, latency bucket | PDF bytes, recipient, file content |
| `support_opened` | help topic category | free-form support content |

Do not record:
- recipient name;
- question or answer text;
- complete/partial letter text or PDF;
- email/phone or payment instrument data;
- raw attribution/recovery capability;
- provider signatures, API keys or webhook bodies;
- full URLs if they contain identifiers/tokens.

Do not replay session content to session-recording tools. Error monitoring must scrub request bodies, query strings and stack context that could contain user input. Analytics retention and consent policy are Security/Owner decisions.

## 11. Error, loading and empty-state catalog

| Condition | Customer message/action |
|---|---|
| Questions fail to load | “We couldn’t load your questions. Try again.” |
| Preview loading | Skeleton/neutral progress; avoid fabricated letter text |
| Preview timeout | Keep answers in memory; retry |
| Preview validation error | Identify the affected field without echoing private answer in telemetry |
| Network unavailable | Explain connection issue; preserve current in-memory work |
| Order creation conflict | Reconcile existing order; prevent duplicate order |
| Provider checkout blocked | Explain checkout could not open; provide safe retry |
| Pending payment | Explain wait/status check; no PDF access |
| Verification delayed | Keep pending state and allow controlled refresh |
| Payment failed/cancelled | Reconcile before offering a new order |
| PDF generation delayed | Acknowledge verified purchase and show processing |
| PDF delivery failed | Retry same paid entitlement; support fallback |
| Recovery credential expired | Explain it expired and provide approved recovery/support path |
| Creator no activity | “No attributed purchases yet”; never fabricate zeros as source data |
| Creator no payout | Empty payout history with policy link |
| Admin no transactions | Empty state with filter reset |
| Unauthorized admin/creator access | Generic access-denied response; do not reveal record existence |

## 12. UI acceptance and test plan

### 12.1 Functional acceptance matrix

| ID | Test | Expected result |
|---|---|---|
| UI-T01 | Open homepage directly on GitHub Pages | Loads under `/TellThem/` without asset path failure |
| UI-T02 | Open homepage from referral URL | Referral slug passed to resolver; no attribution decision in browser |
| UI-T03 | Select each recipient option | Selected state accessible and correct |
| UI-T04 | Submit empty recipient name | Inline validation; no session starts |
| UI-T05 | Enter 40-char/over-limit name | Client behavior matches approved backend contract |
| UI-T06 | Start a session | Exactly seven question records selected |
| UI-T07 | Personalise prompts | Name substitution is text-safe and correct |
| UI-T08 | Navigate previous/next | Answers remain in the active session |
| UI-T09 | Skip optional question | Review marks unanswered; policy matches owner decision |
| UI-T10 | Complete seven prompts | Review screen appears; no checkout yet |
| UI-T11 | Edit question 2 from review | Correct question opens; other answers remain |
| UI-T12 | Request preview | Only approved preview sections appear |
| UI-T13 | Inspect preview API payload/response | No hidden letter content or PDF bytes exposed |
| UI-T14 | Change answer after preview | Old preview invalidated; checkout disabled until refresh |
| UI-T15 | Inspect DOM/bundle for pre-payment full PDF | No complete artifact or direct jsPDF generation path |
| UI-T16 | Open checkout | Fixed ₹10 INR disclosure before provider handoff |
| UI-T17 | Tamper with client amount/state | Backend rejects or ignores; no unlock |
| UI-T18 | Simulate checkout callback success without backend verification | No success entitlement; UI verifies with backend |
| UI-T19 | Simulate pending status | Pending UI; no download action |
| UI-T20 | Simulate failure/cancel | Correct state; reconcile before retry |
| UI-T21 | Simulate delayed verification | Status refresh/retry; no false success |
| UI-T22 | Simulate verified paid status | Success state only after backend confirmation |
| UI-T23 | Simulate PDF generation pending | Paid purchase retained; processing UI |
| UI-T24 | Simulate download network failure | Retry same authorized delivery |
| UI-T25 | Refresh/close/reopen recovery | Works only through approved recovery capability; no account required |
| UI-T26 | Attempt download with guessed order ID | Backend denies; UI shows safe recovery |
| UI-T27 | Inspect analytics events | No name, answer, letter, PDF or secret |
| UI-T28 | Creator attempts cross-creator data | Backend denies; UI shows safe error |
| UI-T29 | Unauthenticated admin visit | No privileged data; backend denies |
| UI-T30 | Refund/reversal status | UI reflects canonical backend status and approved policy |
| UI-T31 | 320px viewport and 200% zoom | No loss of content or horizontal overflow |
| UI-T32 | Keyboard-only flow | All controls and dialogs operable with visible focus |
| UI-T33 | Screen-reader progress/status | Question and payment status announced appropriately |
| UI-T34 | Reduced-motion preference | No essential motion-only communication |
| UI-T35 | Long name and long answer | Safe wrapping, no layout break |
| UI-T36 | Slow/offline network | Recoverable error; no silent answer loss |
| UI-T37 | Duplicate submit | UI suppresses rapid duplicate; backend idempotency remains authoritative |
| UI-T38 | Mobile download/share | User-initiated download works; unsupported share falls back safely |

### 12.2 Test layers

- Unit: validators, state mapping, preview invalidation, formatting and event allowlist.
- Component: keyboard behavior, field errors, progress semantics, status panels.
- Integration: API client request/response mapping, CORS, timeout, idempotency UX.
- E2E: direct/referral customer journey with mocked provider and backend fixtures.
- Contract: frontend fixtures validated against Backend/Payments schemas.
- Security-assisted UI tests: bundle/DOM inspection, URL leakage, analytics payload review, unauthorized routes, cache behavior.
- Device/browser: current Chrome/Edge/Firefox/Safari and representative Android/iOS browsers.
- Accessibility: automated checks plus keyboard and screen-reader manual checks; automated scans alone are insufficient.

### 12.3 Payment test fixture rule

A mocked payment success is test data only. It must not be connected to production entitlement or interpreted as a real paid state. Production UI must render success only from the authoritative backend response.

## 13. Risks, conflicts and open decisions

| ID | Risk / conflict | Consequence | Recommendation | Owner |
|---|---|---|---|---|
| UI-R01 | Existing full client-side PDF download/share | Unpaid customer can obtain complete artifact | Remove client-side paid PDF generation and share path in implementation phase | Backend, UI/UX, Security |
| UI-R02 | Existing full editable preview | Entire paid content visible before payment | Replace with backend-limited preview | Backend, UI/UX |
| UI-R03 | Old blueprint says no backend/no payment | Contradicts VISION paid product | Treat as historical design; VISION is authority; document migration explicitly | Orchestra |
| UI-R04 | VISION first-two-pairs preview is proposed | Exact content boundary not locked | Owner approves precise preview boundary | Owner |
| UI-R05 | Session recovery without account | Tab-close recovery impossible with memory/sessionStorage alone | Choose Security-approved recovery capability | Backend, Security, Owner |
| UI-R06 | Cross-origin GitHub Pages and API hosting | Cookie/CORS/redirect behavior can fail on real browsers | Agree API origin, credential mode, CORS and checkout return URLs | Backend, Security, Payments |
| UI-R07 | Razorpay verification latency/state names unknown | UI may map states incorrectly | Payments publishes canonical state contract | Payments |
| UI-R08 | Refund/chargeback policy open | Customer-facing support copy and access behavior unclear | Owner approves policy; Payments/Backend define status effects | Owner, Payments |
| UI-R09 | Support contact and production domain unknown | Legal/support footer incomplete | Owner supplies approved public details | Owner |
| UI-R10 | Creator portal may overbuild pilot | Delays customer revenue path | Admin-managed creator pilot; self-service dashboard optional/deferred | Orchestra |
| UI-R11 | Prompt wording provenance | Potential content-rights issue noted in question spec | Confirm ownership/license or rewrite before public launch | Owner |
| UI-R12 | No frontend test framework/scripts observed | Regression risk during paid migration | Add test strategy only after implementation authorization | UI/UX |
| UI-R13 | Admin UI may expose financial/customer data | Privilege/privacy risk | Minimize fields; enforce backend RBAC and audit | Security, Backend |
| UI-R14 | Legacy privacy copy describes browser-only processing | Misleading after preview/payment API added | Rewrite privacy copy after data-flow/retention contract approved | Security, Owner, UI/UX |

### 13.1 Explicit cross-squad conflicts

**Conflict A — preview and final artifact boundary:** UI needs a genuine partial preview; Backend must not return full letter content. The first-two-pairs proposal is not yet owner-approved. Resolution: owner locks boundary; Backend response schema contains only permitted visible content.

**Conflict B — no persistent letter storage vs accountless PDF recovery:** VISION requires no permanent letter storage by default and recovery for paid orders. These can coexist only if Backend defines a transient generation strategy and a minimal financial/entitlement record, plus a secure recovery capability. UI will not propose storing full answers permanently.

**Conflict C — GitHub Pages static frontend vs accountless recovery:** Cross-origin browser storage/cookie restrictions can affect capability recovery and provider return. Backend/Security must specify a viable, tested mechanism. UI cannot assume a cookie works across unrelated origins.

**Conflict D — previous free MVP vs V1 paid model:** Existing client-side jsPDF is an unpaid bypass. It must be removed/disabled in the paid product; no compatibility route may continue delivering full PDF without verified entitlement.

## 14. Owner / Orchestra decision register

| Decision ID | Decision requested | Squad recommendation | Status |
|---|---|---|---|
| UI-D01 | Approve exact partial preview boundary | Intro + first two Q&A pairs | OPEN |
| UI-D02 | Approve whether unanswered questions may be skipped | Preserve existing skip behavior; seven prompts still selected | OPEN |
| UI-D03 | Approve recipient labels | Keep current four choices | OPEN |
| UI-D04 | Approve recipient name max length | Keep 40 if Backend agrees | OPEN |
| UI-D05 | Approve answer max length/Unicode counting | Existing 1200 UI limit subject to canonical backend definition | OPEN |
| UI-D06 | Approve accountless post-tab-close recovery | Security-reviewed opaque capability or customer-held recovery code | OPEN |
| UI-D07 | Approve creator portal scope | Admin-managed pilot; public info page; dashboard optional | PROPOSED |
| UI-D08 | Approve three PDF visual styles | Retain if Backend renderer matches | PROPOSED |
| UI-D09 | Approve public domain/support contact and policy links | Owner provides details | OPEN |
| UI-D10 | Approve question content rights/provenance | Confirm rights or replace wording | OPEN |
| UI-D11 | Approve analytics event allowlist and consent | Metadata-only allowlist after Security review | OPEN |
| UI-D12 | Approve admin role names and displayed fields | Backend/Security define; UI minimizes | OPEN |

## 15. Implementation sequence after architecture reconciliation and explicit owner authorization

No work below is authorized now. After Orchestra accepts all four squad handoffs and the owner explicitly authorizes implementation:

1. **Foundation:** confirm routes/base path, API origin/config, shared tokens, accessible primitives, API client and global error handling.
2. **Customer creation:** homepage, recipient selection/name, seven-question flow, progress, skip/edit/review.
3. **Partial preview:** backend preview contract, preview-only rendering, locked section, invalidation on edits.
4. **Checkout UX:** fixed-price order handoff, Razorpay launch, processing/pending/failure/cancelled/retry states.
5. **Verified fulfilment:** backend status integration, paid confirmation, PDF processing, authorized download and accountless recovery.
6. **Support/privacy:** approved terms, privacy, refund and support content; metadata-only analytics.
7. **Pilot operations:** creator landing/onboarding materials, admin affiliate/transaction/commission/payout screens as approved.
8. **Hardening:** functional, contract, responsive, accessibility, privacy and payment-state E2E tests.

Dependencies: step 3 requires Backend preview schema and owner boundary; step 4 requires Payments contract; step 5 requires Backend entitlement and Security recovery/cache decisions; step 7 requires Backend admin/creator API and Security RBAC; all steps require Orchestra approval and owner implementation authorization.

## 16. Handoff acceptance checklist

- [x] UI-001 actual repository UI/frontend audit and reuse/removal map
- [x] UI-002 paid-journey migration and full-PDF bypass inventory
- [x] UI-003 direct/referral sitemap and customer journey
- [x] UI-004 seven-question state and validation matrix
- [x] UI-005 partial-preview/paywall recommendation and data boundary
- [x] UI-006 checkout/payment state UX contract
- [x] UI-007 paid PDF delivery/recovery journey and open recovery decision
- [x] UI-008 minimum creator/admin pilot scope
- [x] UI-009 wireframes, visual system, responsive/accessibility, analytics and test plan
- [ ] Backend/Payments/Security cross-squad contracts reconciled
- [ ] Owner decisions resolved
- [ ] Orchestra handoff accepted
- [ ] Implementation authorized (not part of this assignment)

## 17. Final squad statement

Squad 2 has completed the architecture documentation for UI-001 through UI-009 based on the inspected repository and the current VISION/Orchestra assignment. The deliverable is proposed and requires cross-squad reconciliation and owner decisions listed above. No application code, database, production configuration or live payment setting has been changed. No implementation has started. Squad 2 is ready for Orchestra architecture review, not implementation.
