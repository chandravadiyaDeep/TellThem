# BE-006 — Referral Attribution Algorithm and Signed Browser Token

**Squad:** Backend + Database  
**Status:** PROPOSED — Security and owner decisions required  
**Date:** 2026-11-30  
**Locked business rule:** last eligible click, 30 days, same browser/device  
**Implementation:** Not started

## 1. Requirements

- Each approved creator has a unique referral slug/link.
- A click is eligible only if the slug resolves to a creator whose status permits referrals.
- Last eligible click wins.
- Attribution window is 30 days from the most recent eligible click.
- Attribution is limited to the same browser/device; no cross-device guarantee.
- A direct visit with no eligible attribution earns no creator commission.
- Order attribution is snapshotted at order creation and cannot be changed by later clicks.
- Customer accounts are not required.
- Do not use invasive fingerprinting to compensate for cleared cookies or another browser.
- Self-referrals, fake purchases and manipulated traffic are disqualified by VISION; detection limits and policy need owner/Security agreement.

## 2. Referral link and request flow

Proposed public URL:

    https://<approved-tellthem-domain>/?ref=<creator-slug>

The public domain is OPEN. Frontend reads the slug only as untrusted input and sends it to the backend:

    POST /api/v1/referrals/resolve
    Content-Type: application/json

    {
      "referral_slug": "creator-slug"
    }

Do not put customer name, answers, order ID, payment data or attribution token into the referral URL. Do not trust a frontend-supplied affiliate UUID.

## 3. Browser identifier and signed token proposal

### 3.1 Token contents

Issue a cryptographically random browser identifier with at least 256 bits of entropy. Wrap it in a versioned HMAC-signed token:

    token = base64url(payload) + "." + base64url(HMAC_SHA256(key, payload))

Payload fields:
- version
- random browser nonce
- issued_at
- expires_at

Do not include affiliate ID, customer identity, answers, email, IP address or other PII in the token. The server validates signature in constant time, checks expiry/version and hashes the nonce before database lookup. Store only the token/nonce hash in referral_attributions; never store the raw cookie value.

Use key identifiers/rotation strategy so signing-key rotation does not silently invalidate all active attribution. Old verification keys may be retained only for the bounded token lifetime.

### 3.2 Cookie attributes

Preferred cookie, subject to Security approval:
- Name: __Host-tt_ref
- Secure
- HttpOnly
- Path=/
- SameSite=Lax where frontend/API are same-site
- Max-Age extended to 30 days after the latest eligible click
- No Domain attribute when using the __Host- prefix

A cookie is pseudonymous and still privacy-relevant. Disclose purpose and retention in the privacy notice. Cookie consent applicability must be reviewed by Security/legal.

### 3.3 Hosting constraint

The existing frontend is on GitHub Pages and VISION proposes Render for the API. A GitHub Pages origin and a default Render origin are cross-site. Cross-site cookies can be blocked by browser third-party-cookie controls even with SameSite=None; Secure.

Preferred solution: approve a custom TellThem domain with frontend and API on same-site origins (for example, www and api subdomains), then use an HttpOnly API-host cookie and credentialed CORS with exact origins. The actual domain is not known and must not be invented.

If no same-site custom domain is available, alternatives are:
1. A JavaScript-readable opaque token in browser storage and Authorization header (higher XSS exposure; requires explicit Security approval).
2. A different first-party proxy/hosting topology approved by Orchestra.
3. Accept reduced attribution continuity and disclose it.

Do not silently rely on third-party cookies. Do not add device fingerprinting.

## 4. Last eligible click algorithm

### 4.1 Resolve click

1. Normalize referral slug (trim, lowercase, allowlisted characters and length).
2. Look up affiliate by unique slug.
3. Require status active at click time.
4. Resolve and verify signed browser token; if absent/invalid, create a new random browser nonce and signed token.
5. Hash browser nonce with server-side keyed hash.
6. Begin database transaction and acquire a transaction-level advisory lock keyed by the browser-token hash.
7. Mark the previous current eligible attribution for that browser as superseded/current=false.
8. Insert a new referral_attributions row:
   - affiliate_id
   - browser_token_hash
   - clicked_at = database/server UTC time
   - expires_at = clicked_at + interval '30 days'
   - is_current = true
   - eligibility_status = eligible
9. Commit.
10. Set/refresh signed cookie expiry to the latest click's 30-day expiry.
11. Return only eligible=true and expiry; do not return affiliate internal ID.

### 4.2 Order creation resolution

Within the order-creation transaction:
1. Verify browser token signature and expiry.
2. Hash nonce.
3. Find current attribution for token where is_current=true, eligibility_status=eligible and expires_at > now().
4. Confirm affiliate status against the approved eligibility policy.
5. Snapshot attribution_id and affiliate_id on the order.
6. If none exists, create a direct order with NULL attribution/affiliate.
7. Never recalculate attribution for that order after creation.

The order snapshot is immutable. A later creator click may affect a later order, not an existing order.

### 4.3 Affiliate active-state timing

VISION requires invalid/inactive creator links not to earn commission, but does not explicitly settle suspension between click and purchase.

Recommendation for owner decision:
- Creator must be active at click time for a click to be eligible.
- Creator must still be active at order creation for the attribution to be attached.
- After order creation, snapshot is stable; later suspension should not silently rewrite the order. Whether a suspended creator may receive commission on already-attributed purchases is OPEN.

Do not apply a hidden post-purchase status check that changes historical attribution without an approved policy.

## 5. Edge cases

