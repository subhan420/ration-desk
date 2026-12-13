import type { Metadata } from "next";
import "./globals.css";
import { ClearLegacyData } from "@/components/clear-local-data";
import { DeskRoleProvider } from "@/components/desk-role-provider";
import { getDeskRole } from "@/lib/db";

export const metadata: Metadata = {
  title: "Ration Desk",
  description: "Monthly ration distribution for a welfare desk",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const role = await getDeskRole().catch(() => null);
  return (
    <html lang="en">
      <body><ClearLegacyData /><DeskRoleProvider role={role}>{children}</DeskRoleProvider></body>
    </html>
  );
}
