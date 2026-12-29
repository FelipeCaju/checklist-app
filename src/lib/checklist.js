import { base44 } from '@/api/base44Client';
import {
  canApproveChecklist,
  canManageOperations,
  canManagePlatform,
  isOrganizationDirector,
  isOrganizationManager,
} from '@/lib/roles';

export const RESPONSE_TYPES = [
  { value: 'concluido', label: 'Concluído / Não concluído' },
  { value: 'sim_nao', label: 'Sim ou Não' },
  { value: 'conforme', label: 'Conforme / Não conforme' },
  { value: 'texto', label: 'Texto' },
  { value: 'numero', label: 'Número' },
  { value: 'foto', label: 'Foto' },
];

export const STATUS_LABELS = {
  disponivel: 'Disponível',
  em_execucao: 'Em execução',
  aguardando_aprovacao: 'Aguardando aprovação',
  aprovado: 'Aprovado',
  reprovado: 'Reprovado',
  correcao_solicitada: 'Correção solicitada',
  cancelado: 'Cancelado',
};

export const STATUS_STYLES = {
  disponivel: 'bg-slate-100 text-slate-700',
  em_execucao: 'bg-blue-100 text-blue-700',
  aguardando_aprovacao: 'bg-amber-100 text-amber-800',
  aprovado: 'bg-emerald-100 text-emerald-700',
  reprovado: 'bg-red-100 text-red-700',
  correcao_solicitada: 'bg-orange-100 text-orange-700',
  cancelado: 'bg-slate-200 text-slate-500',
};

export function getPosition() {
  return new Promise((resolve) => {
    if (!navigator.geolocation) return resolve(null);
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({
        latitude: p.coords.latitude,
        longitude: p.coords.longitude,
        accuracy: p.coords.accuracy,
      }),
      () => resolve(null),
      { enableHighAccuracy: true, timeout: 10000 }
    );
  });
}

export function distanceMeters(a, b) {
  const R = 6371000;
  const dLat = ((b.latitude - a.latitude) * Math.PI) / 180;
  const dLon = ((b.longitude - a.longitude) * Math.PI) / 180;
  const lat1 = (a.latitude * Math.PI) / 180;
  const lat2 = (b.latitude * Math.PI) / 180;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export async function logAudit(user, entity_type, entity_id, action, details, pos) {
  await base44.entities.AuditLog.create({
    user_name: user?.full_name || user?.email || 'Sistema',
    entity_type,
    entity_id,
    action,
    details: details || '',
    latitude: pos?.latitude,
    longitude: pos?.longitude,
  });
}

export function canApprove(user) {
  return canApproveChecklist(user);
}

export function canManage(user) {
  return canManageOperations(user);
}

export function isAdmin(user) {
  return canManagePlatform(user);
}

export function isDiretor(user) {
  return isOrganizationDirector(user);
}

export function isGerente(user) {
  return isOrganizationManager(user);
}

export function isPlatformAdmin(user) {
  return canManagePlatform(user);
}

export function itemProgress(items = []) {
  const done = items.filter((i) => i.status && i.status !== 'pendente').length;
  return { done, total: items.length, percent: items.length ? Math.round((done / items.length) * 100) : 0 };
}
