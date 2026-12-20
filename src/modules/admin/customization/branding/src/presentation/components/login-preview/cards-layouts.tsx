import type { PreviewLayoutProps } from "./layout-props";
import { LogoBox } from "./PreviewLogos";
import { CoreSlotRenderer as SlotRenderer } from "@core/components/auth-surfaces";
export function renderCentered({
  t,
  direction,
  bgStyle,
  logoUrl,
  companyName,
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
      className={`login-page relative flex min-h-screen w-full flex-col items-center ${bgStyle} selection:bg-primary/20`}
      dir={direction}
      style={wrapperStyle}
    >
      {overlayDiv}
      <div className="relative z-10 flex w-full flex-1 flex-col items-center">
        {topActions}
        <div className="flex w-full max-w-lg flex-1 flex-col items-center justify-center px-6 py-24">
          <div className="mb-10 flex flex-col items-center gap-4 text-center">
            <LogoBox logoSrc={logoUrl} logoAlt={companyName} />
            <h1
              className="login-heading tracking-tight text-[var(--login-text,hsl(var(--foreground)))]"
              style={{
                fontFamily: "var(--login-font-heading, inherit)",
                fontSize: "var(--login-size-headline, 1.875rem)",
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
          <SlotRenderer
            slotId="login.sidebar.content"
            slotConfig={slotConfig}
            className="mb-8 w-full"
          />
          {formContent}
          {footer}
          {footerSlot}
        </div>
      </div>
    </div>
  );
}

export function renderMinimal({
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
      className={`login-page flex min-h-screen w-full flex-col items-center justify-center ${bgStyle} selection:bg-primary/20`}
      dir={direction}
      style={wrapperStyle}
    >
      {topActions}
      <div className="w-full max-w-[380px] px-6">
        <div className="mb-10 flex flex-col items-center gap-3 text-center">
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

export function renderFloating({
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
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,hsl(var(--border))_1px,transparent_1px),linear-gradient(to_bottom,hsl(var(--border))_1px,transparent_1px)] bg-[size:4rem_4rem] opacity-20 [mask-image:radial-gradient(ellipse_60%_50%_at_50%_50%,#000_70%,transparent_100%)]" />
      {topActions}
      <div
        className="login-card relative z-10 mx-4 w-full border border-[var(--login-border,hsl(var(--border)))]"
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

export function renderBrandedFull({
  direction,
  bgStyle,
  logoUrl,
  companyName,
  wrapperStyle,
  overlayDiv,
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
      {overlayDiv}
      {topActions}
      <div
        className="login-card border-[var(--login-border,hsl(var(--border)))]/50 relative z-10 mx-4 w-full max-w-[480px] border backdrop-blur-xl"
        style={{
          borderRadius: "var(--login-radius-card, 16px)",
          padding: "var(--login-card-padding, 32px)",
          boxShadow: "var(--login-shadow-card, 0 25px 50px -12px rgba(0,0,0,.25))",
          backgroundColor:
            "color-mix(in srgb, var(--login-surface, hsl(var(--background))) 95%, transparent)",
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
        </div>
        {formContent}
        {footer}
        {footerSlot}
      </div>
    </div>
  );
}
