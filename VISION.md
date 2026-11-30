# TELLTHEM — VISION
## Master Product Vision, Version 1 Plan & Company Operating Charter

**Document ID:** TT-VISION-001  
**Version:** 1.0  
**Status:** Proposed master baseline — pending owner approval  
**Product:** TellThem  
**Repository:** `chandravadiyaDeep/TellThem`  
**Document owner:** TellThem Orchestra  
**Final authority:** Project owner  
**Permanent squads:** Backend + Database · UI/UX · Payments · Security

> This document is the single source of truth for what TellThem is, why it exists, what Version 1 must deliver, how the business operates, how the system is designed, and how the four permanent squads coordinate. Every squad and every independent ChatGPT discussion must follow this document. If a squad proposes a change, it must be recorded and approved by the Orchestra and project owner before becoming part of the baseline.

---

# 0. How to use this document

## 0.1 Authority

The authority order is:

1. Explicit decision by the project owner.
2. This approved `VISION.md`.
3. Orchestra-approved architecture decision records (ADRs).
4. Approved squad specifications and interface contracts.
5. Implementation details and code comments.

A lower-level document cannot silently override a higher-level decision.

## 0.2 Status labels

Every material decision must use one of these labels:

- **LOCKED** — approved business/product decision; squads must preserve it.
- **PROPOSED** — recommended, but not yet approved.
- **OPEN** — requires a decision before the affected work can proceed.
- **DEFERRED** — intentionally outside Version 1.
- **REJECTED** — considered and excluded from the current baseline.

Do not present a proposed value as a confirmed fact.

## 0.3 Squad operating rule

TellThem has exactly four permanent squads:

1. **Backend + Database** — business logic, APIs, persistence, referral and commission engine, PDF fulfilment.
2. **UI/UX** — customer, affiliate and admin experience.
3. **Payments** — payment provider integration, verification, webhooks, refunds and reconciliation.
4. **Security** — independent threat modelling, privacy, access controls, security testing and release review.

The **Orchestra** is the central architecture, product, coordination and release authority. It is not a fifth implementation squad.

No squad may be added, removed, merged or renamed unless the project owner explicitly directs it.

## 0.4 Independent discussions

Each squad operates in a separate ChatGPT discussion and cannot assume it knows the latest decisions made elsewhere.

Therefore:
- Every squad must read this document at the start of its work.
- Every squad must return structured handoff reports to the Orchestra.
- Cross-squad changes are proposals until reconciled by the Orchestra.
- The Orchestra maintains the master decision log and current project status.
- A squad must explicitly identify assumptions and unresolved dependencies.
- No squad may start implementation while the project is in the architecture-lock phase.

---

# 1. Executive vision

## 1.1 What TellThem is

TellThem is a lightweight digital product that helps a person express what they appreciate, admire and feel about someone special.

A visitor:
1. Chooses who the letter is for.
2. Enters the recipient's name.
3. Answers seven personalised romantic questions.
4. Reviews a partial preview of a letter built from their own answers.
5. Pays ₹10 to unlock the complete downloadable PDF.
6. Downloads and shares the finished letter.

TellThem is not primarily a generic question website. It sells a finished, personalised emotional keepsake.

## 1.2 Vision statement

**Make it easier for people to put meaningful feelings into words and turn those words into a personal letter worth keeping.**

## 1.3 Mission

Build a simple, affordable, privacy-conscious experience that turns a short guided reflection into a polished romantic PDF, and distribute it through trusted creators and referral partnerships.

## 1.4 Product promise

- Personal: questions use the recipient's name.
- Meaningful: prompts focus on romance, admiration, affection, connection, gratitude and shared future.
- Simple: no customer account is required.
- Affordable: the initial product price is ₹10.
- Transparent: the user sees a partial preview and knows what payment unlocks.
- Private by design: letter content is not permanently stored by default.
- Creator-powered: influencers can earn a defined commission from eligible purchases.

## 1.5 What success means

Version 1 succeeds when a real customer can complete the entire journey reliably:

**Referral or direct visit → create answers → partial preview → ₹10 payment → verified payment → complete PDF delivery → correct commission attribution.**

A visually attractive website alone is not success. A payment marked successful by the browser alone is not success. A creator click without a paid order is not revenue.

---

# 2. Business model and locked decisions

## 2.1 Commercial model

| Item | Baseline |
|---|---:|
| Customer price per complete PDF | ₹10 |
| Customer creation flow | Free |
| Preview | Partial |
| Payment timing | After answering and previewing |
| Influencer commission | 35% of gross selling price |
| Commission per eligible ₹10 purchase | ₹3.50 |
| TellThem share before fees and costs | ₹6.50 |
| Customer login | Not required |
| Referral model | Unique influencer link |
| Attribution | Last eligible click, 30-day window |
| Initial partner pilot | 10 creators |
| Initial pilot duration | 14 days |
| Initial pilot paid-PDF target | 100 |

These are the current business baseline and must not be changed by a squad.

## 2.2 Unit economics

At the current price:

- Gross customer payment: ₹10.00
- Creator commission: ₹3.50
- TellThem remainder before gateway fees, taxes, refunds and operating costs: ₹6.50

Illustrative gateway assumption only: a 2% payment fee plus 18% GST on that fee would cost ₹0.236 on a ₹10 transaction, leaving ₹6.264 before other costs. This is not a guaranteed Razorpay quote. Payments squad and owner must verify actual merchant pricing, settlement deductions and applicable taxes before launch.

