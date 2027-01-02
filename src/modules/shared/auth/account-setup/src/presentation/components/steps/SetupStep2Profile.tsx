"use client";

import React from "react";
import { ArrowLeft, ArrowRight, Mail, Sparkles, User } from "lucide-react";
import { Label } from "@core/ui/label";
import { Input } from "@core/ui/input";
import { Button } from "@core/ui/button";
import { Badge } from "@core/ui/badge";
import { PhoneInput } from "@core/ui/phone-input";
import { useI18n } from "@core/providers/i18n-provider";
import { AvatarUploader } from "../AvatarUploader";
import type { useAccountSetupViewModel } from "../../viewmodels/useAccountSetupViewModel";

export interface SetupStep2ProfileProps {
  vm: ReturnType<typeof useAccountSetupViewModel>;
  hasCustomFields: boolean;
  userNameInitials: string;
}

/**
 * Step 2: Operator Profile Details, Avatar & Contact on frosted Auth Campus surface.
 */
export function SetupStep2Profile({
  vm,
  hasCustomFields,
  userNameInitials,
}: SetupStep2ProfileProps) {
  const { t } = useI18n();

  return (
    <div className="space-y-5">
      <AvatarUploader
        profileImageUrl={vm.profileImageUrl}
        name={userNameInitials}
        onUpload={vm.handleAvatarUpload}
        onRemove={vm.removeAvatar}
        error={vm.avatarError}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="user-first-name" className="fl">
            {t("auth.accountSetup.firstName")} <span className="text-[var(--err)]">*</span>
          </Label>
          <Input
            id="user-first-name"
            value={vm.firstName}
            onChange={(e) => vm.setFirstName(e.target.value)}
            placeholder={t("auth.accountSetup.firstNamePlaceholder")}
            autoFocus
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="user-last-name" className="fl">
            {t("auth.accountSetup.lastName")}
          </Label>
          <Input
            id="user-last-name"
            value={vm.lastName}
            onChange={(e) => vm.setLastName(e.target.value)}
            placeholder={t("auth.accountSetup.lastNamePlaceholder")}
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="user-phone" className="fl">
          {t("auth.accountSetup.phoneNumber")}
        </Label>
        <PhoneInput value={vm.phoneNumber} onChange={vm.setPhoneNumber} defaultCountry="SA" />
      </div>

      <div className="setup-recess grid min-w-0 gap-3 p-3.5 text-xs sm:grid-cols-2">
        <div className="min-w-0 space-y-1">
          <span className="text-[var(--ink3)]">{t("auth.accountSetup.emailAddress")}</span>
          <div className="flex min-w-0 items-center gap-1.5 font-medium text-[var(--ink)]">
            <Mail className="h-3.5 w-3.5 shrink-0 text-[var(--ink3)]" aria-hidden="true" />
            <span className="min-w-0 truncate">{vm.tokenData?.userEmail}</span>
            <Badge
              variant="outline"
              className="shrink-0 border-[var(--line2)] px-1.5 py-0 text-[10px] text-[var(--lime-text)]"
            >
              {t("auth.accountSetup.verified")}
            </Badge>
          </div>
        </div>

        <div className="min-w-0 space-y-1">
          <span className="text-[var(--ink3)]">{t("auth.accountSetup.username")}</span>
          <div className="flex min-w-0 items-center gap-1.5 font-medium text-[var(--ink)]">
            <User className="h-3.5 w-3.5 shrink-0 text-[var(--ink3)]" aria-hidden="true" />
            <span className="min-w-0 truncate font-mono">@{vm.tokenData?.username}</span>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-3 pt-2">
        <Button
          type="button"
          variant="ghost"
          className="btn-ghost flex-1 gap-1.5"
          onClick={vm.goToPrevStep}
        >
          <ArrowLeft className="ic auth-ic-flip" aria-hidden="true" />
          <span>{t("auth.accountSetup.back")}</span>
        </Button>

        <Button
          type="button"
          className="btn-lime w-auto flex-1 gap-1.5"
          disabled={!vm.isProfileValid}
          loading={vm.pageState === "activating"}
          onClick={vm.goToNextStep}
        >
          <span>
            {hasCustomFields ? t("auth.accountSetup.next") : t("auth.accountSetup.completeSetup")}
          </span>
          {hasCustomFields ? (
            <ArrowRight className="ic auth-ic-flip" aria-hidden="true" />
          ) : (
            <Sparkles className="ic" aria-hidden="true" />
          )}
        </Button>
      </div>
    </div>
  );
}
