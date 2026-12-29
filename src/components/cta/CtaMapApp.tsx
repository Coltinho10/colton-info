"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Compass,
  Info,
  Layers,
  Minus,
  Navigation,
  Pause,
  Play,
  Plus,
  Radio,
  RefreshCw,
  RotateCcw,
  Search,
  TrainFront,
  X,
  Accessibility,
  Clock,
  ExternalLink,
  SlidersHorizontal,
} from "lucide-react";
import chicagoMapRaw from "@/data/chicago-map.json";
import ctaNetworkRaw from "@/data/cta-network.json";
import {
  CAMERA_PRESETS,
  CTA_LINES,
  CTA_ROUTE_IDS,
  CURATED_NEIGHBORHOOD_LABELS,
  MAP_VIEWBOX,
  projectLatLon,
  type CtaRouteId,
} from "@/lib/cta-constants";
import type {
  AlertsApiResponse,
  ArrivalsApiResponse,
  ChicagoMapData,
  CtaNetworkData,
  CtaStation,
  CtaTrainPosition,
  PositionsApiResponse,
} from "@/lib/cta-types";

const chicagoMap = chicagoMapRaw as unknown as ChicagoMapData;
const ctaNetwork = ctaNetworkRaw as unknown as CtaNetworkData;

type MapThemeId = "noir" | "blueprint" | "vignelli";
type SidebarTab = "lines" | "stations" | "alerts";

interface ThemePalette {
  label: string;
  water: string;
  land: string;
  landHover: string;
  landStroke: string;
  river: string;
  grid: string;
  trackCasing: string;
  labelMajor: string;
  labelMinor: string;
  waterLabel: string;
  stationFill: string;
  stationStroke: string;
  stationText: string;
}

const MAP_THEMES: Record<MapThemeId, ThemePalette> = {
  noir: {
    label: "Noir",
    water: "#050a12",
    land: "#101621",
    landHover: "#182233",
    landStroke: "rgba(148, 163, 184, 0.12)",
    river: "#091b2e",
    grid: "rgba(148, 163, 184, 0.05)",
    trackCasing: "#070a10",
    labelMajor: "rgba(226, 232, 240, 0.42)",
    labelMinor: "rgba(148, 163, 184, 0.28)",
    waterLabel: "rgba(56, 189, 248, 0.15)",
    stationFill: "#0b0f17",
    stationStroke: "#e2e8f0",
    stationText: "#e2e8f0",
  },
  blueprint: {
    label: "Blueprint",
    water: "#061529",
    land: "#0c213d",
    landHover: "#123057",
    landStroke: "rgba(56, 189, 248, 0.2)",
    river: "#06162b",
    grid: "rgba(56, 189, 248, 0.1)",
    trackCasing: "#051224",
    labelMajor: "rgba(186, 230, 253, 0.5)",
    labelMinor: "rgba(125, 211, 252, 0.3)",
    waterLabel: "rgba(125, 211, 252, 0.22)",
    stationFill: "#07182e",
    stationStroke: "#bae6fd",
    stationText: "#e0f2fe",
  },
  vignelli: {
    label: "Paper",
    water: "#d8e7f3",
    land: "#f3efe6",
    landHover: "#e9e3d5",
    landStroke: "rgba(30, 41, 59, 0.14)",
    river: "#bfd7ea",
    grid: "rgba(15, 23, 42, 0.05)",
    trackCasing: "#f3efe6",
    labelMajor: "rgba(15, 23, 42, 0.5)",
    labelMinor: "rgba(30, 41, 59, 0.34)",
    waterLabel: "rgba(30, 64, 110, 0.22)",
    stationFill: "#ffffff",
    stationStroke: "#111827",
    stationText: "#0f172a",
  },
};

function pointsToSvgPath(coords: [number, number][], close = false): string {
  if (coords.length === 0) return "";
  const parts = coords.map(([lon, lat], i) => {
    const [x, y] = projectLatLon(lat, lon);
    return `${i === 0 ? "M" : "L"}${x} ${y}`;
  });
  return close ? `${parts.join(" ")} Z` : parts.join(" ");
}

function compassDirection(deg: number): string {
  const dirs = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  return dirs[Math.round((((deg % 360) + 360) % 360) / 45) % 8];
}

function formatChicagoTime(isoOrCta: string): string {
  // CTA API timestamps without a timezone suffix (e.g. "2026-12-29T10:00:40") are already Chicago local time
  const bareMatch = isoOrCta.match(/T(\d{2}):(\d{2}):(\d{2})$/);
  if (bareMatch) {
    const h24 = Number(bareMatch[1]);
    const h12 = h24 % 12 || 12;
    const ampm = h24 >= 12 ? "PM" : "AM";
    return `${h12}:${bareMatch[2]}:${bareMatch[3]} ${ampm}`;
  }
  const d = new Date(isoOrCta);
  if (Number.isNaN(d.getTime())) return isoOrCta;
  return d.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    timeZone: "America/Chicago",
  });
}

const REFRESH_SECONDS = 15;

