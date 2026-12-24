"use client";

import React from "react";
import { MapPin, LocateFixed, LogIn, LogOut, AlertTriangle, CheckCircle2 } from "lucide-react";
import { Button } from "@core/ui/button";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { Switch } from "@core/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@core/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { useI18n } from "@core/providers/i18n-provider";
import { StaffMemberSearchPicker } from "@modules/hrms/shared/components/StaffMemberSearchPicker";
import { useGpsPunchViewModel } from "../viewmodels/useGpsPunchViewModel";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

export function GpsPunchModal({ open, onOpenChange, onSuccess }: Props) {
  const { t } = useI18n();
  const vm = useGpsPunchViewModel(open, onSuccess, () => onOpenChange(false));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <MapPin className="h-5 w-5 text-primary" /> {t("attendance.gps.title")}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <Label>{t("attendance.gps.employeeLabel")}</Label>
            <StaffMemberSearchPicker
              value={vm.staffMemberId}
              onChange={(v) => vm.setStaffMemberId(typeof v === "string" ? v : "")}
              activeOnly
            />
          </div>
          <div>
            <Label>{t("attendance.gps.siteLabel")}</Label>
            <Select value={vm.constructionSiteId} onValueChange={vm.setConstructionSiteId}>
              <SelectTrigger>
                <SelectValue placeholder={t("attendance.gps.autoResolveSite")} />
              </SelectTrigger>
              <SelectContent>
                {vm.sites.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.code} — {s.name} ({s.geofenceRadiusMeters}m)
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Button type="button" variant="outline" className="w-full" onClick={vm.captureLocation}>
            <LocateFixed className="me-1.5 h-4 w-4" /> {t("attendance.gps.captureBtn")}
          </Button>
          {vm.geoStatus && (
            <div className="flex items-center gap-1.5 text-xs text-nx-ink-2">
              {vm.geoLocked ? (
                <CheckCircle2 className="h-3.5 w-3.5 text-success" />
              ) : (
                <AlertTriangle className="h-3.5 w-3.5 text-warning" />
              )}
              {vm.geoStatus}
            </div>
          )}
          <div className="grid grid-cols-3 gap-2">
            <div>
              <Label>{t("attendance.gps.latitude")}</Label>
              <Input
                type="number"
                step="0.000001"
                value={vm.latitude}
                onChange={(e) => vm.setLatitude(e.target.value)}
                dir="ltr"
              />
            </div>
            <div>
              <Label>{t("attendance.gps.longitude")}</Label>
              <Input
                type="number"
                step="0.000001"
                value={vm.longitude}
                onChange={(e) => vm.setLongitude(e.target.value)}
                dir="ltr"
              />
            </div>
            <div>
              <Label>{t("attendance.gps.accuracy")}</Label>
              <Input
                type="number"
                min="0"
                value={vm.accuracyMeters}
                onChange={(e) => vm.setAccuracyMeters(e.target.value)}
                dir="ltr"
              />
            </div>
          </div>
          <div className="flex items-center justify-between pt-1">
            <Label>{t("attendance.gps.flagOutside")}</Label>
            <Switch checked={vm.flagForReview} onCheckedChange={vm.setFlagForReview} />
          </div>
          {vm.flagForReview && (
            <div>
              <Label>{t("attendance.gps.overrideReason")}</Label>
              <Input
                value={vm.overrideReason}
                onChange={(e) => vm.setOverrideReason(e.target.value)}
                placeholder={t("attendance.gps.overridePlaceholder")}
              />
            </div>
          )}
        </div>
        <DialogFooter className="gap-2">
          <Button variant="outline" disabled={vm.busy} onClick={() => void vm.submitPunch("out")}>
            <LogOut className="me-1.5 h-4 w-4" /> {t("attendance.gps.checkOutBtn")}
          </Button>
          <Button disabled={vm.busy} onClick={() => void vm.submitPunch("in")}>
            <LogIn className="me-1.5 h-4 w-4" /> {t("attendance.gps.checkInBtn")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
