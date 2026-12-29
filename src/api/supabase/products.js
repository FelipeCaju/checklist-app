// Inject an isolated Supabase client. PostgreSQL enforces authorization.
const writableFields = ['name', 'active', 'sku', 'category', 'unit', 'description'];

export function createProductsRepository(supabase) {
  if (!supabase?.from || !supabase?.rpc) throw new TypeError('Supabase client required');
  return {
    async list(organizationId) {
      if (!organizationId) throw new TypeError('Organization required');
      const { data, error } = await supabase.from('products')
        .select('id,organization_id,name,active,source_payload,created_at')
        .eq('organization_id', organizationId).order('created_at', { ascending: false });
      if (error) throw error;
      return (data ?? []).map(({ source_payload: payload, ...record }) => ({ ...(payload || {}), ...record }));
    },
    async save(organizationId, productId, values) {
      if (!organizationId || !values || typeof values !== 'object' || Array.isArray(values)) {
        throw new TypeError('Organization and product values required');
      }
      const productData = Object.fromEntries(writableFields
        .filter((key) => Object.hasOwn(values, key) && values[key] !== undefined)
        .map((key) => [key, values[key]]));
      const { data, error } = await supabase.rpc('save_product', {
        target_organization: organizationId, target_product: productId ?? null, product_data: productData,
      });
      if (error) throw error;
      return data;
    },
    async remove(organizationId, productId) {
      if (!organizationId || !productId) throw new TypeError('Organization and product required');
      const { error } = await supabase.rpc('delete_product', {
        target_organization: organizationId, target_product: productId,
      });
      if (error) throw error;
    },
  };
}
