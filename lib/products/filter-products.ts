import type { Product, ProductFilters } from "./types";
import { getProductDisplayPrice } from "./purchase-options";
import {
  HEALTH_CONCERNS,
  PRODUCT_CATEGORIES,
  taxonomyLabel,
  taxonomyValuesMatch,
} from "../catalog/taxonomy";

export type { ProductFilters } from "./types";

const normalize = (value: string): string => value.trim().toLocaleLowerCase("ko-KR");
const normalizeSearchText = (value: string): string => normalize(value).replace(/[\s\-\u2010-\u2015\u2212\uFE58\uFE63\uFF0D]+/g, "");

const compareNumbers = (left: number, right: number): number => left - right;

const creationTime = (product: Product): number => {
  const timestamp = product.createdAt?.getTime();
  return timestamp === undefined || Number.isNaN(timestamp) ? Number.NEGATIVE_INFINITY : timestamp;
};

type ListingEntry = { product: Product; price: number; index: number };

const compareProducts = (left: ListingEntry, right: ListingEntry, sort: ProductFilters["sort"]): number => {
  switch (sort) {
    case "price-asc":
      return compareNumbers(left.price, right.price);
    case "price-desc":
      return compareNumbers(right.price, left.price);
    case "newest":
      return compareNumbers(creationTime(right.product), creationTime(left.product));
    case "popular": {
      const rank = compareNumbers(left.product.salesRank ?? Number.POSITIVE_INFINITY, right.product.salesRank ?? Number.POSITIVE_INFINITY);
      if (rank !== 0) return rank;

      const reviews = compareNumbers(right.product.reviewCount, left.product.reviewCount);
      if (reviews !== 0) return reviews;

      return left.product.name.localeCompare(right.product.name, "ko-KR");
    }
  }
};

export const filterProducts = (products: Product[], filters: ProductFilters): Product[] => {
  const query = normalizeSearchText(filters.query);
  const category = normalize(filters.category);
  const concern = normalize(filters.concern);
  const usesPrice = filters.minPrice !== null || filters.maxPrice !== null || filters.sort === "price-asc" || filters.sort === "price-desc";

  return products
    .map((product, index) => ({ product, index, price: usesPrice ? getProductDisplayPrice(product).price : product.price }))
    .filter(({ product, price }) => {
      const searchableFields = [
        product.name,
        product.category,
        taxonomyLabel(PRODUCT_CATEGORIES, product.category),
        product.description,
        ...product.concerns,
        ...product.concerns.map((concern) => taxonomyLabel(HEALTH_CONCERNS, concern)),
        ...product.benefits,
        ...product.ingredients.map((ingredient) => ingredient.name),
      ];
      const matchesQuery = !query || searchableFields.some((field) => normalizeSearchText(field).includes(query));
      const matchesCategory = !category || taxonomyValuesMatch(PRODUCT_CATEGORIES, product.category, filters.category);
      const matchesConcern = !concern || product.concerns.some((item) => taxonomyValuesMatch(HEALTH_CONCERNS, item, filters.concern));
      const meetsMinimumPrice = filters.minPrice === null || price >= filters.minPrice;
      const meetsMaximumPrice = filters.maxPrice === null || price <= filters.maxPrice;
      const matchesStock = !filters.inStockOnly || product.stock > 0;

      return matchesQuery && matchesCategory && matchesConcern && meetsMinimumPrice && meetsMaximumPrice && matchesStock;
    })
    .sort((left, right) => compareProducts(left, right, filters.sort) || left.index - right.index)
    .map(({ product }) => product);
};
