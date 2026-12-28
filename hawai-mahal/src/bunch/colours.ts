import { Color } from "three";
/** twelve colours of balloons and how many there are of each */
export type Mix = [string, number][];
export const PARTY: Mix = [["#E4173A", 15], ["#F23A5C", 13], ["#FF6B5E", 10], ["#F7468A", 12], ["#FF86B4", 10], ["#FF7322", 9], ["#FFAA1F", 9], ["#FFD23F", 7], ["#12A39C", 5], ["#2F86E4", 4], ["#8A63D6", 3], ["#FFF4E8", 6]];
export const rgb = (h: string): [number, number, number] => { const c = new Color(h); return [c.r, c.g, c.b]; };
/** picks a colour for a number from 0 to 1 */
export const pick = (m: Mix, x: number) => { const all = m.reduce((s, q) => s + q[1], 0); let y = x * all; for (let i = 0; i < m.length; i++) { y -= m[i][1]; if (y <= 0) return i; } return m.length - 1; };
let worn: Mix = PARTY;
/** the balloons of this house. A palace that somebody makes for their own person can have others */
export const mixed = () => worn; export const dress = (m: Mix) => { worn = m; };
/** a few strong ones for balloons that fly alone */
export const few = (ours: string[]) => (worn === PARTY ? ours : worn.map((q) => q[0]));
