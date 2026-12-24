/* Thin line icons, all drawn on the same 24 by 24 field. */
const D: Record<string, string> = {
  next: "M9 5l7 7-7 7", prev: "M15 5l-7 7 7 7", close: "M6 6l12 12M18 6L6 18",
  pause: "M9 5v14M15 5v14", play: "M8 5l11 7-11 7z",
  sound: "M4 10v4h3.5L12 18V6L7.500 10zM15.500 9a4.200 4.200 0 010 6M18 6.500a8 8 0 010 11", mute: "M4 10v4h3.500L12 18V6L7.500 10zM16 9.500l5 5M21 9.500l-5 5",
  map: "M9 4L3.500 6.500v13.500L9 17.500l6 2.500 5.500-2.500V4L15 6.500zM9 4v13.500M15 6.500V20",
  heart: "M12 20s-7.500-4.600-7.500-10.200A4.300 4.300 0 0112 7.200a4.300 4.300 0 017.500 2.600C19.500 15.400 12 20 12 20z",
  share: "M12 15V4M8 7.500L12 3.500l4 4M5 12.500V20h14v-7.500", save: "M12 4v11M8 11.500l4 4 4-4M5 20h14",
  camera: "M4 8h3.500L9 5.500h6L16.500 8H20v11H4zM12 16.500a3.500 3.500 0 100-7 3.500 3.500 0 000 7z",
  pen: "M4 20l1-4.500L16.500 4l3.500 3.500L8.500 19z M14 6.500l3.500 3.500", gear: "M12 15.200a3.200 3.200 0 100-6.400 3.200 3.200 0 000 6.400zM12 3.500v2.300M12 18.200v2.300M3.500 12h2.300M18.200 12h2.300M6 6l1.600 1.600M16.400 16.400L18 18M18 6l-1.600 1.600M7.600 16.400L6 18",
  phones: "M4.500 15v-3a7.500 7.500 0 0115 0v3M4.500 14h3v6h-3zM16.500 14h3v6h-3z", plus: "M12 5v14M5 12h14", minus: "M5 12h14",
  trash: "M5 7h14M9.500 7V4.500h5V7M7 7l.8 13h8.400L17 7", check: "M5 12.500l4.500 4.500L19 7.500", link: "M10 14a4 4 0 005.700 0l3-3a4 4 0 00-5.700-5.700l-1 1M14 10a4 4 0 00-5.700 0l-3 3a4 4 0 005.700 5.700l1-1",
  flip: "M4 9.500a8 8 0 0114-3.500l2 2M20 4v4h-4M20 14.500a8 8 0 01-14 3.500l-2-2M4 20v-4h4", again: "M5 5v5h5M5.500 10a7.500 7.500 0 111 7",
  door: "M6 21V8a6 6 0 0112 0v13M3.500 21h17M14.500 14v1.500", bag: "M5.500 8.500h13L20 20.500H4zM8.500 8.500V7a3.500 3.500 0 017 0v1.500", up: "M12 19V5M6 11l6-6 6 6", down: "M12 5v14M6 13l6 6 6-6",
  lens: "M10.500 17a6.500 6.500 0 100-13 6.500 6.500 0 000 13zM15.500 15.500L21 21", tilt: "M8 3.500h8v17H8zM4 9l-1.500 3L4 15M20 9l1.500 3L20 15", grid: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
};
export const I = ({ n, s = 22 }: { n: keyof typeof D | string; s?: number }) => (
  <svg class="i" width={s} height={s} viewBox="0 0 24 24" fill={n === "play" ? "currentColor" : "none"} stroke="currentColor" stroke-width="1.600" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d={D[n]} /></svg>
);
