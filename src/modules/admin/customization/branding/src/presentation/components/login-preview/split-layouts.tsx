import type { PreviewLayoutProps } from "./layout-props";
import { MobileLogo } from "./PreviewLogos";
import { DesktopHeading } from "./PreviewLogos";
import { LogoBox } from "./PreviewLogos";
import { CoreLoginBranding as LoginBranding } from "@core/components/auth-surfaces";
export function renderSplitLeft({
  direction,
  bgStyle,
  logoUrl,
  companyName,
  isUnifiedBg,
  slotConfig,
  brandingForPanel,
  splitWrapperStyle,
  formSideStyle,
  overlayDiv,
  topActions,
  formContent,
  footer,
  footerSlot,
}: PreviewLayoutProps) {
  return (
    <div
      className={`login-page flex min-h-screen w-full ${bgStyle} selection:bg-primary/20`}
      dir={direction}
      style={splitWrapperStyle}
    >
      <div
        className="relative z-10 flex w-full flex-col items-center justify-center px-6 py-12 lg:w-1/2 xl:w-[45%]"
        style={formSideStyle}
      >
        {overlayDiv}
        {topActions}
        <MobileLogo logoSrc={logoUrl} logoAlt={companyName} companyName={companyName} />
        <DesktopHeading companyName={companyName} />
        {formContent}
        {footer}
        {footerSlot}
      </div>
      <LoginBranding
        branding={brandingForPanel}
        slotConfig={slotConfig}
        position="right"
        transparent={isUnifiedBg}
      />
    </div>
  );
}

export function renderSplitRight({
  direction,
  bgStyle,
  logoUrl,
  companyName,
  isUnifiedBg,
  slotConfig,
  brandingForPanel,
  splitWrapperStyle,
  formSideStyle,
  overlayDiv,
  topActions,
  formContent,
  footer,
  footerSlot,
}: PreviewLayoutProps) {
  return (
    <div
      className={`login-page flex min-h-screen w-full ${bgStyle} selection:bg-primary/20`}
      dir={direction}
      style={splitWrapperStyle}
    >
      <LoginBranding
        branding={brandingForPanel}
        slotConfig={slotConfig}
        position="left"
        transparent={isUnifiedBg}
      />
      <div
        className="relative z-10 flex w-full flex-col items-center justify-center px-6 py-12 lg:w-1/2 xl:w-[45%]"
        style={formSideStyle}
      >
        {overlayDiv}
        {topActions}
        <MobileLogo logoSrc={logoUrl} logoAlt={companyName} companyName={companyName} />
        <DesktopHeading companyName={companyName} />
        {formContent}
        {footer}
        {footerSlot}
      </div>
    </div>
  );
}

export function renderSplitDiagonal({
  direction,
  bgStyle,
  logoUrl,
  companyName,
  slotConfig,
  brandingForPanel,
  splitWrapperStyle,
  formSideStyle,
  topActions,
  formContent,
  footer,
  footerSlot,
}: PreviewLayoutProps) {
  return (
    <div
      className={`login-page relative flex min-h-screen w-full ${bgStyle} selection:bg-primary/20`}
      dir={direction}
      style={splitWrapperStyle}
    >
      <div
        className="absolute inset-0 hidden w-[55%] lg:block"
        style={{
          clipPath: "polygon(0 0, 100% 0, 75% 100%, 0 100%)",
          backgroundColor: "var(--login-surface, hsl(var(--muted)/0.4))",
        }}
      >
        <LoginBranding branding={brandingForPanel} slotConfig={slotConfig} position="left" />
      </div>
      <div
        className="relative z-10 flex w-full flex-col items-center justify-center px-6 py-12 lg:ms-auto lg:w-[50%]"
        style={formSideStyle}
      >
        {topActions}
        <MobileLogo logoSrc={logoUrl} logoAlt={companyName} companyName={companyName} />
        <DesktopHeading companyName={companyName} />
        {formContent}
        {footer}
        {footerSlot}
      </div>
    </div>
  );
}

export function renderAsymmetric({
  direction,
  bgStyle,
  logoUrl,
  companyName,
  isUnifiedBg,
  slotConfig,
  brandingForPanel,
  splitWrapperStyle,
  formSideStyle,
  topActions,
  formContent,
  footer,
  footerSlot,
}: PreviewLayoutProps) {
  return (
    <div
      className={`login-page flex min-h-screen w-full ${bgStyle} selection:bg-primary/20`}
      dir={direction}
      style={splitWrapperStyle}
    >
      <div className="relative hidden overflow-hidden lg:flex lg:w-[60%]">
        <LoginBranding
          branding={brandingForPanel}
          slotConfig={slotConfig}
          position="left"
          transparent={isUnifiedBg}
        />
        <div className="absolute inset-y-0 end-0 w-1 bg-gradient-to-b from-transparent via-[var(--login-primary,hsl(var(--primary)))] to-transparent" />
      </div>
      <div
        className="relative flex w-full flex-col items-center justify-center px-6 py-12 lg:w-[40%]"
        style={formSideStyle}
      >
        {topActions}
        <MobileLogo logoSrc={logoUrl} logoAlt={companyName} companyName={companyName} />
        <DesktopHeading companyName={companyName} />
        {formContent}
        {footer}
        {footerSlot}
      </div>
    </div>
  );
}

export function renderSidebarCompact({
  direction,
  bgStyle,
  logoUrl,
  companyName,
  footerText,
  splitWrapperStyle,
  formSideStyle,
  topActions,
  formContent,
  footer,
  footerSlot,
}: PreviewLayoutProps) {
  return (
    <div
      className={`login-page flex min-h-screen w-full ${bgStyle} selection:bg-primary/20`}
      dir={direction}
      style={splitWrapperStyle}
    >
      <div className="hidden w-20 flex-col items-center justify-between border-e border-border bg-[var(--login-surface,hsl(var(--muted)/0.4))] py-8 lg:flex">
        <LogoBox logoSrc={logoUrl} logoAlt={companyName} size="sm" />
        <p className="rotate-180 text-[9px] text-muted-foreground/40 [writing-mode:vertical-lr]">
          {footerText}
        </p>
      </div>
      <div
        className="relative flex flex-1 flex-col items-center justify-center px-6 py-12"
        style={formSideStyle}
      >
        {topActions}
        <MobileLogo logoSrc={logoUrl} logoAlt={companyName} companyName={companyName} />
        <DesktopHeading companyName={companyName} />
        {formContent}
        {footer}
        {footerSlot}
      </div>
    </div>
  );
}
