# SQUAD 2 — UI/UX
**Document ID:** TT-SQUAD-UI-001 · **Version:** 1.0 · **Status:** Assignment / architecture handoff required

## Mission
Design the complete responsive customer, creator and admin experience for TellThem V1. Preserve the product promise: guided emotional expression, seven personalised questions, partial preview, transparent ₹10 unlock and secure full PDF delivery.

## Ownership
- Existing React 19 + Vite frontend experience and information architecture.
- Customer journey from direct/referral landing to PDF delivery.
- Recipient selection/name input and exactly seven questions.
- Progress, back/edit, validation and empty-answer behaviour.
- Partial preview and ₹10 paywall explanation.
- Razorpay checkout launch and pending/success/failure UI states.
- Paid PDF download/retry experience.
- Creator/admin screens required for the pilot, as agreed.
- Responsive design, accessibility, content tone and frontend integration requirements.

## Explicit non-ownership
- Payment verification or entitlement authority.
- Server-side pricing, commission calculation or referral attribution authority.
- Backend/database implementation details.
- Security policy approval.
- Product scope changes or additional product categories.

## Assigned work packages

### Architecture lock
- UI-001: Audit current frontend screens, question bank, themes, PDF generation, browser storage and GitHub Pages deployment.
- UI-002: Map existing free flow to paid journey and identify removal/disablement of any direct client-side full-PDF download that bypasses payment.
- UI-003: Produce sitemap and end-to-end customer journey for direct and influencer referral visits.
- UI-004: Specify recipient selection/name, exactly seven prompts, navigation, editing, unanswered prompts and progress states.
- UI-005: Define preview content boundary and clear explanation of what ₹10 unlocks; preview must not expose the complete paid artifact.
- UI-006: Specify checkout initiation and pending, success, failure, cancelled, verification-delayed and retry states. Only backend-confirmed entitlement unlocks full PDF.
- UI-007: Define download/recovery journey for a verified paid order after refresh, tab close or network failure without requiring a customer account.
- UI-008: Define minimum creator/admin experience needed for 10-person pilot; do not build a self-serve marketplace unless approved.
- UI-009: Produce responsive wireframes, visual system, accessibility checklist, analytics event proposal and UI test plan.

### Later implementation (blocked until owner approval)
- UI-010: Implement approved customer journey.
- UI-011: Integrate approved API contract and Razorpay checkout handoff.
- UI-012: Implement accessible loading/error/payment/download states.
- UI-013: Run cross-browser, mobile and end-to-end QA.

## Required contracts to coordinate
- Backend: endpoint methods, payloads, validation, error codes, session/entitlement identifiers and PDF delivery.
- Payments: checkout options, payment pending/failed semantics and authoritative status refresh.
- Security: no answer text in analytics, logs, URLs or creator/admin screens; safe browser storage and cache requirements.
- Orchestra: locked scope, branding decisions, pilot operations and any proposed change.

## Required handoff contents
1. Current UI audit and reusable/removal map.
2. Sitemap and user journey diagrams.
3. Screen inventory and wireframes.
4. Question flow and validation/state matrix.
5. Preview boundary and paywall copy.
6. API integration matrix.
7. Checkout/payment/download state diagrams.
8. Creator/admin pilot screen requirements.
9. Accessibility/responsive requirements.
10. Analytics events (metadata only; never answer content).
11. UI test and acceptance matrix.
12. Risks, open decisions and implementation plan.

## Acceptance criteria
- Exactly seven romantic questions remain central to the V1 journey.
- Price ₹10 and unlock scope are clear before checkout.
- Customer can edit answers before purchase.
- Preview is partial and consistent with eventual letter structure.
- No UI path can directly unlock or deliver the complete PDF before backend authorization.
- Payment callback alone is not treated as proof of payment.
- Pending and verification-delayed states are understandable and recoverable.
- Paid customers can retry PDF delivery without a required account.
- Mobile and desktop layouts are usable; keyboard/accessibility basics are specified.
- Analytics never includes names, answers, PDF text or other unnecessary personal content.

## Risks / open questions
- Current README describes client-side jsPDF downloads; this is incompatible with a paid server-authorized fulfilment model unless carefully replaced/disabled.
- Need approved preview boundary (VISION lists first two Q&A pairs as proposed, not locked).
- Need owner decision on production domain, privacy/terms/refund copy and support contact.
- Need Backend API contract before final UI integration design.
- Need Payments agreement on verification latency and status refresh.

## Handoff status
**Required:** submit `task-reports/UI_UX_REPORTS.md` with task IDs, status, evidence, blockers, decisions requested and next actions. No frontend implementation during architecture lock.


# Execution Plan Addendum — Owner-controlled start
Planning version 1.1 · 2026-11-30  
State: ASSIGNED / READY — awaiting owner start instruction. Architecture handoff only; no frontend implementation.

## Ordered work
1. UI-001: Audit actual frontend routes, components, styles, responsive layouts, question engine, themes, PDF and tests.
2. UI-002: Map existing flow to V1 and identify every direct client-side full-PDF download/share path that could bypass payment. Recommend keep/modify/remove/replace.
3. UI-003: Map direct and referral entry journeys through paid PDF recovery.
4. UI-004: Specify exactly seven questions, recipient-name personalisation, progress, navigation, editing, unanswered prompts and validation.
5. UI-005: Propose partial-preview boundary and transparent ₹10 unlock disclosure. First two Q&A pairs are a proposal in VISION, not locked until owner approval.
6. UI-006: Define checkout integration, pending/failure/cancel and status refresh against Payments' state machine.
7. UI-007: Define recovery after refresh, tab close, network loss or delayed webhook without requiring a customer account.
8. UI-008: Define minimum admin/creator pilot screens. Admin-generated creator statements are acceptable; do not build a self-serve marketplace.
9. UI-009: Produce sitemap, wireframes, responsive/visual system, accessibility checklist, privacy-safe analytics schema and UI test plan.

## Required deliverables
Existing UI audit and reuse/removal matrix; sitemap and direct/referral journeys; screen inventory/wireframes; question/state/validation matrix; preview/paywall proposal; checkout/payment/download/recovery diagrams; API integration matrix; minimum creator/admin pilot scope; responsive/accessibility standards; analytics event schema excluding names/answers/PDF text; UI test matrix; risks and owner decisions.

## Dependencies
UI-001 precedes redesign. UI-003/UI-004 can run in parallel. UI-005 requires owner decision. UI-006 depends on Payments. UI-007 depends on Backend entitlement/recovery and Security. UI-008 must remain within V1. UI-009 consolidates the handoff.

## Reporting
Update task-reports/UI_UX_REPORTS.md after each task or blocker. Final handoff lists UI-001..UI-009 and links repository/design evidence.

## Stop conditions
Do not add deferred features, customer accounts, expose letter content in analytics or creator/admin reports, or preserve a client-side full-PDF bypass. Escalate unclear preview, refund, privacy or brand decisions. No implementation until Orchestra reconciliation and owner authorization.
