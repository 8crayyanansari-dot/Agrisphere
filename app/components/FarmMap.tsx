"use client";

import { useEffect, useRef, useState } from "react";

type Point = { latitude: number; longitude: number };
type Props = {
  latitude: number;
  longitude: number;
  boundary: Point[];
  drawingBoundary: boolean;
  onSelect: (latitude: number, longitude: number) => void;
  onBoundaryChange: (points: Point[], areaSquareMeters: number) => void;
};

declare global {
  interface Window {
    google?: any;
    agrisphereGoogleMapsPromise?: Promise<any>;
    agrisphereGoogleMapsReady?: () => void;
  }
}

function loadGoogleMaps(apiKey: string) {
  if (typeof window.google?.maps?.Map === "function") return Promise.resolve(window.google.maps);
  if (window.agrisphereGoogleMapsPromise) return window.agrisphereGoogleMapsPromise;

  window.agrisphereGoogleMapsPromise = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    window.agrisphereGoogleMapsReady = () => {
      if (typeof window.google?.maps?.Map === "function") resolve(window.google.maps);
      else reject(new Error("Google Maps loaded without the required Map library."));
      delete window.agrisphereGoogleMapsReady;
    };
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey)}&libraries=geometry&loading=async&callback=agrisphereGoogleMapsReady`;
    script.async = true;
    script.onerror = () => {
      delete window.agrisphereGoogleMapsReady;
      reject(new Error("Google Maps could not be loaded. Check the API key and its website restrictions."));
    };
    document.head.appendChild(script);
  }).catch((error) => {
    window.agrisphereGoogleMapsPromise = undefined;
    throw error;
  });
  return window.agrisphereGoogleMapsPromise;
}

export default function FarmMap(props: Props) {
  const elementRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const locationMarkerRef = useRef<any>(null);
  const boundaryMarkersRef = useRef<any[]>([]);
  const polygonRef = useRef<any>(null);
  const listenersRef = useRef<any[]>([]);
  const propsRef = useRef(props);
  const [error, setError] = useState("");
  propsRef.current = props;

  const apiKey = (import.meta as any).env?.VITE_GOOGLE_MAPS_API_KEY as string | undefined;

  useEffect(() => {
    if (!apiKey) {
      setError("Add VITE_GOOGLE_MAPS_API_KEY to .env to display Member 4's Google Map.");
      return;
    }

    let cancelled = false;
    let mapClickListener: any;
    loadGoogleMaps(apiKey).then((maps) => {
      if (cancelled || !elementRef.current) return;
      const hasSelectedLocation = Number.isFinite(propsRef.current.latitude) && Number.isFinite(propsRef.current.longitude);
      const map = new maps.Map(elementRef.current, {
        center: hasSelectedLocation
          ? { lat: propsRef.current.latitude, lng: propsRef.current.longitude }
          : { lat: 20.5937, lng: 78.9629 },
        zoom: 16,
        mapTypeId: "satellite",
        zoomControl: true,
        fullscreenControl: true,
        streetViewControl: false,
        mapTypeControl: true,
        mapTypeControlOptions: { mapTypeIds: ["roadmap", "satellite", "hybrid"] },
      });
      mapRef.current = map;
      locationMarkerRef.current = new maps.Marker({
        map: hasSelectedLocation ? map : null,
        position: map.getCenter(),
        title: "Selected farm location",
        icon: {
          path: maps.SymbolPath.CIRCLE,
          scale: 8,
          fillColor: "#4285F4",
          fillOpacity: 1,
          strokeColor: "#FFFFFF",
          strokeWeight: 3,
        },
      });
      mapClickListener = map.addListener("click", (event: any) => {
        const point = { latitude: event.latLng.lat(), longitude: event.latLng.lng() };
        const current = propsRef.current;
        if (current.drawingBoundary) {
          const points = [...current.boundary, point];
          const area = points.length >= 3
            ? maps.geometry.spherical.computeArea(points.map((item) => new maps.LatLng(item.latitude, item.longitude)))
            : 0;
          current.onBoundaryChange(points, area);
        } else {
          current.onSelect(point.latitude, point.longitude);
        }
      });
    }).catch((reason) => setError(reason instanceof Error ? reason.message : "Google Maps could not be loaded."));

    return () => {
      cancelled = true;
      mapClickListener?.remove();
      mapRef.current = null;
    };
  }, [apiKey]);

  useEffect(() => {
    const map = mapRef.current;
    const marker = locationMarkerRef.current;
    if (!map || !marker || !Number.isFinite(props.latitude) || !Number.isFinite(props.longitude)) return;
    const position = { lat: props.latitude, lng: props.longitude };
    marker.setMap(map);
    marker.setPosition(position);
    map.panTo(position);
  }, [props.latitude, props.longitude]);

  useEffect(() => {
    const maps = window.google?.maps;
    const map = mapRef.current;
    if (!maps || !map) return;

    listenersRef.current.forEach((listener) => listener.remove());
    listenersRef.current = [];
    boundaryMarkersRef.current.forEach((marker) => marker.setMap(null));
    boundaryMarkersRef.current = [];
    polygonRef.current?.setMap(null);
    polygonRef.current = null;

    const path = props.boundary.map((point) => ({ lat: point.latitude, lng: point.longitude }));
    boundaryMarkersRef.current = path.map((position, index) => new maps.Marker({
      map,
      position,
      clickable: false,
      icon: {
        path: maps.SymbolPath.CIRCLE,
        scale: index === 0 ? 7 : 5,
        fillColor: index === 0 ? "#00A86B" : "#FFFFFF",
        fillOpacity: 1,
        strokeColor: "#00A86B",
        strokeWeight: 3,
      },
    }));

    if (path.length < 3) return;
    const polygon = new maps.Polygon({
      map,
      paths: path,
      strokeColor: "#00A86B",
      strokeOpacity: 1,
      strokeWeight: 3,
      fillColor: "#00A86B",
      fillOpacity: 0.35,
      editable: !props.drawingBoundary,
      draggable: false,
    });
    polygonRef.current = polygon;

    if (!props.drawingBoundary) {
      const emitEditedBoundary = () => {
        const polygonPath = polygon.getPath();
        const points = Array.from({ length: polygonPath.getLength() }, (_, index) => {
          const point = polygonPath.getAt(index);
          return { latitude: point.lat(), longitude: point.lng() };
        });
        propsRef.current.onBoundaryChange(points, maps.geometry.spherical.computeArea(polygonPath));
      };
      const polygonPath = polygon.getPath();
      listenersRef.current = ["set_at", "insert_at", "remove_at"].map((event) => polygonPath.addListener(event, emitEditedBoundary));
    }
  }, [props.boundary, props.drawingBoundary]);

  return <div className="farm-map" aria-label="Member 4 Google farm location and boundary map">
    <div ref={elementRef} className="google-map" />
    {error && <div className="map-error" role="alert">{error}</div>}
  </div>;
}
