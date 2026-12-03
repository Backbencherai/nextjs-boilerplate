"use client";
import dynamic from "next/dynamic";

const FlyPage = dynamic(() => import("@/components/fly/Fly").then((m) => m.FlyPage), {
  ssr: false,
  loading: () => <div style={{ position: "fixed", inset: 0, background: "#0d1638", color: "#fff", display: "grid", placeItems: "center", fontFamily: "Nunito, sans-serif" }}>Opening your sky…</div>,
});

export default function Page() {
  return <FlyPage />;
}
