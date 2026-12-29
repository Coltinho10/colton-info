export interface ClusterNode {
  id: string;
  hostname: string;
  role: string;
  chip: string;
  workloads: string[];
  status: "planned" | "primary" | "standby";
  ipHint: string;
}

export const PROFILE = {
  name: "Colton",
  domain: "colton.info",
  tagline: "Software, homelab hardware, and Chicago transit maps.",
  location: "Chicago, IL",
  coordinates: "41.8781° N, 87.6298° W",
  bioShort:
    "Building sleek software, tinkering with self-hosted infrastructure on four Mac minis, and obsessing over Chicago's 'L' transit system.",
  bioLong: [
    "Welcome to colton.info — a small, fast corner of the internet built for fun. I use this site to write about systems engineering, transit data visualization, and the ongoing adventure of self-hosting personal infrastructure.",
    "Next up on the hardware shelf: wiring up a four-node Mac mini cluster to run this site, local telemetry, and real-time transit feeds directly from home — quiet, low-wattage Apple Silicon boxes replacing cloud sprawl.",
    "If you're here for the interactive Chicago map, jump straight into the CTA 'L' tracker. It plots all 144 stations, 153 official rail track segments, Lake Michigan and the Chicago River, plus live rail alerts and real-time train positions.",
  ],
  interests: [
    {
      title: "Self-Hosted Homelabs",
      detail: "Four Mac minis, ARM64 containers, Caddy reverse proxies, Cloudflare Tunnels, and zero-drama deploys.",
    },
    {
      title: "Urban Transit & Cartography",
      detail: "Vector maps of Chicago, real-time GTFS / CTA APIs, and modernist transit signage.",
    },
    {
      title: "Clean Web Engineering",
      detail: "TypeScript, Next.js standalone builds, crisp typography, and sub-second page loads.",
    },
    {
      title: "Observability & Telemetry",
      detail: "Live cluster metrics, arrival boards, and tiny dashboards that feel like cockpit instruments.",
    },
  ],
  links: [
    { label: "colton.info", href: "https://colton.info" },
    { label: "GitHub", href: "https://github.com" },
    { label: "RSS Feed", href: "/rss.xml" },
  ],
};

export const MAC_MINI_CLUSTER: ClusterNode[] = [
  {
    id: "mini-01",
    hostname: "mini-01.colton.info",
    role: "Edge Ingress & Control Plane",
    chip: "Apple Silicon",
    workloads: ["Caddy TLS / Reverse Proxy", "Cloudflare Tunnel", "k3s Control"],
    status: "primary",
    ipHint: "10.0.4.11",
  },
  {
    id: "mini-02",
    hostname: "mini-02.colton.info",
    role: "Web & Next.js Runtime",
    chip: "Apple Silicon",
    workloads: ["colton.info (Replica A)", "CTA API Proxy", "Static Assets"],
    status: "primary",
    ipHint: "10.0.4.12",
  },
  {
    id: "mini-03",
    hostname: "mini-03.colton.info",
    role: "Failover Web & Data",
    chip: "Apple Silicon",
    workloads: ["colton.info (Replica B)", "Redis Feed Cache", "Postgres"],
    status: "standby",
    ipHint: "10.0.4.13",
  },
  {
    id: "mini-04",
    hostname: "mini-04.colton.info",
    role: "Telemetry & Experiments",
    chip: "Apple Silicon",
    workloads: ["Prometheus / Grafana", "CTA Poller Worker", "Sandbox Builds"],
    status: "planned",
    ipHint: "10.0.4.14",
  },
];
