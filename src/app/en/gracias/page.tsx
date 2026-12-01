import type { Metadata } from "next";
import { GraciasBody } from "../../gracias/page";

export const metadata: Metadata = {
  title: "Your purchases",
  description: "See the licence key of the CountPips purchases made in this browser again.",
  robots: { index: false, follow: false },
};

export default function GraciasEnPage() {
  return <GraciasBody />;
}
