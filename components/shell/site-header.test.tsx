import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderToString } from "react-dom/server";

const { authState, signOutMember } = vi.hoisted(() => ({
  authState: {
    status: "signed-out" as "checking" | "signed-out" | "signed-in" | "error",
    user: null as { uid: string; email: string; emailVerified: boolean } | null,
    error: "",
  },
  signOutMember: vi.fn(),
}));

vi.mock("../../features/auth/auth-context", () => ({
  useAuth: () => ({ ...authState, signOutMember }),
}));

import { CartProvider } from "../../features/cart/cart-context";
import { STOREFRONT_MENU } from "../../lib/navigation/storefront-menu";
import { STORE_POLICIES } from "../../lib/site/policies";

import { SiteHeader } from "./site-header";

function renderHeader({ itemCount = 0 }: { itemCount?: number } = {}) {
  localStorage.setItem("vitaleaf-cart-v1", JSON.stringify(itemCount === 0 ? [] : [{
    productId: "header-cart-item",
    name: "헤더 장바구니 상품",
    thumbnailUrl: "/header-cart-item.jpg",
    unitPrice: 1_000,
    stock: itemCount,
    quantity: itemCount,
    selected: true,
  }]));
  return render(
    <CartProvider>
      <SiteHeader />
    </CartProvider>,
  );
}

beforeEach(() => {
  localStorage.clear();
  authState.status = "signed-out";
  authState.user = null;
  authState.error = "";
  signOutMember.mockReset();
  signOutMember.mockResolvedValue(true);
});

