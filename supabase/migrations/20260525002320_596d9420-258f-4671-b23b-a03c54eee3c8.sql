
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
revoke execute on function public.owns_audit(uuid) from public, anon;
revoke execute on function public.audit_is_editable(uuid) from public, anon;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.touch_updated_at() from public, anon, authenticated;
revoke execute on function public.generate_audit_reference() from public, anon, authenticated;