| Scenario | Proposed handling | Status |
|---|---|---|
| Creator A then creator B in same browser | B supersedes A; B wins for subsequent order | LOCKED behaviour |
| Repeated click from same creator | Latest click refreshes 30-day expiry | Proposed implementation |
| Invalid slug | No eligible attribution; generic response | Proposed |
| Creator inactive at click | Do not create eligible attribution | VISION-aligned |
| Creator paused after click, before order | Recheck at order creation; no attribution if inactive | OPEN owner approval |
| Creator paused after order creation | Preserve order snapshot; commission treatment for existing orders OPEN | OPEN |
| Click occurs exactly at expiry boundary | Expired when expires_at <= database now() | Proposed |
| Cookie absent | Direct order; no commission | VISION-aligned |
| Cookie invalid/forged | Reject token and treat as unattributed; issue new token only after valid referral click | Proposed |
| Cookie cleared | Attribution continuity lost; no fingerprint fallback | Constraint disclosed |
| Different browser/device | Independent attribution | LOCKED |
| Incognito/private browsing | Independent or lost on close; no cross-session guarantee | Constraint disclosed |
| Concurrent A/B click requests | Advisory lock serializes; last server-accepted click timestamp wins | Proposed |
| Duplicate resolve request | Record only one logical click if same request idempotency key; otherwise repeated click may refresh | OPEN semantics |
| Self-referral | Flag known creator-authenticated same-browser case; do not claim perfect detection | Policy/security review |
| Suspicious repeated traffic | Rate limit and flag; no commission solely from clicks | Proposed |
| Direct visit after prior referral | Direct visit does not erase valid attribution absent a later eligible click; 30-day window remains | Proposed interpretation |
| Referral click after order creation | Does not alter existing order | Required |
| Referral slug changed | Old slug disabled/redirect policy needs admin decision | OPEN |

## 6. Self-referral and fraud limits

VISION disqualifies self-referrals and fake/manipulated traffic. A no-customer-account product cannot reliably identify every self-referral without invasive data collection.

Possible low-intrusion signals:
- An authenticated creator session follows its own referral link.
- Creator test orders are explicitly flagged in an admin-controlled test workflow.
- Abnormal click/order velocity, repeated identical patterns or provider-confirmed payment reversals.
- Manual review using limited payment/provider references where legally permitted.

Do not use raw IP as sole proof of self-referral, do not fingerprint browsers, and do not expose customer content to creators. Exact detection, review and disqualification policy requires Security and owner approval. Clicks alone never create commission.

## 7. Attribution data and privacy

Persist:
- Affiliate ID.
- Browser token hash (not raw token).
- Server click timestamp.
- Expiry timestamp.
- Current/superseded/expired eligibility state.
- Minimal allowlisted source metadata if justified.

Do not persist:
- Raw browser cookie/token.
- Full user agent unless a reviewed operational need exists.
- Raw IP address as attribution identity.
- Customer answers, recipient name or PDF content.
- Unbounded query parameters or tracking payloads.

Retention:
- Active attribution lifetime: 30 days from latest eligible click.
- Clicks not tied to orders should be purged/anonymized after an owner/Security-approved short operational period.
- Attribution rows referenced by financial orders may need a minimized historical record to explain commission decisions; remove browser-token hash when no longer needed.
- Exact historical retention is OPEN for legal/accounting review.

## 8. Database and concurrency requirements

- referral_slug unique and indexed.
- browser_token_hash indexed.
- Partial unique index permits only one current eligible attribution per browser token.
- Use transaction-level advisory lock keyed by browser token hash for simultaneous clicks.
- Use database UTC time, not browser timestamp.
- Store clicked_at and expires_at as TIMESTAMPTZ.
- Order stores attribution_id and affiliate_id snapshot.
- Foreign keys prevent deletion of affiliates/attributions referenced by financial orders.
- Expiry cleanup must not change an order's immutable attribution snapshot.
- Referral resolution and order creation must be safe across multiple FastAPI instances; process-local locks are insufficient.

## 9. Cross-squad contract

### Security (mandatory)
- Approve HMAC format, signing-key rotation, entropy, hashing and constant-time verification.
- Approve cookie name/attributes, consent and cross-site hosting approach.
- Review token theft/replay, CSRF/CORS and browser storage fallback.
- Review retention, anti-fraud signals and self-referral detection.

### UI/UX
- Preserve referral slug from landing to order creation without putting token in URLs.
- Display no internal affiliate IDs.
- Handle cookie/storage unavailable and direct/unattributed visits.
- Ensure referral attribution is transparent where required by approved privacy copy.

### Payments
- Confirm that commission eligibility is evaluated against order's immutable attribution snapshot.
- Provide payment/refund references for fraud and reversal handling.
- No commission on failed/abandoned payment.

### Orchestra/owner
- Decide affiliate active-state timing.
- Decide cookie consent/retention with legal review.
- Decide self-referral policy and acceptable detection limits.
- Approve production domain/topology needed for reliable first-party cookie behaviour.

## 10. Acceptance criteria for BE-006

- Last eligible click wins within 30 days on the same browser/device.
- Referral token is random, signed, expiring and contains no PII/affiliate ID.
- Raw token is never persisted.
- Expired/inactive/invalid referral cannot create commission.
- Direct purchase has no affiliate commission.
- Order attribution is immutable after creation.
- Concurrent clicks cannot leave two current attributions.
- Cookie loss and cross-device limits are documented without fingerprinting.
- Self-referral/fraud limitations are explicit.
- Security and owner decisions are clearly marked; no policy is silently locked.
