"use client";

import React, { useRef } from "react";
import { AlertCircle, Camera, Trash2, Upload } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@core/ui/avatar";
import { Button } from "@core/ui/button";
import { Input } from "@core/ui/input";
import { useI18n } from "@core/providers/i18n-provider";

export interface AvatarUploaderProps {
  profileImageUrl: string;
  name: string;
  onUpload: (file: File) => void;
  onRemove: () => void;
  error?: string | null;
}

/**
 * Avatar photo uploader styled onto the recessed Auth Campus surface.
 */
export function AvatarUploader({
  profileImageUrl,
  name,
  onUpload,
  onRemove,
  error,
}: AvatarUploaderProps) {
  const { t } = useI18n();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const initials =
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((s) => s[0]?.toUpperCase())
      .join("") || "AD";

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onUpload(file);
    }
  };

  return (
    <div className="setup-recess flex flex-col items-center gap-4 p-4 sm:flex-row">
      <div className="group relative shrink-0">
        <Avatar className="h-16 w-16 border border-[var(--line2)] sm:h-20 sm:w-20">
          {profileImageUrl ? (
            <AvatarImage src={profileImageUrl} alt={name} className="object-cover" />
          ) : null}
          <AvatarFallback className="bg-[rgba(198,255,0,0.12)] text-base font-bold text-[var(--lime-text)] sm:text-lg">
            {initials}
          </AvatarFallback>
        </Avatar>

        <Button
          variant="ghost"
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="absolute inset-0 flex items-center justify-center rounded-full bg-[rgba(5,9,13,0.45)] p-0 text-[#f6f8f3] opacity-0 transition-opacity hover:bg-[rgba(5,9,13,0.6)] hover:text-[#f6f8f3] group-hover:opacity-100"
          aria-label={t("auth.accountSetup.photoUpload")}
        >
          <Camera className="h-5 w-5" aria-hidden="true" />
        </Button>
      </div>

      <div className="min-w-0 flex-1 space-y-1 text-center sm:text-start">
        <h4 className="text-sm font-medium text-[var(--ink)]">
          {t("auth.accountSetup.photoUpload")}
        </h4>
        <p className="text-xs text-[var(--ink3)]">{t("auth.accountSetup.photoHint")}</p>
        {error && (
          <p className="flex items-center gap-1 text-xs font-medium text-[var(--err)]">
            <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </p>
        )}

        <div className="flex items-center justify-center gap-2 pt-1.5 sm:justify-start">
          <Input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="hidden"
            onChange={handleFileChange}
          />
          <Button
            type="button"
            variant="ghost"
            className="mini-btn h-8 gap-1.5 px-3 text-xs"
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t("auth.accountSetup.photoUpload")}</span>
          </Button>
          {profileImageUrl && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-8 gap-1.5 text-xs text-[var(--err)] hover:bg-[var(--err-bg)] hover:text-[var(--err)]"
              onClick={onRemove}
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t("auth.accountSetup.photoRemove")}</span>
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
