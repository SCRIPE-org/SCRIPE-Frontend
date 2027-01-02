"use client";

import Link from "@core/routing/link";
import { Checkbox } from "@core/ui/checkbox";
import { Label } from "@core/ui/label";

interface FormOptionsProps {
  staySignedIn: boolean;
  onStaySignedInChange: (val: boolean) => void;
  disabled: boolean;
  forgotPasswordHref?: string;
  t: (key: string) => string;
}

/**
 * Inline remember-session checkbox and forgot-password link row for Auth Campus login.
 */
export function FormOptions({
  staySignedIn,
  onStaySignedInChange,
  disabled,
  forgotPasswordHref,
  t,
}: FormOptionsProps) {
  const staySignedInId = "stay-signed-in";

  return (
    <div className="remember-row">
      <div className="remember">
        <Checkbox
          id={staySignedInId}
          checked={staySignedIn}
          onCheckedChange={(checked) => {
            if (!disabled) onStaySignedInChange(checked === true);
          }}
          disabled={disabled}
          aria-label={t("signinCampus.staySignedIn30")}
          style={{ borderColor: staySignedIn ? undefined : "var(--line2)" }}
          className="h-5 w-5 data-[state=checked]:border-nx-accent-fill data-[state=checked]:bg-nx-accent-fill data-[state=checked]:text-nx-on-fill"
        />
        <Label htmlFor={staySignedInId} className="cursor-pointer select-none text-inherit">
          {t("signinCampus.staySignedIn30")}
        </Label>
      </div>
      <Link href={forgotPasswordHref || "/forgot-password"} className="forgot-link" tabIndex={0}>
        {t("signinCampus.forgotPassword")}
      </Link>
    </div>
  );
}
