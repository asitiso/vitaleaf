import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { STOREFRONT_MENU } from "../../lib/navigation/storefront-menu";

import { MegaMenu } from "./mega-menu";

describe("MegaMenu", () => {
  it("groups product, concern, and age links with a trial promotion", () => {
    render(<MegaMenu onNavigate={() => undefined} />);

    expect(screen.getByRole("heading", { name: "상품 카테고리" })).toBeVisible();
    expect(screen.getByRole("heading", { name: "건강 고민" })).toBeVisible();
    expect(screen.getByRole("link", { name: "50대+" })).toBeVisible();
    expect(screen.getByRole("link", { name: /첫 구매 추천.*3만원 이하 상품/ })).toBeVisible();
  });

  it("renders every shared category, concern, and age destination", () => {
    render(<MegaMenu onNavigate={() => undefined} />);

    for (const item of [
      ...STOREFRONT_MENU.categories,
      ...STOREFRONT_MENU.concerns,
      ...STOREFRONT_MENU.ages,
    ]) {
      expect(screen.getByRole("link", { name: item.label })).toHaveAttribute("href", item.href);
    }
  });

  it("shows one mobile group at a time and keeps every category destination navigable", async () => {
    const user = userEvent.setup();
    render(<MegaMenu variant="drawer" onNavigate={() => undefined} />);

    expect(screen.getByRole("tab", { name: "상품 종류", selected: true })).toBeVisible();
    expect(screen.queryByRole("link", { name: "간 건강" })).toBeNull();
    for (const [name, items] of [["상품 종류", STOREFRONT_MENU.categories], ["건강 고민", STOREFRONT_MENU.concerns], ["연령별", STOREFRONT_MENU.ages]] as const) {
      await user.click(screen.getByRole("tab", { name }));
      const panel = screen.getByRole("tabpanel", { name });
      for (const item of items) {
        const link = within(panel).getByRole("link", { name: item.label });
        expect(link).toHaveAttribute("href", item.href);
        expect(link).not.toHaveAttribute("data-client-navigation");
      }
    }
    expect(screen.queryByRole("link", { name: "비타민" })).toBeNull();
  });

  it("can switch groups and enter the chosen group's links using just the keyboard", async () => {
    const user = userEvent.setup();
    render(<MegaMenu variant="drawer" onNavigate={() => undefined} />);
    screen.getByRole("tab", { name: "상품 종류" }).focus();
    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("tab", { name: "건강 고민", selected: true })).toHaveFocus();
    await user.keyboard("{End}");
    expect(screen.getByRole("tab", { name: "연령별", selected: true })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole("link", { name: "어린이" })).toHaveFocus();
  });

  it("uses document navigation inside the desktop dropdown because selecting a destination unmounts it", () => {
    render(<MegaMenu onNavigate={() => undefined} />);

    expect(screen.getByRole("link", { name: "비타민" })).not.toHaveAttribute("data-client-navigation");
    expect(screen.getByRole("link", { name: "피로·활력" })).not.toHaveAttribute("data-client-navigation");
    expect(screen.getByRole("link", { name: /첫 구매 추천.*3만원 이하 상품/ })).not.toHaveAttribute("data-client-navigation");
  });
});
