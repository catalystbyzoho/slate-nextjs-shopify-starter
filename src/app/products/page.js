import { Suspense } from "react";
import { StorefrontLink as Link } from "@/components/layout/StorefrontLink";
import { Package } from "lucide-react";
import { getProducts } from "@/lib/shopify";
import { sanitizeSearchQuery } from "@/lib/format";
import { buttonVariants } from "@/components/ui/button-variants";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { StorefrontPagination } from "@/components/layout/StorefrontPagination";
import { ProductCard } from "@/components/product/ProductCard";
import { ProductSearchForm } from "@/components/product/ProductSearchForm";
import { ProductSortSelect } from "@/components/product/ProductSortSelect";

export const metadata = {
  title: "All Products",
  description: "Browse every published product from our Shopify store.",
  alternates: { canonical: "/products" },
};

const SORT_OPTIONS = [
  { value: "CREATED_AT", label: "Newest", sortKey: "CREATED_AT", reverse: true },
  { value: "BEST_SELLING", label: "Best Selling", sortKey: "BEST_SELLING", reverse: false },
  { value: "PRICE_ASC", label: "Price: Low to High", sortKey: "PRICE", reverse: false },
  { value: "PRICE_DESC", label: "Price: High to Low", sortKey: "PRICE", reverse: true },
  { value: "TITLE", label: "Title: A–Z", sortKey: "TITLE", reverse: false },
];

const PAGE_SIZE = 12;

export default async function ProductsPage({ searchParams }) {
  const resolvedParams = await searchParams;
  const queryText =
    typeof resolvedParams?.q === "string" ? resolvedParams.q.trim() : "";
  const after =
    typeof resolvedParams?.after === "string" ? resolvedParams.after : null;
  const before =
    typeof resolvedParams?.before === "string" ? resolvedParams.before : null;
  const sortParam =
    typeof resolvedParams?.sort === "string"
      ? resolvedParams.sort
      : "CREATED_AT";

  const activeSort =
    SORT_OPTIONS.find((opt) => opt.value === sortParam) || SORT_OPTIONS[0];

  const { products, pageInfo } = await getProducts({
    first: PAGE_SIZE,
    after: before ? null : after,
    last: before ? PAGE_SIZE : null,
    before,
    sortKey: activeSort.sortKey,
    reverse: activeSort.reverse,
    query: sanitizeSearchQuery(queryText),
  });

  function buildPageHref({ nextAfter = null, nextBefore = null } = {}) {
    const params = new URLSearchParams();
    if (queryText) params.set("q", queryText);
    if (activeSort.value !== "CREATED_AT") {
      params.set("sort", activeSort.value);
    }
    if (nextAfter) params.set("after", nextAfter);
    if (nextBefore) params.set("before", nextBefore);
    const qs = params.toString();
    return qs ? `/products?${qs}` : "/products";
  }

  return (
    <div className="storefront-container storefront-section">
      <div className="mb-8 flex flex-col gap-6 border-b border-border pb-8">
        <div className="space-y-2">
          <h1 className="storefront-heading text-3xl font-semibold sm:text-4xl">
            {queryText ? `Search: "${queryText}"` : "All Products"}
          </h1>
          <p className="max-w-2xl text-sm text-muted-foreground sm:text-base">
            Every published product available in our Shopify catalogue.
          </p>
        </div>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <ProductSearchForm
            queryText={queryText}
            activeSortValue={activeSort.value}
          />

          <div className="flex items-center gap-4">
            <span className="text-sm text-muted-foreground">
              {products.length} {products.length === 1 ? "product" : "products"}
            </span>
            <Suspense fallback={null}>
              <ProductSortSelect
                basePath="/products"
                options={SORT_OPTIONS}
                currentSort={activeSort.value}
              />
            </Suspense>
          </div>
        </div>
      </div>

      {products.length > 0 ? (
        <>
          <div className="grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-3 lg:grid-cols-4">
            {products.map((product, idx) => (
              <ProductCard
                key={product.id}
                product={product}
                priority={idx < 4}
              />
            ))}
          </div>

          <StorefrontPagination
            previousHref={
              pageInfo.hasPreviousPage && pageInfo.startCursor
                ? buildPageHref({ nextBefore: pageInfo.startCursor })
                : null
            }
            nextHref={
              pageInfo.hasNextPage && pageInfo.endCursor
                ? buildPageHref({ nextAfter: pageInfo.endCursor })
                : null
            }
          />
        </>
      ) : (
        <Empty className="border py-16">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Package />
            </EmptyMedia>
            <EmptyTitle>No matching products found</EmptyTitle>
            <EmptyDescription>
              Try adjusting your search keywords or browse all available
              products.
            </EmptyDescription>
          </EmptyHeader>
          {queryText && (
            <EmptyContent>
              <Link
                href="/products"
                className={buttonVariants({ variant: "outline" })}
              >
                Reset Filters
              </Link>
            </EmptyContent>
          )}
        </Empty>
      )}
    </div>
  );
}
