-- Legacy locations can lack coordinates. Validate the resulting coordinate
-- pair if provided; requiring confirmation is a separate UI/workflow rule.
create function public.save_location(target_organization uuid, target_location uuid, location_data jsonb)
returns uuid language plpgsql security definer set search_path = ''
as $$
declare
  saved_id uuid;
  field_name text;
  normalized_name text;
  next_payload jsonb;
  previous_payload jsonb;
  lat numeric;
  lng numeric;
  radius numeric;
begin
  if not private.can_manage_operations(target_organization) then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  if location_data is null or jsonb_typeof(location_data) <> 'object' then
    raise exception 'Invalid location data' using errcode = '22023';
  end if;
  for field_name in select jsonb_object_keys(location_data) loop
    if field_name <> all (array['name','active','client','type','document','address','city','state','postal_code','latitude','longitude','allowed_radius','responsible','phone','notes']) then
      raise exception 'Invalid location field' using errcode = '22023';
    end if;
    if field_name = 'active' then
      if jsonb_typeof(location_data -> field_name) <> 'boolean' then
        raise exception 'Invalid active value' using errcode = '22023';
      end if;
    elsif field_name = any (array['latitude','longitude','allowed_radius']) then
      if jsonb_typeof(location_data -> field_name) not in ('number', 'null') then
        raise exception 'Invalid coordinate value' using errcode = '22023';
      end if;
    elsif jsonb_typeof(location_data -> field_name) not in ('string', 'null') then
      raise exception 'Invalid location field type' using errcode = '22023';
    end if;
  end loop;
  normalized_name := btrim(location_data ->> 'name');
  if normalized_name is null or normalized_name = '' then
    raise exception 'Name required' using errcode = '22023';
  end if;
  if target_location is not null then
    select source_payload into previous_payload from public.locations
      where id = target_location and organization_id = target_organization for update;
    if not found then raise exception 'Location not found' using errcode = 'P0002'; end if;
  end if;
  next_payload := coalesce(previous_payload, '{}'::jsonb) || (location_data - 'name' - 'active' - 'client');
  lat := (next_payload ->> 'latitude')::numeric;
  lng := (next_payload ->> 'longitude')::numeric;
  radius := (next_payload ->> 'allowed_radius')::numeric;
  if (lat is null) <> (lng is null) or lat not between -90 and 90 or lng not between -180 and 180
     or radius < 0 then
    raise exception 'Invalid coordinates or radius' using errcode = '22023';
  end if;
  if target_location is null then
    insert into public.locations(organization_id, name, active, client, source_payload)
      values (target_organization, normalized_name, coalesce((location_data ->> 'active')::boolean, true),
        location_data ->> 'client', next_payload) returning id into saved_id;
  else
    update public.locations set name = normalized_name,
      active = coalesce((location_data ->> 'active')::boolean, active),
      client = case when location_data ? 'client' then location_data ->> 'client' else client end,
      source_payload = next_payload
      where id = target_location and organization_id = target_organization returning id into saved_id;
  end if;
  insert into public.audit_logs(organization_id, actor_id, action, entity_type, entity_id)
    values (target_organization, (select auth.uid()),
      case when target_location is null then 'local_criado' else 'local_editado' end, 'Location', saved_id::text);
  return saved_id;
end
$$;
revoke all on function public.save_location(uuid, uuid, jsonb) from public, anon, authenticated;
grant execute on function public.save_location(uuid, uuid, jsonb) to authenticated;
