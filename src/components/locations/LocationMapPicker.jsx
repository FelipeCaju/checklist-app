import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from 'react-leaflet';
import L from 'leaflet';
import { MapPin, Crosshair, Search, Loader2, LocateFixed } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { useToast } from '@/components/ui/use-toast';
import { getPosition } from '@/lib/checklist';
import 'leaflet/dist/leaflet.css';

const DEFAULT_CENTER = [-23.5505, -46.6333]; // São Paulo

// Fix default marker icon for leaflet in bundlers
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

// Recenter the map when the target position changes (e.g. geocode or "my location")
function Recenter({ position, zoom }) {
  const map = useMap();
  useEffect(() => {
    if (position) {
      map.setView(position, zoom ?? map.getZoom(), { animate: true });
    }
  }, [position, zoom]);
  return null;
}

function ClickHandler({ onPick }) {
  useMapEvents({
    click(e) {
      onPick(e.latlng);
    },
  });
  return null;
}

export default function LocationMapPicker({ open, onOpenChange, onPick, initialPosition }) {
  const { toast } = useToast();
  const [pos, setPos] = useState(initialPosition || null);
  const [search, setSearch] = useState('');
  const [searching, setSearching] = useState(false);
  const [locating, setLocating] = useState(false);

  useEffect(() => {
    if (open) {
      setPos(initialPosition || null);
      setSearch('');
    }
  }, [open, initialPosition]);

  const center = pos || initialPosition || DEFAULT_CENTER;

  const handleConfirm = () => {
    if (pos) onPick(pos);
    onOpenChange(false);
  };

  const handleSearch = async () => {
    if (!search.trim()) return;
    setSearching(true);
    try {
      const coords = await geocodeAddress(search);
      if (coords) {
        setPos(coords);
      } else {
        toast({ title: 'Endereço não encontrado', description: 'Tente refinar a busca ou posicione o pin manualmente.', variant: 'destructive' });
      }
    } finally {
      setSearching(false);
    }
  };

  const handleMyLocation = async () => {
    setLocating(true);
    try {
      const p = await getPosition();
      if (!p) {
        toast({ title: 'Localização indisponível', description: 'Permita o acesso à localização do navegador.', variant: 'destructive' });
        return;
      }
      setPos([p.latitude, p.longitude]);
    } finally {
      setLocating(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <MapPin className="w-5 h-5" /> Selecione o local no mapa
          </DialogTitle>
        </DialogHeader>
        <p className="text-sm text-slate-500 -mt-2">
          Busque o endereço, arraste o pin ou clique no mapa para marcar o ponto exato. Confirme só depois de ajustar com precisão.
        </p>

        <div className="flex items-center gap-2">
          <Input
            placeholder="Buscar endereço ou ponto de referência..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
          />
          <Button type="button" variant="outline" size="sm" disabled={searching || !search.trim()} onClick={handleSearch}>
            {searching ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
          </Button>
          <Button type="button" variant="ghost" size="sm" disabled={locating} onClick={handleMyLocation} title="Usar minha localização atual">
            {locating ? <Loader2 className="w-4 h-4 animate-spin" /> : <LocateFixed className="w-4 h-4" />}
          </Button>
        </div>

        <div className="rounded-xl overflow-hidden border border-slate-200">
          <MapContainer center={center} zoom={17} style={{ height: '420px', width: '100%' }}>
            <TileLayer
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              attribution="&copy; OpenStreetMap"
            />
            <Recenter position={pos} zoom={17} />
            <ClickHandler onPick={(latlng) => setPos([latlng.lat, latlng.lng])} />
            {pos && (
              <Marker
                position={pos}
                draggable
                eventHandlers={{
                  dragend: (e) => {
                    const m = e.target;
                    const ll = m.getLatLng();
                    setPos([ll.lat, ll.lng]);
                  },
                }}
              />
            )}
          </MapContainer>
        </div>

        {pos && (
          <p className="text-xs text-slate-500 flex items-center gap-1.5">
            <Crosshair className="w-3.5 h-3.5" />
            {pos[0].toFixed(6)}, {pos[1].toFixed(6)}
          </p>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button disabled={!pos} onClick={handleConfirm}>Confirmar local</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// Geocoding helper: address string -> [lat, lng] via Nominatim (OpenStreetMap)
export async function geocodeAddress(address) {
  const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(address)}`;
  const res = await fetch(url, { headers: { 'Accept-Language': 'pt-BR' } });
  const data = await res.json();
  if (data && data.length > 0) {
    return [parseFloat(data[0].lat), parseFloat(data[0].lon)];
  }
  return null;
}

// CEP lookup via ViaCEP
export async function lookupCep(cep) {
  const clean = cep.replace(/\D/g, '');
  if (clean.length !== 8) return null;
  const res = await fetch(`https://viacep.com.br/ws/${clean}/json/`);
  const data = await res.json();
  if (data.erro) return null;
  return data;
}