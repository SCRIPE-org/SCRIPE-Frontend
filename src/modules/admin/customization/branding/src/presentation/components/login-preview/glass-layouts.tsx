import type { PreviewLayoutProps } from "./layout-props";
import { LogoBox } from "./PreviewLogos";
export function renderOverlay({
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
      <div
        className="login-overlay absolute inset-0"
        style={{
          backgroundColor: "var(--login-overlay-color, hsl(var(--background)))",
          opacity: "var(--login-overlay-opacity, 0.7)",
          backdropFilter: "blur(var(--login-overlay-blur, 6px))",
        }}
      />
      {topActions}
      <div
        className="login-card border-[var(--login-accent,hsl(var(--border)))]/30 relative z-10 mx-4 w-full border backdrop-blur-2xl"
        style={{
          maxWidth: "var(--login-form-width, 420px)",
          borderRadius: "var(--login-radius-card, 24px)",
          padding: "var(--login-card-padding, 32px)",
          boxShadow: "var(--login-shadow-card, 0 25px 50px -12px rgba(0,0,0,.25))",
          backgroundColor:
            "color-mix(in srgb, var(--login-surface, hsl(var(--background))) 85%, transparent)",
        }}
      >
        <div
          className="from-[var(--login-primary,hsl(var(--primary)))]/20 to-[var(--login-primary,hsl(var(--primary)))]/10 pointer-events-none absolute -inset-px bg-gradient-to-b via-transparent"
          style={{ borderRadius: "var(--login-radius-card, 24px)" }}
        />
        <div className="relative z-10">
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
    </div>
  );
}

export function renderGlassMorphism({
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
      <div
        className="login-overlay absolute inset-0"
        style={{
          backgroundColor: "var(--login-overlay-color, hsl(var(--background)))",
          opacity: "var(--login-overlay-opacity, 0.5)",
          backdropFilter: "blur(var(--login-overlay-blur, 2px))",
        }}
      />
      <div className="bg-[var(--login-primary,hsl(var(--primary)))]/20 pointer-events-none absolute start-1/4 top-1/4 h-64 w-64 rounded-full blur-[100px]" />
      <div className="bg-[var(--login-primary,hsl(var(--primary)))]/15 pointer-events-none absolute bottom-1/4 end-1/4 h-48 w-48 rounded-full blur-[80px]" />
      {topActions}
      <div
        className="relative z-10 mx-4 w-full"
        style={{ maxWidth: "var(--login-form-width, 440px)" }}
      >
        <div
          className="login-card border-[var(--login-accent,hsl(var(--border)))]/20 border backdrop-blur-3xl"
          style={{
            maxWidth: "var(--login-form-width, 440px)",
            borderRadius: "var(--login-radius-card, 24px)",
            padding: "var(--login-card-padding, 40px)",
            boxShadow: "var(--login-shadow-card, 0 25px 50px -12px rgba(0,0,0,.25))",
            backgroundColor:
              "color-mix(in srgb, var(--login-surface, hsl(var(--background))) 70%, transparent)",
          }}
        >
          <div
            className="from-[var(--login-primary,hsl(var(--primary)))]/30 to-[var(--login-primary,hsl(var(--primary)))]/15 pointer-events-none absolute -inset-px bg-gradient-to-br via-transparent"
            style={{ borderRadius: "var(--login-radius-card, 24px)" }}
          />
          <div className="relative z-10">
            <div className="mb-8 flex flex-col items-center gap-3 text-center">
              <LogoBox logoSrc={logoUrl} logoAlt={companyName} />
              <h1
                className="login-heading tracking-tight text-[var(--login-text,hsl(var(--foreground)))]"
                style={{
                  fontFamily: "var(--login-font-heading, inherit)",
                  fontSize: "var(--login-size-headline, 1.5rem)",
                  fontWeight: "var(--login-weight-heading, 700)",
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
      </div>
    </div>
  );
}

export function renderSpotlight({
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
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background: `radial-gradient(ellipse 50% 60% at 50% 50%, var(--login-primary, hsl(var(--primary)))/0.12 0%, transparent 70%)`,
        }}
      />
      {topActions}
      <div
        className="login-card relative z-10 mx-4 w-full border border-[var(--login-accent,hsl(var(--border)))]"
        style={{
          maxWidth: "var(--login-form-width, 420px)",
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
