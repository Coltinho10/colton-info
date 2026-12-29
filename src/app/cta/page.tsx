import type { Metadata } from "next";
import { CtaMapApp } from "@/components/cta/CtaMapApp";

export const metadata: Metadata = {
  title: "CTA Live Map",
  description:
    "Interactive stylized vector map of Chicago and real-time CTA 'L' train positions, station arrival boards, and live service alerts.",
};

export default function CtaMapPage() {
  return <CtaMapApp />;
}
