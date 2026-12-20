import { useI18n } from "@core/providers/i18n-provider";
import Image from "@core/routing/image";
export function MobileLogo({
  logoSrc,
  logoAlt,
  companyName,
}: {
  logoSrc: string;
  logoAlt: string;
  companyName: string;
}) {
  return (
    <div className="mb-12 flex flex-col items-center gap-4 lg:hidden">
      <LogoBox logoSrc={logoSrc} logoAlt={logoAlt} size="lg" />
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
    </div>
  );
}

export function DesktopHeading({ companyName }: { companyName: string }) {
  const { t } = useI18n();
  return (
    <div
      className="mb-10 hidden w-full text-center lg:block lg:text-start"
      style={{ maxWidth: "var(--login-form-width, 380px)" }}
    >
      <h2
        className="login-heading tracking-tight text-[var(--login-text,hsl(var(--foreground)))]"
        style={{
          fontFamily: "var(--login-font-heading, inherit)",
          fontSize: "var(--login-size-headline, 1.875rem)",
          fontWeight: "var(--login-weight-heading, 600)",
        }}
      >
        {companyName}
      </h2>
      <p
        className="login-subtitle mt-2 text-[var(--login-text-muted,hsl(var(--muted-foreground)))]"
        style={{ fontSize: "var(--login-size-subtitle, 0.9375rem)" }}
      >
        {t("auth.pleaseLogin")}
      </p>
    </div>
  );
}

export function LogoBox({
  logoSrc,
  logoAlt,
  size = "md",
}: {
  logoSrc: string;
  logoAlt: string;
  size?: "sm" | "md" | "lg";
}) {
  const sizeClasses = size === "lg" ? "h-24 w-24" : size === "sm" ? "h-12 w-12" : "h-16 w-16";
  return (
    <div
      className={`login-logo flex items-center justify-center overflow-hidden border border-border bg-background shadow-sm ${sizeClasses}`}
      style={{ borderRadius: "var(--login-radius-card, 0.75rem)" }}
    >
      <Image
        src={logoSrc}
        alt={`${logoAlt} Logo`}
        width={96}
        height={96}
        unoptimized
        className="h-full w-full object-contain"
        onError={(e) => {
          e.currentTarget.style.display = "none";
        }}
      />
    </div>
  );
}
