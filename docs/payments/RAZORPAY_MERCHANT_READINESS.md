# Razorpay Merchant Readiness — TellThem
**Document ID:** TT-PAY-READINESS-001  
**Squad:** 3 — Payments  
**Checked:** 2026-11-30  
**Status:** BLOCKED pending owner-specific merchant evidence

## 1. Purpose

This checklist distinguishes public Razorpay documentation from facts that can only be verified in the TellThem merchant account. Squad 3 has no access to the owner's Razorpay Dashboard/KYC account in this task. Public documentation does not prove that TellThem is onboarded or approved.

## 2. Public documentation findings

| Item | Public evidence checked | Finding | Confidence/status |
|---|---|---|---|
| Standard domestic pricing | https://razorpay.com/pricing/ | Public pricing page advertises 2% platform/processing fee for standard usage plus applicable GST; payment-method/account-specific terms can differ | Publicly verified; not merchant quote |
| Setup/AMC | Same pricing page | Standard usage advertises no setup fee and no annual maintenance fee | Publicly verified |
| Order amount unit | https://razorpay.com/docs/api/orders/create/ | Amount is integer currency subunits; INR uses paise | Publicly verified |
| Minimum order | Orders API documentation | Minimum INR 1.00; ₹10 product is above this threshold | Publicly verified |
| Order lifecycle | Orders API documentation | Order moves created → attempted → paid; paid after successful capture; order remains paid even if payment later refunded | Publicly verified |
| Refund capability | https://razorpay.com/docs/api/refunds/ | Full/partial refunds supported for captured payments; refund lifecycle must be tracked separately | Publicly verified |
| Settlement cycle | https://razorpay.com/docs/payments/settlements/faqs/ | Standard T+2 working days described, subject to account/business/bank factors | Public guidance; account-specific confirmation required |
| Webhook signatures | https://razorpay.com/docs/webhooks/validate-test/ | HMAC-SHA256 uses exact raw request body and configured webhook secret | Publicly verified |
| Event dedupe | https://razorpay.com/docs/webhooks/best-practices/ | Provider event ID should be persisted; duplicate and out-of-order events must be handled | Publicly verified |

## 3. Cost illustration only

Using a standard 2% public headline rate:
- Customer payment: ₹10.00
- Illustrative fee at 2%: ₹0.20
- Illustrative 18% GST on fee: ₹0.036
- Illustrative fee + tax: ₹0.236
- Gross less creator commission ₹3.50 and illustrative fee/tax: ₹6.264 before all other costs/taxes/refunds.

This is not a merchant quote. Confirm fee basis, rounding, GST invoice treatment, payment-mode differences, current promotions, settlement deductions and refund/dispute charges from the actual merchant account.

## 4. Owner evidence required

| Check | Evidence requested | Status |
|---|---|---|
| Razorpay account exists | Merchant Dashboard access/status screenshot or owner confirmation | BLOCKED |
| KYC/legal entity verified | Dashboard verification status; do not share sensitive identity documents in repository | BLOCKED |
| Product/business category approved | Merchant activation/category status | BLOCKED |
| Website review | Approved website/domain and required policies | BLOCKED |
| Bank account verified | Dashboard settlement account status; no account numbers in repo | BLOCKED |
| Test API keys available | Owner confirms test-mode credentials exist; credentials must never be committed | BLOCKED |
| Live activation | Dashboard shows live mode enabled; not a request to activate now | NOT AUTHORIZED |
| Supported payment methods | Dashboard enabled-method list | BLOCKED |
| Actual pricing | Merchant pricing/offer screen or signed commercial terms | BLOCKED |
| Settlement cycle | Merchant settlement settings and sample report when available | BLOCKED |
| Refund/dispute terms | Merchant account documentation/terms | BLOCKED |
| Webhook configuration permissions | Dashboard permissions/ability to configure test webhook | BLOCKED |

## 5. Go/no-go gates

**Architecture and sandbox design:** may proceed without live merchant activation, using published API documentation and test fixtures.

**Sandbox integration:** requires owner confirmation that test credentials and test-mode dashboard access are available. Do not place credentials in GitHub.

**Production readiness:** requires KYC/merchant activation, approved product category, verified bank/settlement settings, actual pricing confirmation, approved policies, webhook configuration, Security review and explicit owner authorization.

**Live payment:** not authorized by this document.

## 6. References

- Pricing: https://razorpay.com/pricing/
- Orders API: https://razorpay.com/docs/api/orders/create/
- Refunds API: https://razorpay.com/docs/api/refunds/
- Settlement FAQs: https://razorpay.com/docs/payments/settlements/faqs/
- Webhook validation: https://razorpay.com/docs/webhooks/validate-test/
- Webhook best practices: https://razorpay.com/docs/webhooks/best-practices/

**Conclusion:** Public integration and standard pricing information is documented. Merchant-account readiness, KYC, product approval, actual fees and settlement terms remain unverified and require owner-supplied evidence. PAY-001 cannot be marked DONE.