describe("SiteHeader", () => {
  it("enables menu triggers only once they can handle input, without waiting for account checks", () => {
    authState.status = "checking";
    const documentBeforeJS = new DOMParser().parseFromString(renderToString(<CartProvider><SiteHeader /></CartProvider>), "text/html");
    for (const selector of [".site-header__mobile-trigger", ".site-header__category-trigger"]) {
      expect(documentBeforeJS.querySelector<HTMLButtonElement>(selector)?.disabled).toBe(true);
    }
    renderHeader();
    expect(screen.getByRole("button", { name: "메뉴 열기" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "전체 카테고리" })).toBeEnabled();
  });

  it("renders the public shipping benefit from the shared policy", () => {
    const shipping = STORE_POLICIES.shipping as { freeThreshold: number; dispatch: string };
    const original = { ...shipping };
    Object.assign(shipping, { freeThreshold: 50_000, dispatch: "결제 확인 후 정책 기준 순차 출고" });

  try {
    renderHeader();
    expect(screen.getByText("첫 구매 추천 상품 · 5만원 이상 무료배송 · 결제 확인 후 정책 기준 순차 출고")).toBeVisible();
  } finally {
      Object.assign(shipping, original);
    }
  });

  it("shows shopper links instead of admin in the signed-out desktop header", async () => {
    renderHeader({ itemCount: 3 });

    const nav = screen.getByRole("navigation", { name: "사용자 메뉴" });
    expect(within(nav).getByRole("link", { name: "로그인" })).toHaveAttribute("href", "/login");
    expect(within(nav).getByRole("link", { name: "회원가입" })).toHaveAttribute("href", "/signup");
    expect(within(nav).getByRole("link", { name: "마이페이지" })).toHaveAttribute("href", "/login?next=/mypage");
    await waitFor(() => expect(within(nav).getByRole("link", { name: /장바구니 3개/ })).toHaveAttribute("href", "/cart"));
    expect(within(nav).getByRole("link", { name: "주문조회" })).toHaveAttribute("href", "/order-lookup");
    expect(within(nav).getAllByRole("link").map((link) => link.getAttribute("aria-label") ?? link.textContent))
      .toEqual(["로그인", "회원가입", "마이페이지", "장바구니 3개", "주문조회"]);
    expect(within(nav).queryByRole("link", { name: "관리자" })).not.toBeInTheDocument();
  });

  it("shows a stable checking placeholder instead of changing account actions", () => {
    authState.status = "checking";
    renderHeader();

    expect(screen.getByLabelText("회원 상태 확인 중")).toBeVisible();
    expect(screen.queryByRole("link", { name: "로그인" })).not.toBeInTheDocument();
    expect(within(screen.getByRole("navigation", { name: "사용자 메뉴" })).queryByRole("link", { name: "마이페이지" })).not.toBeInTheDocument();
  });

  it("shows one member my page link and logs out from the mobile drawer before closing it", async () => {
    const user = userEvent.setup();
    authState.status = "signed-in";
    authState.user = { uid: "member-1", email: "member@example.com", emailVerified: true };
    renderHeader();

    const nav = screen.getByRole("navigation", { name: "사용자 메뉴" });
    expect(within(nav).getByRole("link", { name: "마이페이지" })).toHaveAttribute("href", "/mypage");
    expect(within(nav).queryByRole("link", { name: "주문조회" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "로그아웃" })).toBeVisible();

    await user.click(screen.getByRole("button", { name: "메뉴 열기" }));
    const drawer = screen.getByRole("dialog", { name: "모바일 메뉴" });
    expect(within(drawer).getByRole("link", { name: "마이페이지" })).toHaveAttribute("href", "/mypage");
    expect(within(drawer).queryByRole("link", { name: "관리자" })).not.toBeInTheDocument();

    await user.click(within(drawer).getByRole("button", { name: "로그아웃" }));

    expect(signOutMember).toHaveBeenCalledOnce();
    expect(screen.queryByRole("dialog", { name: "모바일 메뉴" })).not.toBeInTheDocument();
  });

  it("keeps the mobile drawer open when logout does not complete", async () => {
    const user = userEvent.setup();
    authState.status = "signed-in";
    authState.user = { uid: "member-1", email: "member@example.com", emailVerified: true };
    signOutMember.mockResolvedValue(false);
    renderHeader();

    await user.click(screen.getByRole("button", { name: "메뉴 열기" }));
    const drawer = screen.getByRole("dialog", { name: "모바일 메뉴" });
    await user.click(within(drawer).getByRole("button", { name: "로그아웃" }));

    expect(screen.getByRole("dialog", { name: "모바일 메뉴" })).toBeVisible();
  });

  it("announces a logout error while preserving the signed-in account actions", () => {
    authState.status = "signed-in";
    authState.user = { uid: "member-1", email: "member@example.com", emailVerified: true };
    authState.error = "로그아웃하지 못했습니다. 잠시 후 다시 시도해 주세요.";
    renderHeader();

    expect(screen.getByRole("alert")).toHaveTextContent("로그아웃하지 못했습니다");
    expect(within(screen.getByRole("navigation", { name: "사용자 메뉴" })).getByRole("link", { name: "마이페이지" })).toBeVisible();
  });

  it("provides labelled cart and account icons outside the mobile drawer", async () => {
    renderHeader({ itemCount: 2 });

    const cart = await screen.findByRole("link", { name: "장바구니, 상품 2개" });
    expect(cart).toHaveClass("site-header__mobile-cart");
    expect(cart.querySelector("svg")).toHaveAttribute("focusable", "false");
    const account = screen.getAllByRole("link", { name: "마이페이지" })
      .find((link) => link.classList.contains("site-header__mobile-account"));
    expect(account).toHaveClass("site-header__mobile-account");
    expect(account).toHaveAttribute("href", "/login?next=/mypage");
  });

  it("links best navigation to the supported popular sort", () => {
    renderHeader();

    expect(screen.getByRole("link", { name: "베스트" })).toHaveAttribute("href", "/products?sort=popular");
  });

  it("uses the shared menu links in both desktop navigation and the mobile drawer", async () => {
    const user = userEvent.setup();
    renderHeader();

    for (const item of STOREFRONT_MENU.header) {
      expect(screen.getByRole("link", { name: item.label })).toHaveAttribute("href", item.href);
    }

    await user.click(screen.getByRole("button", { name: "메뉴 열기" }));
    const drawer = screen.getByRole("dialog", { name: "모바일 메뉴" });
    const mobileNavigation = within(drawer).getByRole("navigation", { name: "모바일 주요 메뉴" });

    for (const item of STOREFRONT_MENU.header) {
      const mobileLink = within(mobileNavigation).getByRole("link", { name: item.label });
      expect(mobileLink).toHaveAttribute("href", item.href);
      expect(mobileLink).not.toHaveAttribute("data-client-navigation");
    }
  });

  it("offers new arrivals directly and separates shopping from account actions in the drawer", async () => {
    const user = userEvent.setup();
    renderHeader();
    const desktop = screen.getByRole("navigation", { name: "주요 메뉴" });
    expect(within(desktop).getByRole("link", { name: "신상품" })).toHaveAttribute("href", "/products?sort=newest");
    await user.click(screen.getByRole("button", { name: "메뉴 열기" }));
    const drawer = within(screen.getByRole("dialog", { name: "모바일 메뉴" }));
    const shop = within(drawer.getByRole("navigation", { name: "모바일 주요 메뉴" }));
    const account = within(drawer.getByRole("navigation", { name: "주문·계정" }));
    expect(shop.getByRole("link", { name: "신상품" })).toHaveAttribute("href", "/products?sort=newest");
    expect(shop.queryByRole("link", { name: "로그인" })).toBeNull();
    expect(account.getByRole("link", { name: "주문조회" })).toHaveAttribute("href", "/order-lookup");
    expect(account.getByRole("link", { name: "마이페이지" })).toHaveAttribute("href", "/login?next=/mypage");
  });

  it("opens the category menu and exposes health concern links", async () => {
    const user = userEvent.setup();
    renderHeader();

    const trigger = screen.getByRole("button", { name: "전체 카테고리" });
    await user.click(trigger);

    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("link", { name: "피로·활력" })).toBeVisible();
  });

  it("keeps the singleton category trigger linked to one deterministic menu id across renders", async () => {
    const user = userEvent.setup();
    const firstRender = renderHeader();
    const firstTrigger = screen.getByRole("button", { name: "전체 카테고리" });

    expect(firstTrigger).toHaveAttribute("aria-controls", "site-header-mega-menu");
    await user.click(firstTrigger);
    expect(screen.getByRole("region", { name: "전체 카테고리 메뉴" }))
      .toHaveAttribute("id", "site-header-mega-menu");

    firstRender.unmount();
    renderHeader();
    expect(screen.getByRole("button", { name: "전체 카테고리" }))
      .toHaveAttribute("aria-controls", "site-header-mega-menu");
  });

  it("closes the category menu with Escape and returns focus to its trigger", async () => {
    const user = userEvent.setup();
    renderHeader();

    const trigger = screen.getByRole("button", { name: "전체 카테고리" });
    await user.click(trigger);
    await user.keyboard("{Escape}");

    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(trigger).toHaveFocus();
  });

  it("closes the category menu when the user clicks outside it", async () => {
    const user = userEvent.setup();
    renderHeader();

    const trigger = screen.getByRole("button", { name: "전체 카테고리" });
    await user.click(trigger);
    await user.click(document.body);

    expect(trigger).toHaveAttribute("aria-expanded", "false");
  });

  it("tabs into an opened desktop panel and closes it when a shopping shortcut is chosen", async () => {
    const user = userEvent.setup();
    renderHeader();
    const trigger = screen.getByRole("button", { name: "전체 카테고리" });
    await user.click(trigger);
    await user.tab();
    const panel = screen.getByRole("region", { name: "전체 카테고리 메뉴" });
    expect(panel).toContainElement(document.activeElement as HTMLElement);
    await user.click(within(screen.getByRole("navigation", { name: "주요 메뉴" })).getByRole("link", { name: "베스트" }));
    expect(trigger).toHaveAttribute("aria-expanded", "false");
  });

  it("opens a labelled mobile navigation drawer", async () => {
    const user = userEvent.setup();
    renderHeader();

    await user.click(screen.getByRole("button", { name: "메뉴 열기" }));

    const drawer = screen.getByRole("dialog", { name: "모바일 메뉴" });
    expect(drawer).toBeVisible();
    expect(within(drawer).getByRole("link", { name: "베스트" })).toBeVisible();
  });
});

