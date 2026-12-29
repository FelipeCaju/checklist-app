// Dependency-injected until the isolated Supabase/auth integration is ready.
const writableFields = [
  'name', 'active', 'client', 'type', 'document', 'address', 'city', 'state',
  'postal_code', 'latitude', 'longitude', 'allowed_radius', 'responsible', 'phone', 'notes',
];

export function createLocationsRepository(supabase) {
  if (!supabase?.from || !supabase?.rpc) throw new TypeError('Supabase client required');
  return {
    async list(organizationId) {
      if (!organizationId) throw new TypeError('Organization required');
      const { data, error } = await supabase.from('locations')
        .select('id,organization_id,name,active,client,source_payload,created_at')
        .eq('organization_id', organizationId).order('created_at', { ascending: false });
      if (error) throw error;
      return (data ?? []).map(({ source_payload: payload, ...record }) => ({ ...(payload || {}), ...record }));
    },
    async save(organizationId, locationId, values) {
      if (!organizationId || !values || typeof values !== 'object' || Array.isArray(values)) {
        throw new TypeError('Organization and location values required');
      }
      const locationData = Object.fromEntries(writableFields
        .filter((key) => Object.hasOwn(values, key) && values[key] !== undefined)
        .map((key) => [key, values[key]]));
      const { data, error } = await supabase.rpc('save_location', {
        target_organization: organizationId, target_location: locationId ?? null, location_data: locationData,
      });
      if (error) throw error;
      return data;
    },
  };
}
