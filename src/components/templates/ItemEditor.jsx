import React from 'react';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Trash2, ArrowUp, ArrowDown } from 'lucide-react';
import { RESPONSE_TYPES } from '@/lib/checklist';

const toggles = [
  ['required', 'Obrigatório'],
  ['photo_required', 'Foto obrigatória'],
  ['observation_required', 'Observação obrigatória'],
  ['location_required', 'Localização obrigatória'],
  ['allows_not_applicable', 'Permite "Não aplicável" como resposta'],
];

export default function ItemEditor({ item, index, total, onChange, onRemove, onMove }) {
  const set = (patch) => onChange({ ...item, ...patch });
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
      <div className="flex items-start gap-3">
        <span className="mt-2 text-xs text-slate-400 w-5">{index + 1}</span>
        <div className="flex-1 space-y-1">
          <Label>Descrição do item *</Label>
          <Input value={item.description || ''} onChange={(e) => set({ description: e.target.value })} />
        </div>
        <div className="flex gap-1 mt-7">
          <Button variant="ghost" size="icon" disabled={index === 0} onClick={() => onMove(index, -1)}><ArrowUp className="w-4 h-4" /></Button>
          <Button variant="ghost" size="icon" disabled={index === total - 1} onClick={() => onMove(index, 1)}><ArrowDown className="w-4 h-4" /></Button>
          <Button variant="ghost" size="icon" onClick={() => onRemove(index)}><Trash2 className="w-4 h-4 text-red-500" /></Button>
        </div>
      </div>
      <div className="space-y-1">
        <Label>Instrução para o executor</Label>
        <Textarea rows={2} value={item.instructions || ''} onChange={(e) => set({ instructions: e.target.value })} />
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="space-y-1">
          <Label>Tipo de resposta</Label>
          <Select value={item.response_type || 'concluido'} onValueChange={(v) => set({ response_type: v })}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {RESPONSE_TYPES.map((t) => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        {item.response_type === 'numero' && (
          <>
            <div className="space-y-1">
              <Label>Valor mínimo</Label>
              <Input type="number" value={item.minimum_value ?? ''} onChange={(e) => set({ minimum_value: e.target.value === '' ? null : Number(e.target.value) })} />
            </div>
            <div className="space-y-1">
              <Label>Valor máximo</Label>
              <Input type="number" value={item.maximum_value ?? ''} onChange={(e) => set({ maximum_value: e.target.value === '' ? null : Number(e.target.value) })} />
            </div>
          </>
        )}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {toggles.map(([key, label]) => (
          <label key={key} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-sm">
            {label}
            <Switch checked={!!item[key]} onCheckedChange={(v) => set({ [key]: v })} />
          </label>
        ))}
      </div>
    </div>
  );
}