import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getProductBySlug, getProducts } from "@/lib/catalog-server";
import { ProductDetailClient } from "@/components/ProductDetailClient";
import { JsonLd } from "@/components/JsonLd";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return {};

  return {
    title: product.seoTitle || `${product.name} — ${product.subtitle}`,
    description: product.seoDescription || product.shortDescription,
    alternates: { canonical: `/products/${product.slug}` },
    openGraph: {
      title: product.seoTitle || product.name,
      description: product.seoDescription || product.shortDescription,
      images: product.variants[0] ? [{ url: product.variants[0].image }] : [],
    },
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const allProducts = await getProducts(false);
  const product = allProducts.find((p) => p.slug === slug);
  if (!product) notFound();

  const related = allProducts.filter((p) => p.id !== product.id).slice(0, 2);
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://crafyor.in";

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Product",
          name: product.name,
          description: product.description,
          sku: product.variants[0]?.sku,
          image: product.variants.map((v) => `${siteUrl}${v.image}`),
          brand: { "@type": "Brand", name: "CRAFYOR" },
          offers: {
            "@type": "Offer",
            priceCurrency: "INR",
            price: product.price,
            availability: product.variants.some((v) => v.stock > 0)
              ? "https://schema.org/InStock"
              : "https://schema.org/OutOfStock",
            url: `${siteUrl}/products/${product.slug}`,
          },
        }}
      />
      <ProductDetailClient product={product} related={related} />
    </>
  );
}
