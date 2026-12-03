/* Live game state shared by the 3D scene and the HUD without React re-renders. */
import * as THREE from "three";
import type { Celestial, Palette } from "./sky";
import type { Weather } from "./live";

export const S = {
  /** what the camera follows (my plane, or my partner's when riding along) */
  focus: new THREE.Vector3(0, 30, 0),
  wind: new THREE.Vector3(2, 0, 1), // m/s, the way the air moves
  windKmh: 10,
  gust: 0,
  cel: null as Celestial | null,
  pal: null as Palette | null,
  wx: null as Weather | null,
  night: 0,
  rain: 0,
  snow: 0,
  storm: 0,
  murk: 0,
  cloud: 0.3,
  /** lightning flash 0..1 */
  flash: 0,
  time: 0,
  mobile: false,
  /** partner's plane position this frame (for markers and the together meter) */
  partner: new THREE.Vector3(),
  partnerOn: false,
  partnerQ: new THREE.Quaternion(),
};
