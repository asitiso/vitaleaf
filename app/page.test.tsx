import { render, screen, within } from "@testing-library/react";
import { beforeEach, vi } from "vitest";

import type { Product } from "../lib/products/types";
import { STORE_POLICIES } from "../lib/site/policies";

const { getProductsMock } = vi.hoisted(() => ({ getProductsMock: vi.fn() }));

vi.mock("../lib/firebase/server-read", () => ({ getServerProducts: getProductsMock }));

import Home from "./page";

const product: Product = {
  id: "omega",
  name: "데일리 오메가3",
  slug: "daily-omega-3",
  category: "오메가3",
  concerns: ["혈행"],
  price: 32_000,
  originalPrice: 40_000,
  thumbnailUrl: "",
  images: [],
  media: [],
  description: "",
  benefits: ["혈행"],
  ingredients: [{ name: "EPA 및 DHA", amount: "600 mg", dailyValue: "" }],
  dosage: "1일 1회",
  origin: "노르웨이",
  certifications: ["GMP"],
  cautions: [],
  stock: 10,
  isBest: true,
  isNew: true,
  salesRank: 1,
  ratingAverage: 4.8,
  reviewCount: 120,
  createdAt: new Date("2026-08-09T00:00:00.000Z"),
  updatedAt: null,
};

const productAt = (index: number): Product => ({
  ...product,
  id: `product-${index}`,
  name: `건강 상품 ${index}`,
  slug: `product-${index}`,
  salesRank: index,
  createdAt: new Date(`2026-08-${String(index).padStart(2, "0")}T00:00:00.000Z`),
});

beforeEach(() => {
  getProductsMock.mockReset();
});

it("renders the approved professional merchandising sections", async () => {
  getProductsMock.mockResolvedValue([product]);

  render(await Home());

  expect(screen.getByRole("heading", { level: 1, name: /건강기능식품/ })).toBeInTheDocument();
  const desktopBenefits = screen.getByRole("region", { name: "구매 혜택" });
  expect(within(desktopBenefits).getByText("30,000원 이하 첫 구매 추천")).toBeVisible();
  expect(within(desktopBenefits).getByRole("link", { name: /30,000원 이하 첫 구매 추천/ })).toHaveAttribute("href", "/products?promotion=trial");
  expect(within(desktopBenefits).getByRole("link", { name: /결제 확인 후/ })).toHaveAttribute("href", "/products?stock=1");
  expect(screen.getByRole("region", { name: "바이탈리프 품질 원칙" })).toBeInTheDocument();
  expect(screen.getByRole("heading", { name: "오늘의 베스트" })).toBeInTheDocument();
  expect(screen.getByRole("navigation", { name: "연령대별 베스트 탐색" })).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "30대" })).toHaveAttribute("href", "/products?age=30");
  expect(screen.getByRole("heading", { name: "새로 들어왔어요" })).toBeInTheDocument();
  const viewAllLinks = screen.getAllByRole("link", { name: "전체 보기" });
  expect(viewAllLinks[0]).toHaveAttribute("href", "/products?sort=popular");
  expect(viewAllLinks[1]).toHaveAttribute("href", "/products?sort=newest");
  expect(screen.getByRole("heading", { name: "무엇이 얼마나 들었는지 먼저 공개합니다" })).toBeInTheDocument();
  expect(screen.getByRole("link", { name: /성분 기준으로 살펴보기/ })).toHaveAttribute("href", "/products?view=ingredients");
  expect(screen.getAllByRole("article", { name: "데일리 오메가3" })).toHaveLength(2);
  expect(screen.queryByRole("heading", { name: "건강 고민별" })).not.toBeInTheDocument();
});

