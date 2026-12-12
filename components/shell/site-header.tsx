"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type RefObject } from "react";

import { useAuth } from "../../features/auth/auth-context";
import { useCart } from "../../features/cart/cart-context";
import { STOREFRONT_DESTINATIONS, STOREFRONT_MENU } from "../../lib/navigation/storefront-menu";
import { formatShippingBenefitBar } from "../../lib/site/policies";
import { useHydrated } from "../../lib/ui/use-hydrated";

import { MegaMenu } from "./mega-menu";
import { MenuIcon } from "./menu-icon";

const MEGA_MENU_ID = "site-header-mega-menu";
const quickIcons = { products: "grid", best: "award", newest: "sprout", today: "tag" } as const;

function SearchForm({
  className,
  formId,
  hidden,
  inputRef,
}: {
  className?: string;
  formId?: string;
  hidden?: boolean;
  inputRef?: RefObject<HTMLInputElement | null>;
}) {
  return (
    <form id={formId} className={`site-header__search ${className ?? ""}`} action="/products" method="get" role="search" hidden={hidden}>
      <label className="sr-only" htmlFor={className ? "mobile-site-search" : "site-search"}>상품 검색</label>
      <input
        ref={inputRef}
        id={className ? "mobile-site-search" : "site-search"}
        name="q"
        type="search"
        placeholder="성분, 기능, 상품명으로 검색하세요"
      />
      <button type="submit">검색</button>
    </form>
  );
}

type HeaderAuth = ReturnType<typeof useAuth>;

function CartIcon({ "aria-hidden": ariaHidden }: { "aria-hidden": true }) {
  return <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden={ariaHidden} focusable="false">
    <path d="M3 4h2l2.2 10.2h10.8l2-7H6.2" />
    <circle cx="9" cy="19" r="1" />
    <circle cx="17" cy="19" r="1" />
  </svg>;
}

function AccountIcon({ "aria-hidden": ariaHidden }: { "aria-hidden": true }) {
  return <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden={ariaHidden} focusable="false">
    <circle cx="12" cy="8" r="3.5" />
    <path d="M4.5 20c.8-3.6 3.5-5.5 7.5-5.5s6.7 1.9 7.5 5.5" />
  </svg>;
}

function AccountActions({
  auth,
  documentNavigation = false,
  onLogout,
  onNavigate,
}: {
  auth: HeaderAuth;
  documentNavigation?: boolean;
  onLogout?: () => void;
  onNavigate?: () => void;
}) {
  const { status, user, error, signOutMember } = auth;
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const isMember = status === "signed-in" && user !== null;

  const logout = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    try {
      if (await signOutMember()) onLogout?.();
    } catch {
      // AuthProvider exposes a member-facing error when the Firebase sign-out request fails.
    } finally {
      setIsLoggingOut(false);
    }
  };

  const accountLink = (href: string, label: string) => (
    documentNavigation
      ? <a href={href} onClick={onNavigate}>{label}</a>
      : <Link href={href}>{label}</Link>
  );
  const errorNotice = error ? <span className="site-header__account-error" role="alert">{error}</span> : null;

  if (isMember) {
    return <>
      <button type="button" onClick={() => void logout()} disabled={isLoggingOut}>
        {isLoggingOut ? "로그아웃 중" : "로그아웃"}
      </button>
      {errorNotice}
    </>;
  }

  return <>
    {accountLink(STOREFRONT_DESTINATIONS.login.href, STOREFRONT_DESTINATIONS.login.label)}
    {accountLink(STOREFRONT_DESTINATIONS.signup.href, STOREFRONT_DESTINATIONS.signup.label)}
    {errorNotice}
  </>;
}

function AccountMenu({
  auth,
  documentNavigation = false,
  onLogout,
  onNavigate,
}: {
  auth: HeaderAuth;
  documentNavigation?: boolean;
  onLogout?: () => void;
  onNavigate?: () => void;
}) {
  const isMember = auth.status === "signed-in" && auth.user !== null;
  const accountHref = isMember ? STOREFRONT_DESTINATIONS.mypage.href : "/login?next=/mypage";
  const accountLink = documentNavigation
    ? <a href={accountHref} onClick={onNavigate}>{STOREFRONT_DESTINATIONS.mypage.label}</a>
    : <Link href={accountHref}>{STOREFRONT_DESTINATIONS.mypage.label}</Link>;

  if (auth.status === "checking") {
    return <span className="site-header__account-placeholder" role="status" aria-label="회원 상태 확인 중" />;
  }

  return isMember ? <>
    {accountLink}
    <AccountActions auth={auth} documentNavigation={documentNavigation} onLogout={onLogout} onNavigate={onNavigate} />
  </> : <>
    <AccountActions auth={auth} documentNavigation={documentNavigation} onLogout={onLogout} onNavigate={onNavigate} />
    {accountLink}
  </>;
}

