-- TellThem V1 schema — manual provisioning script, NOT a production migration.
-- Run only in a NEW, dedicated TellThem Supabase project after 000_create_backend_role.sql.
-- This script creates all TellThem objects inside the non-exposed "private" schema.
-- It does not create customer accounts, store answers/PDFs, or enable Storage.
-- Fixed V1 economics: ₹10 = 1000 paise; creator commission 35% = 350 paise.

BEGIN;

CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC, anon, authenticated, service_role;
GRANT USAGE ON SCHEMA private TO tellthem_app;

-- Prevent future objects created by postgres in this schema from becoming
-- automatically reachable through Supabase Data API roles.
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA private
  REVOKE ALL ON TABLES FROM PUBLIC, anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA private
  REVOKE ALL ON SEQUENCES FROM PUBLIC, anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA private
  REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC, anon, authenticated, service_role;

CREATE TABLE private.admin_users (
  auth_user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE RESTRICT,
  role text NOT NULL CHECK (role IN ('owner_admin', 'admin', 'read_only')),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'disabled')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE private.affiliates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  referral_slug varchar(64) NOT NULL UNIQUE
    CHECK (referral_slug ~ '^[a-z0-9][a-z0-9-]{1,62}[a-z0-9]$'),
  display_name varchar(120) NOT NULL,
  contact_email varchar(254) NOT NULL,
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'active', 'paused', 'suspended', 'rejected')),
  auth_user_id uuid UNIQUE REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  activated_at timestamptz,
  suspended_at timestamptz
);

CREATE TABLE private.referral_attributions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  affiliate_id uuid NOT NULL REFERENCES private.affiliates(id) ON DELETE RESTRICT,
  browser_token_hash char(64) NOT NULL CHECK (browser_token_hash ~ '^[0-9a-f]{64}$'),
  clicked_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  is_current boolean NOT NULL DEFAULT true,
  eligibility_status text NOT NULL DEFAULT 'eligible'
    CHECK (eligibility_status IN ('eligible', 'expired', 'superseded', 'invalidated')),
  source text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (expires_at > clicked_at),
  CHECK (NOT is_current OR eligibility_status = 'eligible')
);

CREATE TABLE private.orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  public_id varchar(40) NOT NULL UNIQUE
    DEFAULT ('ord_' || replace(gen_random_uuid()::text, '-', '')),
  attribution_id uuid REFERENCES private.referral_attributions(id) ON DELETE RESTRICT,
  affiliate_id uuid REFERENCES private.affiliates(id) ON DELETE RESTRICT,
  amount_paise integer NOT NULL DEFAULT 1000 CHECK (amount_paise = 1000),
  currency char(3) NOT NULL DEFAULT 'INR' CHECK (currency = 'INR'),
  status text NOT NULL DEFAULT 'created'
    CHECK (status IN ('created', 'payment_pending', 'paid', 'expired', 'cancelled',
                      'partially_refunded', 'refunded', 'disputed')),
  idempotency_key varchar(128) NOT NULL UNIQUE,
  request_fingerprint char(64) NOT NULL CHECK (request_fingerprint ~ '^[0-9a-f]{64}$'),
  access_token_hash char(64) NOT NULL CHECK (access_token_hash ~ '^[0-9a-f]{64}$'),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  paid_at timestamptz,
  refunded_at timestamptz,
  expires_at timestamptz,
  CHECK ((attribution_id IS NULL) = (affiliate_id IS NULL))
);

