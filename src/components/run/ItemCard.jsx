import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Camera, Check, X, MapPin, Loader2, Ban } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { getPosition } from '@/lib/checklist';
import { Image } from '@/components/ui/image';
import PhotoLightbox from '@/components/PhotoLightbox';
import { useToast } from '@/components/ui/use-toast';
import { appendUploadedPhoto, preparePhotoForUpload, uploadErrorMessage, withTimeout } from '@/lib/uploads';

export default function ItemCard({ item, index, disabled, onChange, onUploadStateChange }) {
  const [uploading, setUploading] = useState(false);
  const [uploadStage, setUploadStage] = useState('');
  const [photoViewer, setPhotoViewer] = useState({ open: false, index: 0 });
  const { toast } = useToast();

  const set = (patch) => onChange({ ...item, ...patch });

  const complete = async (status, value) => {
    const pos = item.location_required ? await getPosition() : null;
    set({
      status,
      response_value: value,
      completed_at: new Date().toISOString(),
      latitude: pos?.latitude,
      longitude: pos?.longitude,
      needs_correction: false,
    });
  };

  const upload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setUploadStage('Preparando imagem...');
    onUploadStateChange?.(index, true);
    try {
      const preparedFile = await preparePhotoForUpload(file);
      setUploadStage('Enviando...');
      const result = await withTimeout(base44.integrations.Core.UploadFile({ file: preparedFile }));
      if (!result?.file_url) throw new Error('Upload concluído sem URL do arquivo.');
      await onChange((currentItem) => appendUploadedPhoto(currentItem, result.file_url));
    } catch (error) {
      console.error('Falha ao enviar foto do checklist:', error);
      toast({
        title: error?.code === 'NOT_IMAGE' ? 'Arquivo não é uma imagem' : 'Falha ao enviar foto',
        description: uploadErrorMessage(error),
        variant: 'destructive',
      });
    } finally {
      setUploading(false);
      setUploadStage('');
      onUploadStateChange?.(index, false);
      e.target.value = '';
    }
  };

  const type = item.response_type_snapshot;
  const answered = item.status && item.status !== 'pendente';

  return (
    <div className={`rounded-2xl border p-5 transition-colors ${item.needs_correction ? 'border-orange-300 bg-orange-50/50' : answered ? 'border-emerald-200 bg-emerald-50/30' : 'border-slate-200 bg-white'}`}>
      <div className="flex gap-3">
        <span className="mt-0.5 h-6 w-6 shrink-0 rounded-full bg-slate-900 text-white text-xs flex items-center justify-center">{index + 1}</span>
        <div className="flex-1 space-y-3">
          <div>
            <p className="font-medium text-slate-900">{item.description_snapshot}</p>
            {item.instructions_snapshot && <p className="text-sm text-slate-500 mt-0.5">{item.instructions_snapshot}</p>}
            <div className="mt-1 flex flex-wrap gap-2 text-[11px] text-slate-500">
              {item.required && <span>Obrigatório</span>}
              {item.photo_required && <span>• Foto obrigatória</span>}
              {item.observation_required && <span>• Observação obrigatória</span>}
              {item.location_required && <span>• Localização</span>}
            </div>
          </div>

          {['concluido', 'sim_nao', 'conforme'].includes(type) && (
            <div className="flex flex-wrap gap-2">
              <Button size="lg" variant={item.status === 'concluido' ? 'default' : 'outline'} disabled={disabled} onClick={() => complete('concluido', type === 'sim_nao' ? 'Sim' : type === 'conforme' ? 'Conforme' : 'Concluído')}>
                <Check className="w-4 h-4 mr-1.5" />{type === 'sim_nao' ? 'Sim' : type === 'conforme' ? 'Conforme' : 'Concluído'}
              </Button>
              <Button size="lg" variant={item.status === 'nao_conforme' ? 'destructive' : 'outline'} disabled={disabled} onClick={() => complete('nao_conforme', type === 'sim_nao' ? 'Não' : type === 'conforme' ? 'Não conforme' : 'Não concluído')}>
                <X className="w-4 h-4 mr-1.5" />{type === 'sim_nao' ? 'Não' : type === 'conforme' ? 'Não conforme' : 'Não concluído'}
              </Button>
              {item.allows_not_applicable && (
                <Button size="lg" variant={item.status === 'nao_aplicavel' ? 'secondary' : 'outline'} disabled={disabled} onClick={() => complete('nao_aplicavel', 'Não aplicável')}>
                  <Ban className="w-4 h-4 mr-1.5" />Não aplicável
                </Button>
              )}
            </div>
          )}

          {type === 'texto' && (
            <Textarea disabled={disabled} value={item.response_value || ''} placeholder="Digite a resposta" onChange={(e) => set({ response_value: e.target.value })} onBlur={() => item.response_value && complete('concluido', item.response_value)} />
          )}

          {type === 'numero' && (
            <Input type="number" disabled={disabled} value={item.response_value || ''} placeholder="Valor" onChange={(e) => set({ response_value: e.target.value })} onBlur={() => item.response_value && complete('concluido', item.response_value)} />
          )}

          {type === 'numero' && item.response_value !== undefined && item.response_value !== '' && (
            (item.minimum_value != null && Number(item.response_value) < item.minimum_value) ||
            (item.maximum_value != null && Number(item.response_value) > item.maximum_value)
          ) && <p className="text-xs text-amber-600">Valor fora da faixa esperada ({item.minimum_value ?? '-'} a {item.maximum_value ?? '-'})</p>}

          {(item.photo_required || type === 'foto' || (item.photos || []).length > 0) && (
            <div className="space-y-2">
              <div className="flex flex-wrap gap-2">
                {(item.photos || []).map((url, photoIndex) => (
                  <button
                    key={url}
                    type="button"
                    className="h-20 w-20 overflow-hidden rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900 focus:ring-offset-2"
                    onClick={() => setPhotoViewer({ open: true, index: photoIndex })}
                  >
                    <Image
                      src={url}
                      className="h-20 w-20 rounded-lg object-cover"
                      alt="Foto anexada"
                      onError={() => toast({
                        title: 'Não foi possível carregar a foto',
                        description: 'O anexo salvo está indisponível ou possui uma URL inválida.',
                        variant: 'destructive',
                      })}
                    />
                  </button>
                ))}
              </div>
              {!disabled && (
                <label className={`inline-flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2.5 text-sm ${uploading ? 'cursor-wait opacity-70' : 'cursor-pointer hover:bg-slate-50'}`}>
                  {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Camera className="w-4 h-4" />}
                  {uploading ? uploadStage : 'Tirar / anexar foto'}
                  <input type="file" accept="image/*,.heic,.heif" capture="environment" className="hidden" onChange={upload} disabled={uploading} />
                </label>
              )}
            </div>
          )}

          {type === 'foto' && (item.photos || []).length > 0 && item.status === 'pendente' && !disabled && (
            <Button size="sm" onClick={() => complete('concluido', `${item.photos.length} foto(s)`)}>Marcar item como concluído</Button>
          )}

          <Textarea
            disabled={disabled}
            rows={2}
            placeholder={(item.observation_required || item.needs_correction) ? 'Observação (obrigatória)' : 'Observação (opcional)'}
            value={item.observation || ''}
            onChange={(e) => set({ observation: e.target.value })}
          />
          {item.needs_correction && !item.observation && (
            <p className="text-xs text-orange-600">Este item foi marcado para correção — uma observação é obrigatória.</p>
          )}

          {item.latitude != null && (
            <p className="flex items-center gap-1 text-[11px] text-slate-400">
              <MapPin className="w-3 h-3" /> {item.latitude.toFixed(5)}, {item.longitude?.toFixed(5)} · {item.completed_at && new Date(item.completed_at).toLocaleString('pt-BR')}
            </p>
          )}
        </div>
      </div>
      <PhotoLightbox
        photos={item.photos || []}
        initialIndex={photoViewer.index}
        open={photoViewer.open}
        onOpenChange={(open) => setPhotoViewer((s) => ({ ...s, open }))}
      />
    </div>
  );
}
