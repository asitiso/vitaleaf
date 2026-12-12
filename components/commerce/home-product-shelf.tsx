"use client";

import { useId, useRef, useState, useSyncExternalStore, type KeyboardEvent, type ReactNode } from "react";
import { HOME_GROUP_SIZE } from "../../lib/products/discovery";
import type { Product } from "../../lib/products/types";
import { ProductCard } from "./product-card";

type Props = {
  title: string;
  eyebrow: string;
  browseHref: string;
  products: Product[];
  showRanks?: boolean;
  children?: ReactNode;
};

function Chevron({ back = false }: { back?: boolean }) {
  return <svg viewBox="0 0 20 20" fill="none" width="18" height="18" aria-hidden="true" focusable="false">
    <path d={back ? "m12 4-6 6 6 6" : "m8 4 6 6-6 6"} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>;
}

// Server HTML stays fully navigable even if the interactive bundle never arrives.
const subscribeToHydration = () => () => {};
const clientReady = () => true;
const serverReady = () => false;

export function HomeProductShelf({ title, eyebrow, browseHref, products, showRanks, children }: Props) {
  const id = useId();
  const track = useRef<HTMLDivElement>(null);
  const [page, setPage] = useState(0);
  const interactive = useSyncExternalStore(subscribeToHydration, clientReady, serverReady);
  const pages = Math.ceil(products.length / HOME_GROUP_SIZE);
  const canPage = pages > 1;
  function goTo(index: number) {
    const el = track.current;
    if (el) el.scrollTo({ left: Math.max(0, Math.min(index, pages - 1)) * el.clientWidth, behavior: "instant" });
  }
  function handleKeys(event: KeyboardEvent<HTMLDivElement>) {
    if (event.target !== event.currentTarget || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    let index: number;
    switch (event.key) {
      case "ArrowLeft": index = page - 1; break;
      case "ArrowRight": index = page + 1; break;
      case "Home": index = 0; break;
      case "End": index = pages - 1; break;
      default: return;
    }
    event.preventDefault();
    goTo(index);
  }
  return (
    <section className="home-product-section" aria-labelledby={id + "-title"}>
      <div className="home-section-heading">
        <div><p>{eyebrow}</p><h2 id={id + "-title"}>{title}</h2></div>
        {children}
        <div className="shelf-actions">
          <a className="home-section-heading__more" href={browseHref}>전체 보기</a>
          {canPage && <div className="shelf-pagination" hidden={!interactive}>
            <button type="button" aria-label={title + " 이전 상품"} aria-controls={id} disabled={page <= 0} onClick={() => goTo(page - 1)}><Chevron back /></button>
            <span role="status" aria-live="polite" aria-atomic="true"><span className="sr-only">{title} 상품 묶음 </span>{page + 1} / {pages}</span>
            <button type="button" aria-label={title + " 다음 상품"} aria-controls={id} disabled={page >= pages - 1} onClick={() => goTo(page + 1)}><Chevron /></button>
          </div>}
        </div>
      </div>
      {/* A named native scroll container must remain focusable for keyboard paging; its cards are real links, not listbox options. */}
      {/* eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions, jsx-a11y/no-noninteractive-tabindex */}
      <div className="home-shelf__track" id={id} role="group" aria-label={title + " 상품 목록"} tabIndex={canPage ? 0 : undefined} ref={track}
        onKeyDown={canPage ? handleKeys : undefined}
        onScroll={event => {
          const el = event.currentTarget;
          if (el.clientWidth) setPage(Math.max(0, Math.min(pages - 1, Math.round(el.scrollLeft / el.clientWidth))));
        }}>
        {Array.from({ length: pages }, (_, i) => (
          <div className="product-grid home-shelf__page" key={i} inert={interactive && i !== page}>
            {products.slice(i * HOME_GROUP_SIZE, (i + 1) * HOME_GROUP_SIZE).map(product =>
              <ProductCard product={product} key={product.id} rank={showRanks ? product.salesRank ?? undefined : undefined} />
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
