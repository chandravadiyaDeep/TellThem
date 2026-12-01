-- TellThem Supabase verification — read-only except SET ROLE for permission check.
-- Run after 000_create_backend_role.sql and 001_tellthem_schema.sql.

-- 1. Expected application tables.
SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'private' AND table_type = 'BASE TABLE'
ORDER BY table_name;

-- 2. Every application table must have RLS enabled.
SELECT schemaname, tablename, rowsecurity
FROM pg_tables
WHERE schemaname = 'private'
ORDER BY tablename;

-- 3. Role must be login-enabled, not superuser, and must not bypass RLS.
SELECT rolname, rolcanlogin, rolsuper, rolcreatedb, rolcreaterole, rolbypassrls
FROM pg_roles
WHERE rolname = 'tellthem_app';

-- 4. No Supabase API role should have schema usage or table privileges.
SELECT
  has_schema_privilege('anon', 'private', 'USAGE') AS anon_schema_usage,
  has_schema_privilege('authenticated', 'private', 'USAGE') AS authenticated_schema_usage,
  has_schema_privilege('service_role', 'private', 'USAGE') AS service_role_schema_usage;

SELECT grantee, table_name, privilege_type
FROM information_schema.role_table_grants
WHERE table_schema = 'private'
  AND grantee IN ('anon', 'authenticated', 'service_role')
ORDER BY grantee, table_name, privilege_type;

-- 5. List RLS policies.
SELECT schemaname, tablename, policyname, roles, cmd
FROM pg_policies
WHERE schemaname = 'private'
ORDER BY tablename, policyname;

-- 6. Verify the backend role can access tables while RLS remains enabled.
SET ROLE tellthem_app;
SELECT current_user;
SELECT count(*) AS affiliate_rows FROM private.affiliates;
SELECT count(*) AS order_rows FROM private.orders;
RESET ROLE;

-- 7. Verify fixed-price/commission constraints and payout partial index exist.
SELECT conrelid::regclass AS table_name, conname, pg_get_constraintdef(oid) AS definition
FROM pg_constraint
WHERE connamespace = 'private'::regnamespace
ORDER BY table_name::text, conname;

SELECT schemaname, tablename, indexname, indexdef
FROM pg_indexes
WHERE schemaname = 'private'
ORDER BY tablename, indexname;

-- Expected: 13 tables; RLS true for all; tellthem_app rolbypassrls=false;
-- no schema/table grants to anon/authenticated/service_role; backend SET ROLE succeeds.
