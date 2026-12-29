import initialPlans from '../data/base44-planos.json';

const key = '7list-local-test-plans-v1';
const sessionKey = '7list-local-test-session-v1';
const localAdmin = { id: 'local-admin', email: 'admin@local.test', full_name: 'Superadmin local', is_platform_admin: true, app_role: 'admin', status: 'ativo' };

function loadPlans() {
  const stored = localStorage.getItem(key);
  if (stored !== null) return JSON.parse(stored);
  const plans = initialPlans.map((plan, index) => ({ ...plan, id: `local-plan-${index + 1}` }));
  localStorage.setItem(key, JSON.stringify(plans));
  return plans;
}
const savePlans = (plans) => localStorage.setItem(key, JSON.stringify(plans));
const unavailable = async () => { throw new Error('Função indisponível no teste local.'); };
const emptyEntity = { list: async () => [], filter: async () => [], get: unavailable, create: unavailable, update: unavailable, delete: unavailable };
const plans = {
  async list(sort = 'order', limit = 50) {
    const descending = sort.startsWith('-');
    const field = descending ? sort.slice(1) : sort;
    return loadPlans().sort((a, b) => (a[field] > b[field] ? 1 : a[field] < b[field] ? -1 : 0) * (descending ? -1 : 1)).slice(0, limit);
  },
  async filter(query, sort, limit) { return (await this.list(sort, limit)).filter((p) => Object.entries(query).every(([k, v]) => p[k] === v)); },
  async get(id) { return loadPlans().find((p) => p.id === id) ?? null; },
  async create(data) { const record = { ...data, id: crypto.randomUUID(), created_date: new Date().toISOString() }; savePlans([...loadPlans(), record]); return record; },
  async update(id, data) { const records = loadPlans(); const index = records.findIndex((p) => p.id === id); if (index < 0) throw new Error('Plano não encontrado'); records[index] = { ...records[index], ...data, id }; savePlans(records); return records[index]; },
  async delete(id) { savePlans(loadPlans().filter((p) => p.id !== id)); },
};

export const localSession = {
  get: () => sessionStorage.getItem(sessionKey) === 'active',
  login(email, password) {
    if (email.trim().toLowerCase() !== 'admin@local.test' || password !== 'teste-local') throw new Error('E-mail ou senha incorretos.');
    sessionStorage.setItem(sessionKey, 'active');
  },
  logout: () => sessionStorage.removeItem(sessionKey),
};

export const base44 = {
  entities: new Proxy({ Plan: plans }, { get(target, property) { return target[property] ?? emptyEntity; } }),
  auth: { async me() { if (!localSession.get()) throw new Error('Sessão encerrada'); return localAdmin; }, async logout() { localSession.logout(); window.location.assign('/login'); }, updateMe: unavailable, register: unavailable, changePassword: unavailable },
  functions: { invoke: unavailable }, integrations: { Core: { UploadFile: unavailable, SendEmail: unavailable } }, users: { inviteUser: unavailable },
};
