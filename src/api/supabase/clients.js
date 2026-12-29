// This repository is deliberately dependency-injected and is not wired into
// the legacy UI yet. Authorization is enforced by PostgreSQL, not these filters.
const writableFields = [
  'name', 'active', 'document', 'type', 'contact_name', 'phone',
  'email', 'address', 'city', 'state', 'notes',
];

export function createClientsRepository(supabase) {
  if (!supabase?.from || !supabase?.rpc) throw new TypeError('Supabase client required');
  return {
    async list(organizationId) {
      if (!organizationId) throw new TypeError('Organization required');
      const { data, error } = await supabase.from('clients')
        .select('id,organization_id,name,active,source_payload,created_at')
        .eq('organization_id', organizationId).order('created_at', { ascending: false });
      if (error) throw error;
      return (data ?? []).map(({ source_payload: payload, ...record }) => ({ ...(payload || {}), ...record }));
    },
    async save(organizationId, clientId, values) {
      if (!organizationId || !values || typeof values !== 'object' || Array.isArray(values)) {
        throw new TypeError('Organization and client values required');
      }
      const clientData = Object.fromEntries(writableFields
        .filter((key) => Object.hasOwn(values, key) && values[key] !== undefined)
        .map((key) => [key, values[key]]));
      const { data, error } = await supabase.rpc('save_client', {
        target_organization: organizationId,
        target_client: clientId ?? null,
        client_data: clientData,
      });
      if (error) throw error;
      return data;
    },
    async remove(organizationId, clientId) {
      if (!organizationId || !clientId) throw new TypeError('Organization and client required');
      const { error } = await supabase.rpc('delete_client', {
        target_organization: organizationId,
        target_client: clientId,
      });
      if (error) throw error;
    },
  };
}
