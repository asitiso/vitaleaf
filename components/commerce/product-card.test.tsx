import { fireEvent, render, screen, within } from "@testing-library/react";
import type { AnchorHTMLAttributes, ReactNode } from "react";
import { vi } from "vitest";

import type { Product } from "@/lib/products/types";

vi.mock("next/link", () => ({
  default: ({ children, href, ...props }: AnchorHTMLAttributes<HTMLAnchorElement> & { children: ReactNode; href: string }) => (
    <a {...props} href={href} onClick={(event) => event.preventDefault()}>{children}</a>
  ),
}));

import { ProductCard } from "./product-card";

const product: Product = {
  id: "omega-3",
  name: "데일리 오메가3",
  slug: "daily-omega-3",
  category: "오메가3",
  concerns: ["혈행"],
  price: 32_000,
  originalPrice: 40_000,
  thumbnailUrl: "https://images.example.com/omega-3.jpg",
  images: [],
  media: [{ url: "https://images.example.com/omega-3.jpg", storagePath: null, alt: "Omega 3", order: 0 }],
  description: "매일 챙기는 혈행 건강",
  benefits: ["혈행", "기억력"],
  ingredients: [{ name: "EPA 및 DHA", amount: "600 mg", dailyValue: "" }],
  dosage: "1일 1회",
  origin: "노르웨이",
  certifications: ["GMP"],
  cautions: [],
  stock: 0,
  isBest: true,
  isNew: false,
  salesRank: 1,
  ratingAverage: 4.8,
  reviewCount: 1_624,
  createdAt: new Date("2026-08-01T00:00:00.000Z"),
  updatedAt: null,
};

it("shows discount, benefit, rating, and sold-out status without relying on color", () => {
  render(<ProductCard product={product} />);

  const card = screen.getByRole("article", { name: "데일리 오메가3" });
  expect(card).toHaveTextContent("20%");
  expect(card).toHaveTextContent("혈행");
  expect(card).toHaveTextContent("평점 4.8");
  expect(card).toHaveTextContent("리뷰 1,624");
  expect(card).toHaveTextContent("품절");
  expect(screen.getByRole("link", { name: /데일리 오메가3/ })).toHaveAttribute(
    "href",
    "/products/omega-3",
  );
});

it("uses the stable Firestore document id when the optional slug is empty", () => {
  render(<ProductCard product={{ ...product, slug: "" }} />);

  expect(screen.getByRole("link", { name: /데일리 오메가3/ })).toHaveAttribute(
    "href",
    "/products/omega-3",
  );
});

it("keeps native browser navigation for product detail links", () => {
  render(<ProductCard product={product} />);

  const link = screen.getByRole("link", { name: /데일리 오메가3/ });
  const click = new MouseEvent("click", { bubbles: true, cancelable: true });
  let preventedBeforeBrowserNavigation: boolean | null = null;
  document.addEventListener("click", (event) => {
    preventedBeforeBrowserNavigation = event.defaultPrevented;
    event.preventDefault();
  }, { once: true });

  link.dispatchEvent(click);

  expect(preventedBeforeBrowserNavigation).toBe(false);
});

it("uses category artwork only when the merchant photo is unavailable, and retries a replacement URL", () => {
  const { rerender } = render(<ProductCard product={{ ...product, stock: 3, category: "유산균" }} />);

  const card = screen.getByRole("article", { name: product.name });
  const thumbnail = card.querySelector("img");
  expect(thumbnail).toHaveAttribute("src", product.thumbnailUrl);
  expect(thumbnail).toHaveAttribute("alt", "");

  fireEvent.error(thumbnail as HTMLImageElement);

  expect(card.querySelector("img")).not.toBeInTheDocument();
  expect(card.querySelector('[data-art="probiotic"]')).toHaveAttribute("aria-hidden", "true");
  expect(card).toHaveTextContent("분류 이미지");
  expect(within(card).getByRole("link", { name: /데일리 오메가3/ })).toHaveAttribute(
    "href",
    "/products/omega-3",
  );
  rerender(<ProductCard product={{ ...product, stock: 3, thumbnailUrl: "/new-photo.jpg" }} />);
  expect(card.querySelector("img")).toHaveAttribute("src", "/new-photo.jpg");
  expect(card.querySelector("[data-art]")).not.toBeInTheDocument();
});

