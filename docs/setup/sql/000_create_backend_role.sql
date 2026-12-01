-- TellThem Supabase setup — Step 0: create a least-privilege backend login.
-- Run ONCE in Supabase SQL Editor on a brand-new, dedicated TellThem project.
-- Replace the placeholder locally. NEVER commit or send the real password.
-- Generate a long random alphanumeric password in your password manager.

CREATE ROLE tellthem_app
  WITH LOGIN
  PASSWORD 'REPLACE_WITH_LONG_RANDOM_ALPHANUMERIC_PASSWORD'
  NOSUPERUSER
  NOCREATEDB
  NOCREATEROLE
  NOINHERIT
  NOREPLICATION
  NOBYPASSRLS;

GRANT CONNECT ON DATABASE postgres TO tellthem_app;

ALTER ROLE tellthem_app
  SET search_path = private, public;

-- Verify role flags. rolbypassrls must be false and rolsuper must be false.
SELECT rolname, rolcanlogin, rolsuper, rolcreatedb, rolcreaterole, rolbypassrls
FROM pg_roles
WHERE rolname = 'tellthem_app';
