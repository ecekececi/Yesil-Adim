/**
 * components/MapComponent.web.tsx
 *
 * Web platformu için Leaflet tabanlı harita.
 * Expo, ".web.tsx" uzantılı dosyayı web'de otomatik olarak seçer.
 *
 * Kurulum (bir kez):
 *   npm install react-leaflet leaflet
 *   npm install --save-dev @types/leaflet
 *
 * public/index.html veya app.json'a Leaflet CSS ekle:
 *   <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
 *
 * VEYA bu bileşen içinde dinamik olarak inject ediyoruz (aşağıda yapıldı).
 */

import L from "leaflet";
import React, { useEffect, useRef } from "react";

interface Coordinate {
  latitude: number;
  longitude: number;
}

interface Props {
  routeCoords: Coordinate[];
  startCoord: Coordinate | null;
  endCoord: Coordinate | null;
  /** Trafik yoğunluğuna göre renk: "green" | "orange" | "red" */
  polylineColor?: string;
}

// Leaflet CSS'i dinamik olarak head'e ekle (bundler olmadan da çalışır)
function injectLeafletCSS() {
  if (typeof document === "undefined") return;
  if (document.getElementById("leaflet-css")) return;
  const link = document.createElement("link");
  link.id = "leaflet-css";
  link.rel = "stylesheet";
  link.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
  document.head.appendChild(link);
}

// Varsayılan marker ikonunu düzelt (Leaflet web bundler sorunu)
function fixLeafletIcons() {
  // @ts-ignore
  delete L.Icon.Default.prototype._getIconUrl;
  L.Icon.Default.mergeOptions({
    iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
    iconRetinaUrl:
      "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
    shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  });
}

export default function MapComponent({
  routeCoords,
  startCoord,
  endCoord,
  polylineColor = "#007bff",
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const polylineRef = useRef<L.Polyline | null>(null);
  const startMarker = useRef<L.Marker | null>(null);
  const endMarker = useRef<L.Marker | null>(null);

  // ── Haritayı başlat ────────────────────────────────────────────────────────
  useEffect(() => {
    injectLeafletCSS();
    fixLeafletIcons();

    if (!containerRef.current || mapRef.current) return;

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

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // ── Rota güncelleme ────────────────────────────────────────────────────────
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    // Önceki katmanları temizle
    polylineRef.current?.remove();
    startMarker.current?.remove();
    endMarker.current?.remove();

    if (routeCoords.length < 2) return;

    const latlngs: [number, number][] = routeCoords.map((c) => [
      c.latitude,
      c.longitude,
    ]);

    // Rota çizgisi
    const poly = L.polyline(latlngs, {
      color: polylineColor,
      weight: 5,
      opacity: 0.85,
    }).addTo(map);
    polylineRef.current = poly;

    // Başlangıç marker (mavi)
    if (startCoord) {
      const blueIcon = L.divIcon({
        html: `<div style="
          width:14px;height:14px;background:#007bff;border:3px solid #fff;
          border-radius:50%;box-shadow:0 1px 4px rgba(0,0,0,0.4);">
        </div>`,
        className: "",
        iconAnchor: [7, 7],
      });
      startMarker.current = L.marker(
        [startCoord.latitude, startCoord.longitude],
        { icon: blueIcon },
      )
        .addTo(map)
        .bindPopup("Başlangıç");
    }

    // Bitiş marker (kırmızı)
    if (endCoord) {
      const redIcon = L.divIcon({
        html: `<div style="
          width:14px;height:14px;background:#d93025;border:3px solid #fff;
          border-radius:50%;box-shadow:0 1px 4px rgba(0,0,0,0.4);">
        </div>`,
        className: "",
        iconAnchor: [7, 7],
      });
      endMarker.current = L.marker([endCoord.latitude, endCoord.longitude], {
        icon: redIcon,
      })
        .addTo(map)
        .bindPopup("Varış");
    }

    // Haritayı rotaya sığdır
    map.fitBounds(poly.getBounds(), { padding: [40, 40] });
  }, [routeCoords, startCoord, endCoord, polylineColor]);

  return (
    <div
      ref={containerRef}
      style={{ width: "100%", height: "100%", minHeight: 220 }}
    />
  );
}
