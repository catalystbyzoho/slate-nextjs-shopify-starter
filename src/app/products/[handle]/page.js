import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getProductByHandle } from "@/lib/shopify";
import { stripHtml } from "@/lib/format";
import { StorefrontBreadcrumb } from "@/components/layout/StorefrontBreadcrumb";
import { ProductDetailsClient } from "@/components/product/ProductDetailsClient";
import { RelatedProducts } from "@/components/product/RelatedProducts";
import { Skeleton } from "@/components/ui/skeleton";

function RelatedProductsSkeleton() {
  return (
    <section
      aria-label="Loading recommendations"
      className="mt-16 border-t border-border pt-14 lg:mt-24"
    >
      <div className="mb-8 space-y-2">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-7 w-48" />
      </div>
      <div className="grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-4">
        {Array.from({ length: 4 }).map((_, idx) => (
          <div key={idx} className="space-y-3">
            <Skeleton className="aspect-[4/5] w-full" />
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-4 w-1/3" />
          </div>
        ))}
      </div>
    </section>
  );
}

export async function generateMetadata({ params }) {
  const { handle } = await params;
  const product = await getProductByHandle(handle);

  if (!product) {
    return { title: "Product Not Found" };
  }

  const title = product.seo?.title || product.title;
  const description =
    product.seo?.description ||
    stripHtml(product.description).slice(0, 160) ||
    product.title;
  const image = product.featuredImage || product.images?.[0];

  return {
    title,
    description,
    alternates: { canonical: `/products/${encodeURIComponent(handle)}` },
    openGraph: {
      title,
      description,
      type: "website",
      ...(image?.url
        ? {
            images: [
              {
                url: image.url,
                alt: image.altText || product.title,
              },
            ],
          }
        : {}),
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      ...(image?.url ? { images: [image.url] } : {}),
    },
  };
}

export default async function ProductDetailPage({ params }) {
  const { handle } = await params;
  const product = await getProductByHandle(handle);

  if (!product) {
    notFound();
  }

  return (
    <div className="storefront-container py-8 lg:py-12">
      <StorefrontBreadcrumb
        className="mb-8"
        items={[
          { href: "/", label: "Home" },
          { href: "/products", label: "All Products" },
        ]}
        current={product.title}
      />

      <ProductDetailsClient key={product.id} product={product} />

      <Suspense fallback={<RelatedProductsSkeleton />}>
        <RelatedProducts productId={product.id} />
      </Suspense>
    </div>
  );
}