No financial plan may describe ₹6.50 as net profit.

## 2.3 Commission policy

**LOCKED**
- Commission rate: 35% of gross selling price.
- Commission amount at ₹10: ₹3.50.
- Referral tracking: unique link.
- Attribution: last eligible click within 30 days, same browser/device.
- No referral attribution means no creator commission.
- Failed or abandoned payments earn no commission.
- A refunded or charged-back order must have its commission reversed or adjusted.
- One eligible order can generate at most one commission.

**PROPOSED — requires owner approval**
- Commission review/hold period: 7 days.
- Minimum creator payout: ₹100.
- Monthly payout schedule.
- Creator payout method and verification procedure.

A hold period does not remove or restrict customer refund rights. Legal and accounting review must confirm the operational policy.

## 2.4 Revenue scenarios

These are arithmetic scenarios, not forecasts.

| Paid PDFs | Gross sales | Creator commission | TellThem share before other costs |
|---:|---:|---:|---:|
| 100 | ₹1,000 | ₹350 | ₹650 |
| 500 | ₹5,000 | ₹1,750 | ₹3,250 |
| 1,000 | ₹10,000 | ₹3,500 | ₹6,500 |
| 5,000 | ₹50,000 | ₹17,500 | ₹32,500 |
| 10,000 | ₹1,00,000 | ₹35,000 | ₹65,000 |

## 2.5 Creator partner model

Initial target creators:
- Relationship and romantic-content creators.
- Couple creators.
- Romantic quote and poetry pages.
- Lifestyle creators whose audience is relevant.
- College micro-influencers.
- Other creators approved by TellThem.

Creator programme rules:
- Each active creator receives a unique referral slug/link.
- Creators must disclose affiliate/commission relationships.
- Creators may not promise guaranteed outcomes or earnings.
- Self-referrals, fake purchases, manipulated traffic and payment abuse are disqualified.
- Creators do not receive customer names, answers, PDF contents or payment credentials.
- Creator reports contain only their own aggregate clicks, attributed orders and commission data.
- Commission statements must be reconcilable to verified payment records.
- Creator terms must be reviewed for applicable Indian legal, tax and advertising requirements before public launch.

---

# 3. Customer problem, audience and positioning

## 3.1 Problem hypothesis

People may care deeply about someone but find it difficult to express specific reasons, memories and feelings in a thoughtful way. A blank page or generic greeting card may not help them begin.

TellThem provides a guided starting point and converts the person's own answers into a polished letter.

This is a hypothesis to validate, not a claim that all users have this problem.

## 3.2 Initial audience

Primary:
- People in romantic relationships.
- People who want to appreciate a boyfriend, girlfriend or partner.
- Young adults who share romantic and relationship content.
- People looking for a low-cost personalised digital gift.

Secondary:
- People in new relationships.
- People celebrating a small personal milestone.
- People who want to express gratitude or affection without a special occasion.

Version 1 should not broaden into every kind of personal letter.

## 3.3 Positioning

**Category:** Personalised romantic digital letter.

**Core message:** Turn what you feel about someone special into a personal letter.

**Price message:** Create for free. Pay ₹10 to unlock the complete PDF.

**Creator message:** Share TellThem with your audience and earn 35% on eligible purchases through your unique link.

Avoid:
- Claiming that TellThem fixes relationships.
- Promising a recipient will respond positively.
- Claiming psychological or therapeutic outcomes.
- Describing a purchase as a guaranteed romantic result.
- Hiding the ₹10 price until after a user has invested significant time.

## 3.4 Value propositions

Customer:
- Guided questions instead of a blank page.
- Personalised wording with the recipient's name.
- A letter based on the customer's own answers.
- Affordable, downloadable PDF.
- No account required.

Creator:
- Simple product to demonstrate.
- Unique trackable referral link.
- Clear commission amount.
- Performance-based partnership.
- No need to manage customer support or PDF fulfilment.

TellThem:
- Variable acquisition cost tied to sales.
- Distribution through creators who already reach relevant audiences.
- Direct measurement of referral-to-purchase conversion.

---

# 4. Version 1 scope

## 4.1 V1 objective

Build and launch the smallest complete, secure and measurable paid product that validates whether customers will pay ₹10 for a personalised romantic PDF and whether creators can acquire those customers economically.

## 4.2 Must-have features

### A. Public customer experience
- Existing TellThem brand and homepage.
- Recipient selection.
- Recipient name entry.
- Seven romantic questions.
- Answer editing before purchase.
- Progress and navigation.
- Partial letter preview.
- Clear ₹10 price and locked-content explanation.
- Razorpay checkout.
- Payment processing, success, failure and pending states.
- Secure full PDF delivery after verified payment.
- Download retry/recovery for a paid order.
- Privacy, terms, refund and contact/support information.

### B. Question and letter engine
- Use the current romantic question bank as the starting content asset.
- Exactly seven prompts per session.
- Personalise every prompt with recipient name.
- Preserve the customer's own answers.
- Generate a readable letter from question-answer pairs.
- Skip empty answers according to the agreed letter rules.
- Allow correction before payment.
- Do not persist answers in the business database by default.
- Ensure the preview is consistent with the final PDF.

### C. Payment
- Server-side ₹10 order creation.
- Razorpay Checkout.
- Signature verification.
- Provider status confirmation.
- Verified webhook handling.
- Duplicate event protection.
- Failed/abandoned payment handling.
- Refund and chargeback status handling.
- Payment reconciliation.