export function CtaMapApp() {
  // Data state
  const [positions, setPositions] = useState<PositionsApiResponse | null>(null);
  const [alertsData, setAlertsData] = useState<AlertsApiResponse | null>(null);
  const [arrivalsData, setArrivalsData] = useState<ArrivalsApiResponse | null>(null);
  const [arrivalsLoading, setArrivalsLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [countdown, setCountdown] = useState(REFRESH_SECONDS);

  // Interaction state
  const [activeLines, setActiveLines] = useState<Set<CtaRouteId>>(
    () => new Set(CTA_ROUTE_IDS)
  );
  const [selectedStation, setSelectedStation] = useState<CtaStation | null>(null);
  const [selectedTrain, setSelectedTrain] = useState<CtaTrainPosition | null>(null);
  const [hoveredNeighborhood, setHoveredNeighborhood] = useState<string | null>(null);
  const [mapTheme, setMapTheme] = useState<MapThemeId>("noir");
  const [sidebarTab, setSidebarTab] = useState<SidebarTab>("lines");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [stationQuery, setStationQuery] = useState("");
  const [showApiInfo, setShowApiInfo] = useState(false);

  // Camera pan/zoom state (transform applied to SVG inner group)
  const [camera, setCamera] = useState(() => {
    const initial = CAMERA_PRESETS[0];
    const [cx, cy] = projectLatLon(initial.centerLat, initial.centerLon);
    return { cx, cy, zoom: initial.zoom };
  });
  const [activePreset, setActivePreset] = useState<string>("city");

  const svgRef = useRef<SVGSVGElement | null>(null);
  const dragRef = useRef<{
    dragging: boolean;
    startX: number;
    startY: number;
    startCx: number;
    startCy: number;
    moved: boolean;
  }>({
    dragging: false,
    startX: 0,
    startY: 0,
    startCx: 0,
    startCy: 0,
    moved: false,
  });

  // Precompute static SVG path strings once
  const renderedCommunities = useMemo(
    () =>
      chicagoMap.communities.map((c) => ({
        name: c.name,
        paths: c.polygons.map((ring) => pointsToSvgPath(ring, true)),
      })),
    []
  );

  const renderedWaterways = useMemo(
    () =>
      chicagoMap.waterways.map((w, idx) => ({
        id: `water-${idx}`,
        path: pointsToSvgPath(w.coords, true),
      })),
    []
  );

  const renderedSegments = useMemo(
    () =>
      ctaNetwork.segments.map((seg) => ({
        ...seg,
        path: pointsToSvgPath(seg.coords, false),
      })),
    []
  );

  const renderedStations = useMemo(
    () =>
      ctaNetwork.stations.map((st) => {
        const [x, y] = projectLatLon(st.lat, st.lon);
        return { ...st, x, y };
      }),
    []
  );

  const stationLookup = useMemo(
    () => new Map(renderedStations.map((s) => [s.mapId, s])),
    [renderedStations]
  );

  // Fetch live train positions
  const fetchPositions = useCallback(async () => {
    setIsRefreshing(true);
    try {
      const res = await fetch("/api/cta/positions", { cache: "no-store" });
      if (res.ok) {
        const data: PositionsApiResponse = await res.json();
        setPositions(data);
        setSelectedTrain((prev) => {
          if (!prev) return null;
          return data.trains.find((t) => t.runNumber === prev.runNumber && t.route === prev.route) ?? prev;
        });
      }
    } finally {
      setIsRefreshing(false);
      setCountdown(REFRESH_SECONDS);
    }
  }, []);

  // Fetch live CTA route statuses & alerts
  const fetchAlerts = useCallback(async () => {
    try {
      const res = await fetch("/api/cta/alerts", { cache: "no-store" });
      if (res.ok) {
        const data: AlertsApiResponse = await res.json();
        setAlertsData(data);
      }
    } catch {
      // Ignore transient errors
    }
  }, []);

  // Fetch arrivals for a clicked station
  const loadStationArrivals = useCallback(async (station: CtaStation) => {
    setSelectedStation(station);
    setSelectedTrain(null);
    setArrivalsLoading(true);
    try {
      const res = await fetch(`/api/cta/arrivals?mapid=${encodeURIComponent(station.mapId)}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const data: ArrivalsApiResponse = await res.json();
        setArrivalsData(data);
      }
    } finally {
      setArrivalsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPositions();
    fetchAlerts();
  }, [fetchPositions, fetchAlerts]);

  // Countdown + auto-refresh loop
  useEffect(() => {
    if (!autoRefresh) return;
    const interval = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          fetchPositions();
          return REFRESH_SECONDS;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [autoRefresh, fetchPositions]);

  // Refresh alerts every 60 seconds
  useEffect(() => {
    const id = setInterval(fetchAlerts, 60_000);
    return () => clearInterval(id);
  }, [fetchAlerts]);

  // Camera helpers
  const flyToLatLon = useCallback((lat: number, lon: number, zoom: number, presetId = "") => {
    const [cx, cy] = projectLatLon(lat, lon);
    setCamera({ cx, cy, zoom: Math.min(12, Math.max(0.85, zoom)) });
    setActivePreset(presetId);
  }, []);

  const handlePreset = (presetId: string) => {
    const preset = CAMERA_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    flyToLatLon(preset.centerLat, preset.centerLon, preset.zoom, preset.id);
  };

  const adjustZoom = (factor: number) => {
    setCamera((c) => ({ ...c, zoom: Math.min(12, Math.max(0.85, c.zoom * factor)) }));
    setActivePreset("");
  };

  // Dynamic viewBox derived from camera center & zoom
  const viewBox = useMemo(() => {
    const w = MAP_VIEWBOX.width / camera.zoom;
    const h = MAP_VIEWBOX.height / camera.zoom;
    const x = camera.cx - w / 2;
    const y = camera.cy - h / 2;
    return { x, y, w, h };
  }, [camera]);

  // Pointer drag pan
  const onPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.button !== 0) return;
    dragRef.current = {
      dragging: true,
      startX: e.clientX,
      startY: e.clientY,
      startCx: camera.cx,
      startCy: camera.cy,
      moved: false,
    };
    (e.currentTarget as SVGSVGElement).setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragRef.current.dragging || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const dxPx = e.clientX - dragRef.current.startX;
    const dyPx = e.clientY - dragRef.current.startY;
    if (Math.hypot(dxPx, dyPx) > 4) {
      dragRef.current.moved = true;
    }
    const scaleX = viewBox.w / rect.width;
    const scaleY = viewBox.h / rect.height;
    const scale = Math.max(scaleX, scaleY);
    setCamera((c) => ({
      ...c,
      cx: Math.min(MAP_VIEWBOX.width + 120, Math.max(-120, dragRef.current.startCx - dxPx * scale)),
      cy: Math.min(MAP_VIEWBOX.height + 120, Math.max(-120, dragRef.current.startCy - dyPx * scale)),
    }));
    setActivePreset("");
  };

  const onPointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragRef.current.dragging) return;
    dragRef.current.dragging = false;
    try {
      (e.currentTarget as SVGSVGElement).releasePointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer already released
    }
  };

  const onWheel = (e: React.WheelEvent<SVGSVGElement>) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.18 : 1 / 1.18;
    adjustZoom(factor);
  };

  // Line filter toggles
  const toggleLine = (route: CtaRouteId) => {
    setActiveLines((prev) => {
      // If all 8 are currently active, clicking one isolates it for quick inspection
      if (prev.size === CTA_ROUTE_IDS.length) {
        return new Set([route]);
      }
      const next = new Set(prev);
      if (next.has(route)) {
        next.delete(route);
        if (next.size === 0) return new Set(CTA_ROUTE_IDS);
      } else {
        next.add(route);
      }
      return next;
    });
  };

  const resetAllLines = () => setActiveLines(new Set(CTA_ROUTE_IDS));

  const visibleTrains = useMemo(
    () => (positions?.trains ?? []).filter((t) => activeLines.has(t.route)),
    [positions, activeLines]
  );

  const filteredStations = useMemo(() => {
    const q = stationQuery.trim().toLowerCase();
    return renderedStations.filter((st) => {
      const lineMatch = st.lines.some((l) => activeLines.has(l));
      if (!lineMatch) return false;
      if (!q) return true;
      return (
        st.name.toLowerCase().includes(q) ||
        st.descriptiveName.toLowerCase().includes(q) ||
        st.lines.some((l) => CTA_LINES[l].name.toLowerCase().includes(q))
      );
    });
  }, [renderedStations, activeLines, stationQuery]);

  const routeStatusMap = useMemo(() => {
    const map = new Map<CtaRouteId, { status: string; color: string }>();
    for (const rs of alertsData?.routeStatuses ?? []) {
      map.set(rs.route, { status: rs.status, color: rs.statusColor });
    }
    return map;
  }, [alertsData]);

  const palette = MAP_THEMES[mapTheme];
  const invScale = 1 / Math.pow(camera.zoom, 0.72);
  const showStationLabels = camera.zoom >= 3.2;

  // Shorten verbose CTA station names for clean map cartography (full name shows in Arrival Board)
  const shortStationLabel = (name: string) =>
    name
      .replace("Harold Washington Library-State/Van Buren", "HW Library")
      .replace("Conservatory-Central Park Drive", "Conservatory")
      .replace("35th-Bronzeville-IIT", "35th-IIT")
      .replace("95th/Dan Ryan", "95th")
      .replace("Washington/Wabash", "Wash/Wabash")
      .replace("Washington/Wells", "Wash/Wells");

  // Compute collision-free station labels in SVG coordinate space so The Loop stays crisp
  const visibleLabelIds = useMemo(() => {
    const shown = new Set<string>();
    if (!showStationLabels) {
      if (selectedStation) shown.add(selectedStation.mapId);
      return shown;
    }

    const boxes: { x1: number; y1: number; x2: number; y2: number }[] = [];
    const padX = 5 * invScale;
    const padY = 3 * invScale;

    const prioritized = [...renderedStations]
      .filter((st) => st.lines.some((l) => activeLines.has(l)))
      .sort((a, b) => {
        const aSel = selectedStation?.mapId === a.mapId ? 2 : a.isTransfer ? 1 : 0;
        const bSel = selectedStation?.mapId === b.mapId ? 2 : b.isTransfer ? 1 : 0;
        return bSel - aSel;
      });

    for (const st of prioritized) {
      const label = shortStationLabel(st.name);
      const isSel = selectedStation?.mapId === st.mapId;
      const fontSize = (isSel ? 7.8 : 6.4) * invScale;
      const w = label.length * fontSize * 0.56;
      const h = fontSize * 1.25;
      const baseR = (st.isTransfer ? 3.1 : 2.0) * invScale;
      const x1 = st.x + baseR + 2.5 * invScale;
      const y1 = st.y - h * 0.65;
      const x2 = x1 + w;
      const y2 = y1 + h;

      const overlaps =
        !isSel &&
        boxes.some(
          (b) =>
            !(x2 + padX < b.x1 || x1 - padX > b.x2 || y2 + padY < b.y1 || y1 - padY > b.y2)
        );
      if (!overlaps) {
        shown.add(st.mapId);
        boxes.push({ x1, y1, x2, y2 });
      }
    }
    return shown;
  }, [renderedStations, activeLines, showStationLabels, selectedStation, invScale]);

  return (
    <div className="relative flex w-full flex-col lg:h-[calc(100vh-4rem)] lg:max-h-[calc(100vh-4rem)] lg:flex-none lg:flex-row lg:overflow-hidden">
      {/* Main Stylized Map Canvas */}
      <div
        className="relative h-[68vh] min-h-[460px] w-full flex-1 overflow-hidden select-none lg:h-full lg:min-h-0"
        style={{ backgroundColor: palette.water }}
      >
        {/* Top-left floating bar: Feed Status + Presets */}
        <div className="pointer-events-none absolute left-3 right-3 top-3 z-20 flex flex-wrap items-center justify-between gap-2 sm:left-4 sm:right-4 sm:top-4">
          <div className="pointer-events-auto flex flex-wrap items-center gap-2">
            {/* Feed Status Pill */}
            <button
              type="button"
              onClick={() => setShowApiInfo((v) => !v)}
              className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-[#090d14]/88 px-3 py-1.5 font-mono text-[11px] text-zinc-100 shadow-lg backdrop-blur-md transition-colors hover:border-sky-400/50"
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  positions?.mode === "live"
                    ? "bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)] animate-pulse"
                    : "bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.9)] animate-pulse"
                }`}
              />
              <span>
                {positions?.mode === "live"
                  ? "LIVE CTA FEED"
                  : "SIMULATED TRAINS · LIVE ALERTS"}
              </span>
              <Info className="h-3 w-3 text-zinc-400" />
            </button>

            {/* Camera Presets */}
            <div className="hidden items-center gap-1 rounded-full border border-white/12 bg-[#090d14]/85 p-1 backdrop-blur-md md:flex">
              {CAMERA_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handlePreset(preset.id)}
                  className={`rounded-full px-2.5 py-1 text-xs font-medium transition-all ${
                    activePreset === preset.id
                      ? "bg-white text-zinc-950 shadow-sm"
                      : "text-zinc-300 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          {/* Right map controls: Theme + Refresh + Sidebar Toggle */}
          <div className="pointer-events-auto flex items-center gap-1.5">
            {/* Map Theme Switcher */}
            <div className="flex items-center gap-0.5 rounded-full border border-white/12 bg-[#090d14]/85 p-1 backdrop-blur-md">
              {(Object.keys(MAP_THEMES) as MapThemeId[]).map((tId) => (
                <button
                  key={tId}
                  type="button"
                  onClick={() => setMapTheme(tId)}
                  className={`rounded-full px-2.5 py-1 font-mono text-[11px] transition-all ${
                    mapTheme === tId
                      ? "bg-sky-400/20 text-sky-200 border border-sky-400/40"
                      : "text-zinc-400 hover:text-zinc-100"
                  }`}
                >
                  {MAP_THEMES[tId].label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setSidebarOpen((v) => !v)}
              className="hidden h-9 items-center gap-1.5 rounded-full border border-white/12 bg-[#090d14]/85 px-3 font-mono text-xs text-zinc-200 backdrop-blur-md transition-colors hover:border-white/25 lg:inline-flex"
              title="Toggle HUD panel"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>{sidebarOpen ? "Hide HUD" : "HUD"}</span>
            </button>
          </div>
        </div>

        {/* API Key Info Popover */}
        {showApiInfo && (
          <div className="absolute left-4 top-16 z-30 max-w-md rounded-2xl border border-white/15 bg-[#0c1018]/95 p-4 text-xs text-zinc-300 shadow-2xl backdrop-blur-xl">
            <div className="mb-2 flex items-center justify-between">
              <span className="font-mono font-semibold text-white">
                CTA Real-Time Data Status
              </span>
              <button
                type="button"
                onClick={() => setShowApiInfo(false)}
                className="rounded p-1 text-zinc-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <p className="leading-relaxed text-zinc-400">
              <strong className="text-zinc-200">Service Alerts & Line Statuses</strong> are
              fetched live from CTA&apos;s public Customer Alerts API (no key required).
            </p>
            <p className="mt-2 leading-relaxed text-zinc-400">
              <strong className="text-zinc-200">Train Positions & Arrivals</strong> connect
              directly to CTA&apos;s Train Tracker API when{" "}
              <code className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-sky-300">
                CTA_TRAIN_API_KEY
              </code>{" "}
              is set in the server environment. Without a key, this map smoothly simulates
              all 8 lines along real CTA station corridors so you can explore immediately.
            </p>
            <a
              href="https://www.transitchicago.com/developers/traintrackerapply/"
              target="_blank"
              rel="noreferrer"
              className="mt-3 inline-flex items-center gap-1 font-mono text-[11px] text-sky-400 hover:underline"
            >
              Request a free CTA Train Tracker API key
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        )}

        {/* Mobile Camera Preset Strip */}
        <div className="absolute bottom-14 left-3 z-20 flex items-center gap-1 overflow-x-auto rounded-full border border-white/12 bg-[#090d14]/85 p-1 backdrop-blur-md md:hidden">
          {CAMERA_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => handlePreset(preset.id)}
              className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium ${
                activePreset === preset.id
                  ? "bg-white text-zinc-950"
                  : "text-zinc-300"
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>

        {/* Bottom-left coordinate / neighborhood HUD */}
        <div className="pointer-events-none absolute bottom-3 left-3 z-20 flex max-w-[46%] items-center gap-1.5 overflow-hidden rounded-full border border-white/12 bg-[#090d14]/88 px-2.5 py-1.5 font-mono text-[11px] text-zinc-300 backdrop-blur-md sm:bottom-4 sm:left-4 sm:max-w-none sm:gap-2 sm:px-3">
          <Compass className="h-3.5 w-3.5 shrink-0 text-sky-400" />
          <span className="truncate">{hoveredNeighborhood ?? "CHICAGO, IL"}</span>
          <span className="hidden text-zinc-600 sm:inline">·</span>
          <span className="hidden shrink-0 text-zinc-400 sm:inline">
            {visibleTrains.length} trains
          </span>
          <span className="hidden text-zinc-600 md:inline">·</span>
          <span className="hidden shrink-0 text-zinc-400 md:inline">
            {camera.zoom.toFixed(1)}×
          </span>
        </div>

        {/* Bottom-right Zoom & Refresh Controls */}
        <div className="absolute bottom-3 right-3 z-20 flex items-center gap-1.5 sm:bottom-4 sm:right-4">
          <div className="flex items-center overflow-hidden rounded-full border border-white/12 bg-[#090d14]/88 backdrop-blur-md">
            <button
              type="button"
              onClick={() => setAutoRefresh((v) => !v)}
              className="flex h-8 items-center gap-1.5 px-2.5 font-mono text-[11px] text-zinc-300 hover:bg-white/10 hover:text-white"
              title={autoRefresh ? "Pause auto-refresh" : "Resume auto-refresh"}
            >
              {autoRefresh ? (
                <>
                  <Pause className="h-3 w-3 text-emerald-400" />
                  <span>{countdown}s</span>
                </>
              ) : (
                <>
                  <Play className="h-3 w-3 text-zinc-400" />
                  <span>Paused</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                fetchPositions();
                fetchAlerts();
              }}
              className="flex h-8 w-8 items-center justify-center border-l border-white/10 text-zinc-300 hover:bg-white/10 hover:text-white"
              title="Refresh CTA data now"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? "animate-spin text-sky-400" : ""}`} />
            </button>
          </div>

          <div className="flex items-center overflow-hidden rounded-full border border-white/12 bg-[#090d14]/88 backdrop-blur-md">
            <button
              type="button"
              onClick={() => adjustZoom(1.35)}
              className="flex h-8 w-8 items-center justify-center text-zinc-300 hover:bg-white/10 hover:text-white"
              aria-label="Zoom in"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => adjustZoom(1 / 1.35)}
              className="flex h-8 w-8 items-center justify-center border-l border-white/10 text-zinc-300 hover:bg-white/10 hover:text-white"
              aria-label="Zoom out"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => handlePreset("city")}
              className="flex h-8 w-8 items-center justify-center border-l border-white/10 text-zinc-300 hover:bg-white/10 hover:text-white"
              aria-label="Reset camera"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Floating Inspector Card: Selected Station Arrival Board OR Selected Train Telemetry */}
        {(selectedStation || selectedTrain) && (
          <div className="absolute left-3 bottom-16 z-30 w-[calc(100%-1.5rem)] max-w-sm rounded-2xl border border-white/15 bg-[#0a0e16]/95 p-4 shadow-2xl backdrop-blur-xl sm:bottom-16 sm:left-4">
            {selectedStation && (
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <h3 className="text-base font-semibold text-white">
                        {selectedStation.name}
                      </h3>
                      {selectedStation.ada && (
                        <span
                          title="ADA Accessible"
                          className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-sky-500/15 text-sky-300"
                        >
                          <Accessibility className="h-3 w-3" />
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 font-mono text-[11px] text-zinc-400">
                      MAP ID {selectedStation.mapId} ·{" "}
                      {selectedStation.isTransfer ? "Transfer Hub" : "CTA 'L' Station"}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedStation(null)}
                    className="rounded-lg p-1 text-zinc-400 hover:bg-white/10 hover:text-white"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {/* Line badges */}
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {selectedStation.lines.map((lineId) => (
                    <span
                      key={lineId}
                      className="rounded px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider"
                      style={{
                        backgroundColor: CTA_LINES[lineId].color,
                        color: CTA_LINES[lineId].textColor,
                      }}
                    >
                      {CTA_LINES[lineId].shortName}
                    </span>
                  ))}
                </div>

                {/* CTA-inspired LED Arrival Board */}
                <div className="mt-3 rounded-xl border border-white/10 bg-[#05070b] p-2.5">
                  <div className="mb-2 flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                    <span>Next Arrivals</span>
                    <span>
                      {arrivalsData?.mode === "live" ? "Live CTA" : "Simulated"}
                    </span>
                  </div>

                  {arrivalsLoading ? (
                    <div className="space-y-2 py-2">
                      {[1, 2, 3].map((k) => (
                        <div
                          key={k}
                          className="h-8 animate-pulse rounded-lg bg-white/[0.05]"
                        />
                      ))}
                    </div>
                  ) : arrivalsData && arrivalsData.arrivals.length > 0 ? (
                    <div className="max-h-52 space-y-1.5 overflow-y-auto pr-1">
                      {arrivalsData.arrivals.map((arr, idx) => {
                        const lineMeta = CTA_LINES[arr.route];
                        return (
                          <div
                            key={`${arr.runNumber}-${idx}`}
                            className="flex items-center justify-between gap-2 rounded-lg border border-white/[0.06] bg-white/[0.03] px-2.5 py-1.5"
                          >
                            <div className="flex min-w-0 items-center gap-2">
                              <span
                                className="h-6 w-1.5 shrink-0 rounded-full"
                                style={{ backgroundColor: lineMeta.color }}
                              />
                              <div className="min-w-0">
                                <p className="truncate text-xs font-medium text-white">
                                  {arr.destName}
                                </p>
                                <p className="truncate font-mono text-[10px] text-zinc-500">
                                  {lineMeta.shortName} · Run #{arr.runNumber}
                                  {arr.isDelayed ? " · Delayed" : ""}
                                </p>
                              </div>
                            </div>

                            <span
                              className={`shrink-0 font-mono text-xs font-semibold ${
                                arr.isApproaching
                                  ? "text-emerald-400 animate-pulse"
                                  : "text-amber-300"
                              }`}
                            >
                              {arr.isApproaching ? "Due" : `${arr.etaMinutes} min`}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="py-3 text-center font-mono text-xs text-zinc-500">
                      No upcoming trains reported.
                    </p>
                  )}
                </div>
              </div>
            )}

            {selectedTrain && (
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span
                      className="flex h-8 w-8 items-center justify-center rounded-lg font-mono text-xs font-bold"
                      style={{
                        backgroundColor: CTA_LINES[selectedTrain.route].color,
                        color: CTA_LINES[selectedTrain.route].textColor,
                      }}
                    >
                      {selectedTrain.route}
                    </span>
                    <div>
                      <h3 className="text-sm font-semibold text-white">
                        {CTA_LINES[selectedTrain.route].name} · Run #{selectedTrain.runNumber}
                      </h3>
                      <p className="text-xs text-zinc-400">
                        To {selectedTrain.destName}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedTrain(null)}
                    className="rounded-lg p-1 text-zinc-400 hover:bg-white/10 hover:text-white"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <dl className="mt-3 grid grid-cols-2 gap-2 font-mono text-xs">
                  <div className="rounded-lg border border-white/[0.07] bg-white/[0.03] p-2">
                    <dt className="text-[10px] text-zinc-500">NEXT STOP</dt>
                    <dd className="mt-0.5 truncate text-white">
                      {selectedTrain.nextStaName}
                    </dd>
                  </div>
                  <div className="rounded-lg border border-white/[0.07] bg-white/[0.03] p-2">
                    <dt className="text-[10px] text-zinc-500">ETA</dt>
                    <dd
                      className={`mt-0.5 font-semibold ${
                        selectedTrain.isApproaching ? "text-emerald-400" : "text-amber-300"
                      }`}
                    >
                      {selectedTrain.isApproaching
                        ? "Approaching"
                        : `${selectedTrain.etaMinutes} min`}
                    </dd>
                  </div>
                  <div className="rounded-lg border border-white/[0.07] bg-white/[0.03] p-2">
                    <dt className="text-[10px] text-zinc-500">HEADING</dt>
                    <dd className="mt-0.5 text-zinc-200">
                      {selectedTrain.heading}° {compassDirection(selectedTrain.heading)}
                    </dd>
                  </div>
                  <div className="rounded-lg border border-white/[0.07] bg-white/[0.03] p-2">
                    <dt className="text-[10px] text-zinc-500">POSITION</dt>
                    <dd className="mt-0.5 text-zinc-200">
                      {selectedTrain.lat.toFixed(3)}, {selectedTrain.lon.toFixed(3)}
                    </dd>
                  </div>
                </dl>

                {selectedTrain.nextStaId && stationLookup.has(selectedTrain.nextStaId) && (
                  <button
                    type="button"
                    onClick={() => {
                      const st = stationLookup.get(selectedTrain.nextStaId);
                      if (st) loadStationArrivals(st);
                    }}
                    className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-lg border border-sky-400/30 bg-sky-400/10 py-2 font-mono text-xs text-sky-200 transition-colors hover:bg-sky-400/20"
                  >
                    <Clock className="h-3.5 w-3.5" />
                    View {selectedTrain.nextStaName} Arrivals
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* Interactive Stylized Chicago & CTA SVG Map */}
        <svg
          ref={svgRef}
          viewBox={`${viewBox.x} ${viewBox.y} ${viewBox.w} ${viewBox.h}`}
          className="h-full w-full cursor-grab active:cursor-grabbing touch-none"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onWheel={onWheel}
          role="img"
          aria-label="Interactive stylized map of Chicago and real-time CTA L trains"
        >
          <defs>
            <pattern
              id="chi-grid"
              width="36"
              height="36"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M 36 0 L 0 0 0 36"
                fill="none"
                stroke={palette.grid}
                strokeWidth="0.6"
              />
            </pattern>
            <filter id="train-glow" x="-60%" y="-60%" width="220%" height="220%">
              <feGaussianBlur stdDeviation="1.8" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Architectural Coordinate Grid Backdrop */}
          <rect
            x={-400}
            y={-400}
            width={MAP_VIEWBOX.width + 800}
            height={MAP_VIEWBOX.height + 800}
            fill="url(#chi-grid)"
          />

          {/* Lake Michigan Water Label */}
          <text
            x={795}
            y={480}
            fill={palette.waterLabel}
            fontSize={22}
            fontFamily="var(--font-mono)"
            letterSpacing="0.45em"
            transform="rotate(78 795 480)"
            textAnchor="middle"
            className="pointer-events-none select-none font-semibold"
          >
            LAKE MICHIGAN
          </text>

          {/* Layer 1: Chicago 77 Community Areas */}
          <g>
            {renderedCommunities.map((area) => {
              const hovered = hoveredNeighborhood === area.name;
              return (
                <g
                  key={area.name}
                  onMouseEnter={() => setHoveredNeighborhood(area.name)}
                  onMouseLeave={() => setHoveredNeighborhood(null)}
                >
                  {area.paths.map((d, idx) => (
                    <path
                      key={idx}
                      d={d}
                      fill={hovered ? palette.landHover : palette.land}
                      stroke={palette.landStroke}
                      strokeWidth={0.75 * invScale}
                      className="transition-colors duration-150"
                    />
                  ))}
                </g>
              );
            })}
          </g>

          {/* Layer 2: Chicago River & Waterways */}
          <g className="pointer-events-none">
            {renderedWaterways.map((w) => (
              <path key={w.id} d={w.path} fill={palette.river} />
            ))}
          </g>

          {/* Layer 3: Curated Neighborhood Typography */}
          <g className="pointer-events-none select-none">
            {CURATED_NEIGHBORHOOD_LABELS.map((lbl) => {
              const [x, y] = projectLatLon(lbl.lat, lbl.lon);
              return (
                <text
                  key={lbl.name}
                  x={x}
                  y={y}
                  textAnchor="middle"
                  fill={lbl.major ? palette.labelMajor : palette.labelMinor}
                  fontSize={(lbl.major ? 9.5 : 7.5) * invScale}
                  fontFamily="var(--font-mono)"
                  letterSpacing="0.16em"
                  fontWeight={lbl.major ? 600 : 500}
                >
                  {lbl.name}
                </text>
              );
            })}
          </g>

          {/* Layer 4: CTA Rail Line Casings + Colored Tracks */}
          <g>
            {/* Dark outer casings for crisp overlaps */}
            {renderedSegments.map((seg) => {
              const isSegActive = seg.lines.some((l) => activeLines.has(l));
              return (
                <path
                  key={`casing-${seg.id}`}
                  d={seg.path}
                  fill="none"
                  stroke={palette.trackCasing}
                  strokeWidth={(seg.lines.length > 1 ? 5.6 : 4.2) * invScale}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  opacity={isSegActive ? 0.9 : 0.2}
                />
              );
            })}

            {/* Colored lines */}
            {renderedSegments.map((seg) => {
              const matchingLines = seg.lines.filter((l) => activeLines.has(l));
              const isSegActive = matchingLines.length > 0;
              const primaryLine = (matchingLines[0] ?? seg.lines[0]) as CtaRouteId;
              const strokeColor = CTA_LINES[primaryLine]?.color ?? "#38bdf8";

              return (
                <g key={seg.id} opacity={isSegActive ? 0.96 : 0.14}>
                  <path
                    d={seg.path}
                    fill="none"
                    stroke={strokeColor}
                    strokeWidth={(seg.lines.length > 1 ? 3.1 : 2.35) * invScale}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  {/* Subtle center dash on subway segments */}
                  {seg.type === "subway" && (
                    <path
                      d={seg.path}
                      fill="none"
                      stroke={palette.trackCasing}
                      strokeWidth={0.75 * invScale}
                      strokeDasharray={`${3 * invScale} ${3 * invScale}`}
                      opacity={0.7}
                    />
                  )}
                </g>
              );
            })}
          </g>

          {/* Layer 5: All 144 CTA 'L' Stations */}
          <g>
            {renderedStations.map((st) => {
              const isStationActive = st.lines.some((l) => activeLines.has(l));
              const isSelected = selectedStation?.mapId === st.mapId;
              const baseR = (st.isTransfer ? 3.1 : 2.0) * invScale;
              const primaryColor = CTA_LINES[st.lines[0]]?.color ?? "#ffffff";

              return (
                <g
                  key={st.mapId}
                  transform={`translate(${st.x}, ${st.y})`}
                  opacity={isStationActive ? 1 : 0.16}
                  className="cursor-pointer"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (!dragRef.current.moved) {
                      loadStationArrivals(st);
                    }
                  }}
                >
                  {/* Larger invisible hit area */}
                  <circle r={Math.max(7 * invScale, baseR * 2.2)} fill="transparent" />

                  {isSelected && (
                    <circle
                      r={baseR * 2.4}
                      fill="none"
                      stroke="#38bdf8"
                      strokeWidth={1.4 * invScale}
                    />
                  )}

                  <circle
                    r={baseR}
                    fill={palette.stationFill}
                    stroke={isSelected ? "#38bdf8" : st.isTransfer ? palette.stationStroke : primaryColor}
                    strokeWidth={(st.isTransfer ? 1.45 : 1.1) * invScale}
                  />

                  {visibleLabelIds.has(st.mapId) && isStationActive && (
                    <text
                      x={baseR + 2.5 * invScale}
                      y={2.3 * invScale}
                      fill={palette.stationText}
                      fontSize={(isSelected ? 7.8 : 6.4) * invScale}
                      fontFamily="var(--font-sans)"
                      fontWeight={isSelected ? 700 : 500}
                      paintOrder="stroke"
                      stroke={palette.trackCasing}
                      strokeWidth={2.4 * invScale}
                      className="pointer-events-none select-none"
                    >
                      {shortStationLabel(st.name)}
                    </text>
                  )}
                </g>
              );
            })}
          </g>

          {/* Layer 6: Real-Time Animated CTA Trains */}
          <g>
            {visibleTrains.map((train) => {
              const [tx, ty] = projectLatLon(train.lat, train.lon);
              const meta = CTA_LINES[train.route];
              const isSelected =
                selectedTrain?.runNumber === train.runNumber &&
                selectedTrain?.route === train.route;
              const markerR = (isSelected ? 5.8 : 4.3) * invScale;

              return (
                <g
                  key={`${train.route}-${train.runNumber}`}
                  style={{
                    transform: `translate(${tx}px, ${ty}px)`,
                    transition: "transform 1.1s cubic-bezier(0.22, 1, 0.36, 1)",
                  }}
                  className="cursor-pointer"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (!dragRef.current.moved) {
                      setSelectedTrain(train);
                      setSelectedStation(null);
                    }
                  }}
                >
                  {/* Approaching pulse halo */}
                  {(train.isApproaching || isSelected) && (
                    <circle
                      r={markerR * 1.45}
                      fill={meta.color}
                      opacity={0.4}
                      className="animate-train-ping"
                    />
                  )}

                  {/* Delayed amber ring */}
                  {train.isDelayed && (
                    <circle
                      r={markerR * 1.7}
                      fill="none"
                      stroke="#fbbf24"
                      strokeWidth={1.1 * invScale}
                    />
                  )}

                  {/* Directional train beacon */}
                  <g transform={`rotate(${train.heading})`} filter="url(#train-glow)">
                    <circle
                      r={markerR}
                      fill={meta.color}
                      stroke="#ffffff"
                      strokeWidth={(isSelected ? 1.6 : 1.0) * invScale}
                    />
                    {/* Forward nose indicator */}
                    <polygon
                      points={`0,${-markerR * 1.45} ${markerR * 0.55},${-markerR * 0.55} ${-markerR * 0.55},${-markerR * 0.55}`}
                      fill="#ffffff"
                    />
                  </g>

                  {(isSelected || camera.zoom >= 8.5) && (
                    <text
                      y={-markerR - 2.5 * invScale}
                      textAnchor="middle"
                      fill="#ffffff"
                      fontSize={6.0 * invScale}
                      fontFamily="var(--font-mono)"
                      fontWeight={700}
                      paintOrder="stroke"
                      stroke="#070a10"
                      strokeWidth={2 * invScale}
                      className="pointer-events-none select-none"
                    >
                      #{train.runNumber}
                    </text>
                  )}
                </g>
              );
            })}
          </g>
        </svg>
      </div>

      {/* Sleek Side HUD Panel */}
      {sidebarOpen && (
        <aside className="flex w-full shrink-0 flex-col border-t border-white/[0.08] bg-[#090c12] lg:h-full lg:w-[370px] lg:border-l lg:border-t-0">
          {/* HUD Header */}
          <div className="border-b border-white/[0.07] px-4 py-3.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <TrainFront className="h-4 w-4 text-sky-400" />
                <h1 className="text-sm font-semibold tracking-tight text-white">
                  CTA &apos;L&apos; Live Telemetry
                </h1>
              </div>
              {positions && (
                <span className="font-mono text-[10px] text-zinc-500">
                  {formatChicagoTime(positions.timestamp)} CT
                </span>
              )}
            </div>

            {/* Quick KPI strip */}
            <div className="mt-3 grid grid-cols-3 gap-2 font-mono">
              <div className="rounded-lg border border-white/[0.07] bg-white/[0.02] px-2.5 py-1.5">
                <div className="text-[10px] text-zinc-500">TRAINS</div>
                <div className="text-sm font-semibold text-white">
                  {positions?.trains.length ?? "—"}
                </div>
              </div>
              <div className="rounded-lg border border-white/[0.07] bg-white/[0.02] px-2.5 py-1.5">
                <div className="text-[10px] text-zinc-500">STATIONS</div>
                <div className="text-sm font-semibold text-white">
                  {renderedStations.length}
                </div>
              </div>
              <div className="rounded-lg border border-white/[0.07] bg-white/[0.02] px-2.5 py-1.5">
                <div className="text-[10px] text-zinc-500">ALERTS</div>
                <div className="text-sm font-semibold text-amber-300">
                  {alertsData?.alerts.length ?? 0}
                </div>
              </div>
            </div>

            {/* Tabs */}
            <div className="mt-3 grid grid-cols-3 gap-1 rounded-lg border border-white/[0.07] bg-[#06080d] p-1">
              {(
                [
                  { id: "lines", label: "Lines", icon: Layers },
                  { id: "stations", label: "Stations", icon: Navigation },
                  { id: "alerts", label: "Alerts", icon: AlertTriangle },
                ] as const
              ).map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setSidebarTab(id)}
                  className={`flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-medium transition-all ${
                    sidebarTab === id
                      ? "bg-white/[0.1] text-white"
                      : "text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Tab Body */}
          <div className="flex-1 overflow-y-auto p-4">
            {sidebarTab === "lines" && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[11px] text-zinc-400">
                    Click a line to isolate
                  </span>
                  {activeLines.size < CTA_ROUTE_IDS.length && (
                    <button
                      type="button"
                      onClick={resetAllLines}
                      className="font-mono text-[11px] text-sky-400 hover:underline"
                    >
                      Show all 8
                    </button>
                  )}
                </div>

                <div className="space-y-2">
                  {CTA_ROUTE_IDS.map((routeId) => {
                    const meta = CTA_LINES[routeId];
                    const active = activeLines.has(routeId);
                    const count = positions?.countsByRoute[routeId] ?? 0;
                    const rs = routeStatusMap.get(routeId);
                    const isNormal = !rs || rs.status.toLowerCase().includes("normal");

                    return (
                      <button
                        key={routeId}
                        type="button"
                        onClick={() => toggleLine(routeId)}
                        className={`flex w-full items-center justify-between rounded-xl border p-3 text-left transition-all ${
                          active
                            ? "border-white/[0.1] bg-white/[0.03] hover:border-white/[0.2]"
                            : "border-white/[0.04] bg-transparent opacity-45 hover:opacity-75"
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span
                            className="h-8 w-2 shrink-0 rounded-full"
                            style={{
                              backgroundColor: meta.color,
                              boxShadow: active ? `0 0 12px ${meta.glow}` : "none",
                            }}
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-medium text-white">
                                {meta.name}
                              </span>
                              <span className="font-mono text-[10px] text-zinc-500">
                                {meta.serviceHours}
                              </span>
                            </div>
                            <p className="truncate text-xs text-zinc-400">
                              {meta.termini[0]} ↔ {meta.termini[1]}
                            </p>
                          </div>
                        </div>

                        <div className="flex shrink-0 flex-col items-end gap-1">
                          <span className="font-mono text-xs font-semibold text-white">
                            {count} <span className="font-normal text-zinc-500">active</span>
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 font-mono text-[10px] ${
                              isNormal
                                ? "bg-emerald-500/10 text-emerald-300"
                                : "bg-amber-500/15 text-amber-300"
                            }`}
                          >
                            {rs?.status ?? "Normal Service"}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {sidebarTab === "stations" && (
              <div className="space-y-3">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
                  <input
                    type="search"
                    value={stationQuery}
                    onChange={(e) => setStationQuery(e.target.value)}
                    placeholder="Search 144 CTA stations (e.g. Clark/Lake)..."
                    className="w-full rounded-lg border border-white/10 bg-[#0d111a] py-2 pl-9 pr-3 text-xs text-white placeholder:text-zinc-500 focus:border-sky-400/50 focus:outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  {filteredStations.slice(0, 60).map((st) => (
                    <button
                      key={st.mapId}
                      type="button"
                      onClick={() => {
                        flyToLatLon(st.lat, st.lon, Math.max(camera.zoom, 5.2));
                        loadStationArrivals(st);
                      }}
                      className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left transition-colors ${
                        selectedStation?.mapId === st.mapId
                          ? "border-sky-400/50 bg-sky-400/10"
                          : "border-white/[0.06] bg-white/[0.02] hover:border-white/[0.15] hover:bg-white/[0.04]"
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-medium text-white">
                          {st.name}
                        </p>
                        <p className="font-mono text-[10px] text-zinc-500">
                          MAP #{st.mapId} {st.isTransfer ? "· Transfer" : ""}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        {st.lines.map((l) => (
                          <span
                            key={l}
                            className="h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: CTA_LINES[l].color }}
                            title={CTA_LINES[l].name}
                          />
                        ))}
                      </div>
                    </button>
                  ))}
                  {filteredStations.length > 60 && (
                    <p className="pt-1 text-center font-mono text-[11px] text-zinc-500">
                      Showing 60 of {filteredStations.length} stations — refine search above
                    </p>
                  )}
                </div>
              </div>
            )}

            {sidebarTab === "alerts" && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-emerald-300">
                    <Radio className="h-3 w-3 animate-pulse" />
                    {alertsData?.source === "live"
                      ? "Live from CTA Alerts API"
                      : "CTA Alerts Cache"}
                  </span>
                  <span className="font-mono text-[10px] text-zinc-500">
                    {alertsData?.alerts.length ?? 0} active
                  </span>
                </div>

                {!alertsData || alertsData.alerts.length === 0 ? (
                  <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4 text-center">
                    <p className="text-xs font-medium text-emerald-200">
                      All rail lines operating normally
                    </p>
                    <p className="mt-1 text-[11px] text-zinc-400">
                      No active rail advisories reported by CTA right now.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {alertsData.alerts.map((alert) => (
                      <div
                        key={alert.id}
                        className="rounded-xl border border-white/[0.08] bg-white/[0.025] p-3.5"
                      >
                        <div className="mb-1.5 flex flex-wrap items-center justify-between gap-1.5">
                          <div className="flex flex-wrap gap-1">
                            {alert.routes.map((r) => (
                              <span
                                key={r}
                                className="rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold"
                                style={{
                                  backgroundColor: CTA_LINES[r].color,
                                  color: CTA_LINES[r].textColor,
                                }}
                              >
                                {CTA_LINES[r].shortName}
                              </span>
                            ))}
                          </div>
                          <span className="font-mono text-[10px] text-amber-300">
                            {alert.impact}
                          </span>
                        </div>
                        <h3 className="text-xs font-semibold text-white">
                          {alert.headline}
                        </h3>
                        {alert.shortDescription && (
                          <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                            {alert.shortDescription}
                          </p>
                        )}
                        {alert.url && (
                          <a
                            href={alert.url}
                            target="_blank"
                            rel="noreferrer"
                            className="mt-2 inline-flex items-center gap-1 font-mono text-[10px] text-sky-400 hover:underline"
                          >
                            CTA Advisory
                            <ExternalLink className="h-2.5 w-2.5" />
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </aside>
      )}
    </div>
  );
}
