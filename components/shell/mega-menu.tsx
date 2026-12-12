"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { STOREFRONT_DESTINATIONS, STOREFRONT_MENU } from "../../lib/navigation/storefront-menu";
import { TRIAL_MAX_PRICE_WON } from "../../lib/navigation/menu-state";
import { MenuIcon } from "./menu-icon";

const groups = [
  { key: "categories", tab: "상품 종류", heading: "상품 카테고리", icon: "grid", listClass: "mega-menu__link-list", items: STOREFRONT_MENU.categories },
  { key: "concerns", tab: "건강 고민", heading: "건강 고민", icon: "heart", listClass: "mega-menu__concerns", items: STOREFRONT_MENU.concerns },
  { key: "ages", tab: "연령별", heading: "연령별 추천", icon: "people", listClass: "mega-menu__age-list", items: STOREFRONT_MENU.ages },
] as const;

export function MegaMenu({ id, onNavigate, variant = "dropdown" }: {
  id?: string;
  onNavigate: () => void;
  variant?: "dropdown" | "drawer";
}) {
  const [selected, setSelected] = useState(0);
  const tabs = useRef<Array<HTMLButtonElement | null>>([]);
  const drawer = variant === "drawer";
  const prefix = id ?? variant;
  const trialAmount = TRIAL_MAX_PRICE_WON % 10000 === 0 ? (TRIAL_MAX_PRICE_WON / 10000) + "만원" : TRIAL_MAX_PRICE_WON.toLocaleString("ko-KR") + "원";

  const moveTab = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    let next: number;
    switch (event.key) {
      case "ArrowLeft": next = (index + groups.length - 1) % groups.length; break;
      case "ArrowRight": next = (index + 1) % groups.length; break;
      case "Home": next = 0; break;
      case "End": next = groups.length - 1; break;
      default: return;
    }
    event.preventDefault();
    setSelected(next);
    tabs.current[next]?.focus();
  };

  return (
    <section id={id} className={`mega-menu mega-menu--${variant}`} aria-label="전체 카테고리 메뉴">
      <div className="mega-menu__intro">
        <h2>조건별 상품 찾기</h2>
        {!drawer && <a href={STOREFRONT_DESTINATIONS.products.href} onClick={onNavigate}>전체 상품 보기 <MenuIcon name="arrow" size={16} /></a>}
      </div>
      {drawer && (
        <div role="tablist" aria-label="상품을 찾는 기준" className="mega-menu__tabs">
          {groups.map((g, i) => (
            <button type="button" key={g.key} role="tab" id={`${prefix}-tab-${g.key}`} aria-controls={`${prefix}-panel-${g.key}`}
              aria-selected={selected === i} tabIndex={selected === i ? 0 : -1} ref={el => { tabs.current[i] = el; }}
              onKeyDown={event => moveTab(event, i)} onClick={() => setSelected(i)}>{g.tab}</button>
          ))}
        </div>
      )}
      <div className="mega-menu__content">
        {groups.map((g, i) => (
          <div className="mega-menu__group" key={g.key} id={`${prefix}-panel-${g.key}`}
            role={drawer ? "tabpanel" : undefined} aria-labelledby={drawer ? `${prefix}-tab-${g.key}` : undefined} hidden={drawer && i !== selected}>
            {!drawer && <h2><MenuIcon name={g.icon} size={18} />{g.heading}</h2>}
            <ul className={g.listClass}>
              {g.items.map(item => <li key={item.key}><a href={item.href} onClick={onNavigate}>{item.label}</a></li>)}
            </ul>
          </div>
        ))}
      </div>
      <a className="mega-menu__promotion" href={STOREFRONT_DESTINATIONS.trial.href} onClick={onNavigate}>
        <MenuIcon name="gift" /><span>첫 구매 추천</span><strong>{trialAmount} 이하 상품</strong><MenuIcon name="arrow" size={16} />
      </a>
    </section>
  );
}
