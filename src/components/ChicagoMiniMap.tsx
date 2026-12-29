"use client";

import { useEffect, useMemo, useState } from "react";
import chicagoMapRaw from "@/data/chicago-map.json";
import ctaNetworkRaw from "@/data/cta-network.json";
import { CTA_LINES, projectLatLon, type CtaRouteId } from "@/lib/cta-constants";
import type {
  ChicagoMapData,
  CtaNetworkData,
  CtaTrainPosition,
  PositionsApiResponse,
} from "@/lib/cta-types";

const chicagoMap = chicagoMapRaw as unknown as ChicagoMapData;
const ctaNetwork = ctaNetworkRaw as unknown as CtaNetworkData;

function toPath(coords: [number, number][], close = false): string {
  const parts = coords.map(([lon, lat], i) => {
    const [x, y] = projectLatLon(lat, lon);
    return `${i === 0 ? "M" : "L"}${x} ${y}`;
  });
  return close ? `${parts.join(" ")} Z` : parts.join(" ");
}

export function ChicagoMiniMap() {
  const [trains, setTrains] = useState<CtaTrainPosition[]>([]);
  const [mode, setMode] = useState<"live" | "simulated">("simulated");

  const landPaths = useMemo(
    () => chicagoMap.communities.flatMap((c) => c.polygons.map((r) => toPath(r, true))),
    []
  );
  const waterPaths = useMemo(
    () => chicagoMap.waterways.map((w) => toPath(w.coords, true)),
    []
  );
  const trackPaths = useMemo(
    () =>
      ctaNetwork.segments.map((seg) => ({
        id: seg.id,
        d: toPath(seg.coords, false),
        color: CTA_LINES[seg.lines[0] as CtaRouteId]?.color ?? "#38bdf8",
      })),
    []
  );

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const res = await fetch("/api/cta/positions", { cache: "no-store" });
        if (res.ok && active) {
          const data: PositionsApiResponse = await res.json();
          setTrains(data.trains);
          setMode(data.mode);
        }
      } catch {
        // Ignore preview fetch errors
      }
    };
    load();
    const timer = setInterval(load, 15_000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  return (
    <div className="relative h-full w-full overflow-hidden rounded-xl border border-white/[0.08] bg-[#050911]">
      <div className="pointer-events-none absolute left-3 top-3 z-10 inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-[#070b12]/85 px-2.5 py-1 font-mono text-[10px] text-zinc-200 backdrop-blur-md">
        <span
          className={`h-1.5 w-1.5 rounded-full animate-pulse ${
            mode === "live" ? "bg-emerald-400" : "bg-sky-400"
          }`}
        />
        <span>{trains.length > 0 ? `${trains.length} ACTIVE TRAINS` : "CHICAGO CTA 'L'"}</span>
      </div>

      {/* Centered tightly on central Chicago & Lake Michigan shoreline */}
      <svg
        viewBox="340 240 420 500"
        className="h-full w-full object-cover"
        aria-label="Stylized preview of Chicago CTA L lines"
      >
        <defs>
          <radialGradient id="mini-vignette" cx="50%" cy="50%" r="60%">
            <stop offset="0%" stopColor="rgba(56,189,248,0.08)" />
            <stop offset="100%" stopColor="rgba(5,9,17,0)" />
          </radialGradient>
        </defs>
        <rect x="340" y="240" width="420" height="500" fill="url(#mini-vignette)" />

        <g>
          {landPaths.map((d, i) => (
            <path
              key={i}
              d={d}
              fill="#101724"
              stroke="rgba(148,163,184,0.12)"
              strokeWidth="0.6"
            />
          ))}
        </g>

        <g>
          {waterPaths.map((d, i) => (
            <path key={i} d={d} fill="#08182b" />
          ))}
        </g>

        <g>
          {trackPaths.map((seg) => (
            <path
              key={seg.id}
              d={seg.d}
              fill="none"
              stroke={seg.color}
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.9"
            />
          ))}
        </g>

        <g>
          {trains.map((tr) => {
            const [x, y] = projectLatLon(tr.lat, tr.lon);
            const color = CTA_LINES[tr.route].color;
            return (
              <circle
                key={`${tr.route}-${tr.runNumber}`}
                cx={x}
                cy={y}
                r="2.8"
                fill={color}
                stroke="#ffffff"
                strokeWidth="0.8"
                style={{ transition: "cx 1s ease, cy 1s ease" }}
              />
            );
          })}
        </g>
      </svg>
    </div>
  );
}
