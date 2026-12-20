import type { PreviewLayoutProps } from "./layout-props";
import { MobileLogo } from "./PreviewLogos";
import { DesktopHeading } from "./PreviewLogos";
import { LogoBox } from "./PreviewLogos";
import { CoreSlotRenderer as SlotRenderer } from "@core/components/auth-surfaces";
export function renderMagazine({
  direction,
  bgStyle,
  logoUrl,
  companyName,
  headline,
  subtitle,
  slotConfig,
  wrapperStyle,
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
      style={wrapperStyle}
    >
      <div
        className="relative hidden flex-col justify-end overflow-hidden p-16 lg:flex lg:w-3/5"
        style={{
          backgroundImage: "var(--login-bg-image, none)",
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      >
        <div className="absolute inset-0 bg-gradient-to-t from-[color:color-mix(in_srgb,var(--scripe-void)_80%,transparent)] via-[color:color-mix(in_srgb,var(--scripe-void)_40%,transparent)] to-transparent" />
        <div className="relative z-10 max-w-2xl">
          <h1
            className="login-heading text-6xl leading-[1.1] tracking-tight text-[var(--login-text,white)]"
            style={{
              fontFamily: "var(--login-font-heading, inherit)",
              fontWeight: "var(--login-weight-heading, 700)",
            }}
          >
            {headline}
          </h1>
          <p className="login-subtitle mt-4 text-lg text-[var(--login-text-muted,rgba(255,255,255,0.8))]">
            {subtitle}
          </p>
        </div>
        <SlotRenderer
          slotId="login.sidebar.content"
          slotConfig={slotConfig}
          className="relative z-10 mt-8"
        />
      </div>
      <div
        className="relative flex w-full flex-col items-center justify-center px-6 py-12 lg:w-2/5"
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

export function renderStacked({
  t,
  direction,
  bgStyle,
  logoUrl,
  companyName,
  slotConfig,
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
        className="relative w-full overflow-hidden px-8 py-12 text-center"
        style={{
          backgroundImage: "var(--login-bg-image, none)",
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      >
        <div
          className="absolute inset-0"
          style={{ backgroundColor: "var(--login-surface, hsl(var(--muted)/0.4))" }}
        />
        <div className="relative z-10 flex flex-col items-center gap-4">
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
          className="relative z-10 mt-6"
        />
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

export function renderCarousel({
  direction,
  bgStyle,
  logoUrl,
  companyName,
  headline,
  subtitle,
  slotConfig,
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
      <div className="relative hidden flex-col justify-center overflow-hidden border-e border-border bg-[var(--login-surface,hsl(var(--muted)/0.4))] p-16 lg:flex lg:w-1/2 xl:w-[55%]">
        <div className="mb-8">
          <LogoBox logoSrc={logoUrl} logoAlt={companyName} />
        </div>
        <h2
          className="login-heading text-4xl tracking-tight text-[var(--login-text,hsl(var(--foreground)))]"
          style={{
            fontFamily: "var(--login-font-heading, inherit)",
            fontWeight: "var(--login-weight-heading, 700)",
          }}
        >
          {headline}
        </h2>
        <p className="login-subtitle mt-4 text-lg text-[var(--login-text-muted,hsl(var(--muted-foreground)))]">
          {subtitle}
        </p>
        <SlotRenderer slotId="login.sidebar.content" slotConfig={slotConfig} className="mt-10" />
        <SlotRenderer
          slotId="login.sidebar.bottom"
          slotConfig={slotConfig}
          className="mt-auto pt-10"
        />
      </div>
      <div
        className="relative flex w-full flex-col items-center justify-center px-6 py-12 lg:w-1/2 xl:w-[45%]"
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

export function renderImmersive({
  direction,
  bgStyle,
  logoUrl,
  companyName,
  headline,
  subtitle,
  slotConfig,
  wrapperStyle,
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
      <div
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(to bottom right, var(--login-overlay-color, hsl(var(--background)))/0.8, transparent/0.4, var(--login-overlay-color, hsl(var(--background)))/0.8)",
          opacity: "var(--login-overlay-opacity, 0.7)",
          backdropFilter: "blur(var(--login-overlay-blur, 0px))",
        }}
      />
      {topActions}
      <div className="relative z-10 hidden flex-col justify-center px-16 lg:flex lg:w-3/5 xl:px-24">
        <h1
          className="login-heading text-7xl leading-[0.95] tracking-tighter text-[var(--login-text,hsl(var(--foreground)))]"
          style={{
            fontFamily: "var(--login-font-heading, inherit)",
            fontWeight: "var(--login-weight-heading, 900)",
          }}
        >
          {headline}
        </h1>
        <p
          className="login-subtitle mt-6 max-w-lg text-[var(--login-text-muted,hsl(var(--muted-foreground)))]"
          style={{ fontSize: "var(--login-size-subtitle, 1.25rem)" }}
        >
          {subtitle}
        </p>
        <SlotRenderer slotId="login.sidebar.content" slotConfig={slotConfig} className="mt-10" />
      </div>
      <div className="relative z-10 flex w-full flex-col items-center justify-center px-8 py-12 lg:w-2/5">
        <MobileLogo logoSrc={logoUrl} logoAlt={companyName} companyName={companyName} />
        <DesktopHeading companyName={companyName} />
        {formContent}
        {footer}
        {footerSlot}
      </div>
    </div>
  );
}
