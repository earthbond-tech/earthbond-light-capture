
-- 1. Audits: re-assert allowed status in WITH CHECK so electricians can't escalate
DROP POLICY IF EXISTS "Owner updates own draft audits" ON public.audits;
CREATE POLICY "Owner updates own draft audits"
ON public.audits
FOR UPDATE
TO authenticated
USING (
  user_id = auth.uid()
  AND audit_status = ANY (ARRAY['draft'::audit_status, 'needs_clarification'::audit_status])
)
WITH CHECK (
  user_id = auth.uid()
  AND audit_status = ANY (ARRAY['draft'::audit_status, 'needs_clarification'::audit_status])
);

-- 2. Solar Ops Reviews: admins only for write operations
DROP POLICY IF EXISTS owner_insert_solar_ops_reviews ON public.solar_ops_reviews;
DROP POLICY IF EXISTS owner_update_solar_ops_reviews ON public.solar_ops_reviews;
DROP POLICY IF EXISTS owner_delete_solar_ops_reviews ON public.solar_ops_reviews;
-- keep owner_select so electricians can see reviews of their own audits
-- admin_all_solar_ops_reviews remains for admin write access

-- 3. Revoke direct EXECUTE from authenticated on internal SECURITY DEFINER helpers.
-- They are still callable from RLS policies (policy evaluation context).
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, app_role) FROM authenticated, anon, public;
REVOKE EXECUTE ON FUNCTION public.owns_audit(uuid) FROM authenticated, anon, public;
REVOKE EXECUTE ON FUNCTION public.audit_is_editable(uuid) FROM authenticated, anon, public;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM authenticated, anon, public;
REVOKE EXECUTE ON FUNCTION public.generate_audit_reference() FROM authenticated, anon, public;
REVOKE EXECUTE ON FUNCTION public.touch_updated_at() FROM authenticated, anon, public;
