export type CtaRouteId = "Red" | "Blue" | "Brn" | "G" | "Org" | "P" | "Pink" | "Y";

export interface CtaLineMeta {
  id: CtaRouteId;
  name: string;
  shortName: string;
  color: string;
  glow: string;
  textColor: string;
  termini: [string, string];
  serviceHours: string;
  apiAlertId: string;
}

export const CTA_ROUTE_IDS: CtaRouteId[] = [
  "Red",
  "Blue",
  "Brn",
  "G",
  "Org",
  "P",
  "Pink",
  "Y",
];

export const CTA_LINES: Record<CtaRouteId, CtaLineMeta> = {
  Red: {
    id: "Red",
    name: "Red Line",
    shortName: "Red",
    color: "#C60C30",
    glow: "rgba(198, 12, 48, 0.55)",
    textColor: "#FFFFFF",
    termini: ["Howard", "95th/Dan Ryan"],
    serviceHours: "24/7",
    apiAlertId: "Red",
  },
  Blue: {
    id: "Blue",
    name: "Blue Line",
    shortName: "Blue",
    color: "#00A1DE",
    glow: "rgba(0, 161, 222, 0.55)",
    textColor: "#FFFFFF",
    termini: ["O'Hare", "Forest Park"],
    serviceHours: "24/7",
    apiAlertId: "Blue",
  },
  Brn: {
    id: "Brn",
    name: "Brown Line",
    shortName: "Brown",
    color: "#8B5130",
    glow: "rgba(139, 81, 48, 0.55)",
    textColor: "#FFFFFF",
    termini: ["Kimball", "Loop"],
    serviceHours: "4am – 1:30am",
    apiAlertId: "Brn",
  },
  G: {
    id: "G",
    name: "Green Line",
    shortName: "Green",
    color: "#009B3A",
    glow: "rgba(0, 155, 58, 0.55)",
    textColor: "#FFFFFF",
    termini: ["Harlem/Lake", "Ashland/63rd & Cottage Grove"],
    serviceHours: "4am – 1am",
    apiAlertId: "G",
  },
  Org: {
    id: "Org",
    name: "Orange Line",
    shortName: "Orange",
    color: "#F9461C",
    glow: "rgba(249, 70, 28, 0.55)",
    textColor: "#FFFFFF",
    termini: ["Midway", "Loop"],
    serviceHours: "4am – 1am",
    apiAlertId: "Org",
  },
  P: {
    id: "P",
    name: "Purple Line",
    shortName: "Purple",
    color: "#7C4DFF",
    glow: "rgba(124, 77, 255, 0.55)",
    textColor: "#FFFFFF",
    termini: ["Linden", "Howard / Loop Exp"],
    serviceHours: "4:30am – 2am",
    apiAlertId: "P",
  },
  Pink: {
    id: "Pink",
    name: "Pink Line",
    shortName: "Pink",
    color: "#E27EA6",
    glow: "rgba(226, 126, 166, 0.55)",
    textColor: "#0B0D12",
    termini: ["54th/Cermak", "Loop"],
    serviceHours: "4am – 1:30am",
    apiAlertId: "Pink",
  },
  Y: {
    id: "Y",
    name: "Yellow Line",
    shortName: "Yellow",
    color: "#F9E300",
    glow: "rgba(249, 227, 0, 0.55)",
    textColor: "#0B0D12",
    termini: ["Dempster-Skokie", "Howard"],
    serviceHours: "5am – 11pm",
    apiAlertId: "Y",
  },
};

export function normalizeRouteId(raw: string): CtaRouteId | null {
  const lower = raw.trim().toLowerCase();
  switch (lower) {
    case "red":
      return "Red";
    case "blue":
      return "Blue";
    case "brn":
    case "brown":
      return "Brn";
    case "g":
    case "green":
      return "G";
    case "org":
    case "o":
    case "orange":
      return "Org";
    case "p":
    case "pexp":
    case "purple":
      return "P";
    case "pink":
    case "pnk":
      return "Pink";
    case "y":
    case "yellow":
      return "Y";
    default:
      return null;
  }
}

// Calibrated Chicago projection for SVG viewBox 0 0 900 1120
// Covers O'Hare (-87.94) to Lake Michigan (-87.48) and Calumet (41.64) to Wilmette/Linden (42.09)
export const MAP_VIEWBOX = {
  width: 900,
  height: 1120,
  minLon: -87.95,
  maxLon: -87.49,
  minLat: 41.64,
  maxLat: 42.09,
};

export function projectLatLon(lat: number, lon: number): [number, number] {
  const x =
    ((lon - MAP_VIEWBOX.minLon) / (MAP_VIEWBOX.maxLon - MAP_VIEWBOX.minLon)) *
    MAP_VIEWBOX.width;
  const y =
    ((MAP_VIEWBOX.maxLat - lat) / (MAP_VIEWBOX.maxLat - MAP_VIEWBOX.minLat)) *
    MAP_VIEWBOX.height;
  return [Math.round(x * 100) / 100, Math.round(y * 100) / 100];
}

export interface CameraPreset {
  id: string;
  label: string;
  centerLon: number;
  centerLat: number;
  zoom: number;
}

export const CAMERA_PRESETS: CameraPreset[] = [
  { id: "city", label: "Chicago", centerLon: -87.685, centerLat: 41.885, zoom: 1.15 },
  { id: "loop", label: "The Loop", centerLon: -87.6305, centerLat: 41.8825, zoom: 7.2 },
  { id: "north", label: "North Side", centerLon: -87.668, centerLat: 41.948, zoom: 2.7 },
  { id: "ohare", label: "O'Hare", centerLon: -87.805, centerLat: 41.955, zoom: 2.3 },
  { id: "south", label: "South Side", centerLon: -87.645, centerLat: 41.785, zoom: 2.2 },
];

export const CURATED_NEIGHBORHOOD_LABELS = [
  { name: "THE LOOP", lat: 41.8818, lon: -87.6288, major: true },
  { name: "RIVER NORTH", lat: 41.8935, lon: -87.6345, major: false },
  { name: "WEST LOOP", lat: 41.8835, lon: -87.6525, major: false },
  { name: "LINCOLN PARK", lat: 41.9225, lon: -87.6485, major: true },
  { name: "LAKEVIEW", lat: 41.9435, lon: -87.6555, major: false },
  { name: "WICKER PARK", lat: 41.9088, lon: -87.6795, major: false },
  { name: "LOGAN SQUARE", lat: 41.9275, lon: -87.7065, major: true },
  { name: "UPTOWN", lat: 41.9665, lon: -87.6555, major: false },
  { name: "ROGERS PARK", lat: 42.0095, lon: -87.6715, major: false },
  { name: "PILSEN", lat: 41.8565, lon: -87.6615, major: false },
  { name: "CHINATOWN", lat: 41.8525, lon: -87.6325, major: false },
  { name: "HYDE PARK", lat: 41.7945, lon: -87.5945, major: true },
  { name: "SOUTH LOOP", lat: 41.8625, lon: -87.6245, major: false },
  { name: "O'HARE", lat: 41.9785, lon: -87.9045, major: true },
  { name: "MIDWAY", lat: 41.7865, lon: -87.7525, major: true },
  { name: "EVANSTON", lat: 42.046, lon: -87.685, major: false },
  { name: "OAK PARK", lat: 41.888, lon: -87.795, major: false },
];
