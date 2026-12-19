import type { Metadata } from "@core/routing/metadata";

export const metadata: Metadata = {
  title: "My Earnings | Marketplace",
  description: "View your sales, payouts, and financial reports.",
};

export default function VendorEarningsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
