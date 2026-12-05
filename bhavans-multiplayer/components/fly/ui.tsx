"use client";
/* Sky for Two's icon set: one family of line icons (Lucide, ISC licence) instead of emoji, so the interface reads
   cleanly and the same on every phone. */
import {
  Camera,
  CarFront,
  Clapperboard,
  Clock,
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSnow,
  CloudSun,
  DoorOpen,
  Flame,
  Hand,
  Heart,
  HeartHandshake,
  MessageCircle,
  Moon,
  Plane,
  Radio,
  Sparkles,
  Sun,
  Sunrise,
  Sunset,
  TrainFront,
  TriangleAlert,
  Users,
  Waves,
  Zap,
  type LucideIcon,
  type LucideProps,
} from "lucide-react";
import type { TimeMode, WxMode } from "@/lib/couple/types";
import type { WxKind } from "./live";

export type Mode = "plane" | "car" | "train";
export const MODE_ICON: Record<Mode, LucideIcon> = { plane: Plane, car: CarFront, train: TrainFront };
export const WX_ICON: Record<WxKind, LucideIcon> = { clear: Sun, partly: CloudSun, cloudy: Cloud, fog: CloudFog, drizzle: CloudDrizzle, rain: CloudRain, storm: CloudLightning, snow: CloudSnow };
export const TIME_ICON: Record<TimeMode, LucideIcon> = { live: Clock, dawn: Sunrise, day: Sun, sunset: Sunset, night: Moon };
export const WXMODE_ICON: Record<WxMode, LucideIcon> = { live: Radio, clear: Sun, cloudy: Cloud, rain: CloudRain, snow: CloudSnow, storm: CloudLightning };
export const GFX_ICON: Record<string, LucideIcon> = { ultra: Clapperboard, high: Sparkles, fast: Zap };

/** The little filled heart between your names. */
export function HeartMark({ size = 14, className = "", ...rest }: LucideProps & { size?: number }) {
  return <Heart size={size} fill="currentColor" strokeWidth={0} className={`sk-heart ${className}`} aria-label="loves" {...rest} />;
}

/** An icon sized for buttons and chips. */
export function Ico({ i: I, size = 18, ...rest }: { i: LucideIcon; size?: number } & LucideProps) {
  return <I size={size} strokeWidth={1.75} aria-hidden {...rest} />;
}

/** Game messages still name their icon with an emoji; the HUD draws the matching line icon instead. */
const TOAST: Record<string, [LucideIcon, boolean?]> = {
  "✈️": [Plane],
  "🚗": [CarFront],
  "🚆": [TrainFront],
  "🚉": [DoorOpen],
  "💬": [MessageCircle],
  "🏮": [Flame],
  "👋": [Hand],
  "🤝": [Users],
  "📸": [Camera],
  "🌊": [Waves],
  "💥": [TriangleAlert],
  "😘": [Heart, true],
  "❤️": [Heart, true],
  "💗": [Heart, true],
  "💞": [HeartHandshake],
};
export function ToastIcon({ icon }: { icon: string }) {
  const [I, filled] = TOAST[icon] ?? [Sparkles];
  return <I size={16} strokeWidth={filled ? 0 : 1.9} fill={filled ? "currentColor" : "none"} className={`sk-toast-ico${filled ? " fill" : ""}`} aria-hidden />;
}

/** The arrow at the screen edge that points to your partner. */
export function PointerTip() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden>
      <path d="M3.5 3.5 21 12 3.5 20.5 7.5 12Z" fill="currentColor" stroke="#fff" strokeWidth="1.2" strokeLinejoin="round" />
    </svg>
  );
}
