"use client";

import { MapContainer, Marker, TileLayer, useMapEvents } from "react-leaflet";
import type { LatLngExpression } from "leaflet";
import "leaflet/dist/leaflet.css";

type Props = {
  latitude: number;
  longitude: number;
  onSelect: (latitude: number, longitude: number) => void;
};

function LocationPicker({ onSelect }: Pick<Props, "onSelect">) {
  useMapEvents({
    click(event) {
      onSelect(event.latlng.lat, event.latlng.lng);
    },
  });
  return null;
}

export default function FarmMap({ latitude, longitude, onSelect }: Props) {
  const center: LatLngExpression = [latitude, longitude];
  return (
    <div className="farm-map" aria-label="Interactive farm location map">
      <MapContainer center={center} zoom={10} scrollWheelZoom className="leaflet-map">
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <Marker position={center} />
        <LocationPicker onSelect={onSelect} />
      </MapContainer>
    </div>
  );
}
