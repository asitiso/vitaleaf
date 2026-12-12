import { findTaxonomyOption, PRODUCT_CATEGORIES } from "../../lib/catalog/taxonomy";
import type { Product } from "../../lib/products/types";

// Abstract catalogue illustrations, not depictions of the product or its packaging.
const motifs = {
  vitamin: <g>
    <circle cx="59" cy="65" r="37" fill="var(--art-fill)" />
    <circle cx="59" cy="65" r="30" />
    <path d="M59 39v52m-26-26h52M41 47l36 36m0-36L41 83" />
    <path d="M63 27c8-18 19-21 29-17-7 12-14 18-29 17Z" fill="var(--art-ink)" />
  </g>,
  probiotic: <g transform="rotate(-24 60 60)">
    <rect x="19" y="44" width="34" height="48" rx="17" fill="var(--art-fill)" />
    <rect x="62" y="23" width="36" height="57" rx="18" fill="var(--art-fill)" />
    <path d="M30 61h7m-2 13h6m31-35h9m-7 13h7m-4 12h7" />
    <circle cx="73" cy="94" r="6" /><circle cx="35" cy="26" r="4" fill="var(--art-ink)" />
  </g>,
  nutrition: <g>
    <path d="M60 16c-5 16-33 39-33 59a33 33 0 0 0 66 0c0-20-26-43-33-59Z" fill="var(--art-fill)" />
    <path d="M40 72c-2 7 1 15 8 20m9 4c7 0 13-3 17-8" />
    <path d="M27 65c9-8 17-9 30-2s25 8 33-1" />
  </g>,
  wellness: <g>
    <path d="M38 101c12-33 30-56 50-80" />
    <path d="M58 63c-21-4-26-21-25-39 21 5 33 18 25 39Z" fill="var(--art-fill)" />
    <path d="M66 52c-3-23 12-37 34-40-2 20-11 36-34 40Z" fill="var(--art-fill)" />
    <path d="M46 84c8-22 24-28 45-23-9 17-21 27-45 23Z" fill="var(--art-fill)" />
    <path d="m41 36 15 23m14-11 19-23M50 80l26-12" />
  </g>,
  food: <g>
    <path d="M38 102 80 17" />
    <path d="M51 76c-21-2-24-16-23-27 17 3 26 11 23 27Zm5-13c-14-5-20-16-16-29 14 5 20 15 16 29Zm9-17c-13-4-15-17-10-28 12 5 15 16 10 28Z" fill="var(--art-fill)" />
    <path d="M47 85c11-17 24-19 37-14-8 15-20 20-37 14Zm13-25c9-16 22-20 35-16-5 16-18 23-35 16Zm12-25c1-14 10-24 22-26 0 14-7 24-22 26Z" fill="var(--art-fill)" />
  </g>,
  gift: <g>
    <path d="M26 54h68v43H26z" fill="var(--art-fill)" /><path d="M21 44h78v14H21z" fill="var(--art-fill)" />
    <path d="M55 45v51m10-51v51M60 43c-23 0-33-9-28-19 7-13 26 2 28 19Zm1 0c22 0 32-10 27-20-7-12-24 1-27 20Z" />
  </g>,
  other: <g><path d="M31 89c2-41 20-60 63-68-4 40-26 64-63 68Z" fill="var(--art-fill)" /><path d="m26 98 52-58M51 71l1-22m4 16h18" /></g>,
};

export function CategoryArtwork({ product }: { product: Product }) {
  const category = findTaxonomyOption(PRODUCT_CATEGORIES, product.category);
  const key = category && Object.hasOwn(motifs, category.value) ? category.value as keyof typeof motifs : "other";
  return (
    <span className="category-art" data-art={key} aria-hidden="true">
      <span className="category-art__brand">VITALEAF</span>
      <svg viewBox="0 0 120 120" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" focusable="false">
        {motifs[key]}
      </svg>
      <span className="category-art__legend">
        <strong>{product.ingredients[0]?.name || category?.label || product.category || "건강 스토어"}</strong>
        <small>분류 이미지</small>
      </span>
    </span>
  );
}
