
create or replace function public.touch_updated_at()
returns trigger language plpgsql set search_path = public as $$
begin new.updated_at = now(); return new; end; $$;

create or replace function public.generate_audit_reference()
returns trigger language plpgsql set search_path = public as $$
begin
  if new.audit_reference is null and new.audit_status = 'submitted' then
    new.audit_reference := 'EB-' || to_char(now(),'YYMMDD') || '-' || upper(substr(replace(new.id::text,'-',''),1,6));
    if new.submitted_at is null then new.submitted_at := now(); end if;
  end if;
  return new;
end; $$;
