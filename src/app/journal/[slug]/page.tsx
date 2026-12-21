import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getJournalPosts } from "@/lib/catalog-server";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const posts = await getJournalPosts(false);
  const article = posts.find((a) => a.slug === slug);
  if (!article) return {};
  return {
    title: article.title,
    description: article.excerpt,
    alternates: { canonical: `/journal/${article.slug}` },
    openGraph: {
      title: article.title,
      description: article.excerpt,
      images: [{ url: article.image }],
    },
  };
}

export default async function JournalArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const posts = await getJournalPosts(false);
  const article = posts.find((a) => a.slug === slug);
  if (!article) notFound();

  return (
    <article className="bg-[#F8F6F2] min-h-screen py-16 md:py-24">
      <div className="crafyor-container max-w-4xl">
        <Link
          href="/journal"
          className="inline-flex items-center gap-2 font-spec text-xs uppercase tracking-[0.15em] text-[#696969] hover:text-[#181818]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Journal
        </Link>

        <div className="mt-8 space-y-4">
          <p className="font-spec text-[11px] uppercase tracking-[0.18em] text-[#DF500D]">
            {article.category} · {article.publishedDate} · {article.readTime}
          </p>
          <h1 className="font-editorial text-5xl sm:text-6xl leading-[0.98] text-[#181818]">
            {article.title}
          </h1>
          <p className="text-lg text-[#696969] leading-relaxed">{article.excerpt}</p>
        </div>

        <div className="mt-10 aspect-[16/10] w-full overflow-hidden bg-[#EFECE6]">
          <img src={article.image} alt={article.title} className="h-full w-full object-cover" />
        </div>

        <div className="mt-12 space-y-6 text-base sm:text-lg text-[#181818]/90 leading-[1.75]">
          {article.bodyJson.map((para, idx) => (
            <p key={idx}>{para}</p>
          ))}
        </div>
      </div>
    </article>
  );
}