### D. Affiliate
- Creator records and active/paused status.
- Unique referral link.
- Referral resolution.
- Last eligible click attribution for 30 days.
- Order-to-attribution association.
- One commission per eligible paid order.
- Pending/approved/reversed/paid ledger states.
- Admin creator and commission management.
- Creator's own referral performance report can initially be a manually generated statement.

### E. Admin operations
- Secure admin authentication.
- View affiliates.
- Activate/pause affiliates.
- View orders and payment states.
- View referral attribution.
- View commission ledger.
- Review refund/reversal cases.
- Record creator payouts.
- Audit admin financial actions.
- Export basic financial reconciliation reports.

### F. Privacy and security
- Secrets remain server-side.
- Payment truth comes from verified provider/backend state.
- Database permissions and RLS.
- Customer answers are not included in logs.
- PDF content is not permanently stored by default.
- No influencer access to customer content.
- Rate limits and abuse protections.
- Secure PDF entitlement and delivery.
- Security review before launch.

### G. Operational readiness
- Production and test environments.
- Automated build/test workflow.
- Error and availability monitoring.
- Payment reconciliation procedure.
- Support and refund handling procedure.
- Backup and recovery plan for financial records.
- Release checklist.
- Incident response contact/process.

## 4.3 Explicitly out of scope for V1

Do not build these before validating V1:

- Customer accounts and profiles.
- Subscription plans.
- Multiple paid product tiers.
- AI-generated answers or AI relationship advice.
- Public social feed or community.
- Chat/messaging.
- Native Android/iOS apps.
- Automated influencer marketplace or public self-serve onboarding at scale.
- Complex multi-level affiliate programme.
- Multi-currency or international payments.
- Multiple payment providers at launch.
- Permanent cloud storage of letters.
- Customer CRM containing relationship details.
- Complex coupons, bundles or gifting wallets.
- Referral contests and gamification.
- Advanced attribution across multiple devices.
- Large analytics warehouse.

Any exception requires an approved change request.

---

# 5. Product requirements and acceptance criteria

## 5.1 Customer journey

1. Visitor arrives directly or through a creator referral link.
2. Referral is resolved and attribution token is issued if eligible.
3. Visitor chooses recipient type.
4. Visitor enters recipient name.
5. Visitor answers seven romantic questions.
6. Visitor can move back and edit answers.
7. Visitor sees a partial preview.
8. Visitor sees the ₹10 price and what the payment unlocks.
9. Visitor initiates checkout.
10. Backend creates a fixed-price order.
11. Customer completes or abandons payment.
12. Backend independently verifies payment.
13. Paid order receives PDF fulfilment entitlement.
14. Backend generates and streams the complete PDF.
15. Eligible creator commission is recorded exactly once.
16. Customer can retry delivery for the same paid order under a secure entitlement.

## 5.2 Acceptance criteria

The product is not ready unless:
- Seven questions can be completed on mobile and desktop.
- Recipient name is correctly inserted.
- The preview reveals only the approved preview portion.
- Price is visible before checkout.
- Client-side price tampering cannot change the server order amount.
- Browser-only payment success cannot unlock the PDF.
- A verified captured payment unlocks the correct PDF.
- A failed payment does not unlock the PDF.
- Closing the browser after payment does not lose the paid entitlement.
- Duplicate webhooks do not duplicate commission or fulfilment.
- Refunds reverse/adjust commission.
- A referral purchase credits the correct active creator.
- A direct purchase does not credit an affiliate.
- A creator cannot see another creator's data.
- No answer or PDF content appears in logs or affiliate/admin sales reports.
- The customer can understand the privacy and refund terms.

## 5.3 Product quality targets

Proposed V1 quality targets:
- No known critical or high-severity security issue at launch.
- No duplicate commission on replayed events.
- No unauthorised PDF access.
- Payment-to-order reconciliation is complete.
- Core customer journey tested on current mobile browsers and desktop browsers.
- All critical user-facing states have understandable messages.
- Production error monitoring is operational.

Performance targets such as page-load time and PDF response time must be measured against the deployed system and set by the squads before release; do not invent achieved metrics.

---

# 6. System architecture

## 6.1 Approved direction

| Layer | Technology | Status |
|---|---|---|
| Frontend | Existing React 19 + Vite | Existing |
| Frontend hosting | GitHub Pages | Existing |
| Backend | Python + FastAPI | Planned |
| Backend hosting | Render | Proposed |
| Database | Supabase PostgreSQL | Proposed |
| Payment provider | Razorpay | Preferred, pending merchant readiness |
| PDF generation | Backend-side Python service | Required design |
| Analytics | GoatCounter | Existing/proposed aggregate analytics |
| Source control | GitHub | Existing |
| API | REST + JSON, `/api/v1` | Proposed contract |

A hosting provider or tool may be changed only through an architecture decision record approved by Orchestra and owner.

## 6.2 Trust boundaries

- Browser is untrusted.
- Referral query parameters are untrusted until backend resolution.
- Frontend payment callbacks are untrusted until verified.
- Razorpay is the external payment authority.
- Backend is the business-rule authority.
- Supabase is the persistent transaction record.
- Admin interface is privileged and requires authentication/authorization.
- Creator interface is restricted to the creator's own data.
- Customer letter content is transient sensitive data.

## 6.3 High-level flow