CREATE TABLE private.payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES private.orders(id) ON DELETE RESTRICT,
  provider text NOT NULL CHECK (provider IN ('razorpay')),
  provider_order_id varchar(128) NOT NULL,
  provider_payment_id varchar(128),
  amount_paise integer NOT NULL CHECK (amount_paise > 0),
  currency char(3) NOT NULL DEFAULT 'INR' CHECK (currency = 'INR'),
  status text NOT NULL DEFAULT 'created'
    CHECK (status IN ('created', 'pending', 'authorized', 'captured', 'failed',
                      'cancelled', 'expired', 'partially_refunded', 'refunded', 'disputed')),
  verified_at timestamptz,
  captured_at timestamptz,
  provider_metadata jsonb NOT NULL DEFAULT '{}'::jsonb
    CHECK (jsonb_typeof(provider_metadata) = 'object'),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE private.fulfilment_entitlements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL UNIQUE REFERENCES private.orders(id) ON DELETE RESTRICT,
  payment_id uuid NOT NULL REFERENCES private.payments(id) ON DELETE RESTRICT,
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'active', 'revoked', 'expired')),
  granted_at timestamptz,
  revoked_at timestamptz,
  revoke_reason text,
  expires_at timestamptz
);

CREATE TABLE private.commissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL UNIQUE REFERENCES private.orders(id) ON DELETE RESTRICT,
  affiliate_id uuid NOT NULL REFERENCES private.affiliates(id) ON DELETE RESTRICT,
  gross_amount_paise integer NOT NULL DEFAULT 1000 CHECK (gross_amount_paise = 1000),
  rate_basis_points integer NOT NULL DEFAULT 3500 CHECK (rate_basis_points = 3500),
  commission_amount_paise integer NOT NULL DEFAULT 350 CHECK (commission_amount_paise = 350),
  currency char(3) NOT NULL DEFAULT 'INR' CHECK (currency = 'INR'),
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'approved', 'reversed', 'paid')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  approved_at timestamptz,
  paid_at timestamptz,
  reversed_at timestamptz
);

CREATE TABLE private.commission_ledger_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  commission_id uuid NOT NULL REFERENCES private.commissions(id) ON DELETE RESTRICT,
  affiliate_id uuid NOT NULL REFERENCES private.affiliates(id) ON DELETE RESTRICT,
  order_id uuid NOT NULL REFERENCES private.orders(id) ON DELETE RESTRICT,
  entry_type text NOT NULL
    CHECK (entry_type IN ('earning', 'approval', 'payout_reservation', 'payout_settlement',
                          'refund_reversal', 'chargeback_recovery', 'manual_adjustment')),
  amount_delta_paise bigint NOT NULL,
  currency char(3) NOT NULL DEFAULT 'INR' CHECK (currency = 'INR'),
  idempotency_key varchar(160) NOT NULL UNIQUE,
  reference_type text,
  reference_id uuid,
  reason_code text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE private.payouts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  affiliate_id uuid NOT NULL REFERENCES private.affiliates(id) ON DELETE RESTRICT,
  payout_reference varchar(64) NOT NULL UNIQUE,
  period_start date NOT NULL,
  period_end date NOT NULL,
  amount_paise bigint NOT NULL CHECK (amount_paise > 0),
  status text NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'approved', 'processing', 'paid', 'failed', 'cancelled')),
  provider_reference varchar(128),
  initiated_at timestamptz,
  completed_at timestamptz,
  created_by uuid REFERENCES private.admin_users(auth_user_id) ON DELETE RESTRICT,
  failure_code text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (period_end >= period_start)
);

CREATE TABLE private.payout_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  payout_id uuid NOT NULL REFERENCES private.payouts(id) ON DELETE RESTRICT,
  commission_id uuid NOT NULL REFERENCES private.commissions(id) ON DELETE RESTRICT,
  amount_paise integer NOT NULL CHECK (amount_paise > 0),
  allocation_state text NOT NULL DEFAULT 'reserved'
    CHECK (allocation_state IN ('reserved', 'settled', 'released')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE private.webhook_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider text NOT NULL CHECK (provider IN ('razorpay')),
  provider_event_id varchar(160) NOT NULL,
  event_type varchar(100) NOT NULL,
  payload_sha256 char(64) NOT NULL CHECK (payload_sha256 ~ '^[0-9a-f]{64}$'),
  signature_verified_at timestamptz,
  processing_status text NOT NULL DEFAULT 'received'
    CHECK (processing_status IN ('received', 'verified', 'processing', 'processed', 'ignored', 'failed')),
  received_at timestamptz NOT NULL DEFAULT now(),
  processed_at timestamptz,
  attempt_count integer NOT NULL DEFAULT 0 CHECK (attempt_count >= 0),
  last_error_code text,
  payment_id uuid REFERENCES private.payments(id) ON DELETE RESTRICT,
  UNIQUE (provider, provider_event_id)
);

