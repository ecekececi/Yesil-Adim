/**
 * components/MapComponent.web.tsx
 * Leaflet'i CDN script tag'i ile yükler — Metro bundler sorununu çözer.
 */

import React, { useEffect, useRef } from "react";

interface Coordinate {
  latitude: number;
  longitude: number;
}

interface Props {
  routeCoords: Coordinate[];
  startCoord: Coordinate | null;
  endCoord: Coordinate | null;
  polylineColor?: string;
}

function injectLeaflet(): Promise<void> {
  return new Promise((resolve) => {
    if (typeof document === "undefined") return resolve();

    // CSS
    if (!document.getElementById("leaflet-css")) {
      const link = document.createElement("link");
      link.id = "leaflet-css";
      link.rel = "stylesheet";
      link.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
      document.head.appendChild(link);
    }

    // JS
    if ((window as any).L) return resolve();
    if (document.getElementById("leaflet-js")) {
      // Script eklendi ama henüz yüklenmedi, bekle
      document
        .getElementById("leaflet-js")!
        .addEventListener("load", () => resolve());
      return;
    }

    const script = document.createElement("script");
    script.id = "leaflet-js";
    script.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
    script.onload = () => resolve();
    document.head.appendChild(script);
  });
}

export default function MapComponent({
  routeCoords,
  startCoord,
  endCoord,
  polylineColor = "#007bff",
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const polylineRef = useRef<any>(null);
  const startMarkerRef = useRef<any>(null);
  const endMarkerRef = useRef<any>(null);

  // ── Haritayı başlat ───────────────────────────────────────────────────────
  useEffect(() => {
    let cancelled = false;

    injectLeaflet().then(() => {
      if (cancelled || !containerRef.current || mapRef.current) return;
      const L = (window as any).L;

      const map = L.map(containerRef.current, {
        center: [39.42, 29.98],
        zoom: 12,
        zoomControl: true,
        attributionControl: true,
      });

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "© OpenStreetMap contributors",
        maxZoom: 19,
      }).addTo(map);

      mapRef.current = map;
    });

    return () => {
      cancelled = true;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  // ── Rota güncelleme ───────────────────────────────────────────────────────
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const L = (window as any).L;
    if (!L) return;

    polylineRef.current?.remove();
    startMarkerRef.current?.remove();
    endMarkerRef.current?.remove();

    if (routeCoords.length < 2) return;

    const latlngs: [number, number][] = routeCoords.map((c) => [
      c.latitude,
      c.longitude,
    ]);

    const poly = L.polyline(latlngs, {
      color: polylineColor,
      weight: 5,
      opacity: 0.85,
    }).addTo(map);
    polylineRef.current = poly;

    if (startCoord) {
      const blueIcon = L.divIcon({
        html: `<div style="width:14px;height:14px;background:#007bff;border:3px solid #fff;
               border-radius:50%;box-shadow:0 1px 4px rgba(0,0,0,0.4);"></div>`,
        className: "",
        iconAnchor: [7, 7],
      });
      startMarkerRef.current = L.marker(
        [startCoord.latitude, startCoord.longitude],
        { icon: blueIcon },
      )
        .addTo(map)
        .bindPopup("Başlangıç");
    }

    if (endCoord) {
      const redIcon = L.divIcon({
        html: `<div style="width:14px;height:14px;background:#d93025;border:3px solid #fff;
               border-radius:50%;box-shadow:0 1px 4px rgba(0,0,0,0.4);"></div>`,
        className: "",
        iconAnchor: [7, 7],
      });
      endMarkerRef.current = L.marker([endCoord.latitude, endCoord.longitude], {
        icon: redIcon,
      })
        .addTo(map)
        .bindPopup("Varış");
    }

    map.fitBounds(poly.getBounds(), { padding: [40, 40] });
  }, [routeCoords, startCoord, endCoord, polylineColor]);

  return (
    <div
      ref={containerRef}
      style={{ width: "100%", height: "100%", minHeight: 220 }}
    />
  );
}
