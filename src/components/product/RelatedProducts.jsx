import { getProductRecommendations } from "@/lib/shopify";
import { ProductCard } from "@/components/product/ProductCard";

export async function RelatedProducts({ productId }) {
  const recommendations = await getProductRecommendations(productId).catch(
    () => []
  );
  const relatedProducts = recommendations
    .filter((item) => item.id !== productId)
    .slice(0, 4);

  if (!relatedProducts.length) {
    return null;
  }

  return (
    <section className="mt-16 border-t border-border pt-14 lg:mt-24">
      <div className="mb-8 space-y-1">
        <p className="storefront-kicker">Recommended</p>
        <h2 className="storefront-heading text-2xl font-semibold">
          You May Also Like
        </h2>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-4">
        {relatedProducts.map((item) => (
          <ProductCard key={item.id} product={item} />
        ))}
      </div>
    </section>
  );
}
