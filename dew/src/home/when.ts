/* The hours of the garden, and which one it is now. */
export type When = "night" | "dawn" | "rise" | "day" | "gold" | "lights";
export const WHENS: [When, string][] = [["dawn", "First light"], ["rise", "Morning"], ["day", "Noon"], ["gold", "Golden hour"], ["lights", "Evening"], ["night", "Night"]];
export const clock = () => { const d = new Date(); return d.getHours() + d.getMinutes() / 60; };
export const whenIs = (h = clock()): When => (h < 4.7 || h >= 21.7 ? "night" : h < 6.4 ? "dawn" : h < 10.2 ? "rise" : h < 16.2 ? "day" : h < 18.8 ? "gold" : "lights");
/** seconds until the next full minute, and how far this one is */
export const minute = () => { const q = (Date.now() % 60000) / 1000; return { left: 60 - q, q }; };