describe("mobile drawer accessibility", () => {
  it("keeps search compact until requested and preserves its query after Escape", async () => {
    const user = userEvent.setup();
    renderHeader();

    await user.click(screen.getByRole("button", { name: "메뉴 열기" }));

    const drawer = screen.getByRole("dialog", { name: "모바일 메뉴" });
    const searchToggle = within(drawer).getByRole("button", { name: "검색 열기" });

    expect(searchToggle).toHaveAttribute("aria-expanded", "false");
    expect(within(drawer).queryByRole("search")).not.toBeInTheDocument();

    await user.click(searchToggle);

    const searchbox = within(drawer).getByRole("searchbox", { name: "상품 검색" });
    expect(searchToggle).toHaveAttribute("aria-expanded", "true");
    expect(searchbox).toHaveFocus();

    await user.type(searchbox, "오메가3");
    await user.keyboard("{Escape}");

    expect(drawer).toBeVisible();
    expect(searchToggle).toHaveAttribute("aria-expanded", "false");
    expect(searchToggle).toHaveFocus();
    expect(within(drawer).queryByRole("search")).not.toBeInTheDocument();

    await user.click(searchToggle);
    expect(within(drawer).getByRole("searchbox", { name: "상품 검색" })).toHaveValue("오메가3");
  });

  it("keeps product categories, health concerns, and age recommendations available", async () => {
    const user = userEvent.setup();
    renderHeader();

    await user.click(screen.getByRole("button", { name: "메뉴 열기" }));

    const drawer = screen.getByRole("dialog", { name: "모바일 메뉴" });
    expect(within(drawer).getByRole("link", { name: "비타민" })).toBeVisible();
    await user.click(within(drawer).getByRole("tab", { name: "건강 고민" }));
    expect(within(drawer).getByRole("link", { name: "피로·활력" })).toBeVisible();
    await user.click(within(drawer).getByRole("tab", { name: "연령별" }));
    expect(within(drawer).getByRole("link", { name: "50대+" })).toBeVisible();
  });

  it("moves focus inside, traps Tab, and restores focus on Escape", async () => {
    const user = userEvent.setup();
    renderHeader();

    const trigger = screen.getByRole("button", { name: "메뉴 열기" });
    await user.click(trigger);

    const drawer = screen.getByRole("dialog", { name: "모바일 메뉴" });
    const closeButton = within(drawer).getByRole("button", { name: "닫기" });
    const focusableElements = Array.from(
      drawer.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), input:not([disabled])'),
    ).filter((element) => !element.closest("[hidden]"));

    expect(closeButton).toHaveFocus();
    await user.tab({ shift: true });
    expect(document.activeElement).toBe(focusableElements.at(0));
    await user.tab({ shift: true });
    expect(document.activeElement).toBe(focusableElements.at(-1));
    await user.tab();
    expect(document.activeElement).toBe(focusableElements.at(0));

    await user.keyboard("{Escape}");
    expect(trigger).toHaveFocus();
    expect(screen.queryByRole("dialog", { name: "모바일 메뉴" })).not.toBeInTheDocument();
  });
});
