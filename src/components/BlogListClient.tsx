"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Search, Clock } from "lucide-react";
import type { BlogPostMeta } from "@/lib/blog";

interface Props {
  posts: (BlogPostMeta & { formattedDate: string })[];
}

export function BlogListClient({ posts }: Props) {
  const [selectedTag, setSelectedTag] = useState<string>("all");
  const [query, setQuery] = useState("");

  const allTags = useMemo(() => {
    const set = new Set<string>();
    posts.forEach((p) => p.tags.forEach((t) => set.add(t)));
    return ["all", ...Array.from(set).sort()];
  }, [posts]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return posts.filter((post) => {
      const tagMatch = selectedTag === "all" || post.tags.includes(selectedTag);
      const qMatch =
        !q ||
        post.title.toLowerCase().includes(q) ||
        post.summary.toLowerCase().includes(q) ||
        post.tags.some((t) => t.toLowerCase().includes(q));
      return tagMatch && qMatch;
    });
  }, [posts, selectedTag, query]);

  return (
    <div className="space-y-8">
      {/* Filter & search bar */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          {allTags.map((tag) => {
            const active = selectedTag === tag;
            return (
              <button
                key={tag}
                type="button"
                onClick={() => setSelectedTag(tag)}
                className={`rounded-full border px-3 py-1 font-mono text-xs transition-all ${
                  active
                    ? "border-sky-400/50 bg-sky-400/15 text-sky-200"
                    : "border-white/[0.08] bg-white/[0.02] text-zinc-400 hover:border-white/20 hover:text-zinc-200"
                }`}
              >
                {tag === "all" ? "all posts" : `#${tag}`}
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter articles..."
            className="w-full rounded-lg border border-white/[0.09] bg-[#0d1017] py-2 pl-9 pr-3 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-sky-400/50 focus:outline-none"
          />
        </div>
      </div>

      {/* Article list */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-white/[0.07] bg-[#0c0f15] p-12 text-center">
          <p className="text-sm text-zinc-400">No posts match that filter.</p>
          <button
            type="button"
            onClick={() => {
              setSelectedTag("all");
              setQuery("");
            }}
            className="mt-3 font-mono text-xs text-sky-400 hover:underline"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="divide-y divide-white/[0.07] rounded-2xl border border-white/[0.08] bg-[#0c0f16]/80">
          {filtered.map((post) => (
            <Link
              key={post.slug}
              href={`/blog/${post.slug}`}
              className="group block px-6 py-6 transition-colors hover:bg-white/[0.025] first:rounded-t-2xl last:rounded-b-2xl"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="max-w-2xl space-y-2">
                  <div className="flex flex-wrap items-center gap-2.5 font-mono text-xs text-zinc-500">
                    <time dateTime={post.date}>{post.formattedDate}</time>
                    <span>·</span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {post.readingTime}
                    </span>
                  </div>
                  <h2 className="text-lg font-semibold tracking-tight text-zinc-100 transition-colors group-hover:text-sky-300 sm:text-xl">
                    {post.title}
                  </h2>
                  <p className="text-sm leading-relaxed text-zinc-400">{post.summary}</p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {post.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-md border border-white/[0.06] bg-white/[0.03] px-2 py-0.5 font-mono text-[11px] text-zinc-400"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                </div>

                <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.02] text-zinc-500 transition-all group-hover:border-sky-400/40 group-hover:bg-sky-400/10 group-hover:text-sky-300">
                  <ArrowUpRight className="h-4 w-4" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
