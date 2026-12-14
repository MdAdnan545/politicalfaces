import { useEffect } from 'react';
import { GeoJSON, MapContainer, TileLayer, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

function FitBoundaryBounds({ data }) {
  const map = useMap();
  useEffect(() => {
    if (!data?.features?.length) {
      map.setView([22.8, 79.0], 4);
      return;
    }
    const bounds = L.geoJSON(data).getBounds();
    if (bounds.isValid()) map.fitBounds(bounds, { padding: [20, 20], maxZoom: 8, animate: true, duration: 0.6 });
  }, [data, map]);
  return null;
}

export default function BoundaryMap({ data, onSelect, level }) {
  return <MapContainer center={[22.8, 79.0]} zoom={4} scrollWheelZoom={false} className="boundary-map" aria-label={`${level.toLowerCase()} administrative boundary map`}>
    <TileLayer
      attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
    />
    <FitBoundaryBounds data={data} />
    {data?.features?.length > 0 && <GeoJSON key={`${level}-${data.features.map((feature) => feature.id).join(',')}`} data={data}
      style={{ color: '#496e50', weight: 1.2, fillColor: '#98b296', fillOpacity: 0.24 }}
      onEachFeature={(feature, layer) => {
        layer.bindTooltip(feature.properties.name, { sticky: true });
        layer.on({
          mouseover: () => layer.setStyle({ color: '#244d35', weight: 2, fillOpacity: 0.5 }),
          mouseout: () => layer.setStyle({ color: '#496e50', weight: 1.2, fillOpacity: 0.24 }),
          click: () => onSelect?.(feature.properties),
        });
      }} />}
  </MapContainer>;
}
