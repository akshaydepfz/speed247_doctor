"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, MapPin, Search } from "lucide-react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import {
  reverseGeocode,
  searchPlaces,
  type NominatimSearchResult,
} from "@/lib/map/nominatim";

const DEFAULT_CENTER: L.LatLngExpression = [20.5937, 78.9629];
const DEFAULT_ZOOM = 5;
const SELECTED_ZOOM = 16;

function createPinIcon() {
  return L.divIcon({
    className: "",
    html: `<span style="display:flex;width:28px;height:28px;align-items:center;justify-content:center;border-radius:9999px;background:#1e3a5f;color:white;box-shadow:0 4px 12px rgba(0,0,0,.25);font-size:14px;">●</span>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  });
}

export type ClinicLocationMapProps = {
  latitude: number | null;
  longitude: number | null;
  disabled?: boolean;
  error?: string;
  onLocationChange: (coords: { latitude: number; longitude: number }) => void;
  onAddressResolved?: (address: { city: string; addressLine: string }) => void;
};

export function ClinicLocationMap({
  latitude,
  longitude,
  disabled = false,
  error,
  onLocationChange,
  onAddressResolved,
}: ClinicLocationMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState<NominatimSearchResult[]>([]);
  const [resolving, setResolving] = useState(false);

  async function applyCoordinates(lat: number, lng: number) {
    onLocationChange({ latitude: lat, longitude: lng });
    const map = mapRef.current;
    if (map) {
      map.setView([lat, lng], SELECTED_ZOOM);
      if (markerRef.current) {
        markerRef.current.setLatLng([lat, lng]);
      } else {
        markerRef.current = L.marker([lat, lng], {
          icon: createPinIcon(),
          draggable: !disabled,
        }).addTo(map);
        markerRef.current.on("dragend", () => {
          const pos = markerRef.current?.getLatLng();
          if (!pos) return;
          void placeMarker(pos.lat, pos.lng, true);
        });
      }
    }

    if (!onAddressResolved) return;
    setResolving(true);
    try {
      const resolved = await reverseGeocode(lat, lng);
      if (resolved) {
        onAddressResolved({
          city: resolved.city,
          addressLine: resolved.addressLine,
        });
      }
    } finally {
      setResolving(false);
    }
  }

  async function placeMarker(lat: number, lng: number, fromDrag = false) {
    if (disabled) return;
    await applyCoordinates(lat, lng);
    if (fromDrag) {
      setResults([]);
    }
  }

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center:
        latitude != null && longitude != null
          ? [latitude, longitude]
          : DEFAULT_CENTER,
      zoom:
        latitude != null && longitude != null ? SELECTED_ZOOM : DEFAULT_ZOOM,
      scrollWheelZoom: true,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom: 19,
    }).addTo(map);

    if (latitude != null && longitude != null) {
      markerRef.current = L.marker([latitude, longitude], {
        icon: createPinIcon(),
        draggable: !disabled,
      }).addTo(map);
      markerRef.current.on("dragend", () => {
        const pos = markerRef.current?.getLatLng();
        if (!pos) return;
        void placeMarker(pos.lat, pos.lng, true);
      });
    }

    if (!disabled) {
      map.on("click", (event) => {
        void placeMarker(event.latlng.lat, event.latlng.lng);
      });
    }

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- map mounts once
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || latitude == null || longitude == null) return;
    if (markerRef.current) {
      markerRef.current.setLatLng([latitude, longitude]);
    }
    map.setView([latitude, longitude], map.getZoom());
  }, [latitude, longitude]);

  useEffect(() => {
    if (!searchQuery.trim()) {
      setResults([]);
      return;
    }
    const timer = window.setTimeout(async () => {
      setSearching(true);
      try {
        setResults(await searchPlaces(searchQuery));
      } finally {
        setSearching(false);
      }
    }, 450);
    return () => window.clearTimeout(timer);
  }, [searchQuery]);

  return (
    <div className="space-y-2">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <label className="text-sm font-medium text-speed-text" htmlFor="clinic-map-search">
          Clinic location on map
        </label>
        {resolving ? (
          <span className="inline-flex items-center gap-1 text-xs text-speed-text-secondary">
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
            Updating address…
          </span>
        ) : null}
      </div>

      <div className="relative">
        <Search
          className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-speed-text-secondary"
          aria-hidden
        />
        <input
          id="clinic-map-search"
          type="search"
          value={searchQuery}
          disabled={disabled}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search city, clinic, or address"
          className="w-full rounded-lg border border-speed-border bg-speed-white py-2.5 pr-3 pl-9 text-sm text-speed-text focus:border-speed-primary focus:ring-2 focus:ring-speed-primary/20 focus:outline-none disabled:bg-speed-bg"
        />
        {searching ? (
          <Loader2
            className="absolute top-3 right-3 h-4 w-4 animate-spin text-speed-text-secondary"
            aria-hidden
          />
        ) : null}
        {results.length > 0 ? (
          <ul className="absolute z-20 mt-1 max-h-48 w-full overflow-auto rounded-lg border border-speed-border bg-speed-white shadow-lg">
            {results.map((result) => (
              <li key={`${result.lat}-${result.lon}`}>
                <button
                  type="button"
                  className="flex w-full items-start gap-2 px-3 py-2 text-left text-sm hover:bg-speed-bg"
                  onClick={() => {
                    setSearchQuery("");
                    setResults([]);
                    void applyCoordinates(
                      Number(result.lat),
                      Number(result.lon),
                    );
                  }}
                >
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-speed-primary" aria-hidden />
                  <span>{result.display_name}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </div>

      <div
        ref={containerRef}
        className={`h-64 w-full overflow-hidden rounded-lg border border-speed-border sm:h-72 ${disabled ? "opacity-60" : ""}`}
        aria-label="Map for selecting clinic location"
      />

      <p className="text-xs text-speed-text-secondary">
        Tap the map or drag the pin to set your clinic location. Search uses OpenStreetMap (Nominatim).
        {latitude != null && longitude != null
          ? ` Selected: ${latitude.toFixed(5)}, ${longitude.toFixed(5)}`
          : " No location selected yet."}
      </p>
      {error ? (
        <p role="alert" className="text-sm text-speed-primary-deep">
          {error}
        </p>
      ) : null}
    </div>
  );
}