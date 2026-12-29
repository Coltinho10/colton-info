---
title: "Mapping the CTA 'L' in Real Time"
date: "2026-12-22"
summary: "How I built the stylized vector map of Chicago, simplified official City of Chicago GIS geometry, and wired up the CTA Train Tracker & Alerts APIs."
tags: ["chicago", "transit", "engineering"]
featured: true
---

Chicago has one of the most iconic transit geometries in the world: Lake Michigan pinning the city's eastern edge, the three branches of the Chicago River meeting at Wolf Point, and eight color-coded 'L' lines converging onto an elevated rectangle in The Loop.

Instead of dropping a generic third-party slippy map onto `/cta`, I wanted a **stylized vector map** that feels like a cross between an architectural blueprint and a modern transit control board.

## Real GIS Data, Tiny Footprint

Everything on the map starts from public City of Chicago Data Portal datasets:

1. **77 Community Areas** (`igwz-8jzy`) for the city coastline and subtle neighborhood polygons.
2. **Chicago Hydro / Waterways** (`knfe-65pw`) for the North, South, and Main branches of the Chicago River.
3. **153 CTA Rail Line Segments** (`xbyr-jnvx`), preserving whether each segment is elevated or subway.
4. **144 Unique CTA 'L' Stations** (`8pix-ypme`) with official 5-digit `MAP_ID` codes, ADA accessibility flags, and multi-line transfer tags.

Running Douglas-Peucker simplification over the raw polygons shrank nearly 5 MB of GIS files down to **137 KB of crisp vector JSON** — fast enough to render instantly with zero external tile requests.

## Quirks of the CTA Train Tracker API

The CTA's live APIs are wonderfully straightforward once you learn two small quirks:

- **The 4-route cap on `ttpositions.aspx`**: Chicago has 8 'L' lines (`Red`, `Blue`, `Brn`, `G`, `Org`, `P`, `Pink`, `Y`), yet the Locations endpoint rejects requests with more than 4 routes (`errCd: 107`). The fix is simple — fire two parallel requests of 4 routes each on the server and merge them.
- **No key needed for Customer Alerts**: While `ttpositions.aspx` and `ttarrivals.aspx` require a free `CTA_TRAIN_API_KEY`, the CTA Route Status (`routes.aspx`) and Detailed Alerts (`alerts.aspx`) endpoints are completely open.

```ts
// Parallel batching around CTA's 4-route limit per request
const batches = ["Red,Blue,Brn,G", "Org,P,Pink,Y"];
const responses = await Promise.all(
  batches.map((rt) =>
    fetch(`https://lapi.transitchicago.com/api/1.0/ttpositions.aspx?key=${key}&rt=${rt}&outputType=JSON`)
  )
);
```

When `CTA_TRAIN_API_KEY` isn't configured yet, the map seamlessly blends **live CTA service alerts** with a real-time train simulator that runs trains along the actual track geometry so you can still explore every station and line.

Go take [the CTA Map](/cta) for a spin — try zooming straight into **The Loop** or clicking **Clark/Lake** to pull up its platform arrival board.