it("distinguishes missing-photo categories and keeps price next to the name", () => {
  const { container } = render(<>
    <ProductCard product={{ ...product, category: "vitamin", thumbnailUrl: "" }} />
    <ProductCard product={{ ...product, category: "gift", thumbnailUrl: "" }} />
  </>);
  expect([...container.querySelectorAll("[data-art]")].map(el => el.getAttribute("data-art"))).toEqual(["vitamin", "gift"]);
  for (const card of container.querySelectorAll("article")) {
    expect(card.querySelector("h3")?.nextElementSibling).toHaveTextContent("32,000원");
  }
});

it.each([false, true])("names the pack behind a starting price on the card (compact=%s)", (compact) => {
  render(<ProductCard product={{
    ...product,
    stock: 20,
    price: 80_000,
    originalPrice: 100_000,
    purchaseOptions: [
      {
        id: "2-month",
        label: "2개월분",
        durationMonths: 2,
        sku: "OMEGA-2M",
        priceAdjustment: -35_000,
        stock: 8,
        active: true,
        isDefault: false,
      },
      {
        id: "4-month",
        label: "4개월분",
        durationMonths: 4,
        sku: "OMEGA-4M",
        priceAdjustment: 0,
        stock: 12,
        active: true,
        isDefault: true,
      },
    ],
  }} compact={compact} />);

  const price = screen.getByText("45,000원부터");
  expect(price).toBeVisible();
  expect(within(price.parentElement!).getByText("2개월분 기준")).toBeVisible();
  expect(screen.queryByText("20%")).not.toBeInTheDocument();
  expect(screen.queryByText("100,000원")).not.toBeInTheDocument();
});

it("preserves the current discount display when active option prices do not vary", () => {
  render(<ProductCard product={{
    ...product,
    stock: 10,
    purchaseOptions: [
      {
        id: "box-a",
        label: "A 구성",
        durationMonths: null,
        sku: "OMEGA-A",
        priceAdjustment: 0,
        stock: 5,
        active: true,
        isDefault: true,
      },
      {
        id: "box-b",
        label: "B 구성",
        durationMonths: null,
        sku: "OMEGA-B",
        priceAdjustment: 0,
        stock: 5,
        active: true,
        isDefault: false,
      },
    ],
  }} />);

  expect(screen.getByText("32,000원")).toBeVisible();
  expect(screen.getByText("2가지 구성")).toBeVisible();
  expect(screen.queryByText("32,000원부터")).not.toBeInTheDocument();
  expect(screen.getByText("20%")).toBeVisible();
  expect(screen.getByText("40,000원")).toBeVisible();
});

it("does not advertise a base-price discount for a different priced pack", () => {
  render(<ProductCard product={{ ...product, price: 32_000, originalPrice: 40_000, stock: 5, purchaseOptions: [
    { id: "half", label: "반통", durationMonths: null, sku: "HALF", priceAdjustment: -12_000, stock: 5, active: true, isDefault: true },
  ] }} />);
  expect(screen.getByText("20,000원")).toBeVisible();
  expect(screen.getByText("반통 기준")).toBeVisible();
  expect(screen.queryByText("20%")).not.toBeInTheDocument();
  expect(screen.queryByText("40,000원")).not.toBeInTheDocument();
});

it.each([0, 2_000])("does not apply the unavailable default's discount to a non-default pack (default adjustment %s)", (defaultAdjustment) => {
  render(<ProductCard product={{ ...product, stock: 5, purchaseOptions: [
    { id: "regular", label: "기본 세트", durationMonths: null, sku: "REG", priceAdjustment: defaultAdjustment, stock: 0, active: true, isDefault: true },
    { id: "other", label: "별도 세트", durationMonths: null, sku: "ALT", priceAdjustment: 0, stock: 5, active: true, isDefault: false },
  ] }} />);
  expect(screen.getByText("32,000원")).toBeVisible();
  expect(screen.getByText("별도 세트 기준")).toBeVisible();
  expect(screen.queryByText("20%")).not.toBeInTheDocument();
  expect(screen.queryByText("40,000원")).not.toBeInTheDocument();
});
