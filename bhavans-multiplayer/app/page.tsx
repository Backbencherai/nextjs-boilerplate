"use client";
import dynamic from "next/dynamic";

const Landing = dynamic(() => import("@/components/fly/Landing").then((m) => m.Landing), {
  ssr: false,
  loading: () => <div style={{ position: "fixed", inset: 0, background: "linear-gradient(180deg,#0a1024,#1c2a55 55%,#3b3a6b)" }} />,
});

export default function Page() {
  return <Landing />;
}
