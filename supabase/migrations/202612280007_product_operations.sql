-- Product mutations derive authority from the active server-side profile.
create function public.save_product(target_organization uuid, target_product uuid, product_data jsonb)
returns uuid language plpgsql security definer set search_path = ''
as $$
declare
  saved_id uuid;
  field_name text;
  normalized_name text;
  active_value boolean;
begin
  if not private.can_manage_operations(target_organization) then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  if product_data is null or jsonb_typeof(product_data) <> 'object' then
    raise exception 'Invalid product data' using errcode = '22023';
  end if;
  for field_name in select jsonb_object_keys(product_data) loop
    if field_name <> all (array['name','active','sku','category','unit','description']) then
      raise exception 'Invalid product field' using errcode = '22023';
    end if;
    if field_name = 'active' then
      if jsonb_typeof(product_data -> field_name) <> 'boolean' then
        raise exception 'Invalid active value' using errcode = '22023';
      end if;
    elsif jsonb_typeof(product_data -> field_name) not in ('string', 'null') then
      raise exception 'Invalid product field type' using errcode = '22023';
    end if;
  end loop;
  normalized_name := btrim(product_data ->> 'name');
  if normalized_name is null or normalized_name = '' then
    raise exception 'Name required' using errcode = '22023';
  end if;
  active_value := (product_data ->> 'active')::boolean;
  if target_product is null then
    insert into public.products(organization_id, name, active, source_payload)
      values (target_organization, normalized_name, coalesce(active_value, true), product_data - 'name' - 'active')
      returning id into saved_id;
  else
    update public.products set name = normalized_name, active = coalesce(active_value, active),
      source_payload = source_payload || (product_data - 'name' - 'active')
      where id = target_product and organization_id = target_organization returning id into saved_id;
    if saved_id is null then
      raise exception 'Product not found' using errcode = 'P0002';
    end if;
  end if;
  insert into public.audit_logs(organization_id, actor_id, action, entity_type, entity_id)
    values (target_organization, (select auth.uid()),
      case when target_product is null then 'produto_criado' else 'produto_editado' end,
      'Produto', saved_id::text);
  return saved_id;
end
$$;

create function public.delete_product(target_organization uuid, target_product uuid)
returns void language plpgsql security definer set search_path = ''
as $$
declare removed_id uuid;
begin
  if not private.can_manage_operations(target_organization) then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  delete from public.products where id = target_product and organization_id = target_organization
    returning id into removed_id;
  if removed_id is null then
    raise exception 'Product not found' using errcode = 'P0002';
  end if;
  insert into public.audit_logs(organization_id, actor_id, action, entity_type, entity_id)
    values (target_organization, (select auth.uid()), 'produto_removido', 'Produto', removed_id::text);
end
$$;
revoke all on function public.save_product(uuid, uuid, jsonb) from public, anon, authenticated;
revoke all on function public.delete_product(uuid, uuid) from public, anon, authenticated;
grant execute on function public.save_product(uuid, uuid, jsonb) to authenticated;
grant execute on function public.delete_product(uuid, uuid) to authenticated;
