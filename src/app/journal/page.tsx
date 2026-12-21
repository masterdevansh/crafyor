import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";
import { getJournalPosts } from "@/lib/catalog-server";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Journal",
  description: "Essays on workspace architecture, surface craft, and Rajkot studio manufacturing.",
  alternates: { canonical: "/journal" },
};

export default async function JournalPage() {
  const articles = await getJournalPosts(false);

  return (
    <div className="bg-[#F8F6F2] min-h-screen py-16 md:py-24">
      <div className="crafyor-container">
        <div className="pb-14 border-b border-[#181818]/12 max-w-3xl">
          <p className="font-spec text-[11px] uppercase tracking-[0.2em] text-[#DF500D]">
            CRAFYOR JOURNAL
          </p>
          <h1 className="mt-3 font-editorial text-5xl sm:text-6xl lg:text-7xl leading-[0.95] text-[#181818]">
            Essays on workspace architecture & craft.
          </h1>
        </div>

        <div className="mt-14 grid grid-cols-1 md:grid-cols-2 gap-10 max-w-5xl">
          {articles.map((article) => (
            <article key={article.slug} className="group flex flex-col">
              <Link
                href={`/journal/${article.slug}`}
                className="aspect-[4/3] w-full overflow-hidden bg-[#EFECE6]"
              >
                <img
                  src={article.image}
                  alt={article.title}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                />
              </Link>
              <div className="mt-5 flex items-center justify-between font-spec text-[10px] uppercase tracking-[0.16em] text-[#696969]">
                <span className="text-[#DF500D]">{article.category}</span>
                <span>
                  {article.publishedDate} · {article.readTime}
                </span>
              </div>
              <Link
                href={`/journal/${article.slug}`}
                className="mt-2 font-editorial text-3xl text-[#181818] group-hover:text-[#DF500D] transition-colors"
              >
                {article.title}
              </Link>
              <p className="mt-2.5 text-sm text-[#696969] leading-relaxed flex-1">
                {article.excerpt}
              </p>
              <Link
                href={`/journal/${article.slug}`}
                className="mt-5 inline-flex items-center gap-2 text-xs uppercase tracking-[0.15em] text-[#181818] hover:text-[#DF500D]"
              >
                <span>Read Essay</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}
