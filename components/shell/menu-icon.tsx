type IconName = "menu" | "grid" | "heart" | "people" | "search" | "close" | "down" | "arrow" | "gift" | "award" | "sprout" | "tag";

const paths: Record<IconName, string> = {
  menu: "M3 5h14M3 10h14M3 15h14",
  grid: "M3 3h5v5H3zM12 3h5v5h-5zM3 12h5v5H3zM12 12h5v5h-5z",
  heart: "M10 17 3.8 11A4.6 4.6 0 0 1 10 4.3 4.6 4.6 0 0 1 16.2 11Z",
  people: "M12 6a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM3 17c0-3.3 2.7-5.4 6-5.4s6 2.1 6 5.4M15 4a3 3 0 0 1 0 5.5M16 12c1.6.6 2.5 2.2 2.5 4",
  search: "M14.5 8.5a6 6 0 1 1-12 0 6 6 0 1 1 12 0Zm-1.5 4.6 4.7 4.6",
  close: "m5 5 10 10M15 5 5 15",
  down: "m5.5 8 4.5 4.5L14.5 8",
  arrow: "M3 10h13m-5.5-5.5L16 10l-5.5 5.5",
  gift: "M3 8h14v4H3zM4.5 12v5h11v-5M10 8v9M10 8c-4.9.4-6.3-1.8-5.3-3.7C6.1 2 9.3 4.5 10 8Zm0 0c4.9.4 6.3-1.8 5.3-3.7C13.9 2 10.7 4.5 10 8Z",
  award: "M14.5 7.7a4.5 4.5 0 1 1-9 0 4.5 4.5 0 1 1 9 0ZM7 11.3 5.3 17l3-1.4 1.7 2L11.5 12M12.7 11l2.4 5.7-2.8-.8",
  sprout: "M10 17v-5M10 13C5 13 2.7 10.4 3 6.3c4.8-.3 7.2 1.8 7 6.7Zm0-2c.2-4.6 2.4-7 7.4-7-.1 5-2.4 7.2-7.4 7Z",
  tag: "m3 3 6.7.2 7 7a1.4 1.4 0 0 1 0 2l-4.5 4.5a1.4 1.4 0 0 1-2 0l-7-7Z M6.9 6.9h.2",
};

export function MenuIcon({ name, size = 18 }: { name: IconName; size?: number }) {
  return <svg viewBox="0 0 20 20" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.6"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d={paths[name]} /></svg>;
}
