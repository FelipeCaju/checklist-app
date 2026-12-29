import React from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { X } from 'lucide-react';
import { STATUS_LABELS } from '@/lib/checklist';

export default function ExecutionsFilters({ filters, setFilters, locations, funcionarios }) {
  const update = (patch) => setFilters({ ...filters, ...patch });
  const hasAny = filters.month || filters.status || filters.executor_id || filters.location_id;

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5 rounded-2xl border border-slate-200 bg-white p-4 mb-4">
      <div className="space-y-1">
        <Label>Mês</Label>
        <Input
          type="month"
          value={filters.month || ''}
          onChange={(e) => update({ month: e.target.value })}
        />
      </div>
      <div className="space-y-1">
        <Label>Status</Label>
        <Select value={filters.status || 'all'} onValueChange={(v) => update({ status: v === 'all' ? '' : v })}>
          <SelectTrigger><SelectValue placeholder="Todos" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos</SelectItem>
            {Object.entries(STATUS_LABELS).map(([value, label]) => (
              <SelectItem key={value} value={value}>{label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-1">
        <Label>Funcionário</Label>
        <Select value={filters.executor_id || 'all'} onValueChange={(v) => update({ executor_id: v === 'all' ? '' : v })}>
          <SelectTrigger><SelectValue placeholder="Todos" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos</SelectItem>
            {(funcionarios || []).map((f) => (
              <SelectItem key={f.id} value={f.id}>{f.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-1">
        <Label>Local</Label>
        <Select value={filters.location_id || 'all'} onValueChange={(v) => update({ location_id: v === 'all' ? '' : v })}>
          <SelectTrigger><SelectValue placeholder="Todos" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos</SelectItem>
            {(locations || []).map((l) => (
              <SelectItem key={l.id} value={l.id}>{l.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="flex items-end">
        {hasAny && (
          <Button variant="outline" className="w-full" onClick={() => setFilters({})}>
            <X className="w-4 h-4 mr-1.5" />Limpar filtros
          </Button>
        )}
      </div>
    </div>
  );
}