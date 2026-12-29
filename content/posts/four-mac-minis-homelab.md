---
title: "Designing a 4-Node Mac Mini Cluster for colton.info"
date: "2026-12-28"
summary: "Planning a quiet, low-wattage Apple Silicon homelab to host colton.info, real-time CTA feeds, and weekend experiments without cloud bills."
tags: ["homelab", "mac-mini", "infrastructure"]
featured: true
---

Most personal websites live on a static bucket somewhere and call it a day. That's sensible — and also way less fun than running your own tiny datacenter on four Mac minis sitting quietly on a desk.

I picked up `colton.info` because I wanted a personal home on the internet where I own both the code and the metal running it. Here is the architecture I'm wiring up for the four-node cluster.

## Why four Mac minis?

Apple Silicon Mac minis are kind of an absurd homelab cheat code:

- **Silent at idle**: under 10 watts per node when serving light traffic.
- **Native ARM64 containers**: Node.js, Caddy, Redis, and Postgres all ship first-class `linux/arm64` images.
- **True high availability**: with four nodes, I can reboot or upgrade a machine without dropping `colton.info` or the CTA tracker.

## Planned Node Layout

| Node | Role | Core Services |
| --- | --- | --- |
| `mini-01` | Edge Ingress & Control | Caddy TLS, Cloudflare Tunnel, k3s control plane |
| `mini-02` | Web Runtime A | `colton.info` Next.js standalone container |
| `mini-03` | Web Runtime B & Cache | `colton.info` failover replica, Redis feed cache |
| `mini-04` | Telemetry & Workers | Prometheus, Grafana, CTA background poller |

## Keeping Deploys Boring

Every service builds into a slim multi-stage `linux/arm64` Docker image. Next.js runs in `output: "standalone"` mode, which shrinks the runtime layer down to a tiny Node binary and the compiled server bundle:

```bash
docker buildx build --platform linux/arm64 -t colton-info:latest .
docker compose up -d --remove-orphans
```

Caddy sits in front, checks `/api/health` on both `mini-02` and `mini-03`, and handles rolling zero-downtime swaps.

> The goal isn't enterprise complexity — it's a clean, observable little cluster I can understand from top to bottom.

Once the rack shelf is wired up and pinned to Cloudflare Tunnel, I'll publish the real wattage numbers and latency benchmarks here.
