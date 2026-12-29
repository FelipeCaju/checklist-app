import React, { useMemo } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, Circle, useMap } from 'react-leaflet';
import L from 'leaflet';
import { MapPin, Ruler } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { distanceMeters } from '@/lib/checklist';
import 'leaflet/dist/leaflet.css';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

// Worker (blue) icon
const workerIcon = L.divIcon({
  className: '',
  html: `<div style="display:flex;align-items:center;justify-content:center;width:26px;height:26px;background:#2563eb;border:3px solid #fff;border-radius:50%;box-shadow:0 2px 6px rgba(0,0,0,.4);"></div>`,
  iconSize: [26, 26],
  iconAnchor: [13, 13],
});

// Location (red) icon
const locIcon = L.divIcon({
  className: '',
  html: `<div style="display:flex;align-items:center;justify-content:center;width:30px;height:30px;background:#dc2626;border:3px solid #fff;border-radius:50% 50% 50% 0;transform:rotate(-45deg);box-shadow:0 2px 6px rgba(0,0,0,.4);"></div>`,
  iconSize: [30, 30],
  iconAnchor: [15, 30],
});

// Fit bounds to include both points
function FitBounds({ points }) {
  const map = useMap();
  React.useEffect(() => {
    if (points.length >= 2) {
      const bounds = L.latLngBounds(points.map((p) => [p[0], p[1]]));
      map.fitBounds(bounds, { padding: [60, 60], maxZoom: 17 });
    } else if (points.length === 1) {
      map.setView(points[0], 16);
    }
  }, [points]);
  return null;
}

export default function OutOfRadiusMap({ open, onOpenChange, workerPos, location }) {
  const dist = useMemo(() => {
    if (!workerPos || !location) return null;
    return Math.round(distanceMeters(workerPos, location));
  }, [workerPos, location]);

  const workerLatLng = workerPos ? [workerPos.latitude, workerPos.longitude] : null;
  const locLatLng = location && location.latitude != null ? [location.latitude, location.longitude] : null;
  const points = [workerLatLng, locLatLng].filter(Boolean);
  const radius = location?.allowed_radius || 200;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-red-600">
            <MapPin className="w-5 h-5" /> Você não está perto do local
          </DialogTitle>
        </DialogHeader>
        <p className="text-sm text-slate-600 -mt-2">
          {dist != null ? (
            <>Você está a <strong>{dist}m</strong> de <strong>{location?.name}</strong>. O raio permitido é de <strong>{radius}m</strong>. Aproxime-se do local marcado em vermelho para iniciar o checklist.</>
          ) : (
            <>Não foi possível determinar sua distância. Verifique sua localização no mapa abaixo.</>
          )}
        </p>

        <div className="flex items-center gap-4 text-xs text-slate-600">
          <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-blue-600" /> Você está aqui</span>
          <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-red-600" /> Local do checklist</span>
        </div>

        {points.length > 0 && (
          <div className="rounded-xl overflow-hidden border border-slate-200">
            <MapContainer center={locLatLng || points[0]} zoom={16} style={{ height: '380px', width: '100%' }}>
              <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution="&copy; OpenStreetMap" />
              <FitBounds points={points} />
              {locLatLng && (
                <>
                  <Marker position={locLatLng} icon={locIcon}>
                    <Popup>{location?.name}</Popup>
                  </Marker>
                  <Circle center={locLatLng} radius={radius} pathOptions={{ color: '#dc2626', fillColor: '#dc2626', fillOpacity: 0.08, weight: 1.5, dashArray: '6 6' }} />
                </>
              )}
              {workerLatLng && (
                <Marker position={workerLatLng} icon={workerIcon}>
                  <Popup>Sua posição atual</Popup>
                </Marker>
              )}
              {workerLatLng && locLatLng && (
                <Polyline positions={[workerLatLng, locLatLng]} pathOptions={{ color: '#2563eb', dashArray: '8 8', weight: 2 }} />
              )}
            </MapContainer>
          </div>
        )}

        {dist != null && (
          <p className="flex items-center gap-1.5 text-xs text-slate-500">
            <Ruler className="w-3.5 h-3.5" /> Distância em linha reta: {dist}m · Raio permitido: {radius}m
          </p>
        )}

        <DialogFooter>
          <Button onClick={() => onOpenChange(false)}>Entendi</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}