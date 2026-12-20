import type { PreviewLayoutProps } from "./layout-props";
import { MobileLogo } from "./PreviewLogos";
import { LogoBox } from "./PreviewLogos";
import { CoreSlotRenderer as SlotRenderer } from "@core/components/auth-surfaces";
import { LanguageSwitcher } from "@core/ui/layout/common/language-switcher";
import { ThemeSwitcher } from "@core/ui/layout/common/theme-switcher";
export function renderDualPanel({
  direction,
  bgStyle,
  logoUrl,
  companyName,
  headline,
  subtitle,
  slotConfig,
  splitWrapperStyle,
  formSideStyle,
  formContent,
  footer,
  footerSlot,
}: PreviewLayoutProps) {
  return (
    <div
      className={`login-page flex min-h-screen w-full flex-col ${bgStyle} selection:bg-primary/20`}
      dir={direction}
      style={splitWrapperStyle}
    >
      <div
        className="flex items-center justify-between border-b border-border px-8 py-4"
        style={{ backgroundColor: "var(--login-surface, hsl(var(--muted)/0.4))" }}
      >
        <div className="flex items-center gap-3">
          <LogoBox logoSrc={logoUrl} logoAlt={companyName} size="sm" />
          <span className="text-sm font-semibold text-[var(--login-text,hsl(var(--foreground)))]">
            {companyName}
          </span>
        </div>
        <div className="flex gap-1">
          <LanguageSwitcher />
          <ThemeSwitcher />
        </div>
      </div>
      <div className="flex flex-1">
        <div
          className="hidden flex-col justify-center border-e border-border px-12 lg:flex lg:w-1/2 xl:px-16"
          style={{ backgroundColor: "var(--login-surface, hsl(var(--muted)/0.2))" }}
        >
          <h2
            className="login-heading tracking-tight text-[var(--login-text,hsl(var(--foreground)))]"
            style={{
              fontFamily: "var(--login-font-heading, inherit)",
              fontSize: "var(--login-size-headline, 1.875rem)",
              fontWeight: "var(--login-weight-heading, 700)",
            }}
          >
            {headline}
          </h2>
          <p
            className="login-subtitle mt-3 text-[var(--login-text-muted,hsl(var(--muted-foreground)))]"
            style={{ fontSize: "var(--login-size-subtitle, 1rem)" }}
          >
            {subtitle}
          </p>
          <SlotRenderer slotId="login.sidebar.content" slotConfig={slotConfig} className="mt-10" />
        </div>
        <div
          className="flex flex-1 flex-col items-center justify-center px-6 py-12"
          style={formSideStyle}
        >
          <MobileLogo logoSrc={logoUrl} logoAlt={companyName} companyName={companyName} />
          {formContent}
          {footer}
          {footerSlot}
        </div>
      </div>
    </div>
  );
}

export function renderVerticalSplit({
  direction,
  bgStyle,
  logoUrl,
  companyName,
  headline,
  subtitle,
  wrapperStyle,
  formSideStyle,
  topActions,
  formContent,
  footer,
  footerSlot,
}: PreviewLayoutProps) {
  return (
    <div
      className={`login-page flex min-h-screen w-full flex-col ${bgStyle} selection:bg-primary/20`}
      dir={direction}
      style={wrapperStyle}
    >
      {topActions}
      <div
        className="relative flex flex-1 flex-col items-center justify-center px-8 py-16 text-center"
        style={{
          backgroundImage: "var(--login-bg-image, none)",
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      >
        <div
          className="absolute inset-0"
          style={{ backgroundColor: "var(--login-surface, hsl(var(--muted)/0.6))" }}
        />
        <div className="relative z-10 flex flex-col items-center gap-4">
          <LogoBox logoSrc={logoUrl} logoAlt={companyName} size="lg" />
          <h1
            className="login-heading text-4xl tracking-tight text-[var(--login-text,hsl(var(--foreground)))]"
            style={{
              fontFamily: "var(--login-font-heading, inherit)",
              fontWeight: "var(--login-weight-heading, 700)",
            }}
          >
            {headline}
          </h1>
          <p
            className="login-subtitle text-[var(--login-text-muted,hsl(var(--muted-foreground)))]"
            style={{ fontSize: "var(--login-size-subtitle, 1rem)" }}
          >
            {subtitle}
          </p>
        </div>
        <div className="absolute -bottom-px end-0 start-0 h-1 bg-gradient-to-r from-transparent via-[var(--login-primary,hsl(var(--primary)))] to-transparent" />
      </div>
      <div
        className="flex flex-1 flex-col items-center justify-center px-6 py-12"
        style={formSideStyle}
      >
        {formContent}
        {footer}
        {footerSlot}
      </div>
    </div>
  );
}

export function renderGradientWave({
  direction,
  bgStyle,
  logoUrl,
  companyName,
  subtitle,
  wrapperStyle,
  formSideStyle,
  topActions,
  formContent,
  footer,
  footerSlot,
}: PreviewLayoutProps) {
  return (
    <div
      className={`login-page flex min-h-screen w-full flex-col ${bgStyle} selection:bg-primary/20`}
      dir={direction}
      style={wrapperStyle}
    >
      {topActions}
      <div
        className="relative flex flex-col items-center justify-center px-8 pb-24 pt-20 text-center"
        style={{ backgroundColor: "var(--login-surface, hsl(var(--muted)/0.4))" }}
      >
        <LogoBox logoSrc={logoUrl} logoAlt={companyName} />
        <h1
          className="login-heading mt-6 tracking-tight text-[var(--login-text,hsl(var(--foreground)))]"
          style={{
            fontFamily: "var(--login-font-heading, inherit)",
            fontSize: "var(--login-size-headline, 2.25rem)",
            fontWeight: "var(--login-weight-heading, 700)",
          }}
        >
          {companyName}
        </h1>
        <p
          className="login-subtitle mt-3 text-[var(--login-text-muted,hsl(var(--muted-foreground)))]"
          style={{ fontSize: "var(--login-size-subtitle, 1rem)" }}
        >
          {subtitle}
        </p>
        <svg
          className="absolute -bottom-1 start-0 w-full"
          viewBox="0 0 1440 100"
          preserveAspectRatio="none"
          style={{ height: "60px" }}
        >
          <path
            d="M0,40 C360,100 720,0 1080,60 C1260,80 1380,50 1440,40 L1440,100 L0,100 Z"
            fill="var(--login-bg, hsl(var(--background)))"
          />
        </svg>
      </div>
      <div
        className="flex flex-1 flex-col items-center justify-center px-6 py-12"
        style={formSideStyle}
      >
        {formContent}
        {footer}
        {footerSlot}
      </div>
    </div>
  );
}
