create function public.delete_client(target_organization uuid, target_client uuid)
returns void language plpgsql security definer set search_path = ''
as $$
declare removed_id uuid;
begin
  if not private.can_manage_operations(target_organization) then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  delete from public.clients
    where id = target_client and organization_id = target_organization
    returning id into removed_id;
  if removed_id is null then
    raise exception 'Client not found' using errcode = 'P0002';
  end if;
  insert into public.audit_logs(organization_id, actor_id, action, entity_type, entity_id)
    values (target_organization, (select auth.uid()), 'cliente_removido', 'Cliente', removed_id::text);
end
$$;
revoke all on function public.delete_client(uuid, uuid) from public, anon, authenticated;
grant execute on function public.delete_client(uuid, uuid) to authenticated;
