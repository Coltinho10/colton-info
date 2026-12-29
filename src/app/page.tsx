import Link from "next/link";
import { ArrowRight, ArrowUpRight, Server, TrainFront, BookOpen, User } from "lucide-react";
import { formatPostDate, getAllPosts } from "@/lib/blog";
import { MAC_MINI_CLUSTER, PROFILE } from "@/data/profile";
import { CTA_LINES, CTA_ROUTE_IDS } from "@/lib/cta-constants";
import { ChicagoMiniMap } from "@/components/ChicagoMiniMap";

export default function HomePage() {
  const recentPosts = getAllPosts().slice(0, 3);

  return (
    <div className="relative flex-1 overflow-x-clip">
      {/* Subtle hero grid & glow */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[440px] bg-grid-subtle [mask-image:linear-gradient(to_bottom,black,transparent)]" />
      <div className="pointer-events-none absolute left-1/2 top-0 h-[360px] w-[720px] -translate-x-1/2 rounded-full bg-sky-500/[0.07] blur-[120px]" />

      <div className="relative mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
        {/* Editorial Hero */}
        <section className="max-w-3xl space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 font-mono text-xs text-zinc-300">
            <span className="h-2 w-2 rounded-full bg-sky-400 shadow-[0_0_8px_rgba(56,189,248,0.85)]" />
            <span>colton.info</span>
            <span className="text-zinc-600">·</span>
            <span className="text-zinc-400">Chicago, IL</span>
          </div>

          <h1 className="text-4xl font-semibold tracking-tight text-white sm:text-6xl sm:leading-[1.08]">
            Systems, homelab hardware, and Chicago&apos;s{" "}
            <span className="bg-gradient-to-r from-sky-300 via-white to-zinc-400 bg-clip-text text-transparent">
              &apos;L&apos; in real time.
            </span>
          </h1>

          <p className="max-w-2xl text-base leading-relaxed text-zinc-400 sm:text-lg">
            {PROFILE.bioShort}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              href="/cta"
              className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-medium text-zinc-950 shadow-[0_0_30px_rgba(255,255,255,0.12)] transition-all hover:bg-zinc-200"
            >
              <TrainFront className="h-4 w-4" />
              Launch CTA Live Map
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/blog"
              className="inline-flex items-center gap-2 rounded-xl border border-white/12 bg-white/[0.03] px-5 py-3 text-sm font-medium text-zinc-100 transition-colors hover:border-white/25 hover:bg-white/[0.06]"
            >
              Read the Blog
            </Link>
            <Link
              href="/about"
              className="inline-flex items-center gap-1.5 px-3 py-3 text-sm text-zinc-400 transition-colors hover:text-white"
            >
              About &amp; 4 Mac minis
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </section>

        {/* Sleek Bento Grid */}
        <section className="mt-14 grid gap-5 lg:grid-cols-12">
          {/* Featured Card: Stylized Chicago & CTA Map */}
          <div className="group flex flex-col justify-between rounded-2xl border border-white/[0.09] bg-[#0b0f17] p-6 transition-colors hover:border-white/[0.18] lg:col-span-7">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-sky-400">
                  <TrainFront className="h-3.5 w-3.5" />
                  <span>Interactive Web App</span>
                </div>
                <h2 className="text-xl font-semibold tracking-tight text-white">
                  Chicago &amp; CTA &apos;L&apos; Live Map
                </h2>
                <p className="max-w-md text-sm text-zinc-400">
                  Stylized vector map of Chicago&apos;s 77 neighborhoods, the Chicago River,
                  all 8 &apos;L&apos; lines, 144 clickable station arrival boards, and live CTA API feeds.
                </p>
              </div>
              <Link
                href="/cta"
                className="inline-flex w-fit shrink-0 items-center gap-1.5 rounded-lg border border-sky-400/30 bg-sky-400/10 px-3 py-1.5 font-mono text-xs text-sky-200 transition-colors hover:bg-sky-400/20"
              >
                Open full map
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {/* Mini interactive-style vector preview */}
            <Link href="/cta" className="mt-5 block h-72 w-full sm:h-80">
              <ChicagoMiniMap />
            </Link>

            {/* All 8 CTA lines pill bar */}
            <div className="mt-4 flex flex-wrap items-center gap-1.5">
              {CTA_ROUTE_IDS.map((id) => (
                <span
                  key={id}
                  className="inline-flex items-center gap-1.5 rounded-md border border-white/[0.07] bg-white/[0.03] px-2 py-1 font-mono text-[10px] text-zinc-300"
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: CTA_LINES[id].color }}
                  />
                  {CTA_LINES[id].shortName}
                </span>
              ))}
            </div>
          </div>

          {/* Right Column: Latest Writing + Homelab Rack */}
          <div className="flex flex-col gap-5 lg:col-span-5">
            {/* Latest Blog Posts */}
            <div className="flex-1 rounded-2xl border border-white/[0.09] bg-[#0b0f17] p-6">
              <div className="mb-4 flex items-center justify-between">
                <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-zinc-400">
                  <BookOpen className="h-3.5 w-3.5 text-sky-400" />
                  <span>Latest Writing</span>
                </div>
                <Link
                  href="/blog"
                  className="font-mono text-xs text-zinc-400 transition-colors hover:text-white"
                >
                  All posts →
                </Link>
              </div>

              <div className="divide-y divide-white/[0.06]">
                {recentPosts.map((post) => (
                  <Link
                    key={post.slug}
                    href={`/blog/${post.slug}`}
                    className="group block py-3.5 first:pt-0 last:pb-0"
                  >
                    <div className="flex items-center justify-between gap-2 font-mono text-[11px] text-zinc-500">
                      <time dateTime={post.date}>{formatPostDate(post.date)}</time>
                      <span>{post.readingTime}</span>
                    </div>
                    <h3 className="mt-1 text-sm font-medium text-zinc-100 transition-colors group-hover:text-sky-300">
                      {post.title}
                    </h3>
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-zinc-400">
                      {post.summary}
                    </p>
                  </Link>
                ))}
              </div>
            </div>

            {/* 4 Mac Minis Cluster Preview */}
            <div className="rounded-2xl border border-white/[0.09] bg-[#0b0f17] p-6">
              <div className="mb-4 flex items-center justify-between">
                <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-zinc-400">
                  <Server className="h-3.5 w-3.5 text-sky-400" />
                  <span>4 × Mac Mini Target</span>
                </div>
                <Link
                  href="/about"
                  className="font-mono text-xs text-zinc-400 transition-colors hover:text-white"
                >
                  Architecture →
                </Link>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {MAC_MINI_CLUSTER.map((node) => (
                  <div
                    key={node.id}
                    className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-semibold text-white">
                        {node.id}
                      </span>
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          node.status === "primary"
                            ? "bg-emerald-400"
                            : node.status === "standby"
                              ? "bg-sky-400"
                              : "bg-amber-400"
                        }`}
                      />
                    </div>
                    <p className="mt-1 truncate text-[11px] text-zinc-400">
                      {node.role}
                    </p>
                  </div>
                ))}
              </div>

              <Link
                href="/about"
                className="mt-4 flex items-center justify-between rounded-lg border border-white/[0.07] bg-white/[0.02] px-3 py-2 text-xs text-zinc-300 transition-colors hover:border-white/[0.15] hover:text-white"
              >
                <span className="inline-flex items-center gap-2">
                  <User className="h-3.5 w-3.5 text-zinc-400" />
                  More about Colton &amp; this site
                </span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
