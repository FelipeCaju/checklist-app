import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import PageHeader from '@/components/PageHeader';
import EmptyState from '@/components/EmptyState';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Plus, MapPin, Search, Loader2, Pencil } from 'lucide-react';
import useCurrentUser from '@/hooks/useCurrentUser';
import { isPlatformAdmin, logAudit } from '@/lib/checklist';
import { useToast } from '@/components/ui/use-toast';
import LocationMapPicker, { geocodeAddress, lookupCep } from '@/components/locations/LocationMapPicker';

const fields = [
  ['name', 'Nome'], ['type', 'Tipo (mercado, loja, obra...)'], ['client', 'Cliente'], ['document', 'CNPJ / documento'],
  ['address', 'Endereço'], ['address_number', 'Número'], ['city', 'Cidade'], ['state', 'Estado'], ['postal_code', 'CEP'],
  ['responsible', 'Responsável'], ['phone', 'Telefone'], ['notes', 'Observação'],
];

export default function Locations() {
  const qc = useQueryClient();
  const { user } = useCurrentUser();
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({ allowed_radius: 200 });
  const [mapOpen, setMapOpen] = useState(false);
  const [geocoding, setGeocoding] = useState(false);
  const [cepLoading, setCepLoading] = useState(false);
  const { toast } = useToast();

  const orgId = user?.organization_id;
  const orgName = user?.organization_name;

  const { data: locations = [] } = useQuery({
    queryKey: ['locations', orgId],
    queryFn: () => isPlatformAdmin(user)
      ? base44.entities.Location.list('-created_date', 200)
      : base44.entities.Location.filter({ organization_id: orgId }, '-created_date', 200),
    enabled: isPlatformAdmin(user) || !!orgId,
  });
  const { data: clientes = [] } = useQuery({
    queryKey: ['clientes', orgId],
    queryFn: () => isPlatformAdmin(user)
      ? base44.entities.Cliente.list('-created_date', 200)
      : base44.entities.Cliente.filter({ active: true, organization_id: orgId }, 'name', 200),
    enabled: isPlatformAdmin(user) || !!orgId,
  });

  const openNew = () => {
    setEditingId(null);
    setForm({ allowed_radius: 200 });
    setOpen(true);
  };

  const openEdit = (loc) => {
    setEditingId(loc.id);
    // Separa número do endereço se já estiver concatenado
    let address = loc.address || '';
    let address_number = '';
    const m = address.match(/^(.+?),\s*(.+)$/);
    if (m) {
      address = m[1];
      address_number = m[2];
    }
    setForm({ ...loc, address, address_number });
    setOpen(true);
  };

  const save = async () => {
    const { address_number, ...rest } = form;
    const fullAddress = address_number ? `${form.address}, ${address_number}` : form.address;
    let payload = { ...rest, address: fullAddress };

    // Coordenadas são obrigatórias: sem elas o funcionário pode ficar bloqueado no campo.
    // Sempre exigem confirmação no mapa para evitar imprecisão da geocodificação automática.
    if (payload.latitude == null || payload.longitude == null) {
      toast({
        title: 'Confirme a localização no mapa',
        description: 'É obrigatório marcar o ponto exato no mapa antes de salvar, para evitar bloqueios no campo.',
        variant: 'destructive',
      });
      setMapOpen(true);
      return;
    }

    if (editingId) {
      await base44.entities.Location.update(editingId, payload);
      await logAudit(user, 'Location', editingId, 'local_editado', form.name);
    } else {
      const created = await base44.entities.Location.create({ ...payload, active: true, organization_id: orgId, organization_name: orgName });
      await logAudit(user, 'Location', created.id, 'local_criado', form.name);
    }
    setForm({ allowed_radius: 200 });
    setEditingId(null);
    setOpen(false);
    qc.invalidateQueries({ queryKey: ['locations'] });
  };

  const handleCepBlur = async () => {
    if (!form.postal_code || form.postal_code.replace(/\D/g, '').length !== 8) return;
    setCepLoading(true);
    try {
      const data = await lookupCep(form.postal_code);
      if (data) {
        setForm((f) => ({
          ...f,
          address: data.logradouro || f.address,
          city: data.localidade || f.city,
          state: data.uf || f.state,
        }));
      }
    } finally {
      setCepLoading(false);
    }
  };

  const handleGeocode = async () => {
    const fullAddress = [form.address, form.address_number, form.city, form.state, 'Brasil'].filter(Boolean).join(', ');
    if (!fullAddress) return;
    setGeocoding(true);
    try {
      const coords = await geocodeAddress(fullAddress);
      if (coords) {
        // Sempre abre o mapa para o usuário confirmar/ajustar — a geocodificação é só um ponto de partida.
        setForm((f) => ({ ...f, latitude: coords[0], longitude: coords[1] }));
      }
      setMapOpen(true);
    } finally {
      setGeocoding(false);
    }
  };

  const toggle = async (loc) => {
    await base44.entities.Location.update(loc.id, { active: !loc.active });
    qc.invalidateQueries({ queryKey: ['locations'] });
  };

  return (
    <div>
      <PageHeader title="Locais" subtitle="Mercados, lojas, unidades e pontos de visita">
        <Button onClick={openNew}><Plus className="w-4 h-4 mr-1.5" />Novo local</Button>
      </PageHeader>

      {locations.length === 0 ? (
        <EmptyState title="Nenhum local cadastrado" description="Cadastre os pontos onde os checklists serão executados." />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {locations.map((l) => (
            <div key={l.id} className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-medium text-slate-900">{l.name}</p>
                  <p className="text-sm text-slate-500">{l.type} {l.client && `· ${l.client}`}</p>
                  <p className="mt-2 flex items-center gap-1 text-sm text-slate-500"><MapPin className="w-3.5 h-3.5" />{[l.address, l.city, l.state].filter(Boolean).join(', ') || 'Sem endereço'}</p>
                </div>
                <div className="flex gap-1">
                  <Button variant="ghost" size="sm" onClick={() => openEdit(l)}><Pencil className="w-4 h-4" /></Button>
                  <Button variant="ghost" size="sm" onClick={() => toggle(l)}>{l.active ? 'Inativar' : 'Ativar'}</Button>
                </div>
              </div>
              {!l.active && <p className="mt-3 text-xs text-slate-400">Inativo</p>}
            </div>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[85vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{editingId ? 'Editar local' : 'Novo local'}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            {fields.map(([key, label]) => (
              <div key={key} className="space-y-1">
                <Label>{label}</Label>
                {key === 'client' ? (
                  <Select value={form.client || ''} onValueChange={(v) => setForm({ ...form, client: v })}>
                    <SelectTrigger><SelectValue placeholder="Selecione o cliente" /></SelectTrigger>
                    <SelectContent>
                      {clientes.map((c) => <SelectItem key={c.id} value={c.name}>{c.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                ) : key === 'notes' ? (
                  <Textarea rows={2} value={form[key] || ''} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
                ) : key === 'postal_code' ? (
                  <div className="flex items-center gap-2">
                    <Input value={form[key] || ''} onChange={(e) => setForm({ ...form, [key]: e.target.value })} onBlur={handleCepBlur} placeholder="00000-000" />
                    {cepLoading && <Loader2 className="w-4 h-4 animate-spin text-slate-400" />}
                  </div>
                ) : (
                  <Input value={form[key] || ''} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
                )}
              </div>
            ))}
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-slate-700">Localização no mapa</p>
                  <p className="text-xs text-slate-500">
                    {form.latitude != null && form.longitude != null
                      ? `Coordenadas: ${form.latitude.toFixed(6)}, ${form.longitude.toFixed(6)}`
                      : 'Preencha CEP, endereço e número, depois busque no mapa.'}
                  </p>
                </div>
                <Button type="button" variant="outline" size="sm" disabled={geocoding || !form.address} onClick={handleGeocode}>
                  {geocoding ? <Loader2 className="w-4 h-4 mr-1.5 animate-spin" /> : <Search className="w-4 h-4 mr-1.5" />}
                  Buscar no mapa
                </Button>
              </div>
              <div className="flex items-center gap-2">
                <Button type="button" variant="ghost" size="sm" onClick={() => setMapOpen(true)}>
                  <MapPin className="w-4 h-4 mr-1.5" /> Selecionar no mapa
                </Button>
              </div>
              <div className="space-y-1">
                <Label>Raio permitido (metros)</Label>
                <Input type="number" value={form.allowed_radius ?? 200} onChange={(e) => setForm({ ...form, allowed_radius: Number(e.target.value) || 200 })} />
                <p className="text-xs text-slate-400">Distância máxima que o funcionário pode estar do ponto para iniciar o checklist.</p>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
            <Button disabled={!form.name} onClick={save}>Salvar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <LocationMapPicker
        open={mapOpen}
        onOpenChange={setMapOpen}
        initialPosition={form.latitude != null && form.longitude != null ? [form.latitude, form.longitude] : null}
        onPick={([lat, lng]) => setForm((f) => ({ ...f, latitude: lat, longitude: lng }))}
      />
    </div>
  );
}
