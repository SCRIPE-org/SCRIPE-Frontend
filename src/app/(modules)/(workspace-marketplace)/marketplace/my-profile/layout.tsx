import type { Metadata } from "@core/routing/metadata";

export const metadata: Metadata = {
  title: "My Profile | Marketplace",
  description: "Manage your developer profile and organization details.",
};

export default function VendorProfileLayout({ children }: { children: React.ReactNode }) {
  return children;
}
