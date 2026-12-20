import type { useI18n } from "@core/providers/i18n-provider";
import type { CoreLoginBranding, CoreSlotRenderer } from "@core/components/auth-surfaces";
export interface PreviewLayoutProps {
  t: ReturnType<typeof useI18n>["t"];
  direction: "rtl" | "ltr";
  bgStyle: string;
  logoUrl: string;
  companyName: string;
  headline: string;
  subtitle: string;
  footerText: string;
  isUnifiedBg: boolean;
  slotConfig: React.ComponentProps<typeof CoreSlotRenderer>["slotConfig"];
  brandingForPanel: React.ComponentProps<typeof CoreLoginBranding>["branding"];
  wrapperStyle: React.CSSProperties;
  splitWrapperStyle: React.CSSProperties;
  formSideStyle: React.CSSProperties;
  overlayDiv: React.ReactNode;
  topActions: React.ReactNode;
  formContent: React.ReactNode;
  footer: React.ReactNode;
  footerSlot: React.ReactNode;
}
