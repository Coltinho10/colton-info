import Link from "next/link";
import { CTA_LINES, CTA_ROUTE_IDS } from "@/lib/cta-constants";

export function Footer() {
  return (
    <footer className="border-t border-white/[0.07] bg-[#07090d]">
      <div className="mx-auto flex max-w-6xl flex-col gap-5 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-2.5">
            <span className="font-mono text-sm font-semibold text-white">
              colton<span className="text-sky-400">.info</span>
            </span>
            <span className="text-zinc-700">·</span>
            <div className="flex items-center gap-1" aria-label="CTA L line colors">
              {CTA_ROUTE_IDS.map((id) => (
                <span
                  key={id}
                  className="h-1.5 w-3 rounded-full"
                  style={{ backgroundColor: CTA_LINES[id].color }}
                  title={CTA_LINES[id].name}
                />
              ))}
            </div>
          </div>
          <p className="font-mono text-xs text-zinc-500">
            Chicago, IL · Built for a 4-node Mac mini homelab
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-5 text-xs text-zinc-400">
          <Link href="/blog" className="transition-colors hover:text-white">
            Blog
          </Link>
          <Link href="/cta" className="transition-colors hover:text-white">
            CTA Map
          </Link>
          <Link href="/about" className="transition-colors hover:text-white">
            About
          </Link>
          <Link href="/rss.xml" className="transition-colors hover:text-white">
            RSS
          </Link>
          <Link href="/api/health" className="font-mono transition-colors hover:text-white">
            /health
          </Link>
        </div>
      </div>
    </footer>
  );
}
