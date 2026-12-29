import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';

test('foundation isolates organizations and blocks direct client writes', async () => {
  const db = new PGlite();
  try {
    await db.exec(`
      create role anon;
      create role authenticated;
      create schema auth;
      create table auth.users (id uuid primary key);
      create function auth.uid() returns uuid language sql stable
        as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
      grant usage on schema auth to authenticated;
      grant execute on function auth.uid() to authenticated;
    `);
    await db.exec(await readFile(new URL('../supabase/migrations/202612280001_foundation.sql', import.meta.url), 'utf8'));
    await db.exec(await readFile(new URL('../supabase/migrations/202612280002_registries_routines.sql', import.meta.url), 'utf8'));
    await db.exec(await readFile(new URL('../supabase/migrations/202612280003_billing_audit.sql', import.meta.url), 'utf8'));
    await db.exec(await readFile(new URL('../supabase/migrations/202612280004_job_ledgers.sql', import.meta.url), 'utf8'));
    await db.exec(await readFile(new URL('../supabase/migrations/202612280005_client_operations.sql', import.meta.url), 'utf8'));
    await db.exec(await readFile(new URL('../supabase/migrations/202612280006_delete_client.sql', import.meta.url), 'utf8'));
    await db.exec(await readFile(new URL('../supabase/migrations/202612280007_product_operations.sql', import.meta.url), 'utf8'));
    await db.exec(await readFile(new URL('../supabase/migrations/202612280008_location_operations.sql', import.meta.url), 'utf8'));
    await db.exec(`
      insert into auth.users values
        ('00000000-0000-0000-0000-000000000011'),
        ('00000000-0000-0000-0000-000000000012'),
        ('00000000-0000-0000-0000-000000000013'),
        ('00000000-0000-0000-0000-000000000014'),
        ('00000000-0000-0000-0000-000000000015'),
        ('00000000-0000-0000-0000-000000000016'),
        ('00000000-0000-0000-0000-000000000017');
      insert into public.organizations(id, name) values
        ('00000000-0000-0000-0000-000000000001', 'A'),
        ('00000000-0000-0000-0000-000000000002', 'B');
      insert into public.profiles(id, organization_id, app_role, is_platform_admin, status) values
        ('00000000-0000-0000-0000-000000000011', '00000000-0000-0000-0000-000000000001', 'diretor', false, 'ativo'),
        ('00000000-0000-0000-0000-000000000012', '00000000-0000-0000-0000-000000000002', 'executor', false, 'ativo'),
        ('00000000-0000-0000-0000-000000000013', null, 'executor', true, 'ativo'),
        ('00000000-0000-0000-0000-000000000014', '00000000-0000-0000-0000-000000000001', 'diretor', false, 'inativo'),
        ('00000000-0000-0000-0000-000000000015', '00000000-0000-0000-0000-000000000001', 'gerente', false, 'ativo'),
        ('00000000-0000-0000-0000-000000000016', '00000000-0000-0000-0000-000000000002', 'diretor', false, 'ativo'),
        ('00000000-0000-0000-0000-000000000017', null, 'executor', true, 'inativo');
      insert into public.checklist_templates(id, organization_id, name) values
        ('00000000-0000-0000-0000-000000000021', '00000000-0000-0000-0000-000000000001', 'Template A'),
        ('00000000-0000-0000-0000-000000000022', '00000000-0000-0000-0000-000000000002', 'Template B');
      insert into public.executions(organization_id, template_id) values
        ('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000021'),
        ('00000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000022');
      insert into public.clients(organization_id, name) values
        ('00000000-0000-0000-0000-000000000001', 'Client A'), ('00000000-0000-0000-0000-000000000002', 'Client B');
      insert into public.employees(organization_id, name) values
        ('00000000-0000-0000-0000-000000000001', 'Employee A'), ('00000000-0000-0000-0000-000000000002', 'Employee B');
      insert into public.products(organization_id, name) values
        ('00000000-0000-0000-0000-000000000001', 'Product A'), ('00000000-0000-0000-0000-000000000002', 'Product B');
      insert into public.locations(organization_id, name) values
        ('00000000-0000-0000-0000-000000000001', 'Location A'), ('00000000-0000-0000-0000-000000000002', 'Location B');
      insert into public.execution_routines(id, organization_id, template_id, start_date, period) values
        ('00000000-0000-0000-0000-000000000031', '00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000021', '2026-12-28', 'semanal'),
        ('00000000-0000-0000-0000-000000000032', '00000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000022', '2026-12-28', 'semanal');
      insert into public.plans(name, status) values ('Public', 'ativo'), ('Hidden', 'inativo');
      insert into public.subscriptions(organization_id, billing_period) values
        ('00000000-0000-0000-0000-000000000001', 'mensal'),
        ('00000000-0000-0000-0000-000000000002', 'anual');
      insert into public.audit_logs(action) values ('synthetic');
    `);
    await assert.rejects(db.exec(`insert into public.executions(organization_id, template_id) values
      ('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000022')`), /foreign key/);
    await assert.rejects(db.exec(`insert into public.execution_routines(organization_id, template_id, start_date, period) values
      ('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000022', '2026-12-28', 'semanal')`), /foreign key/);
    const recurringInsert = `insert into public.executions(organization_id, template_id, routine_id, scheduled_date) values
      ('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000021', '00000000-0000-0000-0000-000000000031', '2026-12-28')`;
    await db.exec(recurringInsert);
    await assert.rejects(db.exec(recurringInsert), /unique constraint/);
    await assert.rejects(db.exec(`insert into public.executions(organization_id, template_id, routine_id, scheduled_date) values
      ('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000021', '00000000-0000-0000-0000-000000000032', '2026-12-28')`), /foreign key/);
    await db.exec("delete from public.executions where routine_id is not null");
    await db.exec("insert into private.stripe_events(event_id, event_type) values ('evt_synthetic', 'invoice.paid')");
    await assert.rejects(db.exec("insert into private.stripe_events(event_id, event_type) values ('evt_synthetic', 'invoice.paid')"), /unique constraint/);
    const reminderInsert = "insert into private.reminder_intents(execution_id, reminder_type) select id, '1h' from public.executions limit 1";
    await db.exec(reminderInsert);
    await assert.rejects(db.exec(reminderInsert), /unique constraint/);
    await db.exec('set role authenticated');
    for (const [suffix, expected] of [['11', 1], ['12', 1], ['13', 2], ['14', 0]]) {
      await db.query("select set_config('request.jwt.claim.sub', $1, false)", [`00000000-0000-0000-0000-0000000000${suffix}`]);
      for (const table of ['organizations', 'checklist_templates', 'executions', 'clients', 'employees', 'products', 'locations', 'execution_routines']) {
        const result = await db.query(`select count(*)::int as total from public.${table}`);
        assert.equal(result.rows[0].total, expected, `${table}, profile ${suffix}`);
      }
    }
    await db.query("select set_config('request.jwt.claim.sub', $1, false)", ['00000000-0000-0000-0000-000000000011']);
    assert.equal((await db.query('select count(*)::int as total from public.profiles')).rows[0].total, 1);
    assert.deepEqual((await db.query('select name from public.organizations')).rows.map((r) => r.name), ['A']);
    assert.deepEqual((await db.query('select name from public.checklist_templates')).rows.map((r) => r.name), ['Template A']);
    await assert.rejects(db.exec("update public.profiles set is_platform_admin = true"), /permission denied/);
    await assert.rejects(db.exec("insert into public.organizations(name) values ('unauthorized')"), /permission denied/);
    await assert.rejects(db.exec("delete from public.executions"), /permission denied/);
    await assert.rejects(db.exec("insert into public.clients(organization_id, name) values ('00000000-0000-0000-0000-000000000001', 'unauthorized')"), /permission denied/);
    for (const [suffix, count, auditCount, plans] of [
      ['11', 1, 0, 1], ['12', 0, 0, 1], ['13', 2, 1, 2], ['14', 0, 0, 1],
      ['15', 0, 0, 1], ['16', 1, 0, 1], ['17', 0, 0, 1],
    ]) {
      await db.query("select set_config('request.jwt.claim.sub', $1, false)", [`00000000-0000-0000-0000-0000000000${suffix}`]);
      assert.equal((await db.query('select count(*)::int as total from public.subscriptions')).rows[0].total, count, `billing ${suffix}`);
      assert.equal((await db.query('select count(*)::int as total from public.audit_logs')).rows[0].total, auditCount, `audit ${suffix}`);
      assert.equal((await db.query('select count(*)::int as total from public.plans')).rows[0].total, plans, `plans ${suffix}`);
    }
    await db.query("select set_config('request.jwt.claim.sub', $1, false)", ['00000000-0000-0000-0000-000000000016']);
    assert.deepEqual((await db.query('select billing_period from public.subscriptions')).rows.map((r) => r.billing_period), ['anual']);
    await assert.rejects(db.exec("update public.subscriptions set status = 'paga'"), /permission denied/);
    await assert.rejects(db.exec("insert into public.audit_logs(action) values ('forged')"), /permission denied/);
    await assert.rejects(db.exec('select * from private.stripe_events'), /permission denied/);
    await assert.rejects(db.exec('select * from private.reminder_intents'), /permission denied/);
    await assert.rejects(db.exec('select legacy_id from public.plans'), /permission denied/);
    const orgA = '00000000-0000-0000-0000-000000000001';
    const orgB = '00000000-0000-0000-0000-000000000002';
    const save = (org, id, data) => db.query('select public.save_client($1, $2, $3::jsonb) as id', [org, id, JSON.stringify(data)]);
    await db.query("select set_config('request.jwt.claim.sub', $1, false)", ['00000000-0000-0000-0000-000000000011']);
    const clientId = (await save(orgA, null, { name: ' Synthetic ', active: false, phone: '123' })).rows[0].id;
    await save(orgA, clientId, { name: 'Updated', city: 'Example' });
    const saved = (await db.query('select name, active, source_payload from public.clients where id = $1', [clientId])).rows[0];
    assert.deepEqual(saved, { name: 'Updated', active: false, source_payload: { phone: '123', city: 'Example' } });
    await assert.rejects(save(orgB, null, { name: 'Cross tenant' }), /Not authorized/);
    await assert.rejects(save(orgA, clientId, { name: 'Forged', organization_id: orgB }), /Invalid client field/);
    await assert.rejects(save(orgA, clientId, { name: 'Forged', active: 'true' }), /Invalid active value/);
    await assert.rejects(save(orgA, clientId, { name: ' ' }), /Name required/);
    await db.query("select set_config('request.jwt.claim.sub', $1, false)", ['00000000-0000-0000-0000-000000000015']);
    await save(orgA, clientId, { name: 'Manager update' });
    await db.query("select set_config('request.jwt.claim.sub', $1, false)", ['00000000-0000-0000-0000-000000000012']);
    await assert.rejects(save(orgB, null, { name: 'Executor denied' }), /Not authorized/);
    await db.query("select set_config('request.jwt.claim.sub', $1, false)", ['00000000-0000-0000-0000-000000000014']);
    await assert.rejects(save(orgA, clientId, { name: 'Inactive denied' }), /Not authorized/);
    await db.query("select set_config('request.jwt.claim.sub', $1, false)", ['00000000-0000-0000-0000-000000000016']);
    await assert.rejects(save(orgB, clientId, { name: 'Cross tenant id' }), /Client not found/);
    await assert.rejects(db.query('select public.delete_client($1, $2)', [orgB, clientId]), /Client not found/);
    await db.query("select set_config('request.jwt.claim.sub', $1, false)", ['00000000-0000-0000-0000-000000000012']);
    await assert.rejects(db.query('select public.delete_client($1, $2)', [orgB, clientId]), /Not authorized/);
    await db.query("select set_config('request.jwt.claim.sub', $1, false)", ['00000000-0000-0000-0000-000000000015']);
    await db.query('select public.delete_client($1, $2)', [orgA, clientId]);
    assert.equal((await db.query('select count(*)::int as total from public.clients where id = $1', [clientId])).rows[0].total, 0);
    await db.query("select set_config('request.jwt.claim.sub', $1, false)", ['00000000-0000-0000-0000-000000000013']);
    assert.equal((await db.query("select count(*)::int as total from public.audit_logs where entity_id = $1", [clientId])).rows[0].total, 4);
    const saveProduct = (org, id, data) => db.query('select public.save_product($1, $2, $3::jsonb) as id', [org, id, JSON.stringify(data)]);
    await db.query("select set_config('request.jwt.claim.sub', $1, false)", ['00000000-0000-0000-0000-000000000011']);
    const productId = (await saveProduct(orgA, null, { name: ' Synthetic product ', active: false, sku: 'TEST' })).rows[0].id;
    await saveProduct(orgA, productId, { name: 'Updated product', unit: 'un' });
    assert.deepEqual((await db.query('select name, active, source_payload from public.products where id = $1', [productId])).rows[0],
      { name: 'Updated product', active: false, source_payload: { sku: 'TEST', unit: 'un' } });
    await assert.rejects(saveProduct(orgB, null, { name: 'Cross tenant' }), /Not authorized/);
    await assert.rejects(saveProduct(orgA, productId, { name: 'Forged', organization_id: orgB }), /Invalid product field/);
    await assert.rejects(saveProduct(orgA, productId, { name: 'Invalid', active: 'true' }), /Invalid active value/);
    await assert.rejects(saveProduct(orgA, productId, { name: ' ' }), /Name required/);
    await db.query("select set_config('request.jwt.claim.sub', $1, false)", ['00000000-0000-0000-0000-000000000016']);
    await assert.rejects(saveProduct(orgB, productId, { name: 'Cross tenant id' }), /Product not found/);
    await assert.rejects(db.query('select public.delete_product($1, $2)', [orgB, productId]), /Product not found/);
    await db.query("select set_config('request.jwt.claim.sub', $1, false)", ['00000000-0000-0000-0000-000000000012']);
    await assert.rejects(saveProduct(orgB, null, { name: 'Executor denied' }), /Not authorized/);
    await db.query("select set_config('request.jwt.claim.sub', $1, false)", ['00000000-0000-0000-0000-000000000014']);
    await assert.rejects(saveProduct(orgA, productId, { name: 'Inactive denied' }), /Not authorized/);
    await db.query("select set_config('request.jwt.claim.sub', $1, false)", ['00000000-0000-0000-0000-000000000015']);
    await saveProduct(orgA, productId, { name: 'Manager update' });
    await db.query('select public.delete_product($1, $2)', [orgA, productId]);
    assert.equal((await db.query('select count(*)::int as total from public.products where id = $1', [productId])).rows[0].total, 0);
    await db.query("select set_config('request.jwt.claim.sub', $1, false)", ['00000000-0000-0000-0000-000000000013']);
    assert.equal((await db.query('select count(*)::int as total from public.audit_logs where entity_id = $1', [productId])).rows[0].total, 4);
    const saveLocation = (org, id, data) => db.query('select public.save_location($1, $2, $3::jsonb) as id', [org, id, JSON.stringify(data)]);
    await db.query("select set_config('request.jwt.claim.sub', $1, false)", ['00000000-0000-0000-0000-000000000011']);
    const locationId = (await saveLocation(orgA, null, { name: ' Location ', client: 'Example', latitude: -23, longitude: -46, allowed_radius: 200 })).rows[0].id;
    await saveLocation(orgA, locationId, { name: 'Updated', active: false });
    const location = (await db.query('select name, active, client, source_payload from public.locations where id = $1', [locationId])).rows[0];
    assert.deepEqual(location, { name: 'Updated', active: false, client: 'Example', source_payload: { latitude: -23, longitude: -46, allowed_radius: 200 } });
    await assert.rejects(saveLocation(orgA, locationId, { name: 'Invalid', latitude: 91 }), /Invalid coordinates/);
    await assert.rejects(saveLocation(orgA, null, { name: 'Invalid', latitude: -23 }), /Invalid coordinates/);
    await assert.rejects(saveLocation(orgA, null, { name: 'Invalid', allowed_radius: -1 }), /Invalid coordinates/);
    await assert.rejects(saveLocation(orgA, locationId, { name: 'Forged', organization_id: orgB }), /Invalid location field/);
    await assert.rejects(saveLocation(orgB, null, { name: 'Cross tenant' }), /Not authorized/);
    await db.query("select set_config('request.jwt.claim.sub', $1, false)", ['00000000-0000-0000-0000-000000000016']);
    await assert.rejects(saveLocation(orgB, locationId, { name: 'Wrong id' }), /Location not found/);
    await db.query("select set_config('request.jwt.claim.sub', $1, false)", ['00000000-0000-0000-0000-000000000012']);
    await assert.rejects(saveLocation(orgB, null, { name: 'Executor denied' }), /Not authorized/);
    await db.query("select set_config('request.jwt.claim.sub', $1, false)", ['00000000-0000-0000-0000-000000000014']);
    await assert.rejects(saveLocation(orgA, locationId, { name: 'Inactive denied' }), /Not authorized/);
    await db.query("select set_config('request.jwt.claim.sub', $1, false)", ['00000000-0000-0000-0000-000000000015']);
    await saveLocation(orgA, locationId, { name: 'Manager update' });
    await db.query("select set_config('request.jwt.claim.sub', $1, false)", ['00000000-0000-0000-0000-000000000013']);
    assert.equal((await db.query('select count(*)::int as total from public.audit_logs where entity_id = $1', [locationId])).rows[0].total, 3);
    // A failed audit insert must roll back the business mutation in the same statement.
    await db.exec(`reset role;
      create function public.test_reject_audit() returns trigger language plpgsql as $$
        begin raise exception 'synthetic audit failure'; end $$;
      create trigger test_reject_audit before insert on public.audit_logs
        for each row execute function public.test_reject_audit();
      set role authenticated;`);
    await db.query("select set_config('request.jwt.claim.sub', $1, false)", ['00000000-0000-0000-0000-000000000011']);
    const existingId = (await db.query("select id from public.products where name = 'Product A'")).rows[0].id;
    await assert.rejects(saveProduct(orgA, existingId, { name: 'Must roll back' }), /synthetic audit failure/);
    assert.equal((await db.query('select name from public.products where id = $1', [existingId])).rows[0].name, 'Product A');
    await db.query("select set_config('request.jwt.claim.sub', '', false)");
    assert.equal((await db.query('select count(*)::int as total from public.executions')).rows[0].total, 0);
    await db.exec('reset role; set role anon');
    assert.deepEqual((await db.query('select name from public.plans')).rows.map((r) => r.name), ['Public']);
    await assert.rejects(db.exec('select * from public.subscriptions'), /permission denied/);
  } finally {
    await db.close();
  }
});
