import ctaNetworkRaw from "@/data/cta-network.json";
import { CTA_LINES, CTA_ROUTE_IDS, normalizeRouteId, type CtaRouteId } from "./cta-constants";
import type {
  AlertsApiResponse,
  ArrivalsApiResponse,
  CtaArrivalPrediction,
  CtaNetworkData,
  CtaRouteStatus,
  CtaServiceAlert,
  CtaStation,
  CtaTrainPosition,
  PositionsApiResponse,
} from "./cta-types";

const ctaNetwork = ctaNetworkRaw as unknown as CtaNetworkData;
const stationsById = new Map<string, CtaStation>(
  ctaNetwork.stations.map((s) => [s.mapId, s])
);

function asArray<T>(val: T | T[] | undefined | null): T[] {
  if (!val) return [];
  return Array.isArray(val) ? val : [val];
}

function extractCdata(val: unknown): string {
  if (typeof val === "string") return val;
  if (val && typeof val === "object" && "#cdata-section" in val) {
    return String((val as Record<string, unknown>)["#cdata-section"] ?? "");
  }
  return "";
}

function stripHtml(text: string): string {
  return text
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function parseCtaTimestamp(ts: string | undefined): number {
  if (!ts) return Date.now();
  // CTA returns ISO-like "2026-12-29T09:42:01" or "20261229 09:42:01"
  const normalized = ts.includes("T")
    ? ts
    : ts.replace(/^(\d{4})(\d{2})(\d{2})\s+/, "$1-$2-$3T");
  const parsed = Date.parse(normalized);
  return Number.isNaN(parsed) ? Date.now() : parsed;
}

function computeBearing(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLon = toRad(lon2 - lon1);
  const y = Math.sin(dLon) * Math.cos(toRad(lat2));
  const x =
    Math.cos(toRad(lat1)) * Math.sin(toRad(lat2)) -
    Math.sin(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.cos(dLon);
  const brng = (Math.atan2(y, x) * 180) / Math.PI;
  return Math.round((brng + 360) % 360);
}

// Ordered station corridors (real CTA MAP_ID sequences) used for geographically accurate fallback simulation
const LINE_CORRIDORS: Record<
  CtaRouteId,
  { mapIds: string[]; termini: [string, string]; trainCount: number; cycleSec: number; runBase: number }
> = {
  Red: {
    mapIds: [
      "40900", "41190", "40100", "41300", "40760", "41380", "40880", "40340",
      "41200", "40770", "40540", "40080", "41420", "41320", "41220", "40650",
      "41450", "40330", "41660", "41090", "40560", "41490", "41400", "41000",
      "40190", "41230", "41170", "40910", "40990", "40240", "41430", "40450",
    ],
    termini: ["Howard", "95th/Dan Ryan"],
    trainCount: 14,
    cycleSec: 3600,
    runBase: 801,
  },
  Blue: {
    mapIds: [
      "40890", "40820", "40230", "40750", "41280", "40550", "41240", "40060",
      "41020", "40570", "40670", "40590", "40320", "41410", "40490", "40380",
      "40370", "40790", "40070", "41340", "40430", "40350", "40470", "40810",
      "40220", "40250", "40920", "40970", "40010", "40180", "40980", "40390",
    ],
    termini: ["O'Hare", "Forest Park"],
    trainCount: 12,
    cycleSec: 3900,
    runBase: 101,
  },
  Brn: {
    mapIds: [
      "41290", "41180", "40870", "41010", "41480", "40090", "41500", "41460",
      "41440", "41310", "40360", "41210", "41320", "40530", "41220", "40660",
      "40800", "40710", "40460", "40380", "40260", "41700", "40680", "40850",
      "40160", "40040", "40730",
    ],
    termini: ["Kimball", "Loop"],
    trainCount: 9,
    cycleSec: 2700,
    runBase: 401,
  },
  G: {
    mapIds: [
      "40020", "41350", "40610", "41260", "40280", "40700", "40480", "40030",
      "41670", "41070", "40170", "41510", "41160", "40380", "40260", "41700",
      "40680", "41400", "41690", "41120", "40300", "41270", "41080", "40130",
      "40510", "41140", "40720",
    ],
    termini: ["Harlem/Lake", "Cottage Grove"],
    trainCount: 9,
    cycleSec: 3000,
    runBase: 601,
  },
  Org: {
    mapIds: [
      "40930", "40960", "41150", "40310", "40120", "41060", "41130", "41400",
      "40850", "40160", "40040", "40730", "40380", "40260", "41700", "40680",
    ],
    termini: ["Midway", "Loop"],
    trainCount: 7,
    cycleSec: 2100,
    runBase: 701,
  },
  P: {
    mapIds: [
      "41050", "41250", "40400", "40520", "40690", "40270", "40840", "40900",
      "40540", "41320", "41220", "40800", "40710", "40460", "40380",
    ],
    termini: ["Linden", "Loop / Howard"],
    trainCount: 5,
    cycleSec: 2200,
    runBase: 501,
  },
  Pink: {
    mapIds: [
      "40580", "40420", "40780", "40150", "41040", "40440", "40210", "40830",
      "41030", "41510", "41160", "40380", "40260", "41700", "40680", "40850",
    ],
    termini: ["54th/Cermak", "Loop"],
    trainCount: 6,
    cycleSec: 2200,
    runBase: 301,
  },
  Y: {
    mapIds: ["40140", "41680", "40900"],
    termini: ["Dempster-Skokie", "Howard"],
    trainCount: 2,
    cycleSec: 1100,
    runBase: 901,
  },
};

function getCorridorStations(route: CtaRouteId): CtaStation[] {
  const rawIds = LINE_CORRIDORS[route].mapIds;
  const resolved = rawIds
    .map((id) => stationsById.get(id))
    .filter((s): s is CtaStation => Boolean(s));
  if (resolved.length >= 2) return resolved;
  return ctaNetwork.stations.filter((s) => s.lines.includes(route));
}

function simulateCtaTrains(nowMs: number): CtaTrainPosition[] {
  const trains: CtaTrainPosition[] = [];

  for (const route of CTA_ROUTE_IDS) {
    const cfg = LINE_CORRIDORS[route];
    const corridor = getCorridorStations(route);
    if (corridor.length < 2) continue;

    const segCount = corridor.length - 1;
    const nowSec = nowMs / 1000;

    for (let i = 0; i < cfg.trainCount; i++) {
      const forward = i % 2 === 0;
      const offset = (i / cfg.trainCount) * cfg.cycleSec;
      const progress = (((nowSec + offset) % cfg.cycleSec) / cfg.cycleSec);
      const directedProgress = forward ? progress : 1 - progress;

      const floatIdx = directedProgress * segCount;
      const baseIdx = Math.min(Math.floor(floatIdx), segCount - 1);
      const frac = floatIdx - baseIdx;

      const fromSt = forward ? corridor[baseIdx] : corridor[baseIdx + 1];
      const toSt = forward ? corridor[baseIdx + 1] : corridor[baseIdx];
      const t = forward ? frac : 1 - frac;

      const lat = fromSt.lat + (toSt.lat - fromSt.lat) * t;
      const lon = fromSt.lon + (toSt.lon - fromSt.lon) * t;
      const heading = computeBearing(fromSt.lat, fromSt.lon, toSt.lat, toSt.lon);

      const secPerSeg = cfg.cycleSec / segCount;
      const remainingSec = Math.max(15, Math.round((1 - t) * secPerSeg));
      const etaMinutes = Math.max(1, Math.round(remainingSec / 60));
      const arrTimeIso = new Date(nowMs + remainingSec * 1000).toISOString();

      trains.push({
        runNumber: String(cfg.runBase + i),
        route,
        destName: forward ? cfg.termini[1] : cfg.termini[0],
        directionCode: forward ? "1" : "5",
        nextStaId: toSt.mapId,
        nextStaName: toSt.name,
        arrTime: arrTimeIso,
        predictionTime: new Date(nowMs).toISOString(),
        etaMinutes,
        isApproaching: remainingSec <= 75,
        isDelayed: route === "Blue" && i === 3,
        lat: Math.round(lat * 100000) / 100000,
        lon: Math.round(lon * 100000) / 100000,
        heading,
      });
    }
  }

  return trains;
}

// In-memory short TTL caches (safe on single/cluster Node instances)
let positionsCache: { expiresAt: number; payload: PositionsApiResponse } | null = null;
let alertsCache: { expiresAt: number; payload: AlertsApiResponse } | null = null;

function buildRouteCounts(trains: CtaTrainPosition[]): Record<CtaRouteId, number> {
  const counts: Record<CtaRouteId, number> = {
    Red: 0,
    Blue: 0,
    Brn: 0,
    G: 0,
    Org: 0,
    P: 0,
    Pink: 0,
    Y: 0,
  };
  for (const t of trains) {
    counts[t.route] = (counts[t.route] ?? 0) + 1;
  }
  return counts;
}

export async function fetchCtaTrainPositions(
  routeFilter?: CtaRouteId[]
): Promise<PositionsApiResponse> {
  const apiKey = process.env.CTA_TRAIN_API_KEY?.trim();
  const nowMs = Date.now();

  let fullPayload: PositionsApiResponse;

  if (apiKey && positionsCache && positionsCache.expiresAt > nowMs) {
    fullPayload = positionsCache.payload;
  } else if (apiKey) {
    try {
      // CTA Locations API caps `rt` at 4 routes per call (errCd 107), so query 2 batches of 4
      const batches = ["Red,Blue,Brn,G", "Org,P,Pink,Y"];
      const responses = await Promise.all(
        batches.map(async (rt) => {
          const url = `https://lapi.transitchicago.com/api/1.0/ttpositions.aspx?key=${encodeURIComponent(
            apiKey
          )}&rt=${rt}&outputType=JSON`;
          const res = await fetch(url, {
            signal: AbortSignal.timeout(6500),
            cache: "no-store",
          });
          if (!res.ok) throw new Error(`CTA HTTP ${res.status}`);
          return res.json();
        })
      );

      const liveTrains: CtaTrainPosition[] = [];
      let latestTmst = new Date(nowMs).toISOString();

      for (const body of responses) {
        const ctatt = body?.ctatt;
        if (!ctatt) continue;
        if (ctatt.errCd && String(ctatt.errCd) !== "0") {
          throw new Error(`CTA API error ${ctatt.errCd}: ${ctatt.errNm ?? "unknown"}`);
        }
        if (ctatt.tmst) latestTmst = String(ctatt.tmst);

        const routes = asArray(ctatt.route);
        for (const r of routes) {
          const routeId = normalizeRouteId(String(r?.["@name"] ?? ""));
          if (!routeId) continue;
          const trainList = asArray(r?.train);
          for (const tr of trainList) {
            const lat = Number(tr?.lat);
            const lon = Number(tr?.lon);
            if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;
            const prdtMs = parseCtaTimestamp(tr?.prdt);
            const arrMs = parseCtaTimestamp(tr?.arrT);
            const diffMin = Math.max(0, Math.round((arrMs - prdtMs) / 60000));

            liveTrains.push({
              runNumber: String(tr?.rn ?? ""),
              route: routeId,
              destName: String(tr?.destNm ?? CTA_LINES[routeId].termini[0]),
              directionCode: String(tr?.trDr ?? "1"),
              nextStaId: String(tr?.nextStaId ?? ""),
              nextStaName: String(tr?.nextStaNm ?? "Next stop"),
              arrTime: String(tr?.arrT ?? ""),
              predictionTime: String(tr?.prdt ?? ""),
              etaMinutes: diffMin,
              isApproaching: String(tr?.isApp) === "1",
              isDelayed: String(tr?.isDly) === "1",
              lat,
              lon,
              heading: Number(tr?.heading ?? 0),
            });
          }
        }
      }

      fullPayload = {
        mode: "live",
        timestamp: latestTmst,
        trains: liveTrains,
        countsByRoute: buildRouteCounts(liveTrains),
      };
      positionsCache = { expiresAt: nowMs + 10_000, payload: fullPayload };
    } catch {
      const sim = simulateCtaTrains(nowMs);
      fullPayload = {
        mode: "simulated",
        reason: "CTA Train Tracker API temporarily unreachable — showing simulated trains.",
        timestamp: new Date(nowMs).toISOString(),
        trains: sim,
        countsByRoute: buildRouteCounts(sim),
      };
    }
  } else {
    const sim = simulateCtaTrains(nowMs);
    fullPayload = {
      mode: "simulated",
      reason: "CTA_TRAIN_API_KEY not set — showing live-simulated trains alongside live CTA alerts.",
      timestamp: new Date(nowMs).toISOString(),
      trains: sim,
      countsByRoute: buildRouteCounts(sim),
    };
  }

  if (routeFilter && routeFilter.length > 0) {
    const allowed = new Set(routeFilter);
    return {
      ...fullPayload,
      trains: fullPayload.trains.filter((t) => allowed.has(t.route)),
    };
  }

  return fullPayload;
}

export async function fetchCtaStationArrivals(
  mapId: string
): Promise<ArrivalsApiResponse | null> {
  const station = stationsById.get(mapId);
  if (!station) return null;

  const apiKey = process.env.CTA_TRAIN_API_KEY?.trim();
  const nowMs = Date.now();

  if (apiKey) {
    try {
      const url = `https://lapi.transitchicago.com/api/1.0/ttarrivals.aspx?key=${encodeURIComponent(
        apiKey
      )}&mapid=${encodeURIComponent(mapId)}&max=12&outputType=JSON`;
      const res = await fetch(url, {
        signal: AbortSignal.timeout(6500),
        cache: "no-store",
      });
      if (!res.ok) throw new Error(`CTA HTTP ${res.status}`);
      const body = await res.json();
      const ctatt = body?.ctatt;
      if (ctatt?.errCd && String(ctatt.errCd) !== "0") {
        throw new Error(`CTA API error ${ctatt.errCd}`);
      }

      const arrivals: CtaArrivalPrediction[] = asArray(ctatt?.eta)
        .map((eta) => {
          const route = normalizeRouteId(String(eta?.rt ?? ""));
          if (!route) return null;
          const prdtMs = parseCtaTimestamp(eta?.prdt);
          const arrMs = parseCtaTimestamp(eta?.arrT);
          const etaMinutes = Math.max(0, Math.round((arrMs - prdtMs) / 60000));
          return {
            runNumber: String(eta?.rn ?? ""),
            route,
            destName: String(eta?.destNm ?? ""),
            stopDescription: String(eta?.stpDe ?? ""),
            stationName: String(eta?.staNm ?? station.name),
            arrivalTime: String(eta?.arrT ?? ""),
            etaMinutes,
            isApproaching: String(eta?.isApp) === "1" || etaMinutes <= 1,
            isDelayed: String(eta?.isDly) === "1",
            isScheduled: String(eta?.isSch) === "1",
          };
        })
        .filter((x): x is CtaArrivalPrediction => x !== null)
        .sort((a, b) => a.etaMinutes - b.etaMinutes);

      return {
        mode: "live",
        timestamp: String(ctatt?.tmst ?? new Date(nowMs).toISOString()),
        station,
        arrivals,
      };
    } catch {
      // Fall through to simulated predictions
    }
  }

  // Build consistent simulated arrivals for this station's lines
  const arrivals: CtaArrivalPrediction[] = [];
  const seed = Number(mapId) % 97;
  const minuteWave = Math.floor(nowMs / 30000);

  for (const route of station.lines) {
    const termini = CTA_LINES[route].termini;
    for (let dirIdx = 0; dirIdx < 2; dirIdx++) {
      const destName = termini[dirIdx];
      const baseEta = ((seed + dirIdx * 5 + minuteWave * 2) % 9) + 1;
      for (let k = 0; k < 2; k++) {
        const etaMinutes = baseEta + k * 7;
        const arrIso = new Date(nowMs + etaMinutes * 60_000).toISOString();
        arrivals.push({
          runNumber: String(LINE_CORRIDORS[route].runBase + dirIdx * 10 + k + (seed % 7)),
          route,
          destName,
          stopDescription: `Service toward ${destName}`,
          stationName: station.name,
          arrivalTime: arrIso,
          etaMinutes,
          isApproaching: etaMinutes <= 1,
          isDelayed: false,
          isScheduled: k === 1,
        });
      }
    }
  }

  arrivals.sort((a, b) => a.etaMinutes - b.etaMinutes);

  return {
    mode: "simulated",
    timestamp: new Date(nowMs).toISOString(),
    station,
    arrivals: arrivals.slice(0, 10),
  };
}

export async function fetchCtaStatusAndAlerts(): Promise<AlertsApiResponse> {
  const nowMs = Date.now();
  if (alertsCache && alertsCache.expiresAt > nowMs) {
    return alertsCache.payload;
  }

  try {
    // CTA Customer Alerts API is public and requires NO API key
    const [routesRes, alertsRes] = await Promise.all([
      fetch("https://lapi.transitchicago.com/api/1.0/routes.aspx?type=rail&outputType=JSON", {
        signal: AbortSignal.timeout(6500),
        cache: "no-store",
      }),
      fetch(
        "https://lapi.transitchicago.com/api/1.0/alerts.aspx?routeid=red,blue,brn,g,org,p,pink,y&activeonly=true&outputType=JSON",
        {
          signal: AbortSignal.timeout(6500),
          cache: "no-store",
        }
      ),
    ]);

    if (!routesRes.ok || !alertsRes.ok) {
      throw new Error("CTA Alerts upstream error");
    }

    const [routesJson, alertsJson] = await Promise.all([
      routesRes.json(),
      alertsRes.json(),
    ]);

    const routeStatuses: CtaRouteStatus[] = [];
    for (const info of asArray(routesJson?.CTARoutes?.RouteInfo)) {
      const route = normalizeRouteId(String(info?.ServiceId ?? ""));
      if (!route) continue;
      routeStatuses.push({
        route,
        name: String(info?.Route ?? CTA_LINES[route].name),
        status: String(info?.RouteStatus ?? "Normal Service"),
        statusColor: `#${String(info?.RouteStatusColor ?? "404040").replace(/^#/, "")}`,
        url: extractCdata(info?.RouteURL) || "https://www.transitchicago.com/",
      });
    }

    const alerts: CtaServiceAlert[] = asArray(alertsJson?.CTAAlerts?.Alert)
      .map((al) => {
        const services = asArray(al?.ImpactedService?.Service);
        const routeSet = new Set<CtaRouteId>();
        for (const svc of services) {
          const r = normalizeRouteId(String(svc?.ServiceId ?? ""));
          if (r) routeSet.add(r);
        }
        return {
          id: String(al?.AlertId ?? ""),
          headline: stripHtml(String(al?.Headline ?? "")),
          shortDescription: stripHtml(String(al?.ShortDescription ?? "")),
          impact: String(al?.Impact ?? "Service Advisory"),
          severityScore: Number(al?.SeverityScore ?? 0),
          majorAlert: String(al?.MajorAlert) === "1",
          eventStart: al?.EventStart ? String(al.EventStart) : null,
          eventEnd: al?.EventEnd ? String(al.EventEnd) : null,
          url: extractCdata(al?.AlertURL) || null,
          routes: Array.from(routeSet),
        };
      })
      .filter((a) => a.headline.length > 0 && a.routes.length > 0)
      .sort((a, b) => b.severityScore - a.severityScore);

    const payload: AlertsApiResponse = {
      source: "live",
      timestamp: String(
        routesJson?.CTARoutes?.TimeStamp ?? new Date(nowMs).toISOString()
      ),
      routeStatuses:
        routeStatuses.length > 0
          ? routeStatuses
          : CTA_ROUTE_IDS.map((r) => ({
              route: r,
              name: CTA_LINES[r].name,
              status: "Normal Service",
              statusColor: "#10b981",
              url: "https://www.transitchicago.com/",
            })),
      alerts,
    };

    alertsCache = { expiresAt: nowMs + 30_000, payload };
    return payload;
  } catch {
    return {
      source: "fallback",
      timestamp: new Date(nowMs).toISOString(),
      routeStatuses: CTA_ROUTE_IDS.map((r) => ({
        route: r,
        name: CTA_LINES[r].name,
        status: "Normal Service",
        statusColor: "#10b981",
        url: "https://www.transitchicago.com/",
      })),
      alerts: [],
    };
  }
}
