"use client";

import { useCallback, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, Loader2, ShieldCheck, Upload, X } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { BRAND } from "@core/config/branding";
import { Input } from "@core/ui/input";
import { Button } from "@core/ui/button";
import { Label } from "@core/ui/label";
import { SUBDOMAIN_MIN_LENGTH } from "../../../domain/constants/signupConstants";
import type { SignupWizardViewModel } from "../../viewmodels/useSignupWizard";
import { SignupProgressBar } from "../common/SignupProgressBar";

type SubdomainStatus = "idle" | "checking" | "available" | "unavailable";

const MAX_LOGO_BYTES = 2 * 1024 * 1024;
const ALLOWED_LOGO_TYPES = new Set([
  "image/png",
  "image/svg+xml",
  "image/jpeg",
  "image/webp",
]);

export const BRAND_COLOR_SWATCHES = [
  {
    id: "lime",
    hex: "#b8e62e",
    labelKey: "signup.workspace.colors.lime",
    bg: "radial-gradient(circle at 35% 30%, #d8f76a, #9fd41c)",
    checkInk: "#17250a",
  },
  {
    id: "graphite",
    hex: "#2b3036",
    labelKey: "signup.workspace.colors.graphite",
    bg: "radial-gradient(circle at 35% 30%, #4a5058, #14181c)",
    checkInk: "#f8fafc",
  },
  {
    id: "silver",
    hex: "#cbd5e1",
    labelKey: "signup.workspace.colors.silver",
    bg: "radial-gradient(circle at 35% 30%, #ffffff, #aab2ba)",
    checkInk: "#0f172a",
  },
  {
    id: "white",
    hex: "#f4f6f4",
    labelKey: "signup.workspace.colors.white",
    bg: "#f4f6f4",
    checkInk: "#0f172a",
  },
  {
    id: "slate",
    hex: "#475569",
    labelKey: "signup.workspace.colors.slate",
    bg: "radial-gradient(circle at 35% 30%, #6b7280, #33383f)",
    checkInk: "#f8fafc",
  },
  {
    id: "navy",
    hex: "#1e3a5f",
    labelKey: "signup.workspace.colors.navy",
    bg: "radial-gradient(circle at 35% 30%, #2c4a7c, #101f3a)",
    checkInk: "#f8fafc",
  },
] as const;

interface WorkspaceStepProps {
  wizard: SignupWizardViewModel;
}

/**
 * Auth Campus Workspace setup step (`scene="workspace"`).
 * Features live debounced subdomain availability check, client-side logo preview
 * (PNG/SVG/JPEG/WebP <= 2 MB), and 6 brand color swatches forwarded to registration.
 */
