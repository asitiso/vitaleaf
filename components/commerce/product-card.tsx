"use client";

import { useState } from "react";

import { formatWon } from "../../lib/format";
import { PRODUCT_CATEGORIES, taxonomyLabel } from "../../lib/catalog/taxonomy";
import { getProductDisplayPrice } from "../../lib/products/purchase-options";
import type { Product } from "../../lib/products/types";
import { CategoryArtwork } from "./category-artwork";

const discountRate = (product: Product): number | null => {
  if (product.originalPrice === null || product.originalPrice <= product.price) return null;
  return Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100);
};

export function ProductCard({ product, rank, compact = false }: { product: Product; rank?: number; compact?: boolean }) {
  const displayPrice = getProductDisplayPrice(product);
  const discount = !displayPrice.varies && displayPrice.price === product.price ? discountRate(product) : null;
  const packCaption = displayPrice.basisLabel ? `${displayPrice.basisLabel} 기준`
    : displayPrice.basisCount > 1 ? `${displayPrice.basisCount}가지 구성` : null;
  const [failedUrl, setFailedUrl] = useState<string | null>(null);

  return (
    <article className={compact ? "product-card product-card--compact" : "product-card"} aria-label={product.name}>
      <a className="product-card__link" href={`/products/${product.id}`} tabIndex={0}>
        <div className="product-card__image-wrap">
          {product.thumbnailUrl && product.thumbnailUrl !== failedUrl ? (
            // Firestore accepts merchant-managed image URLs from arbitrary hosts.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              className="product-card__image"
              src={product.thumbnailUrl}
              alt=""
              loading="lazy"
              onError={() => setFailedUrl(product.thumbnailUrl)}
            />
          ) : (
            <CategoryArtwork product={product} />
          )}
          {rank !== undefined ? <span className="product-card__rank" aria-label={`판매 순위 ${rank}위`}>{String(rank).padStart(2, "0")}</span> : null}
          {product.stock < 1 ? <span className="product-card__sold-out">품절</span> : null}
        </div>
        <div className="product-card__content">
          <span className="product-card__category">{taxonomyLabel(PRODUCT_CATEGORIES, product.category)}</span>
          <h3>{product.name}</h3>
          <div className="product-card__price-row">
            {discount ? <strong className="product-card__discount">{discount}%</strong> : null}
            <strong className="product-card__price">
              {formatWon(displayPrice.price)}{displayPrice.varies ? "부터" : ""}
            </strong>
            {packCaption && <span className="product-card__pack">{packCaption}</span>}
          </div>
          {product.originalPrice && discount ? (
            <del className="product-card__original-price">{formatWon(product.originalPrice)}</del>
          ) : null}
          {!compact && product.benefits.length > 0 && (
            <ul className="product-card__benefits" aria-label="주요 기능성">
              {product.benefits.slice(0, 2).map((benefit) => <li key={benefit}>{benefit}</li>)}
            </ul>
          )}
          {!compact && <p className="product-card__rating" aria-label={`평점 ${product.ratingAverage.toFixed(1)}, 리뷰 ${product.reviewCount.toLocaleString("ko-KR")}개`}>
            <span aria-hidden="true">★</span> 평점 {product.ratingAverage.toFixed(1)} <span>리뷰 {product.reviewCount.toLocaleString("ko-KR")}</span>
          </p>}
        </div>
      </a>
    </article>
  );
}
