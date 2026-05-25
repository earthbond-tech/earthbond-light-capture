GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated;
GRANT EXECUTE ON FUNCTION public.owns_audit(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.audit_is_editable(uuid) TO authenticated;

REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM anon;
REVOKE EXECUTE ON FUNCTION public.owns_audit(uuid) FROM anon;
REVOKE EXECUTE ON FUNCTION public.audit_is_editable(uuid) FROM anon;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM public;
REVOKE EXECUTE ON FUNCTION public.owns_audit(uuid) FROM public;
REVOKE EXECUTE ON FUNCTION public.audit_is_editable(uuid) FROM public;