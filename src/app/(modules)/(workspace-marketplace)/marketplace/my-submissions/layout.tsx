import type { Metadata } from "@core/routing/metadata";

export const metadata: Metadata = {
  title: "My Submissions | Marketplace",
  description: "Manage your app submissions and reviews.",
};

export default function VendorSubmissionsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
