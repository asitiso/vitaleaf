import { canonicalTaxonomyValue, PRODUCT_CATEGORIES } from "../catalog/taxonomy";
import type { Product } from "./types";

export const HOME_GROUP_SIZE = 4;

const categoryOf = (product: Product) =>
  canonicalTaxonomyValue(PRODUCT_CATEGORIES, product.category).toLocaleLowerCase("ko-KR");

/** Start with other categories, then fill any remaining spaces with other products. */
export function selectDiscoveryProducts(products: Product[], firstGroup: Product[]): Product[] {
  const seenIds = new Set(firstGroup.map(product => product.id));
  const firstCategories = new Set(firstGroup.map(categoryOf));
  const candidates = products.filter(product => product.stock > 0 && !seenIds.has(product.id));
  const usedCategories = new Set<string>();
  const picks: Product[] = [];
  const take = (allow: (category: string) => boolean) => {
    for (const product of candidates) {
      if (picks.length === HOME_GROUP_SIZE) break;
      const category = categoryOf(product);
      if (seenIds.has(product.id) || !allow(category)) continue;
      seenIds.add(product.id);
      usedCategories.add(category);
      picks.push(product);
    }
  };
  take(category => !firstCategories.has(category) && !usedCategories.has(category));
  take(category => !usedCategories.has(category));
  take(() => true);
  return picks;
}
