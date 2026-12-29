import type { Metadata } from "next";
import Link from "next/link";
import os from "os";
import { Cpu, MapPin, Server, Terminal, TrainFront, ArrowUpRight } from "lucide-react";
import { MAC_MINI_CLUSTER, PROFILE } from "@/data/profile";

export const metadata: Metadata = {
  title: "About",
  description:
    "About Colton, colton.info, and the 4-node Mac mini homelab cluster planned to host it.",
};

export const dynamic = "force-dynamic";

export default function AboutPage() {
  const runtimeInfo = {
    node: process.version,
    platform: `${process.platform}/${process.arch}`,
    hostname: os.hostname(),
    uptimeMin: Math.max(1, Math.floor(process.uptime() / 60)),
  };

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-14 sm:px-6 sm:py-20">
      {/* Header */}
      <section className="grid gap-10 lg:grid-cols-[1.35fr_0.9fr] lg:items-start">
        <div className="space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 font-mono text-xs text-zinc-300">
            <MapPin className="h-3.5 w-3.5 text-sky-400" />
            <span>{PROFILE.location}</span>
            <span className="text-zinc-600">·</span>
            <span className="text-zinc-400">{PROFILE.coordinates}</span>
          </div>

          <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-5xl">
            Hey, I&apos;m {PROFILE.name}.
          </h1>

          <div className="space-y-4 text-base leading-relaxed text-zinc-300">
            {PROFILE.bioLong.map((paragraph, i) => (
              <p key={i}>{paragraph}</p>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              href="/cta"
              className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2.5 text-sm font-medium text-zinc-950 transition-colors hover:bg-zinc-200"
            >
              <TrainFront className="h-4 w-4" />
              Open CTA Live Map
            </Link>
            <Link
              href="/blog"
              className="inline-flex items-center gap-2 rounded-lg border border-white/12 bg-white/[0.03] px-4 py-2.5 text-sm font-medium text-zinc-200 transition-colors hover:border-white/25 hover:bg-white/[0.06]"
            >
              Read the Blog
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>
        </div>

        {/* Sleek Runtime / Colophon Card */}
        <aside className="rounded-2xl border border-white/[0.09] bg-[#0c0f16] p-6">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-zinc-400">
              <Terminal className="h-3.5 w-3.5 text-sky-400" />
              <span>Instance Telemetry</span>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] text-emerald-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
              ONLINE
            </span>
          </div>

          <dl className="divide-y divide-white/[0.06] font-mono text-xs">
            <div className="flex items-center justify-between py-2.5">
              <dt className="text-zinc-500">Domain</dt>
              <dd className="text-zinc-100">{PROFILE.domain}</dd>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <dt className="text-zinc-500">Runtime</dt>
              <dd className="text-zinc-100">Node {runtimeInfo.node}</dd>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <dt className="text-zinc-500">Arch</dt>
              <dd className="text-zinc-100">{runtimeInfo.platform}</dd>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <dt className="text-zinc-500">Process Uptime</dt>
              <dd className="text-zinc-100">{runtimeInfo.uptimeMin}m</dd>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <dt className="text-zinc-500">Target Host</dt>
              <dd className="text-sky-300">4 × Mac mini</dd>
            </div>
          </dl>

          <p className="mt-4 rounded-lg border border-white/[0.06] bg-white/[0.02] p-3 text-xs leading-relaxed text-zinc-400">
            Edit <code className="font-mono text-zinc-200">src/data/profile.ts</code> to
            customize bio details, social links, and node specs anytime.
          </p>
        </aside>
      </section>

      {/* Interests Grid */}
      <section className="mt-16">
        <div className="mb-6 flex items-baseline justify-between">
          <h2 className="text-xl font-semibold tracking-tight text-white">
            Things I enjoy building
          </h2>
          <span className="font-mono text-xs text-zinc-500">01 / FOCUS</span>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {PROFILE.interests.map((item) => (
            <div
              key={item.title}
              className="rounded-2xl border border-white/[0.08] bg-[#0c0f16]/80 p-6 transition-colors hover:border-white/[0.15]"
            >
              <h3 className="text-base font-medium text-white">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-zinc-400">{item.detail}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 4 Mac Mini Cluster Architecture */}
      <section className="mt-16">
        <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-sky-400">
              02 / Homelab Blueprint
            </p>
            <h2 className="mt-1 text-2xl font-semibold tracking-tight text-white">
              The 4 Mac Mini Cluster
            </h2>
          </div>
          <p className="max-w-md text-sm text-zinc-400">
            Target self-hosting layout for <span className="font-mono text-zinc-200">colton.info</span>{" "}
            — ARM64 Docker standalone builds behind Caddy and Cloudflare Tunnel.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {MAC_MINI_CLUSTER.map((node) => {
            const statusStyle =
              node.status === "primary"
                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                : node.status === "standby"
                  ? "border-sky-500/30 bg-sky-500/10 text-sky-300"
                  : "border-amber-500/30 bg-amber-500/10 text-amber-300";

            return (
              <div
                key={node.id}
                className="group relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0c0f16] p-6 transition-all hover:border-white/[0.18]"
              >
                {/* Aluminum Mac mini edge accent */}
                <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-zinc-400/35 to-transparent" />

                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-gradient-to-b from-zinc-800/80 to-zinc-900 text-zinc-200">
                      <Server className="h-4 w-4" />
                    </div>
                    <div>
                      <h3 className="font-mono text-sm font-semibold text-white">
                        {node.id}
                      </h3>
                      <p className="text-xs text-zinc-400">{node.role}</p>
                    </div>
                  </div>

                  <span
                    className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider ${statusStyle}`}
                  >
                    {node.status}
                  </span>
                </div>

                <div className="mt-4 flex items-center gap-3 font-mono text-[11px] text-zinc-500">
                  <span className="inline-flex items-center gap-1">
                    <Cpu className="h-3 w-3" />
                    {node.chip}
                  </span>
                  <span>·</span>
                  <span>{node.ipHint}</span>
                </div>

                <div className="mt-4 flex flex-wrap gap-1.5">
                  {node.workloads.map((w) => (
                    <span
                      key={w}
                      className="rounded-md border border-white/[0.07] bg-white/[0.03] px-2.5 py-1 text-xs text-zinc-300"
                    >
                      {w}
                    </span>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
