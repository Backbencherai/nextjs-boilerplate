"use client";
import dynamic from "next/dynamic";

const Landing = dynamic(() => import("@/components/fly/Landing").then((m) => m.Landing), {
  ssr: false,
  loading: () => <div style={{ position: "fixed", inset: 0, background: "linear-gradient(180deg,#0d1638,#2b3c7a 55%,#8f6fb0)" }} />,
});

export default function Page() {
  return <Landing />;
}
