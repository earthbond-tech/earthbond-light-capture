CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM public;
REVOKE ALL ON SCHEMA private FROM anon;
GRANT USAGE ON SCHEMA private TO authenticated;

CREATE OR REPLACE FUNCTION private.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  )
$$;

CREATE OR REPLACE FUNCTION private.owns_audit(_audit_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.audits a
    WHERE a.id = _audit_id
      AND a.user_id = auth.uid()
  )
$$;

CREATE OR REPLACE FUNCTION private.audit_is_editable(_audit_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.audits a
    WHERE a.id = _audit_id
      AND a.user_id = auth.uid()
      AND a.audit_status IN ('draft', 'needs_clarification')
  )
$$;

REVOKE ALL ON FUNCTION private.has_role(uuid, public.app_role) FROM public, anon;
REVOKE ALL ON FUNCTION private.owns_audit(uuid) FROM public, anon;
REVOKE ALL ON FUNCTION private.audit_is_editable(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION private.has_role(uuid, public.app_role) TO authenticated;
GRANT EXECUTE ON FUNCTION private.owns_audit(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION private.audit_is_editable(uuid) TO authenticated;

DO $$
DECLARE
  p record;
  new_qual text;
  new_check text;
BEGIN
  FOR p IN
    SELECT schemaname, tablename, policyname, cmd, qual, with_check
    FROM pg_policies
    WHERE schemaname = 'public'
      AND (
        qual LIKE '%has_role(%'
        OR qual LIKE '%owns_audit(%'
        OR qual LIKE '%audit_is_editable(%'
        OR with_check LIKE '%has_role(%'
        OR with_check LIKE '%owns_audit(%'
        OR with_check LIKE '%audit_is_editable(%'
      )
  LOOP
    new_qual := p.qual;
    new_check := p.with_check;

    IF new_qual IS NOT NULL THEN
      new_qual := replace(new_qual, 'public.has_role(', 'private.has_role(');
      new_qual := replace(new_qual, 'public.owns_audit(', 'private.owns_audit(');
      new_qual := replace(new_qual, 'public.audit_is_editable(', 'private.audit_is_editable(');
      new_qual := regexp_replace(new_qual, '(^|[^.[:alnum:]_])has_role\(', '\1private.has_role(', 'g');
      new_qual := regexp_replace(new_qual, '(^|[^.[:alnum:]_])owns_audit\(', '\1private.owns_audit(', 'g');
      new_qual := regexp_replace(new_qual, '(^|[^.[:alnum:]_])audit_is_editable\(', '\1private.audit_is_editable(', 'g');
    END IF;

    IF new_check IS NOT NULL THEN
      new_check := replace(new_check, 'public.has_role(', 'private.has_role(');
      new_check := replace(new_check, 'public.owns_audit(', 'private.owns_audit(');
      new_check := replace(new_check, 'public.audit_is_editable(', 'private.audit_is_editable(');
      new_check := regexp_replace(new_check, '(^|[^.[:alnum:]_])has_role\(', '\1private.has_role(', 'g');
      new_check := regexp_replace(new_check, '(^|[^.[:alnum:]_])owns_audit\(', '\1private.owns_audit(', 'g');
      new_check := regexp_replace(new_check, '(^|[^.[:alnum:]_])audit_is_editable\(', '\1private.audit_is_editable(', 'g');
    END IF;

    IF p.cmd = 'SELECT' THEN
      EXECUTE format('ALTER POLICY %I ON public.%I USING (%s)', p.policyname, p.tablename, new_qual);
    ELSIF p.cmd = 'INSERT' THEN
      EXECUTE format('ALTER POLICY %I ON public.%I WITH CHECK (%s)', p.policyname, p.tablename, new_check);
    ELSIF p.cmd = 'UPDATE' THEN
      EXECUTE format('ALTER POLICY %I ON public.%I USING (%s) WITH CHECK (%s)', p.policyname, p.tablename, new_qual, new_check);
    ELSIF p.cmd = 'DELETE' THEN
      EXECUTE format('ALTER POLICY %I ON public.%I USING (%s)', p.policyname, p.tablename, new_qual);
    ELSIF p.cmd = 'ALL' THEN
      EXECUTE format('ALTER POLICY %I ON public.%I USING (%s) WITH CHECK (%s)', p.policyname, p.tablename, new_qual, new_check);
    END IF;
  END LOOP;
END $$;

REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM authenticated, anon, public;
REVOKE EXECUTE ON FUNCTION public.owns_audit(uuid) FROM authenticated, anon, public;
REVOKE EXECUTE ON FUNCTION public.audit_is_editable(uuid) FROM authenticated, anon, public;