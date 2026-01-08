import type { Metadata } from "next";

import HondurasExportExperience from "@/components/export/HondurasExportExperience";

export const metadata: Metadata = {
  title: "Honduras Vehicle Sourcing & Shipping",
  description:
    "Two clear flows to source vehicles from the U.S. or ship cars you already own to Honduras with transparent pricing and tracking.",
};

export default function HondurasExportPage() {
  return <HondurasExportExperience />;
}