export function WorkspaceStep({ wizard }: WorkspaceStepProps) {
  const { t, direction } = useI18n();
  const { wizardData, subdomainResult, isCheckingSubdomain, updateField } = wizard;

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [logoError, setLogoError] = useState<string | null>(null);
  const [localLogoUrl, setLocalLogoUrl] = useState<string | null>(null);
  const [localLogoName, setLocalLogoName] = useState<string | null>(null);
  const [localLogoSize, setLocalLogoSize] = useState<string | null>(null);

  const previewUrl = wizard.logoPreviewUrl ?? localLogoUrl;
  const previewName = wizard.logoFileName ?? localLogoName;
  const previewSize = wizard.logoFileSizeLabel ?? localLogoSize;

  const selectedHex = (wizardData.primaryColor ?? "#b8e62e").toLowerCase();
  const activeSwatch =
    BRAND_COLOR_SWATCHES.find((s) => s.hex.toLowerCase() === selectedHex) ??
    BRAND_COLOR_SWATCHES[0];

  const handleNameChange = useCallback(
    (name: string) => {
      updateField("workspaceName", name);
      const auto = name
        .toLowerCase()
        .trim()
        .replace(/\s+/g, "-")
        .replace(/[^a-z0-9-]/g, "")
        .replace(/-+/g, "-")
        .replace(/^-|-$/g, "")
        .slice(0, 63);
      if (auto) wizard.checkSubdomain(auto);
    },
    [updateField, wizard],
  );

  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLogoError(null);

    if (!ALLOWED_LOGO_TYPES.has(file.type)) {
      setLogoError(t("signup.workspace.logoInvalidType"));
      e.target.value = "";
      return;
    }
    if (file.size > MAX_LOGO_BYTES) {
      setLogoError(t("signup.workspace.logoTooLarge"));
      e.target.value = "";
      return;
    }

    const sizeLabel = `${Math.max(1, Math.round(file.size / 1024))} KB`;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== "string") return;
      if (wizard.setLogoPreview) {
        wizard.setLogoPreview(reader.result, file.name, sizeLabel);
      } else {
        setLocalLogoUrl(reader.result);
        setLocalLogoName(file.name);
        setLocalLogoSize(sizeLabel);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveLogo = () => {
    setLogoError(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
    if (wizard.clearLogoPreview) {
      wizard.clearLogoPreview();
    } else {
      setLocalLogoUrl(null);
      setLocalLogoName(null);
      setLocalLogoSize(null);
    }
  };

  const status: SubdomainStatus = isCheckingSubdomain
    ? "checking"
    : !subdomainResult
      ? "idle"
      : subdomainResult.available
        ? "available"
        : "unavailable";

  const canContinue =
    !wizard.isSubmitting &&
    wizardData.workspaceName.trim().length >= 2 &&
    wizardData.subdomain.length >= SUBDOMAIN_MIN_LENGTH &&
    status === "available";

  return (
    <div className="split" dir={direction}>
      <div className="split-left">
        <div className="vrule mt-0" aria-hidden="true" />
        <h1 className="headline">
          <em>{t("signup.workspace.heroLine1")}</em>
          <br />
          <em style={{ color: "var(--lime-text)" }}>{t("signup.workspace.heroLine2")}</em>
        </h1>
        <p className="ssub">{t("signup.workspace.heroSub")}</p>

        <div className="feat-rows">
          <div className="fr">
            <span className="fic2" aria-hidden="true">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <div>
              <div className="ft">{t("signup.workspace.trustPrivate")}</div>
              <div className="fd">{t("signup.workspace.trustPrivateDesc")}</div>
            </div>
          </div>
        </div>
      </div>

      <div className="panel split-panel">
        <SignupProgressBar phase="workspace" variant="inline" />

        <h2 className="text-[26px] font-bold text-[var(--ink)]">{t("signup.workspace.title")}</h2>
        <p className="mt-1 text-[14px] text-[var(--ink2)]">{t("signup.workspace.subtitle")}</p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            wizard.submitWorkspace();
          }}
          className="mt-5 flex flex-col gap-4"
          noValidate
        >
          {/* Organisation name */}
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="signup-workspace" className="text-[13px] font-medium text-[var(--ink2)]">
              {t("signup.workspace.orgName")}
            </Label>
            <div className="relative">
              <Input
                id="signup-workspace"
                type="text"
                autoFocus
                placeholder={t("signup.workspace.orgNamePlaceholder")}
                value={wizardData.workspaceName}
                onChange={(e) => handleNameChange(e.target.value)}
                className="h-12 rounded-[14px] border-[var(--line2)] bg-[var(--field)] pe-10 text-[var(--ink)]"
              />
              {wizardData.workspaceName.trim().length >= 2 && (
                <span
                  aria-hidden="true"
                  className="absolute end-3.5 top-1/2 -translate-y-1/2 text-[var(--lime-text)]"
                >
                  <Check className="h-4 w-4" strokeWidth={2.5} />
                </span>
              )}
            </div>
          </div>

          {/* Workspace address */}
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="signup-subdomain" className="text-[13px] font-medium text-[var(--ink2)]">
              {t("signup.workspace.workspaceUrl")}
            </Label>
            <div className="flex items-stretch" dir="ltr">
              <div className="relative flex-1">
                <Input
                  id="signup-subdomain"
                  type="text"
                  inputMode="url"
                  autoComplete="off"
                  spellCheck={false}
                  placeholder={t("signup.workspace.subdomainPlaceholder")}
                  value={wizardData.subdomain}
                  onChange={(e) => wizard.checkSubdomain(e.target.value.toLowerCase())}
                  aria-describedby="signup-subdomain-status"
                  aria-invalid={status === "unavailable"}
                  className="h-12 rounded-e-none rounded-s-[14px] border-[var(--line2)] bg-[var(--field)] pe-9 text-[var(--ink)]"
                />
                <span className="absolute end-3 top-1/2 -translate-y-1/2">
                  {status === "checking" && (
                    <Loader2 className="h-4 w-4 animate-spin text-[var(--ink3)]" aria-hidden="true" />
                  )}
                  {status === "available" && (
                    <Check className="h-4 w-4 text-[var(--lime-text)]" aria-hidden="true" />
                  )}
                  {status === "unavailable" && (
                    <X className="h-4 w-4 text-[var(--err)]" aria-hidden="true" />
                  )}
                </span>
              </div>
              <span className="inline-flex h-12 items-center rounded-e-[14px] border border-s-0 border-[var(--line2)] bg-white/[0.04] px-3.5 text-sm font-medium text-[var(--ink2)]">
                .{BRAND.domain}
              </span>
            </div>

            <div id="signup-subdomain-status" aria-live="polite" className="min-h-[1.25rem]">
              {status === "unavailable" && subdomainResult && (
                <p role="alert" className="text-xs font-medium text-[var(--err)]">
                  {subdomainResult.reason === "taken"
                    ? t("signup.workspace.subdomainTaken")
                    : subdomainResult.reason === "reserved"
                      ? t("signup.workspace.subdomainReserved")
                      : t("signup.workspace.subdomainInvalid")}
                  {subdomainResult.suggestion && (
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => wizard.checkSubdomain(subdomainResult.suggestion!)}
                      className="mx-1.5 h-auto p-0 text-xs font-semibold text-[var(--lime-text)] underline underline-offset-2 hover:bg-transparent"
                    >
                      {t("signup.workspace.trySuggestion", {
                        suggestion: subdomainResult.suggestion,
                      })}
                    </Button>
                  )}
                </p>
              )}
              {status === "available" && wizardData.subdomain && (
                <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--lime-text)]">
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t("signup.workspace.subdomainAvailableShort")}</span>
                </p>
              )}
            </div>
          </div>

          {/* Logo local preview box */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-baseline justify-between gap-2">
              <Label className="text-[13px] font-medium text-[var(--ink2)]">
                {t("signup.workspace.uploadLogo")}
              </Label>
              <span className="text-[11px] text-[var(--ink3)]">{t("signup.workspace.logoSpec")}</span>
            </div>

            <div className="upload-box">
              <span className="thumb">
                {previewUrl ? (
                  <img src={previewUrl} alt={t("signup.workspace.logoPreview")} />
                ) : (
                  <Upload className="h-5 w-5 text-[var(--ink3)]" aria-hidden="true" />
                )}
              </span>

              <div className="min-w-0">
                <div className="text-[13.5px] font-semibold text-[var(--ink)]">
                  {t("signup.workspace.logoPreview")}
                </div>
                <div className="truncate text-[11.5px] text-[var(--ink2)]">
                  {previewName
                    ? `${previewName}${previewSize ? ` · ${previewSize}` : ""}`
                    : t("signup.workspace.logoPreviewHint")}
                </div>
              </div>

              <div className="ubtns">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => fileInputRef.current?.click()}
                  className="campus-ghost-btn h-8 rounded-lg px-3 text-xs"
                >
                  {previewUrl ? t("signup.workspace.logoReplace") : t("signup.workspace.logoUpload")}
                </Button>
                {previewUrl && (
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={handleRemoveLogo}
                    className="h-8 rounded-lg border border-[var(--line)] px-3 text-xs text-[var(--ink2)] hover:bg-white/5"
                  >
                    {t("signup.workspace.logoRemove")}
                  </Button>
                )}
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/svg+xml,image/jpeg,image/webp"
                onChange={handleLogoChange}
                className="hidden"
              />
            </div>

            {logoError && (
              <p role="alert" className="text-xs font-medium text-[var(--err)]">
                {logoError}
              </p>
            )}
          </div>

          {/* 6 Brand Color swatches */}
          <div className="brand-color-row">
            <div>
              <Label className="text-[13px] font-medium text-[var(--ink2)]">
                {t("signup.workspace.brandColor")}
              </Label>
              <p className="mt-0.5 text-xs text-[var(--ink2)]">
                <strong className="text-[var(--lime-text)]">{t(activeSwatch.labelKey)}</strong>{" "}
                {t("signup.workspace.brandColorSuffix")}
              </p>
            </div>

            <div className="swatches" role="radiogroup" aria-label={t("signup.workspace.brandColor")}>
              {BRAND_COLOR_SWATCHES.map((swatch) => {
                const isSelected = swatch.id === activeSwatch.id;
                return (
                  <button
                    key={swatch.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    aria-label={t(swatch.labelKey)}
                    title={`${t(swatch.labelKey)} (${swatch.hex})`}
                    data-color-hex={swatch.hex}
                    onClick={() => updateField("primaryColor", swatch.hex)}
                    className={`swatch ${isSelected ? "sel" : ""}`}
                    style={{
                      background: swatch.bg,
                      borderColor:
                        swatch.id === "white" && !isSelected
                          ? "rgba(203, 213, 225, 0.55)"
                          : undefined,
                    }}
                  >
                    {isSelected && (
                      <span className="swatch-check" aria-hidden="true">
                        <Check
                          className="h-4 w-4"
                          strokeWidth={3}
                          style={{ color: swatch.checkInk }}
                        />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Operational username (optional) */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="signup-username" className="text-[13px] font-medium text-[var(--ink2)]">
                {t("signup.workspace.operationalUsername")}
              </Label>
              <span className="text-[11px] text-[var(--ink3)]">{t("signup.common.optional")}</span>
            </div>
            <Input
              id="signup-username"
              type="text"
              autoComplete="username"
              placeholder={t("signup.workspace.operationalUsernamePlaceholder")}
              value={wizardData.username}
              onChange={(e) => updateField("username", e.target.value.replace(/[^a-zA-Z0-9_]/g, ""))}
              className="h-11 rounded-[14px] border-[var(--line2)] bg-[var(--field)] text-[var(--ink)]"
            />
          </div>

          {wizard.error && (
            <div
              role="alert"
              className="rounded-xl px-3.5 py-2.5 text-xs font-medium"
              style={{ background: "var(--err-bg)", color: "var(--err)" }}
            >
              {wizard.error}
            </div>
          )}

          <div className="mt-2 flex items-center justify-between gap-3 pt-2">
            <Button
              type="button"
              variant="ghost"
              onClick={wizard.back}
              disabled={wizard.isSubmitting}
              className="campus-ghost-btn inline-flex h-12 items-center gap-2 px-5 text-sm"
            >
              <ArrowLeft className="h-4 w-4 flip" aria-hidden="true" />
              <span>{t("signup.workspace.back")}</span>
            </Button>

            <Button
              type="submit"
              variant="ghost"
              disabled={!canContinue}
              aria-busy={wizard.isSubmitting}
              className="campus-lime-btn inline-flex h-12 items-center justify-center gap-2 rounded-full px-7 text-[15px] disabled:opacity-50"
            >
              {wizard.isSubmitting ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <>
                  <span>{t("signup.workspace.continue")}</span>
                  <ArrowRight className="h-4 w-4 flip" aria-hidden="true" />
                </>
              )}
            </Button>
          </div>

          <p className="fine mt-1">
            {t("signup.workspace.byContinuing")}{" "}
            <a href="/terms" target="_blank" rel="noopener noreferrer">
              {t("signup.account.termsOfService")}
            </a>{" "}
            {t("signup.account.and")}{" "}
            <a href="/privacy" target="_blank" rel="noopener noreferrer">
              {t("signup.account.privacyPolicy")}
            </a>
            .
          </p>
        </form>
      </div>
    </div>
  );
}

export default WorkspaceStep;
