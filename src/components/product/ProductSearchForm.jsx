"use client";

import { StorefrontLink as Link } from "@/components/layout/StorefrontLink";
import { Search, X } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function ProductSearchForm({ queryText, activeSortValue }) {
  return (
    <form
      action="/products"
      method="GET"
      className="flex w-full max-w-md items-center gap-2"
    >
      {activeSortValue !== "CREATED_AT" && (
        <input type="hidden" name="sort" value={activeSortValue} />
      )}
      <div className="relative flex-1">
        <Search className="pointer-events-none absolute top-1/2 start-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          name="q"
          defaultValue={queryText}
          placeholder="Search products..."
          className="ps-9"
        />
      </div>
      <Button type="submit" variant="secondary">
        Search
      </Button>
      {queryText && (
        <Link
          href={
            activeSortValue !== "CREATED_AT"
              ? `/products?sort=${activeSortValue}`
              : "/products"
          }
          aria-label="Clear search"
          className={buttonVariants({ variant: "ghost", size: "icon" })}
        >
          <X className="size-4" />
        </Link>
      )}
    </form>
  );
}
