import type { PreviewLayoutProps } from "./layout-props";
import Image from "@core/routing/image";
export function renderVault({
  t,
  direction,
  logoUrl,
  companyName,
  brandingForPanel,
  topActions,
  formContent,
  footer,
  footerSlot,
}: PreviewLayoutProps) {
  return (
    <div
      className="login-page relative flex min-h-screen w-full overflow-hidden"
      dir={direction}
      style={{
        background:
          "var(--sx-bg-grad, radial-gradient(140% 90% at 25% 25%, #151719 0%, #0d0d0e 40%, #050506 80%, #030304 100%))",
        // --sx-* is the frozen vault palette (globals.css) — this route always
        // loads the shared global stylesheet, so the token is guaranteed present;
        // an inline hex fallback here would just be a second hardcoded copy of it.
        color: "var(--sx-text)",
        fontFamily: "inherit",
      }}
    >
      {/* Hero column (left, hidden on mobile) — mirrors VaultLayout's
                "Program Cover": masthead, quiet crest, editorial headline,
                product-family footer. No glow, no badge, no decoration. */}
      <div className="relative hidden flex-col justify-between px-10 py-10 lg:flex lg:w-[55%]">
        {/* Masthead */}
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-lg">
            <Image
              src={logoUrl}
              alt={companyName}
              width={32}
              height={32}
              unoptimized
              className="h-full w-full object-contain"
            />
          </div>
          <span className="text-base font-semibold" style={{ color: "var(--sx-text)" }}>
            {companyName}
          </span>
        </div>
        {/* Cover — crest, headline, standfirst */}
        <div className="flex flex-col gap-5 py-6">
          <div className="flex w-fit flex-col items-center">
            {/* Canonical 3D mark — no colour filter (V3 fidelity policy: never
                      alter the approved material colours with CSS filters). */}
            <Image
              src="/brand/auth/login-relay-grid-3d.png"
              alt="Scripe"
              width={112}
              height={112}
              className="h-28 w-28 object-contain"
            />
            <div
              aria-hidden="true"
              style={{
                width: 64,
                height: 9,
                marginTop: -4,
                background: "radial-gradient(ellipse, rgba(0, 0, 0, 0.42) 0%, transparent 70%)",
                filter: "blur(4px)",
              }}
            />
          </div>
          <h1
            className="font-bold"
            style={{
              fontSize: "clamp(28px, 3.2vw, 40px)",
              letterSpacing: "-0.03em",
              lineHeight: 1.06,
              // Solid ink — DESIGN.md bans gradient heading text.
              color: "var(--sx-text-heading, #f7f8f5)",
            }}
          >
            {brandingForPanel?.loginHeadline || t("auth.branding.headline")}
          </h1>
          <p className="text-sm" style={{ color: "var(--sx-text-mute, rgba(247,248,245,.62))" }}>
            {brandingForPanel?.loginSubtitle || t("auth.branding.subtitle")}
          </p>
        </div>
        {/* Cover footer — product family above compliance, one hairline */}
        <div
          className="flex flex-col gap-2 pt-4"
          style={{ borderTop: "1px solid var(--sx-divider, rgba(255,255,255,.08))" }}
        >
          <div
            className="flex gap-2.5 text-[10px] font-medium uppercase tracking-[0.16em]"
            style={{ color: "var(--sx-text-mute, rgba(247,248,245,.62))" }}
          >
            {["Venue", "Academy", "Football Intelligence"].map((c, i) => (
              <span key={c} className="flex items-center gap-2.5">
                {i > 0 && <span style={{ color: "var(--sx-accent-text)" }}>·</span>}
                {c}
              </span>
            ))}
          </div>
          <div
            className="flex gap-2.5 text-[9px] uppercase tracking-widest"
            style={{ color: "var(--sx-text-faint, rgba(247,248,245,.4))" }}
          >
            {["SOC 2 II", "HIPAA", "ISO 27001", "GDPR"].map((c, i) => (
              <span key={c} className="flex items-center gap-2.5">
                {i > 0 && <span style={{ opacity: 0.4 }}>·</span>}
                {c}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Form column (right) */}
      <div className="flex flex-1 items-center justify-center px-5 py-12 lg:pe-10 lg:ps-0">
        <div
          className="w-full max-w-[420px] rounded-[20px] p-8"
          style={{
            background:
              "var(--sx-card-bg, linear-gradient(180deg, rgba(21,23,25,.86), rgba(13,13,14,.92)))",
            border: "1px solid var(--sx-card-border, rgba(198,255,0,.16))",
            boxShadow: "var(--sx-card-shadow, 0 30px 80px rgba(0,0,0,.6))",
            backdropFilter: "blur(24px)",
          }}
        >
          {topActions}
          {formContent}
          {footer}
          {footerSlot}
        </div>
      </div>
    </div>
  );
}
