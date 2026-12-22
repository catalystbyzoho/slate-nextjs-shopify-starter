"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { ShoppingBag, ZoomIn } from "lucide-react";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

const SWIPE_THRESHOLD_PX = 40;

export function ProductGallery({
  images = [],
  title = "Product",
  activeImageUrl,
  onSelectImage,
}) {
  const [zoomOpen, setZoomOpen] = useState(false);
  const touchStartX = useRef(null);

  if (!images.length) {
    return (
      <Card className="flex aspect-[4/5] w-full items-center justify-center gap-0 bg-(--storefront-surface-media) py-0 text-muted-foreground shadow-none">
        <ShoppingBag className="size-12 opacity-40" />
      </Card>
    );
  }

  const currentIndex = Math.max(
    0,
    images.findIndex((img) => img.url === activeImageUrl)
  );
  const currentImage = images[currentIndex] || images[0];

  function selectByOffset(delta) {
    if (images.length <= 1) return;
    const nextIndex = (currentIndex + delta + images.length) % images.length;
    onSelectImage?.(images[nextIndex].url);
  }

  function handleTouchStart(event) {
    touchStartX.current = event.touches?.[0]?.clientX ?? null;
  }

  function handleTouchEnd(event) {
    if (touchStartX.current === null || images.length <= 1) return;
    const endX = event.changedTouches?.[0]?.clientX;
    if (typeof endX === "number") {
      const diff = touchStartX.current - endX;
      if (Math.abs(diff) >= SWIPE_THRESHOLD_PX) {
        selectByOffset(diff > 0 ? 1 : -1);
      }
    }
    touchStartX.current = null;
  }

  return (
    <div className="space-y-4">
      <Card
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className="group relative aspect-[4/5] w-full gap-0 overflow-hidden bg-(--storefront-surface-media) py-0 shadow-(--storefront-shadow-card)"
      >
        <button
          type="button"
          onClick={() => setZoomOpen(true)}
          aria-label={`Zoom image of ${title}`}
          className="relative block size-full cursor-zoom-in text-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Image
            src={currentImage.url}
            alt={currentImage.altText || title}
            fill
            priority
            sizes="(min-width: 1024px) 50vw, 100vw"
            className="object-cover"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute end-3 bottom-3 flex items-center gap-1.5 rounded-(--storefront-radius-control) bg-background/85 px-2.5 py-1.5 text-xs font-medium text-foreground opacity-85 shadow-xs backdrop-blur-xs transition-opacity group-hover:opacity-100"
          >
            <ZoomIn className="size-3.5" />
            <span className="hidden sm:inline">Zoom</span>
          </span>
        </button>
      </Card>

      {images.length > 1 && (
        <div
          role="region"
          aria-label="Product image thumbnails"
          className="flex snap-x gap-3 overflow-x-auto pb-1"
        >
          {images.map((image, idx) => {
            const isSelected = image.url === currentImage.url;
            return (
              <button
                key={`${image.url}-${idx}`}
                type="button"
                onClick={() => onSelectImage?.(image.url)}
                aria-label={`View image ${idx + 1} of ${title}`}
                aria-current={isSelected ? "true" : undefined}
                className={cn(
                  "relative size-16 shrink-0 snap-start overflow-hidden rounded-(--storefront-radius-control) border border-border bg-(--storefront-surface-media) transition-all sm:size-20",
                  isSelected
                    ? "ring-2 ring-primary ring-offset-2 ring-offset-background"
                    : "opacity-70 hover:opacity-100"
                )}
              >
                <Image
                  src={image.url}
                  alt={image.altText || `${title} thumbnail ${idx + 1}`}
                  fill
                  sizes="80px"
                  className="object-cover"
                />
              </button>
            );
          })}
        </div>
      )}

      <Dialog open={zoomOpen} onOpenChange={setZoomOpen}>
        <DialogContent className="max-w-3xl overflow-hidden p-2 sm:max-w-3xl">
          <DialogTitle className="sr-only">{title}</DialogTitle>
          <div className="relative aspect-[4/5] max-h-[82vh] w-full overflow-hidden rounded-lg bg-(--storefront-surface-media)">
            <Image
              src={currentImage.url}
              alt={currentImage.altText || title}
              fill
              sizes="(min-width: 1024px) 768px, 95vw"
              className="object-contain"
            />
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
