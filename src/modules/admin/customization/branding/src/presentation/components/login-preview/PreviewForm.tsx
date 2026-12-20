import { useI18n } from "@core/providers/i18n-provider";
import { Button } from "@core/ui/button";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { Eye, EyeOff, Lock, User, Mail, ArrowLeft, KeyRound } from "lucide-react";
import { CoreSlotRenderer as SlotRenderer } from "@core/components/auth-surfaces";
const inputStyle: React.CSSProperties = {
  height: "var(--login-input-height, 44px)",
  borderRadius: "var(--login-radius-button, 8px)",
  borderColor: "var(--login-border, hsl(var(--border)))",
};
const buttonStyle: React.CSSProperties = {
  height: "var(--login-input-height, 44px)",
  backgroundColor: "var(--login-primary, hsl(var(--primary)))",
  borderRadius: "var(--login-radius-button, 8px)",
};
export function PreviewForm({
  currentPage,
  showPassword,
  onTogglePassword,
  slotConfig,
}: {
  currentPage: string;
  showPassword: boolean;
  onTogglePassword: () => void;
  slotConfig: React.ComponentProps<typeof SlotRenderer>["slotConfig"];
}) {
  const { t } = useI18n();

  if (currentPage === "forgot-password")
    return (
      <div
        className="login-form-wrapper w-full"
        data-hook="form-wrapper"
        style={{ maxWidth: "var(--login-form-width, 380px)" }}
      >
        <SlotRenderer slotId="login.form.above" slotConfig={slotConfig} className="mb-4" />
        <form
          onSubmit={(e) => e.preventDefault()}
          className="login-form flex flex-col"
          style={{ gap: "var(--login-element-gap, 16px)" }}
        >
          <div className="mb-2 text-center">
            <p className="login-subtitle text-sm text-[var(--login-text-muted,hsl(var(--muted-foreground)))]">
              {t("auth.forgotPasswordDesc")}
            </p>
          </div>
          <div className="space-y-2">
            <Label
              htmlFor="preview-email"
              className="login-label text-sm font-medium text-[var(--login-text,hsl(var(--foreground)))]"
            >
              {t("auth.email")}
            </Label>
            <div className="relative">
              <Mail className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--login-text-muted,hsl(var(--muted-foreground)))]" />
              <Input
                id="preview-email"
                placeholder={t("auth.emailPlaceholder")}
                className="login-input ps-9"
                readOnly
                style={inputStyle}
              />
            </div>
          </div>
          <Button
            type="submit"
            className="login-button w-full text-sm font-semibold"
            style={buttonStyle}
          >
            {t("auth.sendResetLink")}
          </Button>
          <Button
            type="button"
            variant="ghost"
            className="flex h-auto items-center justify-center gap-1.5 p-0 text-sm font-normal text-[var(--login-primary,hsl(var(--primary)))] hover:bg-transparent hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {t("auth.backToLogin")}
          </Button>
        </form>
        <SlotRenderer slotId="login.form.below" slotConfig={slotConfig} className="mt-6" />
      </div>
    );
  if (currentPage === "reset-password")
    return (
      <div
        className="login-form-wrapper w-full"
        data-hook="form-wrapper"
        style={{ maxWidth: "var(--login-form-width, 380px)" }}
      >
        <SlotRenderer slotId="login.form.above" slotConfig={slotConfig} className="mb-4" />
        <form
          onSubmit={(e) => e.preventDefault()}
          className="login-form flex flex-col"
          style={{ gap: "var(--login-element-gap, 16px)" }}
        >
          <div className="mb-2 text-center">
            <p className="login-subtitle text-sm text-[var(--login-text-muted,hsl(var(--muted-foreground)))]">
              {t("auth.resetPasswordDesc")}
            </p>
          </div>
          <div className="space-y-2">
            <Label
              htmlFor="preview-new-pw"
              className="login-label text-sm font-medium text-[var(--login-text,hsl(var(--foreground)))]"
            >
              {t("auth.newPassword")}
            </Label>
            <div className="relative">
              <KeyRound className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--login-text-muted,hsl(var(--muted-foreground)))]" />
              <Input
                id="preview-new-pw"
                type="password"
                placeholder="********"
                className="login-input ps-9"
                readOnly
                style={inputStyle}
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label
              htmlFor="preview-confirm-pw"
              className="login-label text-sm font-medium text-[var(--login-text,hsl(var(--foreground)))]"
            >
              {t("auth.confirmPassword")}
            </Label>
            <div className="relative">
              <Lock className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--login-text-muted,hsl(var(--muted-foreground)))]" />
              <Input
                id="preview-confirm-pw"
                type="password"
                placeholder="********"
                className="login-input ps-9"
                readOnly
                style={inputStyle}
              />
            </div>
          </div>
          <Button
            type="submit"
            className="login-button w-full text-sm font-semibold"
            style={buttonStyle}
          >
            {t("auth.resetPassword")}
          </Button>
        </form>
        <SlotRenderer slotId="login.form.below" slotConfig={slotConfig} className="mt-6" />
      </div>
    );
  return (
    <div
      className="login-form-wrapper w-full"
      data-hook="form-wrapper"
      style={{ maxWidth: "var(--login-form-width, 380px)" }}
    >
      {/* Slot: form.above */}
      <SlotRenderer slotId="login.form.above" slotConfig={slotConfig} className="mb-4" />
      <form
        onSubmit={(e) => e.preventDefault()}
        className="login-form flex flex-col"
        style={{ gap: "var(--login-element-gap, 16px)" }}
      >
        {/* Username */}
        <div className="space-y-2">
          <Label
            htmlFor="preview-username"
            className="login-label text-sm font-medium text-[var(--login-text,hsl(var(--foreground)))]"
          >
            {t("auth.username")}
          </Label>
          <div className="relative">
            <User className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--login-text-muted,hsl(var(--muted-foreground)))]" />
            <Input
              id="preview-username"
              placeholder={t("auth.usernamePlaceholder")}
              className="login-input ps-9"
              readOnly
              style={{
                height: "var(--login-input-height, 44px)",
                borderRadius: "var(--login-radius-button, 8px)",
                borderColor: "var(--login-border, hsl(var(--border)))",
              }}
            />
          </div>
        </div>

        {/* Password */}
        <div className="space-y-2">
          <Label
            htmlFor="preview-password"
            className="login-label text-sm font-medium text-[var(--login-text,hsl(var(--foreground)))]"
          >
            {t("auth.password")}
          </Label>
          <div className="relative">
            <Lock className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--login-text-muted,hsl(var(--muted-foreground)))]" />
            <Input
              id="preview-password"
              type={showPassword ? "text" : "password"}
              placeholder="********"
              className="login-input pe-9 ps-9"
              readOnly
              style={{
                height: "var(--login-input-height, 44px)",
                borderRadius: "var(--login-radius-button, 8px)",
                borderColor: "var(--login-border, hsl(var(--border)))",
              }}
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={onTogglePassword}
              className="absolute end-3 top-1/2 h-auto w-auto -translate-y-1/2 p-0 text-[var(--login-text-muted,hsl(var(--muted-foreground)))] hover:bg-transparent hover:text-[var(--login-text,hsl(var(--foreground)))]"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </Button>
          </div>
        </div>

        {/* Login Button */}
        <Button
          type="submit"
          className="login-button w-full text-sm font-semibold"
          style={{
            height: "var(--login-input-height, 44px)",
            backgroundColor: "var(--login-primary, hsl(var(--primary)))",
            borderRadius: "var(--login-radius-button, 8px)",
          }}
        >
          {t("auth.login")}
        </Button>
      </form>

      {/* Mock SSO buttons */}
      <div className="mt-6 space-y-3">
        <div className="login-divider relative">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-[var(--login-border,hsl(var(--border)))]" />
          </div>
          <div className="relative flex justify-center text-xs">
            <span className="bg-[var(--login-surface,hsl(var(--background)))] px-2 text-[var(--login-text-muted,hsl(var(--muted-foreground)))]">
              {t("auth.orContinueWith")}
            </span>
          </div>
        </div>
        <div className="login-sso grid grid-cols-2 gap-2">
          <Button
            variant="outline"
            type="button"
            className="h-10 text-xs"
            style={{ borderRadius: "var(--login-radius-button, 8px)" }}
          >
            Google
          </Button>
          <Button
            variant="outline"
            type="button"
            className="h-10 text-xs"
            style={{ borderRadius: "var(--login-radius-button, 8px)" }}
          >
            Microsoft
          </Button>
        </div>
      </div>

      {/* Slot: form.below */}
      <SlotRenderer slotId="login.form.below" slotConfig={slotConfig} className="mt-6" />
    </div>
  );
}
