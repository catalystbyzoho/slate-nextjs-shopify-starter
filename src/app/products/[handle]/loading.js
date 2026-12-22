import { Skeleton } from "@/components/ui/skeleton";

export default function ProductDetailLoading() {
  return (
    <div className="storefront-container py-8 lg:py-12">
      <Skeleton className="mb-8 h-4 w-64" />
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-14">
        <div className="space-y-4 lg:col-span-7">
          <Skeleton className="aspect-[4/5] w-full" />
          <div className="flex gap-3">
            {Array.from({ length: 4 }).map((_, idx) => (
              <Skeleton key={idx} className="size-16 sm:size-20" />
            ))}
          </div>
        </div>
        <div className="space-y-6 lg:col-span-5">
          <Skeleton className="h-8 w-3/4" />
          <Skeleton className="h-6 w-28" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-32 w-full" />
        </div>
      </div>
    </div>
  );
}
