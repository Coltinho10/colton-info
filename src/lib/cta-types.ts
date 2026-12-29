import type { CtaRouteId } from "./cta-constants";

export interface CtaStop {
  stopId: string;
  direction: string;
  name: string;
  lines: CtaRouteId[];
}

export interface CtaStation {
  mapId: string;
  name: string;
  descriptiveName: string;
  lat: number;
  lon: number;
  ada: boolean;
  lines: CtaRouteId[];
  isTransfer: boolean;
  stops: CtaStop[];
}

export interface CtaTrackSegment {
  id: string;
  lines: CtaRouteId[];
  description: string;
  type: "elevated" | "subway";
  coords: [number, number][]; // [lon, lat]
}

export interface CtaNetworkData {
  stations: CtaStation[];
  segments: CtaTrackSegment[];
}

export interface ChicagoCommunityArea {
  name: string;
  centroid: [number, number]; // [lon, lat]
  polygons: [number, number][][];
}

export interface ChicagoWaterway {
  name: string;
  coords: [number, number][];
}

export interface ChicagoMapData {
  communities: ChicagoCommunityArea[];
  waterways: ChicagoWaterway[];
}

export interface CtaTrainPosition {
  runNumber: string;
  route: CtaRouteId;
  destName: string;
  directionCode: string;
  nextStaId: string;
  nextStaName: string;
  arrTime: string;
  predictionTime: string;
  etaMinutes: number;
  isApproaching: boolean;
  isDelayed: boolean;
  lat: number;
  lon: number;
  heading: number;
}

export interface CtaArrivalPrediction {
  runNumber: string;
  route: CtaRouteId;
  destName: string;
  stopDescription: string;
  stationName: string;
  arrivalTime: string;
  etaMinutes: number;
  isApproaching: boolean;
  isDelayed: boolean;
  isScheduled: boolean;
}

export interface CtaRouteStatus {
  route: CtaRouteId;
  name: string;
  status: string;
  statusColor: string;
  url: string;
}

export interface CtaServiceAlert {
  id: string;
  headline: string;
  shortDescription: string;
  impact: string;
  severityScore: number;
  majorAlert: boolean;
  eventStart: string | null;
  eventEnd: string | null;
  url: string | null;
  routes: CtaRouteId[];
}

export interface PositionsApiResponse {
  mode: "live" | "simulated";
  reason?: string;
  timestamp: string;
  trains: CtaTrainPosition[];
  countsByRoute: Record<CtaRouteId, number>;
}

export interface ArrivalsApiResponse {
  mode: "live" | "simulated";
  timestamp: string;
  station: CtaStation;
  arrivals: CtaArrivalPrediction[];
}

export interface AlertsApiResponse {
  source: "live" | "fallback";
  timestamp: string;
  routeStatuses: CtaRouteStatus[];
  alerts: CtaServiceAlert[];
}
