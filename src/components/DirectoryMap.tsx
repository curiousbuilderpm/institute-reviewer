"use client";

import "leaflet/dist/leaflet.css";
import { useEffect, useRef, useState } from "react";

export type MapPoint = {
  slug: string;
  name: string;
  locality: string;
  lat: number;
  lng: number;
  /** Overall (or match) score shown on the pin; null shows "New". */
  score: number | null;
  reviews: number;
};

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/**
 * Map / list discovery (Airbnb pattern). Leaflet is loaded in the browser only,
 * and the map is opt-in (?view=map) because its tiles come from a third party
 * (OpenStreetMap's tile servers, used within their attribution and fair-use policy). Pins show the score, like Airbnb's price pins.
 */
export function DirectoryMap({ points, scoreLabel }: { points: MapPoint[]; scoreLabel: string }) {
  const el = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let map: import("leaflet").Map | null = null;
    let cancelled = false;
    (async () => {
      try {
        const L = (await import("leaflet")).default;
        if (cancelled || !el.current) return;
        map = L.map(el.current, { scrollWheelZoom: false, zoomControl: true, attributionControl: true });
        L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
          maxZoom: 19,
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        }).addTo(map);
        const bounds = L.latLngBounds([]);
        for (const p of points) {
          const label = p.score !== null ? `★ ${p.score.toFixed(1)}` : "New";
          const icon = L.divIcon({ className: "map-pin", html: `<span>${esc(label)}</span>`, iconSize: [0, 0] });
          const m = L.marker([p.lat, p.lng], { icon, title: p.name, keyboard: true, riseOnHover: true }).addTo(map);
          m.bindPopup(
            `<strong style="font-size:14px">${esc(p.name)}</strong><br><span style="color:#5b6577">${esc(p.locality)} · ${
              p.reviews
            } review${p.reviews === 1 ? "" : "s"}</span><br><a href="/schools/${encodeURIComponent(p.slug)}" style="font-weight:600;color:#0c6b5c">View ${esc(scoreLabel)} →</a>`,
          );
          bounds.extend([p.lat, p.lng]);
        }
        if (points.length === 1) map.setView([points[0].lat, points[0].lng], 14);
        else if (points.length > 1) map.fitBounds(bounds, { padding: [36, 36], maxZoom: 14 });
        else map.setView([20.6, 78.9], 4);
      } catch {
        if (!cancelled) setFailed(true);
      }
    })();
    return () => {
      cancelled = true;
      map?.remove();
    };
  }, [points, scoreLabel]);

  if (failed) {
    return (
      <div className="card grid h-full min-h-72 place-items-center p-6 text-center text-sm text-muted">
        The map couldn’t load. The list still shows every result.
      </div>
    );
  }
  return (
    <div
      ref={el}
      className="h-full min-h-72 w-full overflow-hidden rounded-2xl border border-line bg-canvas"
      role="region"
      aria-label={`Map of ${points.length} result${points.length === 1 ? "" : "s"}`}
    />
  );
}