it("places a product search before the hero for mobile shoppers", async () => {
  getProductsMock.mockResolvedValue([product]);

  render(await Home());

  const search = screen.getByRole("search", { name: "홈 상품 검색" });
  const hero = screen.getByRole("heading", { level: 1, name: /건강기능식품/ });
  expect(search).toHaveAttribute("action", "/products");
  expect(within(search).getByRole("searchbox", { name: "상품 검색" })).toHaveAttribute("name", "q");
  expect(search.compareDocumentPosition(hero!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
});

it("keeps products after the first four available in both home swipe sections", async () => {
  getProductsMock.mockResolvedValue(Array.from({ length: 6 }, (_, index) => productAt(index + 1)));

  render(await Home());

  const bestSection = screen.getByRole("region", { name: "오늘의 베스트" });
  const newestSection = screen.getByRole("region", { name: "새로 들어왔어요" });
  expect(within(bestSection).getAllByRole("article", { hidden: true })).toHaveLength(6);
  expect(within(newestSection).getAllByRole("article", { hidden: true })).toHaveLength(6);
  for (const [section, title] of [[bestSection, "오늘의 베스트"], [newestSection, "새로 들어왔어요"]] as const) {
    expect(within(section).getByRole("button", { name: title + " 이전 상품" })).toBeDisabled();
    expect(within(section).getByRole("button", { name: title + " 다음 상품" })).toBeEnabled();
    expect(within(section).getByRole("status")).toHaveTextContent("1 / 2");
  }
});

it("places the mobile purchase benefits after the best products", async () => {
  getProductsMock.mockResolvedValue([product]);

  render(await Home());

  const bestSection = screen.getByRole("heading", { name: "오늘의 베스트" }).closest("section");
  const mobileBenefits = screen.getByRole("region", { name: "구매 혜택" });
  expect(bestSection!.compareDocumentPosition(screen.getByRole("region", { name: /품질 원칙/ })) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

  expect(bestSection).not.toBeNull();
  expect(bestSection!.compareDocumentPosition(mobileBenefits) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  expect(within(mobileBenefits).getByRole("link", { name: /30,000원 이하 첫 구매 추천/ }))
    .toHaveAttribute("href", "/products?promotion=trial");
});

it("renders the home delivery promotion from the shared shipping policy", async () => {
  const shipping = STORE_POLICIES.shipping as { freeThreshold: number; dispatch: string };
  const original = { ...shipping };
  Object.assign(shipping, { freeThreshold: 50_000, dispatch: "결제 확인 후 정책 기준 순차 출고" });
  getProductsMock.mockResolvedValue([product]);

  try {
    render(await Home());
    const desktopBenefits = screen.getByRole("region", { name: "구매 혜택" });
    expect(within(desktopBenefits).getByText("결제 확인 후 정책 기준 순차 출고")).toBeVisible();
    expect(within(desktopBenefits).getByText("5만원 이상 무료배송")).toBeVisible();
  } finally {
    Object.assign(shipping, original);
  }
});

it("shows clearly labelled sample products when the catalog is empty", async () => {
  getProductsMock.mockResolvedValue([]);

  const { container } = render(await Home());

  expect(screen.getByText("샘플 상품으로 쇼핑몰 기능을 미리 확인하고 있습니다.")).toBeVisible();
  const proofStack = container.querySelector(".home-proof-stack");
  expect(proofStack).not.toBeNull();
  expect(proofStack).toContainElement(screen.getByRole("region", { name: "바이탈리프 품질 원칙" }));
  expect(proofStack).toContainElement(screen.getByText("샘플 상품으로 쇼핑몰 기능을 미리 확인하고 있습니다."));
  expect(screen.getAllByRole("article", { name: "[샘플] 데일리 멀티비타민" })).toHaveLength(2);
  for (const title of ["오늘의 베스트", "새로 들어왔어요"]) {
    expect(within(screen.getByRole("region", { name: title })).getByRole("article", { name: "[샘플] 패밀리 건강 선물세트" })).toBeVisible();
  }
});

it("surfaces four other in-stock products from different categories before the benefits", async () => {
  const categories = ["vitamin", "vitamin", "vitamin", "vitamin", "vitamin", "비타민", "영양제", "nutrition", "gift", "food", "wellness"];
  getProductsMock.mockResolvedValue(categories.map((category, i) => ({
    ...productAt(i + 1), category, stock: i === 8 ? 0 : 3, isNew: false,
  })));
  render(await Home());
  const discovery = screen.getByRole("region", { name: "다른 상품 둘러보기" });
  const cards = within(discovery).getAllByRole("article");
  expect(cards).toHaveLength(4);
  expect(cards.map(card => within(card).getByRole("link").getAttribute("href"))).toEqual([
    "/products/product-7", "/products/product-10", "/products/product-11", "/products/product-5",
  ]);
  expect(discovery.compareDocumentPosition(screen.getByRole("region", { name: "구매 혜택" })) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  expect(within(discovery).getByRole("link", { name: "전체 상품 보기" })).toHaveAttribute("href", "/products");
});

it("omits discovery when there is nothing else to buy and never mixes in demo inventory", async () => {
  getProductsMock.mockResolvedValue([product, { ...productAt(2), salesRank: null, isBest: false, stock: 0 }]);
  render(await Home());
  expect(screen.queryByRole("region", { name: "다른 상품 둘러보기" })).not.toBeInTheDocument();
  expect(screen.queryByRole("article", { name: /\[샘플\]/ })).not.toBeInTheDocument();
});

it("shows an ordinary purchasable product without inventing a bestseller rank", async () => {
  getProductsMock.mockResolvedValue([{ ...product, salesRank: null, isBest: false, isNew: false }]);
  render(await Home());
  const featured = screen.getByRole("region", { name: "판매 상품" });
  expect(within(featured).getByRole("article", { name: product.name })).toBeVisible();
  expect(within(featured).queryByLabelText(/판매 순위/)).toBeNull();
  expect(within(featured).queryByRole("button", { name: /다음 상품/ })).not.toBeInTheDocument();
  expect(within(featured).getByRole("link", { name: "전체 보기" })).toHaveAttribute("href", "/products");
  expect(screen.queryByText("조건에 맞는 상품이 없습니다")).not.toBeInTheDocument();
});

it("keeps the demo catalog usable when Firestore cannot load", async () => {
  getProductsMock.mockImplementation(() => {
    throw new Error("offline");
  });

  render(await Home());

  expect(screen.getByText("샘플 상품으로 쇼핑몰 기능을 미리 확인하고 있습니다.")).toBeVisible();
  expect(screen.getAllByRole("article", { name: "[샘플] 데일리 멀티비타민" })).toHaveLength(2);
  expect(screen.getByRole("heading", { name: "무엇이 얼마나 들었는지 먼저 공개합니다" })).toBeInTheDocument();
});
