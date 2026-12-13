import type { Metadata } from "next";
import "./globals.css";
import { ClearLegacyData } from "@/components/clear-local-data";

export const metadata: Metadata = {
  title: "Ration Desk",
  description: "Monthly ration distribution for a welfare desk",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body><ClearLegacyData />{children}</body>
    </html>
  );
}
