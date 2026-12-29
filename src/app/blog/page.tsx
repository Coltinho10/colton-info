import type { Metadata } from "next";
import Link from "next/link";
import { Rss } from "lucide-react";
import { formatPostDate, getAllPosts } from "@/lib/blog";
import { BlogListClient } from "@/components/BlogListClient";

export const metadata: Metadata = {
  title: "Blog",
  description:
    "Notes on self-hosting on four Mac minis, Chicago transit data, cartography, and software engineering.",
};

export default function BlogIndexPage() {
  const posts = getAllPosts().map((post) => ({
    ...post,
    formattedDate: formatPostDate(post.date),
  }));

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-14 sm:px-6 sm:py-20">
      <div className="mb-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-3">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-sky-400">
            Writing & Notes
          </p>
          <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">
            Blog
          </h1>
          <p className="max-w-xl text-sm leading-relaxed text-zinc-400 sm:text-base">
            Dispatches on homelab hardware, Chicago&apos;s transit network, and building
            small, fast things for the web.
          </p>
        </div>

        <Link
          href="/rss.xml"
          className="inline-flex w-fit items-center gap-2 rounded-lg border border-white/10 bg-white/[0.03] px-3.5 py-2 font-mono text-xs text-zinc-300 transition-colors hover:border-sky-400/40 hover:text-sky-300"
        >
          <Rss className="h-3.5 w-3.5" />
          RSS Feed
        </Link>
      </div>

      <BlogListClient posts={posts} />
    </div>
  );
}
