import { Vector3 } from "three";
import { MOOD, mix2, type Mood } from "../story/mood";

/* The hour of the day at her place, and the light that belongs to it. */
export type When = "night" | "dawn" | "rise" | "day" | "gold" | "lights";
export const WHENS: [When, string][] = [["dawn", "First light"], ["rise", "Morning"], ["day", "Noon"], ["gold", "Golden hour"], ["lights", "Evening"], ["night", "Night"]];
export const clock = () => { const d = new Date(); return d.getHours() + d.getMinutes() / 60; };
export const whenIs = (h = clock()): When => (h < 4.7 || h >= 21.7 ? "night" : h < 6.4 ? "dawn" : h < 10.2 ? "rise" : h < 16.2 ? "day" : h < 18.8 ? "gold" : "lights");
export type Light = { mood: Mood; /** the lamp next to the board */ lamp: number; ex: number; glow: number; /** how bright the photos are */ pic: number; /** the words on it are light */ dark: boolean };
const DAWN = mix2(MOOD.dusk, MOOD.morning, .42), LAMP: Mood = { ...MOOD.night, sun: new Vector3(.20, .26, .52), fill: new Vector3(.24, .25, .46), low: new Vector3(.10, .09, .22) }, EVE = mix2(MOOD.dusk, LAMP, .35);
export function lightOf(w: When): Light {
  if (w === "night") return { mood: LAMP, lamp: 1, ex: .22, glow: .12, pic: .78, dark: true };
  if (w === "lights") return { mood: EVE, lamp: .78, ex: .22, glow: .10, pic: .84, dark: true };
  if (w === "dawn") return { mood: DAWN, lamp: .16, ex: .22, glow: .08, pic: .88, dark: false };
  return { mood: w === "rise" ? MOOD.morning : w === "gold" ? MOOD.golden : MOOD.day, lamp: 0, ex: w === "gold" ? .205 : .2, glow: .06, pic: 1, dark: false };
}
/** the colour of the lamp */
export const WARM = new Vector3(1, .60, .28);