```mermaid
flowchart TD
    VIS[Customer or Creator Audience] --> WEB[React Frontend on GitHub Pages]
    REF[Creator Referral Link] --> WEB
    WEB --> API[FastAPI Backend]
    API --> DB[(Supabase PostgreSQL)]
    API --> RP[Razorpay]
    RP --> WH[Verified Webhook]
    WH --> API
    API --> VERIFY[Payment and Order Verification]
    VERIFY --> PDF[Transient PDF Generation]
    PDF --> CUSTOMER[Secure PDF Delivery]
    VERIFY --> LEDGER[Commission Ledger]
    LEDGER --> DB
    ADMIN[Authenticated Admin] --> API
    CREATOR[Creator Reporting] --> API
```

## 6.4 Backend responsibilities
- Resolve referrals.
- Validate signed attribution tokens.
- Create fixed-price orders.
- Persist order/payment state.
- Coordinate payment verification with Payments squad.
- Grant fulfilment entitlement only after verified payment.
- Generate and stream PDF.
- Calculate and record commission through an idempotent transaction.
- Manage affiliate and payout records.
- Expose admin/creator APIs with access controls.

## 6.5 Frontend responsibilities
- Render the customer experience.
- Keep answers in browser state until purchase fulfilment requires transmission.
- Show partial preview.
- Start checkout using server-provided order details.
- Display verified order status.
- Request the PDF for a paid order.
- Never determine payment success or commission amount itself.

## 6.6 Payment responsibilities
- Create provider orders through trusted backend integration.
- Verify checkout signatures.
- Verify provider payment status.
- Verify webhook signatures against the raw request body.
- Handle event replay and ordering.
- Reconcile provider payments and refunds.

## 6.7 Database responsibilities
- Persist affiliates, referral metadata, orders, payments, commissions, payouts, webhook events and admin audit events.
- Enforce uniqueness and financial integrity.
- Apply RLS and least-privilege access.
- Never become a permanent repository for customer letter content in V1.

---

# 7. Data architecture and privacy

## 7.1 Core tables

Proposed initial tables:

1. `affiliates`
2. `referral_attributions`
3. `orders`
4. `payments`
5. `commissions`
6. `payouts`
7. `webhook_events`
8. `admin_audit_logs`

Squad 1 owns schema and migrations. Squad 3 defines provider event fields and payment-state needs. Squad 4 approves access and privacy controls.

## 7.2 Financial data rules

- Store money as integer paise.
- Currency is INR in V1.
- Store timestamps in UTC.
- Use UUID internal identifiers.
- Use unique constraints for provider payment IDs and webhook event IDs where available.
- Enforce one commission per eligible order.
- Preserve financial history; do not silently delete paid or reversed ledger entries.
- Use compensating adjustments for reversals after payout.

## 7.3 Customer content lifecycle

Default design:
1. Answers are held in browser memory/session during creation.
2. The preview is created locally or using a non-persistent process, subject to final implementation.
3. After successful payment, the customer sends the required content for PDF generation.
4. Backend validates the paid entitlement.
5. Backend generates PDF in memory or a controlled temporary workspace.
6. PDF is streamed to the customer.
7. Temporary content and generated file are discarded after fulfilment and any strictly necessary short-lived processing.
8. Logs contain request IDs and operational metadata, not answer text or PDF contents.

If technical constraints require temporary persistence, the squads must document the reason, encryption, access, expiry and deletion mechanism and obtain Security approval.

## 7.4 Privacy notice requirements

The public privacy notice must accurately disclose:
- What browser data is used for referral attribution.
- What payment metadata is retained.
- That customer letter content is transmitted to the backend after payment for PDF generation.
- Whether transient processing data is retained and for how long.
- What third-party providers process payment or analytics data.
- How a customer can contact TellThem about privacy requests.
- That influencers do not receive customer letter content.

Legal review is required for applicable Indian privacy, consumer, tax and payment obligations before launch.

---

# 8. Referral and affiliate system

## 8.1 Referral link

Proposed pattern:

`https://<published-tellthem-domain>/?ref=<creator-slug>`

The actual public domain must be confirmed before links are distributed.

## 8.2 Attribution rules

- Backend resolves an active creator slug.
- Backend issues an opaque signed attribution token.
- Attribution token is associated with a first-party browser identifier or equivalent privacy-reviewed mechanism.
- Last eligible click wins.
- Attribution expires after 30 days.
- Attribution is same browser/device; no cross-device guarantee.
- A later valid creator click replaces the earlier attribution.
- Browser-supplied affiliate IDs are never accepted as authoritative.
- Expired, inactive or invalid referral links do not generate commission.

Security must review token signing, expiry, replay, cookie attributes and privacy implications.

## 8.3 Commission lifecycle

```mermaid
stateDiagram-v2
    [*] --> PENDING
    PENDING --> APPROVED: Review period passed
    PENDING --> REVERSED: Refund or fraud
    APPROVED --> PAID: Payout completed
    APPROVED --> REVERSED: Refund or chargeback
    PAID --> ADJUSTED: Later reversal
```

The commission hold period is OPEN until owner approval. Seven days is a proposal only.

## 8.4 Creator reporting

V1 can begin with admin-generated statements. A full self-service creator dashboard is not required to validate the first ten partners.

Creator data access must be scoped to:
- Their referral slug.
- Their click and conversion totals.
- Their attributed paid orders in privacy-safe form.
- Their commission balances.
- Their payout history.

