"use client";
import dynamic from "next/dynamic";

const FlyPage = dynamic(() => import("@/components/fly/Fly").then((m) => m.FlyPage), {
  ssr: false,
  loading: () => <div style={{ position: "fixed", inset: 0, background: "#0a1024", color: "rgba(255,255,255,.8)", display: "grid", placeItems: "center", fontFamily: "'Inter Variable', system-ui, sans-serif", fontSize: 15, letterSpacing: "-0.01em" }}>Opening your sky…</div>,
});

export default function Page() {
  return <FlyPage />;
}