CREATE TABLE private.refunds (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  payment_id uuid NOT NULL REFERENCES private.payments(id) ON DELETE RESTRICT,
  provider text NOT NULL CHECK (provider IN ('razorpay')),
  provider_refund_id varchar(128) NOT NULL,
  amount_paise integer NOT NULL CHECK (amount_paise > 0),
  status text NOT NULL DEFAULT 'created'
    CHECK (status IN ('created', 'pending', 'processed', 'failed')),
  reason_code text,
  created_at timestamptz NOT NULL DEFAULT now(),
  processed_at timestamptz,
  UNIQUE (provider, provider_refund_id)
);

CREATE TABLE private.admin_audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid NOT NULL REFERENCES private.admin_users(auth_user_id) ON DELETE RESTRICT,
  action varchar(100) NOT NULL,
  entity_type varchar(50) NOT NULL,
  entity_id uuid,
  reason text,
  before_snapshot jsonb NOT NULL DEFAULT '{}'::jsonb
    CHECK (jsonb_typeof(before_snapshot) = 'object'),
  after_snapshot jsonb NOT NULL DEFAULT '{}'::jsonb
    CHECK (jsonb_typeof(after_snapshot) = 'object'),
  request_id uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Indexes supporting referral lookup, order/payment status, reporting and reconciliation.
CREATE INDEX idx_affiliates_status ON private.affiliates(status);
CREATE INDEX idx_referrals_browser_click ON private.referral_attributions(browser_token_hash, clicked_at DESC);
CREATE INDEX idx_referrals_affiliate_click ON private.referral_attributions(affiliate_id, clicked_at DESC);
CREATE INDEX idx_referrals_expiry ON private.referral_attributions(expires_at);
CREATE UNIQUE INDEX uq_referrals_current_browser
  ON private.referral_attributions(browser_token_hash) WHERE is_current = true;
CREATE INDEX idx_orders_status_created ON private.orders(status, created_at DESC);
CREATE INDEX idx_orders_attribution ON private.orders(attribution_id);
CREATE INDEX idx_orders_affiliate_created ON private.orders(affiliate_id, created_at DESC);
CREATE INDEX idx_payments_order_created ON private.payments(order_id, created_at DESC);
CREATE UNIQUE INDEX uq_payments_provider_order
  ON private.payments(provider, provider_order_id);
CREATE UNIQUE INDEX uq_payments_provider_payment
  ON private.payments(provider, provider_payment_id) WHERE provider_payment_id IS NOT NULL;
CREATE INDEX idx_entitlements_status_expiry ON private.fulfilment_entitlements(status, expires_at);
CREATE INDEX idx_commissions_affiliate_status ON private.commissions(affiliate_id, status, created_at DESC);
CREATE INDEX idx_ledger_commission_created ON private.commission_ledger_entries(commission_id, created_at);
CREATE INDEX idx_ledger_affiliate_created ON private.commission_ledger_entries(affiliate_id, created_at);
CREATE INDEX idx_payouts_affiliate_status ON private.payouts(affiliate_id, status, period_start);
CREATE INDEX idx_payout_items_payout ON private.payout_items(payout_id);
CREATE UNIQUE INDEX uq_payout_items_active_commission
  ON private.payout_items(commission_id)
  WHERE allocation_state IN ('reserved', 'settled');
CREATE INDEX idx_webhook_processing_received ON private.webhook_events(processing_status, received_at);
CREATE INDEX idx_webhook_payment ON private.webhook_events(payment_id);
CREATE INDEX idx_refunds_payment_created ON private.refunds(payment_id, created_at);
CREATE INDEX idx_admin_audit_actor_created ON private.admin_audit_logs(actor_id, created_at DESC);
CREATE INDEX idx_admin_audit_entity_created ON private.admin_audit_logs(entity_type, entity_id, created_at DESC);

