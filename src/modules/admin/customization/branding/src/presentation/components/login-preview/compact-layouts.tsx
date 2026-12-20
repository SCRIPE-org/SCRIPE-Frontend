import type { PreviewLayoutProps } from "./layout-props";
import { LogoBox } from "./PreviewLogos";
import { CoreSlotRenderer as SlotRenderer } from "@core/components/auth-surfaces";
export function renderCornerCard({
  direction,
  bgStyle,
  logoUrl,
  companyName,
  headline,
  subtitle,
  slotConfig,
  wrapperStyle,
  overlayDiv,
  topActions,
  formContent,
  footer,
  footerSlot,
}: PreviewLayoutProps) {
  return (
    <div
      className={`login-page relative flex min-h-screen w-full ${bgStyle} selection:bg-primary/20`}
      dir={direction}
      style={wrapperStyle}
    >
      {overlayDiv}
      {topActions}
      <div className="relative z-10 hidden flex-1 flex-col justify-center px-16 lg:flex xl:px-24">
        <h1
          className="login-heading text-6xl tracking-tighter text-[var(--login-text,hsl(var(--foreground)))]"
          style={{
            fontFamily: "var(--login-font-heading, inherit)",
            fontWeight: "var(--login-weight-heading, 900)",
          }}
        >
          {headline}
        </h1>
        <p className="login-subtitle mt-4 max-w-lg text-lg text-[var(--login-text-muted,hsl(var(--muted-foreground)))]">
          {subtitle}
        </p>
        <SlotRenderer slotId="login.sidebar.content" slotConfig={slotConfig} className="mt-8" />
      </div>
      <div className="relative z-10 flex w-full items-end justify-center p-6 lg:w-auto lg:justify-end lg:p-10">
        <div
          className="login-card w-full border border-[var(--login-accent,hsl(var(--border)))]"
          style={{
            maxWidth: "var(--login-form-width, 400px)",
            borderRadius: "var(--login-radius-card, 16px)",
            padding: "var(--login-card-padding, 32px)",
            boxShadow: "var(--login-shadow-card, 0 25px 50px -12px rgba(0,0,0,.25))",
            backgroundColor: "var(--login-surface, hsl(var(--background)))",
          }}
        >
          <div className="mb-6 flex items-center gap-3">
            <LogoBox logoSrc={logoUrl} logoAlt={companyName} size="sm" />
            <span className="text-sm font-semibold text-[var(--login-text,hsl(var(--foreground)))]">
              {companyName}
            </span>
          </div>
          {formContent}
          {footer}
          {footerSlot}
        </div>
      </div>
    </div>
  );
}

export function renderFullscreenForm({
  direction,
  bgStyle,
  logoUrl,
  companyName,
  wrapperStyle,
  topActions,
  formContent,
  footer,
  footerSlot,
}: PreviewLayoutProps) {
  return (
    <div
      className={`login-page relative flex min-h-screen w-full items-center justify-center ${bgStyle} selection:bg-primary/20`}
      dir={direction}
      style={wrapperStyle}
    >
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle,var(--login-accent,hsl(var(--border)))_1px,transparent_1px)] bg-[size:24px_24px] opacity-[0.07]" />
      {topActions}
      <div
        className="relative z-10 w-full px-6"
        style={{ maxWidth: "var(--login-form-width, 400px)" }}
      >
        <div className="mb-12 flex flex-col items-center gap-3 text-center">
          <LogoBox logoSrc={logoUrl} logoAlt={companyName} />
          <h1
            className="login-heading tracking-tight text-[var(--login-text,hsl(var(--foreground)))]"
            style={{
              fontFamily: "var(--login-font-heading, inherit)",
              fontSize: "var(--login-size-headline, 1.5rem)",
              fontWeight: "var(--login-weight-heading, 600)",
            }}
          >
            {companyName}
          </h1>
        </div>
        {formContent}
        {footer}
        {footerSlot}
      </div>
    </div>
  );
}

export function renderMosaic({
  t,
  direction,
  bgStyle,
  logoUrl,
  companyName,
  wrapperStyle,
  topActions,
  formContent,
  footer,
  footerSlot,
}: PreviewLayoutProps) {
  return (
    <div
      className={`login-page relative flex min-h-screen w-full items-center justify-center ${bgStyle} selection:bg-primary/20`}
      dir={direction}
      style={wrapperStyle}
    >
      <div className="pointer-events-none absolute inset-0 grid grid-cols-6 grid-rows-4 gap-1 p-2 opacity-[0.06]">
        {Array.from({ length: 24 }).map((_, i) => (
          <div
            key={i}
            className="rounded-lg bg-[var(--login-primary,hsl(var(--primary)))]"
            style={{ opacity: 0.3 + (i % 5) * 0.15 }}
          />
        ))}
      </div>
      {topActions}
      <div
        className="login-card relative z-10 mx-4 w-full border border-[var(--login-accent,hsl(var(--border)))]"
        style={{
          maxWidth: "var(--login-form-width, 440px)",
          borderRadius: "var(--login-radius-card, 16px)",
          padding: "var(--login-card-padding, 32px)",
          boxShadow: "var(--login-shadow-card, 0 25px 50px -12px rgba(0,0,0,.25))",
          backgroundColor: "var(--login-surface, hsl(var(--background)))",
        }}
      >
        <div className="mb-8 flex flex-col items-center gap-3 text-center">
          <LogoBox logoSrc={logoUrl} logoAlt={companyName} />
          <h1
            className="login-heading tracking-tight text-[var(--login-text,hsl(var(--foreground)))]"
            style={{
              fontFamily: "var(--login-font-heading, inherit)",
              fontSize: "var(--login-size-headline, 1.5rem)",
              fontWeight: "var(--login-weight-heading, 600)",
            }}
          >
            {companyName}
          </h1>
          <p
            className="login-subtitle text-[var(--login-text-muted,hsl(var(--muted-foreground)))]"
            style={{ fontSize: "var(--login-size-subtitle, 0.875rem)" }}
          >
            {t("auth.pleaseLogin")}
          </p>
        </div>
        {formContent}
        {footer}
        {footerSlot}
      </div>
    </div>
  );
}
