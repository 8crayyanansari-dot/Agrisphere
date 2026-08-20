"use client";

import { useEffect } from "react";
import { CircleMarker, MapContainer, Polygon, TileLayer, useMap, useMapEvents } from "react-leaflet";
import type { LatLngExpression } from "leaflet";
import "leaflet/dist/leaflet.css";

type Point = { latitude: number; longitude: number };
type Props = {
  latitude: number;
  longitude: number;
  boundary: Point[];
  drawingBoundary: boolean;
  onSelect: (latitude: number, longitude: number) => void;
  onBoundaryChange: (points: Point[]) => void;
};

function MapSync({ center }: { center: LatLngExpression }) {
  const map = useMap();
  useEffect(() => { map.setView(center); }, [center, map]);
  return null;
}

function MapInteraction({ drawingBoundary, boundary, onSelect, onBoundaryChange }: Omit<Props, "latitude" | "longitude">) {
  useMapEvents({
    click(event) {
      if (drawingBoundary) onBoundaryChange([...boundary, { latitude: event.latlng.lat, longitude: event.latlng.lng }]);
      else onSelect(event.latlng.lat, event.latlng.lng);
    },
  });
  return null;
}

export default function FarmMap(props: Props) {
  const center: LatLngExpression = [props.latitude, props.longitude];
  const polygon = props.boundary.map((point) => [point.latitude, point.longitude] as LatLngExpression);
  return (
    <div className="farm-map" aria-label="Interactive farm location and boundary map">
      <MapContainer center={center} zoom={11} scrollWheelZoom className="leaflet-map">
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <MapSync center={center} />
        <CircleMarker center={center} radius={8} pathOptions={{ color: "#fff", fillColor: "#2f7d58", fillOpacity: 1, weight: 3 }} />
        {polygon.length >= 2 && <Polygon positions={polygon} pathOptions={{ color: "#0788a8", fillColor: "#0788a8", fillOpacity: .28, weight: 3 }} />}
        <MapInteraction {...props} />
      </MapContainer>
    </div>
  );
}