No customer answer, PDF content, payment instrument or unnecessary personal information may be exposed.

---

# 9. Payment architecture

## 9.1 Provider decision

Razorpay is the preferred V1 provider, subject to:
- Merchant onboarding approval.
- Supported business category and product acceptance.
- Payment method availability.
- Actual merchant fee confirmation.
- Settlement and refund terms.
- Required compliance documentation.

Do not hard-code provider assumptions that have not been verified in the merchant account.

## 9.2 Payment lifecycle

1. Frontend requests an order.
2. Backend independently fixes amount to ₹1,000 paise.
3. Backend creates internal order and provider order.
4. Frontend opens provider checkout using server response.
5. Customer completes or abandons payment.
6. Frontend submits checkout response for verification.
7. Payments integration verifies signature.
8. Backend checks provider status and capture state.
9. Verified webhook independently updates the order.
10. Order transitions to paid once.
11. Fulfilment entitlement is granted once.
12. Commission is created once if attribution is valid.
13. Refund/chargeback events update payment, order and commission states.

## 9.3 Payment security rules

- Never trust frontend price or status.
- No provider secret in frontend.
- Verify checkout signatures server-side.
- Verify webhook signatures using raw body.
- Handle duplicate and out-of-order events.
- Do not fulfil merely on an authorization state if capture is required.
- Use idempotency and reconciliation.
- Record provider references without storing sensitive payment credentials.

---

# 10. PDF fulfilment architecture

## 10.1 Requirements
- PDF is generated only after verified payment.
- The final PDF matches the previewed answers.
- Recipient name is correct.
- Question-answer pairs are formatted consistently.
- The three existing visual styles (Classic, Romantic Blush, Minimal) may be retained if they pass design and PDF QA.
- Multi-page content must paginate correctly.
- Fonts must support the expected characters.
- Download filenames must be safe.
- PDF response must not be publicly guessable.
- A paid customer can recover delivery if the browser closes.

## 10.2 Delivery model

Preferred: backend generates the PDF and streams it directly after verifying a paid order entitlement.

Do not store permanent PDF files in public object storage by default.

A temporary signed download mechanism may be considered only if the squads define expiry, access control, deletion and replay protection.

## 10.3 Recovery

A customer who pays successfully but loses the first response must be able to retry fulfilment securely without paying again. The backend must distinguish:
- Payment not verified.
- Payment verified, PDF not yet fulfilled.
- PDF generation in progress.
- PDF delivered.
- Retry permitted.

---

# 11. Admin, support and operations

## 11.1 Admin capabilities required for V1
- Secure admin login.
- Affiliate list and status control.
- Order search by internal/public order reference.
- Payment status and provider reference.
- Referral attribution view.
- Commission ledger.
- Refund/reversal review.
- Payout record creation.
- Audit trail.
- Exportable reconciliation report.

## 11.2 Support processes
Before launch define:
- Customer payment succeeded but PDF not received.
- Payment failed but amount appears debited.
- Duplicate payment.
- Refund request.
- Creator claims missing commission.
- Creator requests payout.
- Fraudulent referral/purchase investigation.
- Security/privacy complaint.

Every support process must identify who owns the case and what evidence can be accessed without exposing letter content.

## 11.3 Monitoring
Monitor:
- Frontend availability.
- Backend health and error rate.
- Order creation failures.
- Payment verification failures.
- Webhook delivery and processing failures.
- Paid-but-not-fulfilled orders.
- PDF generation failures.
- Commission/order mismatches.
- Refunds and chargebacks.
- Unusual referral and order patterns.

Do not put customer answers, recipient names or PDF text into logs or analytics.

## 11.4 Backup and recovery
- Database backups and restore procedure must be configured and tested.
- Financial records must be reconcilable against payment provider records.
- Secrets must be recoverable through controlled owner access, not source control.
- Incident response and rollback steps must be documented.
- A backup is not considered valid until restoration has been tested.

---

# 12. Non-functional requirements

## 12.1 Reliability
- Payment events are idempotent.
- Orders and commissions have explicit states.
- Paid entitlement survives browser closure.
- Provider and database states can be reconciled.
- Critical failures are observable and recoverable.

## 12.2 Performance
- Customer question flow should remain responsive on common mobile devices.
- Preview should not require unnecessary server round trips.
- Checkout should start promptly after order creation.
- PDF generation should have timeouts and safe retry handling.
- Measured performance targets must be agreed before production.

## 12.3 Accessibility
- Keyboard-operable controls.
- Visible focus.
- Proper form labels.
- Sufficient contrast.
- Screen-reader-friendly status messages.
- Clear payment and error messages.
- Responsive layout.

## 12.4 Maintainability
- Typed request/response schemas.
- API versioning.
- Database migrations.
- Automated tests.
- Code review.
- Dependency updates.
- Clear ownership.
- Architecture decision records.

## 12.5 Portability
- Avoid unnecessary vendor-specific business logic.
- Keep provider-specific payment integration behind a service boundary.
- Keep PDF generation behind a service boundary.
- Use environment configuration for deployment-specific values.

---

# 13. Security and compliance planning

Security is part of requirements and design, not a final polish step.

## 13.1 Threat model scope

