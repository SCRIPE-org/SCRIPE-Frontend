"use client";

import { useState } from "react";
import { useI18n } from "@core/providers/i18n-provider";
import { useSudoStore } from "@core/store/useSudoStore";
import { Alert, AlertDescription } from "@core/ui/alert";
import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@core/ui/dialog";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { cn, resolveBilingualLabel } from "@core/common/utils";
import { AlertCircle, CheckCircle2, Layers, Shield } from "lucide-react";
import type {
  CreateRoleFromTemplateRequest,
  RoleTemplate,
} from "../../domain/entities/RoleRequests";

/** Props for `CreateRoleFromTemplateDialog`. */
export interface CreateRoleFromTemplateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  templates: readonly RoleTemplate[];
  tenantId?: string;
  isSubmitting?: boolean;
  onCreateFromTemplate: (request: CreateRoleFromTemplateRequest) => Promise<string>;
}

/**
 * Dialog enabling tenant administrators to provision roles from Edition-gated
 * curated templates with transparent Read/Write RecordScope badges.
 */
export function CreateRoleFromTemplateDialog({
  open,
  onOpenChange,
  templates,
  tenantId,
  isSubmitting = false,
  onCreateFromTemplate,
}: CreateRoleFromTemplateDialogProps) {
  const { t, language } = useI18n();
  const isRtl = language === "ar";

  const [selectedKey, setSelectedKey] = useState<string>("");
  const [nameEnDraft, setNameEnDraft] = useState<string | null>(null);
  const [nameArDraft, setNameArDraft] = useState<string | null>(null);
  const [codeDraft, setCodeDraft] = useState<string | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);

  const activeTemplate = templates.find((tpl) => tpl.key === selectedKey) ?? templates[0] ?? null;

  const nameEnValue = nameEnDraft ?? activeTemplate?.nameEn ?? "";
  const nameArValue = nameArDraft ?? activeTemplate?.nameAr ?? "";
  const codeValue = codeDraft ?? activeTemplate?.defaultCode ?? "";

  const handleSelectTemplate = (tpl: RoleTemplate) => {
    setSelectedKey(tpl.key);
    setNameEnDraft(null);
    setNameArDraft(null);
    setCodeDraft(null);
    setLocalError(null);
  };

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen && useSudoStore.getState().modalOpen) return;
    if (!nextOpen) {
      setLocalError(null);
      setNameEnDraft(null);
      setNameArDraft(null);
      setCodeDraft(null);
    }
    onOpenChange(nextOpen);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTemplate) return;
    setLocalError(null);
    try {
      await onCreateFromTemplate({
        templateKey: activeTemplate.key,
        nameEn: nameEnValue.trim() || undefined,
        nameAr: nameArValue.trim() || undefined,
        code: codeValue.trim() || undefined,
        tenantId,
      });
      setSelectedKey("");
      setNameEnDraft(null);
      setNameArDraft(null);
      setCodeDraft(null);
      onOpenChange(false);
    } catch (err: unknown) {
      setLocalError(
        err instanceof Error ? err.message : t("roles.createFromTemplateFailedDescription"),
      );
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-2xl" dir={isRtl ? "rtl" : "ltr"}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Layers className="size-5 text-nx-accent" />
            {t("roles.templatesDialogTitle")}
          </DialogTitle>
          <DialogDescription>{t("roles.templatesDialogDescription")}</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {localError && (
            <Alert variant="destructive">
              <AlertCircle className="size-4" />
              <AlertDescription>{localError}</AlertDescription>
            </Alert>
          )}

          <div className="grid grid-cols-1 gap-2 max-h-64 overflow-y-auto pr-1">
            {templates.map((tpl) => {
              const isSelected = activeTemplate?.key === tpl.key;
              const tplTitle = resolveBilingualLabel(tpl.nameEn, tpl.nameAr, language);
              const tplDesc = resolveBilingualLabel(tpl.descriptionEn, tpl.descriptionAr, language);
              return (
                <Button
                  key={tpl.key}
                  type="button"
                  variant="ghost"
                  data-testid={`role-template-card-${tpl.key}`}
                  onClick={() => handleSelectTemplate(tpl)}
                  className={cn(
                    "h-auto w-full flex flex-col items-stretch gap-1.5 rounded-nx-md border p-3 text-start whitespace-normal",
                    isSelected
                      ? "border-nx-accent bg-nx-accent-wash text-nx-ink"
                      : "border-nx-line bg-nx-surface text-nx-ink hover:border-nx-line-hi",
                  )}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {isSelected ? (
                        <CheckCircle2 className="size-4 text-nx-accent shrink-0" />
                      ) : (
                        <Shield className="size-4 text-nx-ink-3 shrink-0" />
                      )}
                      <span className="text-sm font-bold">{tplTitle}</span>
                    </div>
                    <Badge
                      variant="outline"
                      className="text-[10px] font-mono border-nx-line bg-nx-raised text-nx-ink-2"
                    >
                      {t("roles.templatePermCount", { count: tpl.matchedPermissionCount })}
                    </Badge>
                  </div>
                  <p className="text-xs text-nx-ink-2">{tplDesc}</p>
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <Badge
                      variant="outline"
                      className="text-[10px] font-mono border-nx-line bg-nx-ground text-nx-ink-2"
                    >
                      {t("roles.templateReadScope", { scope: tpl.readScopeSummary })}
                    </Badge>
                    <Badge
                      variant="outline"
                      className="text-[10px] font-mono border-nx-line bg-nx-ground text-nx-ink-2"
                    >
                      {t("roles.templateWriteScope", { scope: tpl.writeScopeSummary })}
                    </Badge>
                  </div>
                </Button>
              );
            })}
          </div>

          {activeTemplate && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              <div className="space-y-1">
                <Label htmlFor="tpl-role-name-en" className="text-xs">
                  {t("roles.nameEn")}
                </Label>
                <Input
                  id="tpl-role-name-en"
                  value={nameEnValue}
                  onChange={(e) => setNameEnDraft(e.target.value)}
                  placeholder={activeTemplate.nameEn}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="tpl-role-name-ar" className="text-xs">
                  {t("roles.nameAr")}
                </Label>
                <Input
                  id="tpl-role-name-ar"
                  value={nameArValue}
                  onChange={(e) => setNameArDraft(e.target.value)}
                  placeholder={activeTemplate.nameAr}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="tpl-role-code" className="text-xs">
                  {t("roles.code")}
                </Label>
                <Input
                  id="tpl-role-code"
                  value={codeValue}
                  onChange={(e) => setCodeDraft(e.target.value)}
                  placeholder={activeTemplate.defaultCode}
                />
              </div>
            </div>
          )}

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
              disabled={isSubmitting}
            >
              {t("common.cancel")}
            </Button>
            <Button
              type="submit"
              data-testid="create-role-from-template-submit"
              disabled={isSubmitting || !activeTemplate}
            >
              {isSubmitting ? t("common.saving") : t("roles.createFromTemplateBtn")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
