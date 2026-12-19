import type { ReactNode } from "react";
import { AppProvider } from "@core/providers/app-provider";
import { TelemetryGate } from "@core/components/TelemetryGate";

export default function RootLayout({ children }: { children: ReactNode }) {
  const language = document.documentElement.lang === "ar" ? "ar" : "en";
  const nonce = document.getElementById("scripe-pre-paint")?.nonce;
  return (
    <>
      <AppProvider initialLanguage={language} nonce={nonce}>
        {children}
      </AppProvider>
      <TelemetryGate />
    </>
  );
}
