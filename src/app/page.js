import { StorefrontLink as Link } from "@/components/layout/StorefrontLink";
import { ArrowRight, Package } from "lucide-react";
import { getProducts, getShopInfo } from "@/lib/shopify";
import { buttonVariants } from "@/components/ui/button-variants";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { ProductCard } from "@/components/product/ProductCard";

export const metadata = { alternates: { canonical: "/" } };

export default async function HomePage() {
  const [shopResult, productsResult] = await Promise.allSettled([
    getShopInfo(),
    getProducts({ first: 12, sortKey: "CREATED_AT", reverse: true }),
  ]);

  const shop =
    shopResult.status === "fulfilled"
      ? shopResult.value
      : { name: "Catalyst Store", description: "" };
  const products =
    productsResult.status === "fulfilled" ? productsResult.value.products : [];
  const pageInfo =
    productsResult.status === "fulfilled"
      ? productsResult.value.pageInfo
      : { hasNextPage: false, endCursor: null };

  return (
    <div className="flex flex-col">
      {/* Store Hero */}
      <section className="storefront-surface-hero storefront-section border-b border-border">
        <div className="storefront-container">
          <div className="max-w-3xl space-y-5">
            <h1 className="storefront-heading text-4xl font-semibold sm:text-5xl">
              {shop.name}
            </h1>
            <p className="max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              {shop.description ||
                `Browse products published directly from ${shop.name} with live Shopify availability, pricing, and checkout.`}
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/products"
                className={buttonVariants({
                  size: "lg",
                  className: "gap-2 px-6",
                })}
              >
                Browse All Products
                <ArrowRight className="size-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Live Store Products */}
      <section className="storefront-container storefront-section">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="space-y-1">
            <h2 className="storefront-heading text-2xl font-semibold sm:text-3xl">
              Latest Products
            </h2>
            <p className="text-sm text-muted-foreground">
              Showing published products from {shop.name}.
            </p>
          </div>
          <Link
            href={
              pageInfo.hasNextPage && pageInfo.endCursor
                ? `/products?after=${encodeURIComponent(pageInfo.endCursor)}`
                : "/products"
            }
            className={buttonVariants({
              variant: "outline",
              size: "sm",
              className: "gap-1.5 self-start sm:self-auto",
            })}
          >
            {pageInfo.hasNextPage ? "View More Products" : "All Products"}
            <ArrowRight className="size-4" />
          </Link>
        </div>

        {products.length > 0 ? (
          <div className="grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-3 lg:grid-cols-4">
            {products.map((product, idx) => (
              <ProductCard
                key={product.id}
                product={product}
                priority={idx < 4}
              />
            ))}
          </div>
        ) : (
          <Empty className="border py-16">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <Package />
              </EmptyMedia>
              <EmptyTitle>No published products yet</EmptyTitle>
              <EmptyDescription>
                Publish products to your Storefront sales channel in Shopify
                admin to display them here.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        )}
      </section>
    </div>
  );
}