-- updated_at trigger.
CREATE OR REPLACE FUNCTION private.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at := pg_catalog.now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_admin_users_updated_at BEFORE UPDATE ON private.admin_users
  FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();
CREATE TRIGGER trg_affiliates_updated_at BEFORE UPDATE ON private.affiliates
  FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();
CREATE TRIGGER trg_orders_updated_at BEFORE UPDATE ON private.orders
  FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();
CREATE TRIGGER trg_payments_updated_at BEFORE UPDATE ON private.payments
  FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();
CREATE TRIGGER trg_commissions_updated_at BEFORE UPDATE ON private.commissions
  FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();
CREATE TRIGGER trg_payouts_updated_at BEFORE UPDATE ON private.payouts
  FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();

-- Append-only protection for ledger and admin audit history.
CREATE OR REPLACE FUNCTION private.reject_immutable_mutation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
BEGIN
  RAISE EXCEPTION 'This table is append-only; create a compensating record instead.';
END;
$$;

CREATE TRIGGER trg_ledger_append_only
  BEFORE UPDATE OR DELETE ON private.commission_ledger_entries
  FOR EACH ROW EXECUTE FUNCTION private.reject_immutable_mutation();
CREATE TRIGGER trg_admin_audit_append_only
  BEFORE UPDATE OR DELETE ON private.admin_audit_logs
  FOR EACH ROW EXECUTE FUNCTION private.reject_immutable_mutation();

-- Explicit least-privilege grants. These tables are not exposed through the Data API.
REVOKE ALL ON ALL TABLES IN SCHEMA private FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA private FROM PUBLIC, anon, authenticated, service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA private TO tellthem_app;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA private TO tellthem_app;

-- Ledger and audit are readable/insertable by the backend, never update/delete.
REVOKE UPDATE, DELETE ON private.commission_ledger_entries, private.admin_audit_logs FROM tellthem_app;

-- RLS is explicitly enabled on every private application table.
DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'admin_users', 'affiliates', 'referral_attributions', 'orders', 'payments',
    'fulfilment_entitlements', 'commissions', 'commission_ledger_entries',
    'payouts', 'payout_items', 'webhook_events', 'refunds', 'admin_audit_logs'
  ]
  LOOP
    EXECUTE format('ALTER TABLE private.%I ENABLE ROW LEVEL SECURITY', t);
  END LOOP;
END;
$$;

-- Backend-only policy. The API must authenticate/authorize every request.
-- anon/authenticated/service_role receive no schema/table grants and cannot use this policy.
DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'admin_users', 'affiliates', 'referral_attributions', 'orders', 'payments',
    'fulfilment_entitlements', 'commissions', 'payouts', 'payout_items',
    'webhook_events', 'refunds'
  ]
  LOOP
    EXECUTE format(
      'CREATE POLICY tellthem_backend_all ON private.%I FOR ALL TO tellthem_app USING (true) WITH CHECK (true)',
      t
    );
  END LOOP;
END;
$$;

CREATE POLICY tellthem_backend_read ON private.commission_ledger_entries
  FOR SELECT TO tellthem_app USING (true);
CREATE POLICY tellthem_backend_insert ON private.commission_ledger_entries
  FOR INSERT TO tellthem_app WITH CHECK (true);

CREATE POLICY tellthem_backend_read ON private.admin_audit_logs
  FOR SELECT TO tellthem_app USING (true);
CREATE POLICY tellthem_backend_insert ON private.admin_audit_logs
  FOR INSERT TO tellthem_app WITH CHECK (true);

GRANT EXECUTE ON FUNCTION private.set_updated_at() TO tellthem_app;
REVOKE ALL ON FUNCTION private.reject_immutable_mutation() FROM PUBLIC, anon, authenticated, service_role;

COMMIT;

-- NOTE: Cross-row invariants (refund sum <= captured amount, commission only after
-- verified capture, entitlement grant, payout total reconciliation and affiliate
-- attribution snapshot consistency) must be enforced in backend transactions.
-- No customer answer or PDF content columns exist in this schema.
