-- Run after creating the first admin through Supabase Dashboard > Authentication > Users.
-- Replace the UUID with that user's auth.users.id. Do not use an email as the identifier.
INSERT INTO private.admin_users (auth_user_id, role, status)
VALUES ('REPLACE_WITH_AUTH_USER_UUID', 'owner_admin', 'active')
ON CONFLICT (auth_user_id)
DO UPDATE SET role = EXCLUDED.role, status = EXCLUDED.status, updated_at = now();

-- Verify:
SELECT auth_user_id, role, status, created_at
FROM private.admin_users;