Security squad must examine:
- Payment tampering and forged success.
- Invalid signatures and fake webhooks.
- Replay and duplicate event attacks.
- Referral manipulation and cookie/token theft.
- Self-referral and commission fraud.
- Broken access control and IDOR.
- Admin account compromise.
- Supabase RLS mistakes.
- Secret leakage.
- PDF entitlement bypass.
- Rate-limit abuse.
- Injection and malicious input.
- Data leakage through logs/analytics.
- Supply-chain and vulnerable dependencies.
- Denial-of-service and expensive PDF generation abuse.

## 13.2 Required security lifecycle

Before implementation:
- Define security and privacy requirements.
- Create trust-boundary and data-flow diagrams.
- Identify threats and mitigations.
- Define data classification and access matrix.

During implementation:
- Review authentication/authorization.
- Validate all untrusted input.
- Scan dependencies and secrets.
- Review migrations and RLS.
- Test negative authorization paths.
- Review payment and webhook logic.

Before release:
- Manual security review.
- Automated checks.
- Payment abuse tests.
- PDF access tests.
- RLS and API authorization tests.
- Threat model update.
- Security sign-off by Squad 4.

After release:
- Monitor security-relevant failures.
- Keep dependencies patched.
- Maintain incident response.
- Revisit threat model after material changes.

## 13.3 Compliance workstream

Owner must arrange appropriate professional review of:
- Indian business and consumer requirements.
- Payment provider merchant terms.
- Privacy/data protection requirements.
- Refund and cancellation disclosures.
- Affiliate/advertising disclosures.
- Tax/accounting treatment of revenue and commissions.
- Creator payout and identity requirements.

This document is not legal or tax advice.

---

# 14. Testing strategy and quality gates

## 14.1 Test layers

1. Unit tests — business rules and calculations.
2. Database tests — constraints, transactions and RLS.
3. API integration tests — order/referral/commission contracts.
4. Payment sandbox tests — success, failure, refund, webhook replay.
5. PDF tests — content, pagination, fonts and download.
6. UI tests — responsive and accessible flows.
7. End-to-end tests — full customer purchase.
8. Security tests — access control, tampering, replay, abuse.
9. Operational tests — restore, reconciliation and recovery.

## 14.2 Mandatory end-to-end scenarios

- Direct visit and purchase.
- Creator A referral purchase.
- Creator A followed by Creator B click; B receives attribution.
- Referral expiry.
- Invalid/inactive creator link.
- Failed payment.
- Customer closes browser after successful payment.
- Webhook delivered more than once.
- Payment verification callback and webhook arrive in different order.
- Browser amount manipulation.
- PDF request without payment.
- Paid PDF retry.
- Refund before commission approval.
- Chargeback after commission approval.
- Creator cannot read another creator's data.
- Admin-only actions reject unauthorised users.
- Customer answers do not appear in logs.
- PDF contains the exact answers and recipient name.

## 14.3 Release quality gates

A production release is blocked if:
- Any critical/high unresolved security issue exists.
- Payment can be forged from frontend.
- A failed/unpaid order can receive a PDF.
- A paid order cannot be reconciled.
- Duplicate webhooks can create duplicate commission.
- Referral attribution can be trivially manipulated.
- RLS or admin authorization is untested.
- Customer content is leaked into logs or affiliate views.
- Refund and commission reversal behaviour is undefined.
- Critical end-to-end tests fail.
- Restore and incident procedures are absent.

---

# 15. Delivery plan and milestones

No calendar promise is made until squad estimates and dependencies are reviewed.

## Phase 0 — Vision and architecture lock
Deliverables:
- Approved VISION.md.
- Four squad architecture handoffs.
- Unified system architecture.
- API and database contracts.
- Security threat model.
- Decision log.
- Implementation plan.

Exit: owner approves architecture and scope.

## Phase 1 — Technical foundation
Deliverables:
- Backend skeleton.
- Environment configuration.
- Database migrations.
- Frontend integration foundation.
- CI checks.
- Test environment.
- Initial security controls.

Exit: services connect safely and tests run.

## Phase 2 — Core business engine
Deliverables:
- Affiliate records.
- Referral resolution.
- Order creation.
- Order state model.
- Commission ledger.
- Admin foundation.

Exit: business records and rules work without live payment.

## Phase 3 — Payment integration
Deliverables:
- Provider sandbox integration.
- Checkout UI.
- Signature verification.
- Webhooks.
- Payment state transitions.
- Refund handling.
- Reconciliation.

Exit: all payment sandbox scenarios pass.

## Phase 4 — Paid PDF experience
Deliverables:
- Partial preview.
- ₹10 paywall.
- Paid entitlement.
- Backend PDF generation.
- Secure delivery and recovery.
- Customer support states.

Exit: complete paid journey passes end-to-end.

## Phase 5 — Affiliate operations
Deliverables:
- Referral attribution.
- Commission creation and reversal.
- Creator reporting.
- Admin affiliate controls.
- Payout recording.
- Statements and reconciliation.

Exit: creator transactions can be traced from referral click to payout.

## Phase 6 — Hardening and launch readiness
Deliverables:
- Mobile and desktop QA.
- Security verification.
- Load and abuse testing appropriate to pilot.
- Privacy/legal review.
- Monitoring and backup restore test.
- Support process.
- Release runbook.

Exit: all release gates approved.

## Phase 7 — Controlled pilot
- Onboard 10 creators.
- Verify referral links.
- Start with controlled promotion.
- Run 14 days.
- Target 100 paid PDFs.
- Reconcile all sales and commissions.
- Review conversion and net contribution.
- Decide whether to continue, change price, improve conversion or stop.

