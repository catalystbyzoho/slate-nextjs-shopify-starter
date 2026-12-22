"use client";

import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";

export function StorefrontPagination({ previousHref, nextHref }) {
  if (!previousHref && !nextHref) return null;

  return (
    <Pagination className="mt-12 border-t pt-6">
      <PaginationContent className="w-full justify-between">
        <PaginationItem>
          {previousHref ? (
            <PaginationPrevious
              href={previousHref}
              prefetch={false}
              text="Previous Page"
              className="border border-border"
            />
          ) : (
            <span />
          )}
        </PaginationItem>
        <PaginationItem>
          {nextHref ? (
            <PaginationNext
              href={nextHref}
              prefetch={false}
              text="Next Page"
              className="border border-border"
            />
          ) : null}
        </PaginationItem>
      </PaginationContent>
    </Pagination>
  );
}
