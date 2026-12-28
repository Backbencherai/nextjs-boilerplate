/* Thin line icons, all drawn on the same 24 by 24 field. */
const D = {
  next: "M9 5l7 7-7 7", prev: "M15 5l-7 7 7 7", close: "M6 6l12 12M18 6L6 18", down: "M12 5v14M6 13l6 6 6-6", check: "M5 12.500l4.500 4.500L19 7.500", plus: "M12 5v14M5 12h14", minus: "M5 12h14",
  sound: "M4 10v4h3.500L12 18V6L7.500 10zM15.500 9a4.200 4.200 0 010 6M18 6.500a8 8 0 010 11", mute: "M4 10v4h3.500L12 18V6L7.500 10zM16 9.500l5 5M21 9.500l-5 5", play: "M8 5l11 7-11 7z", pause: "M9 5v14M15 5v14",
  heart: "M12 20.500S4.500 15.600 4.500 9.900A4.300 4.300 0 0112 7.300a4.300 4.300 0 017.500 2.600c0 5.700-7.500 10.600-7.500 10.600z", beat: "M3 12.500h4l2-5 3.500 10 2.500-7 1.500 2H21",
  words: "M4 5.500h16v11H11l-4 3.500v-3.500H4zM8 9.500h8M8 12.800h5", letter: "M4 6.500h16v11.500H4zM4.500 7l7.500 6 7.500-6", pen: "M4 20l1-4.500L16.500 4l3.500 3.500L8.500 19zM14 6.500l3.500 3.500", camera: "M4 8h3.500L9 5.500h6L16.500 8H20v11H4zM12 16.500a3.500 3.500 0 100-7 3.500 3.500 0 000 7z",
  gem: "M7.500 5h9L21 10l-9 10L3 10zM3 10h18M9 10l3 10 3-10-3-5z", menu: "M4 7.500h16M4 12h16M4 16.500h10", again: "M5 5v5h5M5.500 10a7.500 7.500 0 111 7", share: "M12 15V4M8 7.500L12 3.500l4 4M5 12.500V20h14v-7.500", save: "M12 4v11M8 11.500l4 4 4-4M5 20h14",
  image: "M4 5h16v14H4zM4 16l5-5 4 4 2.500-2.500L20 17M15.500 9.500h.01", trash: "M5 7h14M9.500 7V4.500h5V7M7 7l.8 13h8.400L17 7", flip: "M4 9.500a8 8 0 0114-3.500l2 2M20 4v4h-4M20 14.500a8 8 0 01-14 3.500l-2-2M4 20v-4h4", bag: "M5.500 8.500h13L20 20.500H4zM8.500 8.500V7a3.500 3.500 0 017 0v1.500", print: "M7 9V4h10v5M7 17H4V9h16v8h-3M7 14h10v6H7z", link: "M10 14a4 4 0 005.700 0l3-3a4 4 0 00-5.700-5.700l-1 1M14 10a4 4 0 00-5.700 0l-3 3a4 4 0 005.700 5.700l1-1", finger: "M9 21v-3l-3.500-5a1.500 1.500 0 012.400-1.800L9.500 13V5a1.500 1.500 0 013 0v6l4.500 1a2 2 0 011.500 2l-.8 7",
  grid: "M4.500 4h6v6.500h-6zM13.500 4h6v6.500h-6zM4.500 13.500h6V20h-6zM13.500 13.500h6V20h-6z",
  code: "M4 4h6.500v6.500H4zM13.500 4H20v6.500h-6.500zM4 13.500h6.500V20H4zM13.500 13.500h2.500V16h-2.500zM19.500 13.500H20M13.500 19.500V20M17.500 17.500H20V20h-2.500z",
} as const;
export type Icon = keyof typeof D;
export const I = ({ n, s = 22 }: { n: Icon; s?: number }) => <svg class="i" width={s} height={s} viewBox="0 0 24 24" fill={n === "play" ? "currentColor" : "none"} stroke="currentColor" stroke-width={1.7} stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d={D[n]} /></svg>;