---

# 16. Metrics and business validation

## 16.1 North-star metric

**Verified paid PDF purchases per week.**

This measures actual customer value and revenue, not just attention.

## 16.2 Funnel metrics
- Referral link clicks.
- Unique landing visits.
- Question-flow starts.
- Seven-question completions.
- Partial preview views.
- Checkout starts.
- Successful captured payments.
- PDF fulfilment success.
- Refund rate.

## 16.3 Creator metrics
- Clicks per creator.
- Attributed orders per creator.
- Purchase conversion per creator.
- Gross sales per creator.
- Commission per creator.
- Refund/chargeback rate.
- Net contribution after commission and payment costs.

## 16.4 Operational metrics
- Payment verification failures.
- Webhook processing delay/failure.
- Paid-but-not-fulfilled orders.
- PDF generation failures.
- Reconciliation mismatches.
- Support cases per 100 orders.

## 16.5 Pilot decision criteria

At the end of 14 days:
- If purchases occur and net contribution is positive, identify top-performing creator segments.
- If clicks are high but purchases low, investigate product trust, price clarity, preview and checkout friction.
- If question completion is low, investigate question quality and flow length.
- If payment succeeds but fulfilment fails, pause promotion until reliability is restored.
- If creators generate low-quality or fraudulent traffic, pause those links.
- Do not scale based on follower count or views alone.

The 100-PDF target is an initial experiment target, not a guaranteed result or a sole pass/fail condition.

---

# 17. Team governance and decision-making

## 17.1 Orchestra authority
The Orchestra:
- Owns master vision and architecture.
- Coordinates squad dependencies.
- Resolves contract conflicts.
- Maintains decision log.
- Tracks delivery and risks.
- Reviews handoffs.
- Recommends release readiness.

The project owner has final approval authority.

## 17.2 Squad responsibilities
Each squad:
- Owns its specialist domain.
- Maintains its own specification.
- Reports dependencies and risks.
- Does not silently alter cross-squad contracts.
- Provides evidence for completion.
- Requests approval for scope changes.

## 17.3 Required handoff format

Every squad handoff must include:
1. Squad and document version.
2. Work completed.
3. Decisions and rationale.
4. APIs/data/events affected.
5. Dependencies on other squads.
6. Risks and mitigations.
7. Decisions required from Orchestra.
8. Tests and acceptance criteria.
9. Repository changes (or explicit no-code status).
10. Recommendation and approval request.

## 17.4 Architecture decision records

Every significant decision should be recorded with:
- ADR ID.
- Title.
- Status.
- Context.
- Options considered.
- Decision.
- Consequences.
- Affected squads.
- Owner approval.
- Date.

Suggested status: proposed, accepted, rejected, superseded.

## 17.5 Change control

A squad proposing a change must state:
- Current baseline.
- Proposed change.
- Why it is needed.
- Business impact.
- Technical impact.
- Security/privacy impact.
- Financial impact.
- Affected squads.
- Migration and testing impact.

No material change is accepted until Orchestra recommends it and the project owner approves it.

---

# 18. Risks and mitigations

| Risk | Impact | Mitigation | Owner |
|---|---|---|---|
| ₹10 price leaves thin margin | High | Verify fees and contribution before scaling | Orchestra + Payments |
| Payment marked paid by frontend | Critical | Server-side verification and webhooks | Payments + Security |
| Duplicate webhook | High | Idempotent processing and unique event constraints | Payments + Backend |
| Commission duplication | High | One commission per order and ledger constraints | Backend |
| Referral manipulation | High | Signed token, expiry and server-side resolution | Backend + Security |
| PDF accessed without payment | Critical | Backend entitlement check | Backend + Security |
| Customer content leakage | Critical | Transient processing, log redaction, access controls | Security |
| Creator fraud | Medium/High | Eligibility rules, monitoring and reversal | Backend + Security |
| Low conversion | High | Measure funnel and test product clarity | UI/UX + Orchestra |
| Payment provider onboarding delay | Medium | Confirm merchant readiness before implementation dependency | Payments |
| PDF generation failure | High | Retry/recovery and monitoring | Backend |
| Legal/tax uncertainty | High | Professional review before launch | Owner |
| Scope expansion | High | V1 out-of-scope list and change control | Orchestra |

Risk ratings are preliminary and must be updated by the squads.

---

# 19. Repository and documentation plan

The repository is the implementation record. This vision document is the product authority.

Target structure (not a claim that all paths currently exist):

```text
TellThem/
├── VISION.md
├── README.md
├── frontend/
├── backend/
├── supabase/
│   ├── migrations/
│   └── tests/
├── docs/
│   ├── architecture/
│   │   ├── SYSTEM_ARCHITECTURE.md
│   │   ├── DATA_FLOW.md
│   │   └── DEPLOYMENT_ARCHITECTURE.md
│   ├── product/
│   │   ├── PRODUCT_REQUIREMENTS.md
│   │   ├── CUSTOMER_JOURNEYS.md
│   │   └── ACCEPTANCE_CRITERIA.md
│   ├── api/
│   │   └── API_CONTRACT.md
│   ├── database/
│   │   ├── DATABASE_SCHEMA.md
│   │   └── DATA_DICTIONARY.md
│   ├── payments/
│   │   ├── PAYMENT_ARCHITECTURE.md
│   │   └── RECONCILIATION_RUNBOOK.md
│   ├── security/
│   │   ├── THREAT_MODEL.md
│   │   ├── SECURITY_REQUIREMENTS.md
│   │   └── PRIVACY_DATA_MAP.md
│   ├── operations/
│   │   ├── INCIDENT_RESPONSE.md
│   │   ├── BACKUP_RESTORE.md
│   │   └── RELEASE_RUNBOOK.md
│   ├── decisions/
│   │   └── ADR-*.md
│   └── squad-reports/
│       ├── BACKEND_DATABASE_HANDOFF.md
│       ├── UI_UX_HANDOFF.md
│       ├── PAYMENTS_HANDOFF.md
│       └── SECURITY_HANDOFF.md
└── .github/
    └── workflows/
```

