-- protect_profile_role (0001) blocked role changes unless is_admin() was
-- true, but is_admin() checks auth.uid(), which is NULL for service-role
-- calls (no logged-in user context) — so the service-role key, which
-- should be fully trusted, got silently blocked same as a customer would.
-- Exempt service_role calls explicitly.
create or replace function public.protect_profile_role()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role <> old.role and auth.role() <> 'service_role' and not public.is_admin() then
    new.role := old.role;
  end if;
  return new;
end;
$$;