function getFocusableElements(container: HTMLElement) {
  return Array.from(
    container.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), input:not([disabled])'),
  ).filter((element) => element.tabIndex >= 0 && !element.closest("[hidden]"));
}

export function SiteHeader() {
  const interactive = useHydrated();
  const { itemCount } = useCart();
  const auth = useAuth();
  const isMember = auth.status === "signed-in" && auth.user !== null;
  const accountHref = isMember ? STOREFRONT_DESTINATIONS.mypage.href : "/login?next=/mypage";
  const [isMegaMenuOpen, setIsMegaMenuOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);
  const menuRootRef = useRef<HTMLDivElement>(null);
  const categoryTriggerRef = useRef<HTMLButtonElement>(null);
  const mobileMenuTriggerRef = useRef<HTMLButtonElement>(null);
  const mobileDrawerRef = useRef<HTMLElement>(null);
  const mobileCloseButtonRef = useRef<HTMLButtonElement>(null);
  const mobileSearchToggleRef = useRef<HTMLButtonElement>(null);
  const mobileSearchInputRef = useRef<HTMLInputElement>(null);

  const closeMegaMenu = (returnFocus = false) => {
    setIsMegaMenuOpen(false);
    if (returnFocus) requestAnimationFrame(() => categoryTriggerRef.current?.focus());
  };
  const closeMobileMenu = (returnFocus = false) => {
    if (returnFocus) mobileMenuTriggerRef.current?.focus();
    setIsMobileSearchOpen(false);
    setIsMobileMenuOpen(false);
  };
  const toggleMobileSearch = () => {
    setIsMobileSearchOpen((isOpen) => !isOpen);
  };

  useEffect(() => {
    if ((!isMobileMenuOpen && !isMegaMenuOpen) || !window.matchMedia) return;
    const media = window.matchMedia("(max-width: 767px)");
    const onLayoutChange = (event: MediaQueryListEvent) => {
      if (!event.matches && isMobileMenuOpen) {
        setIsMobileMenuOpen(false);
        setIsMobileSearchOpen(false);
        categoryTriggerRef.current?.focus();
      } else if (event.matches && isMegaMenuOpen) {
        setIsMegaMenuOpen(false);
        mobileMenuTriggerRef.current?.focus();
      }
    };
    media.addEventListener("change", onLayoutChange);
    return () => media.removeEventListener("change", onLayoutChange);
  }, [isMobileMenuOpen, isMegaMenuOpen]);

  useEffect(() => {
    if (!isMegaMenuOpen) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (!menuRootRef.current?.contains(event.target as Node)) closeMegaMenu();
    };
    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [isMegaMenuOpen]);

  useEffect(() => {
    if (isMobileMenuOpen) mobileCloseButtonRef.current?.focus();
  }, [isMobileMenuOpen]);

  useEffect(() => {
    if (isMobileMenuOpen && isMobileSearchOpen) mobileSearchInputRef.current?.focus();
  }, [isMobileMenuOpen, isMobileSearchOpen]);

  useEffect(() => {
    if (!isMobileMenuOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        if (isMobileSearchOpen) {
          setIsMobileSearchOpen(false);
          mobileSearchToggleRef.current?.focus();
          return;
        }
        mobileMenuTriggerRef.current?.focus();
        setIsMobileMenuOpen(false);
        return;
      }
      if (event.key !== "Tab" || !mobileDrawerRef.current) return;

      const focusableElements = getFocusableElements(mobileDrawerRef.current);
      const first = focusableElements.at(0);
      const last = focusableElements.at(-1);
      if (!first || !last) return;

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isMobileMenuOpen, isMobileSearchOpen]);

  useEffect(() => {
    if (!isMegaMenuOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeMegaMenu(true);
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isMegaMenuOpen]);

  return (
    <header className="site-header">
      <div className="site-header__benefit-bar"><p>{formatShippingBenefitBar()}</p></div>
      <div className="site-header__main-shell">
        <div className="site-header__main-row">
          <button ref={mobileMenuTriggerRef} className="site-header__mobile-trigger" type="button" disabled={!interactive} aria-label="메뉴 열기" aria-haspopup="dialog" aria-expanded={isMobileMenuOpen} onClick={() => setIsMobileMenuOpen(true)}><MenuIcon name="menu" size={22} /></button>
          <Link className="site-header__wordmark" href={STOREFRONT_DESTINATIONS.home.href} aria-label="Vitaleaf 홈"><span>VITA</span>LEAF</Link>
          <SearchForm />
          <nav className="site-header__utility-nav" aria-label="사용자 메뉴">
            <AccountMenu auth={auth} />
            <Link className="site-header__cart" href={STOREFRONT_DESTINATIONS.cart.href} aria-label={`장바구니 ${itemCount}개`}>장바구니 <span aria-hidden="true">{itemCount}</span></Link>
            {!isMember && auth.status !== "checking" ? <Link href={STOREFRONT_DESTINATIONS.orderLookup.href}>{STOREFRONT_DESTINATIONS.orderLookup.label}</Link> : null}
          </nav>
          <div className="site-header__mobile-actions">
            <Link className="site-header__mobile-cart" href={STOREFRONT_DESTINATIONS.cart.href} aria-label={`장바구니, 상품 ${itemCount}개`}>
              <CartIcon aria-hidden />
              <span aria-hidden="true">{itemCount}</span>
            </Link>
            <Link className="site-header__mobile-account" href={accountHref} aria-label="마이페이지"><AccountIcon aria-hidden /></Link>
          </div>
        </div>
        <div ref={menuRootRef} className="site-header__navigation-row" onBlur={event => {
          if (isMegaMenuOpen && event.relatedTarget instanceof Node && !event.currentTarget.contains(event.relatedTarget)) closeMegaMenu();
        }}>
          <nav className="site-header__primary-nav" aria-label="주요 메뉴">
            <button ref={categoryTriggerRef} className="site-header__category-trigger" type="button" disabled={!interactive} aria-expanded={isMegaMenuOpen} aria-controls={MEGA_MENU_ID} onClick={() => setIsMegaMenuOpen((isOpen) => !isOpen)}><MenuIcon name="menu" />전체 카테고리<MenuIcon name="down" size={14} /></button>
            {isMegaMenuOpen ? <MegaMenu id={MEGA_MENU_ID} onNavigate={() => closeMegaMenu()} /> : null}
            {STOREFRONT_MENU.header.map((item) => <Link key={item.key} href={item.href} onClick={() => closeMegaMenu()}>{item.label}</Link>)}
          </nav>
        </div>
      </div>
      {isMobileMenuOpen ? (
        <div className="site-header__drawer-backdrop">
          <button className="site-header__drawer-close" type="button" aria-label="모바일 메뉴 닫기" tabIndex={-1} onClick={() => closeMobileMenu(true)} />
          <aside ref={mobileDrawerRef} className="site-header__mobile-drawer" role="dialog" aria-modal="true" aria-label="모바일 메뉴">
            <div className="site-header__drawer-header">
              <h2>쇼핑 메뉴</h2>
              <div className="site-header__drawer-actions">
                <button
                  ref={mobileSearchToggleRef}
                  className="site-header__mobile-search-toggle"
                  type="button"
                  aria-label={isMobileSearchOpen ? "검색 닫기" : "검색 열기"}
                  aria-expanded={isMobileSearchOpen}
                  aria-controls="mobile-site-search-form"
                  onClick={toggleMobileSearch}
                ><MenuIcon name="search" size={16} />검색</button>
                <button ref={mobileCloseButtonRef} type="button" aria-label="닫기" onClick={() => closeMobileMenu(true)}><MenuIcon name="close" size={22} /></button>
              </div>
            </div>
            <SearchForm
              className="site-header__mobile-search"
              formId="mobile-site-search-form"
              hidden={!isMobileSearchOpen}
              inputRef={mobileSearchInputRef}
            />
            <nav className="drawer-shop" aria-label="모바일 주요 메뉴">
              <h3>쇼핑 바로가기</h3>
              {/* The drawer unmounts on selection. Native links still complete the navigation. */}
              <div className="drawer-shop__quick">{[STOREFRONT_DESTINATIONS.products, ...STOREFRONT_MENU.shop].map(item => (
                <a key={item.key} href={item.href} onClick={() => closeMobileMenu()}><MenuIcon name={quickIcons[item.key]} size={21} />{item.label}</a>
              ))}</div>
              <div className="drawer-shop__guides">{STOREFRONT_MENU.guides.map(item => (
                <a key={item.key} href={item.href} onClick={() => closeMobileMenu()}>{item.label}</a>
              ))}</div>
            </nav>
            <MegaMenu variant="drawer" onNavigate={() => closeMobileMenu()} />
            <nav className="drawer-account" aria-label="주문·계정">
              <h3>주문·계정</h3>
              <AccountMenu auth={auth} documentNavigation onLogout={() => closeMobileMenu(true)} onNavigate={() => closeMobileMenu()} />
              <a href={STOREFRONT_DESTINATIONS.cart.href} onClick={() => closeMobileMenu()}>장바구니 ({itemCount})</a>
              {!isMember && auth.status !== "checking" ? <a href={STOREFRONT_DESTINATIONS.orderLookup.href} onClick={() => closeMobileMenu()}>{STOREFRONT_DESTINATIONS.orderLookup.label}</a> : null}
              <a href={STOREFRONT_DESTINATIONS.help.href} onClick={() => closeMobileMenu()}>{STOREFRONT_DESTINATIONS.help.label}</a>
            </nav>
          </aside>
        </div>
      ) : null}
    </header>
  );
}