The four squad reports and detailed specs should be created by the owning squads after architecture review. Do not create empty documents just to make the tree look complete.

---

# 20. Current decisions register

## Locked
- Product vision: personalised romantic PDF letter.
- Seven romantic questions.
- ₹10 customer price.
- Free creation.
- Partial preview.
- Payment after preview.
- 35% gross creator commission.
- ₹3.50 commission per eligible ₹10 purchase.
- Unique referral link.
- Last eligible click, 30-day window, same browser/device.
- No customer account required.
- Exactly four permanent squads.
- Orchestra is central authority.
- Customer letter content not permanently stored by default.
- Verified payment required before full PDF fulfilment.

## Proposed — owner approval required
- Render as backend hosting.
- Razorpay as final provider after merchant readiness.
- Supabase as production database.
- Seven-day commission hold.
- ₹100 minimum creator payout.
- Monthly payout cycle.
- Direct PDF streaming as final fulfilment method.
- First two Q&A pairs visible in preview.
- Admin-managed creator pilot before self-service creator dashboard.

## Open — must be resolved before affected implementation
- Confirm public production domain and canonical URL.
- Confirm Razorpay merchant onboarding and fees.
- Confirm refund/cancellation policy.
- Confirm legal/tax treatment and creator payout obligations.
- Select admin authentication method.
- Select exact referral cookie/token storage and privacy approach.
- Define exact PDF retry/recovery entitlement.
- Define commission hold period and payout operations.
- Define support contact and operational ownership.
- Set measured performance targets.

## Deferred
- Customer accounts.
- Subscriptions.
- AI features.
- Native mobile applications.
- International payments.
- Creator marketplace.
- Multi-level affiliate system.
- Permanent letter storage.
- Multi-product catalogue.

---

# 21. Architecture lock checklist

Implementation must not begin until the following are complete:

- [ ] Project owner approves this VISION.md baseline.
- [ ] Orchestra confirms the four permanent squad charters.
- [ ] Backend + Database submits architecture handoff.
- [ ] UI/UX submits architecture handoff.
- [ ] Payments submits architecture handoff.
- [ ] Security submits threat model and architecture handoff.
- [ ] Backend and Payments agree on order/payment state transitions.
- [ ] Backend and UI/UX agree on API and preview contracts.
- [ ] Database schema and commission ledger are reconciled.
- [ ] Security reviews trust boundaries, data flows and access requirements.
- [ ] Referral attribution rules are consistent across all specifications.
- [ ] PDF fulfilment and recovery design is approved.
- [ ] Open commercial/legal decisions are assigned.
- [ ] Orchestra publishes a reconciled architecture version.
- [ ] Project owner explicitly authorises implementation.

---

# 22. Reference principles and external guidance

This plan adapts established product and engineering planning practices. It does not claim that TellThem is following Microsoft's internal company process or that this document is a Microsoft template.

Useful public references:

1. **Microsoft Security Development Lifecycle (SDL)** — security integrated into requirements, design, implementation, verification, release and response.  
   https://www.microsoft.com/en-us/securityengineering/sdl

2. **Microsoft SDL overview** — security and privacy requirements, threat modelling, verification and release checks.  
   https://learn.microsoft.com/en-us/windows/security/threat-protection/msft-security-dev-lifecycle

3. **Microsoft Threat Modeling** — define security requirements, diagram the application, identify threats, mitigate and validate.  
   https://www.microsoft.com/en-us/securityengineering/sdl/threatmodeling

4. **NIST Secure Software Development Framework (SP 800-218)** — practices to reduce software vulnerabilities and integrate secure development into an SDLC.  
   https://csrc.nist.gov/pubs/sp/800/218/final

5. **Microsoft SDL getting started** — pragmatic, incremental adoption and security practices integrated into development processes.  
   https://www.microsoft.com/en-us/securityengineering/sdl/howto

These references inform our planning principles: define scope before implementation, identify risks early, build security into design, verify before release, and improve after launch.

---

# 23. Final instruction to every squad and the Orchestra

**VISION.md is the master direction for TellThem.**

Before doing work:
1. Read this document.
2. Identify your squad's ownership.
3. Check which decisions are locked, proposed, open or deferred.
4. Work only within the approved Version 1 scope.
5. Record dependencies and risks.
6. Submit cross-squad decisions to the Orchestra.
7. Do not implement until architecture lock is approved.

The Orchestra must use this document to coordinate the project, not replace it with a conflicting informal summary.

The project owner can change the vision. Squads can recommend changes. The Orchestra reconciles them. No one silently changes the baseline.

**TellThem Version 1 objective: prove that customers will pay ₹10 for a meaningful personalised romantic PDF and that creator partnerships can bring those customers profitably, while protecting customer content and payment integrity.**
