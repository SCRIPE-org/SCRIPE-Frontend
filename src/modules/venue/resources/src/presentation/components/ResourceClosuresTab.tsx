"use client";

import { useState } from "react";
import { Plus, Trash2, Clock, Wrench, Ban } from "lucide-react";
import { resolveIntlLocale } from "@core/common/utils";
import { CellStatusDot } from "@core/crud/cells";
import { Alert, AlertDescription } from "@core/ui/alert";
import { Button } from "@core/ui/button";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { Skeleton } from "@core/ui/skeleton";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@core/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@core/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@core/ui/table";
import { useI18n } from "@core/providers/i18n-provider";
import type { ResourceBlockKind } from "@modules/venue/types";
import type { useResourceDetailViewModel } from "../viewmodels/useResourceDetailViewModel";

interface Props {
  vm: ReturnType<typeof useResourceDetailViewModel>;
}

/**
 * Documentation for module export
 */
export function ResourceClosuresTab({ vm }: Props) {
  const { t, language } = useI18n();

  const [modalOpen, setModalOpen] = useState(false);
  const [reasonType, setReasonType] = useState<"Maintenance" | "Unavailable">("Maintenance");
  const [startDate, setStartDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [startTime, setStartTime] = useState("08:00");
  const [endDate, setEndDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [endTime, setEndTime] = useState("12:00");
  const [reason, setReason] = useState("");

  const allClosures = [
    ...vm.maintenanceBlocks.map((b) => ({
      ...b,
      kind: "maintenance" as ResourceBlockKind,
      label: "Maintenance",
    })),
    ...vm.blackoutBlocks.map((b) => ({
      ...b,
      kind: "blackout" as ResourceBlockKind,
      label: "Unavailable",
    })),
  ].sort((a, b) => Date.parse(b.startUtc) - Date.parse(a.startUtc));

  const handleCreateClosure = async (e: React.FormEvent) => {
    e.preventDefault();
    const kind: ResourceBlockKind = reasonType === "Maintenance" ? "maintenance" : "blackout";
    const startLocal = `${startDate}T${startTime}:00`;
    const endLocal = `${endDate}T${endTime}:00`;

    const ok = await vm.addClosure({
      kind,
      startLocal,
      endLocal,
      reason: reason || (reasonType === "Maintenance" ? "Scheduled Maintenance" : "Unavailable"),
    });

    if (ok) {
      setModalOpen(false);
      setReason("");
    }
  };

  const formatDate = (iso: string) => {
    try {
      return new Intl.DateTimeFormat(resolveIntlLocale(language), {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(new Date(iso));
    } catch {
      return iso;
    }
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-3">
        <div>
          <CardTitle>{t("resources.closures.title", { defaultValue: "Closures" })}</CardTitle>
          <CardDescription className="mt-1">
            {t("resources.closures.description", {
              defaultValue: "Maintenance windows and unavailable periods.",
            })}
          </CardDescription>
        </div>
        <Button size="sm" onClick={() => setModalOpen(true)} className="gap-1.5 font-semibold">
          <Plus className="size-4" aria-hidden="true" />
          <span>{t("resources.closures.blockTimeBtn", { defaultValue: "Block Time" })}</span>
        </Button>
      </CardHeader>
      <CardContent>
        {vm.tabLoading?.closures ? (
          <output
            aria-busy="true"
            aria-label={t("common.loading", { defaultValue: "Loading" })}
            className="block space-y-3 py-2"
            data-testid="closures-tab-loading"
          >
            <Skeleton shape="control" className="w-full" />
            <Skeleton shape="text" lines={3} />
          </output>
        ) : vm.tabErrors?.closures ? (
          <Alert
            variant="destructive"
            className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
            data-testid="closures-tab-error"
          >
            <AlertDescription className="text-xs">
              {t("resources.closures.loadError", {
                defaultValue: "Failed to load closures. Please try again.",
              })}
            </AlertDescription>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => void vm.retryTab?.("closures")}
              className="shrink-0 text-xs"
            >
              {t("common.retry", { defaultValue: "Try Again" })}
            </Button>
          </Alert>
        ) : allClosures.length === 0 ? (
          <div className="rounded-nx-md border border-dashed border-nx-line py-8 text-center text-xs text-nx-ink-2">
            <Clock className="mx-auto mb-2 size-6 text-nx-ink-3" aria-hidden="true" />
            <p>
              {t("resources.closures.empty", {
                defaultValue: "No closures scheduled. Operating according to working hours.",
              })}
            </p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-nx-md border border-nx-line bg-nx-surface">
            <Table className="text-xs">
              <TableHeader sticky>
                <TableRow className="bg-nx-raised hover:bg-nx-raised">
                  <TableHead>
                    {t("resources.closures.table.type", { defaultValue: "Type" })}
                  </TableHead>
                  <TableHead>
                    {t("resources.closures.table.period", { defaultValue: "Period" })}
                  </TableHead>
                  <TableHead>
                    {t("resources.closures.table.reason", { defaultValue: "Reason" })}
                  </TableHead>
                  <TableHead className="text-end">
                    {t("resources.closures.table.actions", { defaultValue: "Actions" })}
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {allClosures.map((closure) => (
                  <TableRow key={closure.id}>
                    <TableCell className="font-medium">
                      {closure.kind === "maintenance" ? (
                        <CellStatusDot
                          label={t("resources.closures.types.Maintenance", {
                            defaultValue: "Maintenance",
                          })}
                          tone="warning"
                        />
                      ) : (
                        <CellStatusDot
                          label={t("resources.closures.types.Unavailable", {
                            defaultValue: "Unavailable",
                          })}
                          tone="neutral"
                        />
                      )}
                    </TableCell>
                    <TableCell className="tabular-nums text-nx-ink-2">
                      {formatDate(closure.startUtc)} – {formatDate(closure.endUtc)}
                    </TableCell>
                    <TableCell className="text-nx-ink">{closure.reason}</TableCell>
                    <TableCell className="text-end">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => void vm.deleteClosure(closure.kind, closure)}
                        disabled={vm.saving}
                        className="h-7 gap-1 px-2 text-xs text-nx-ink-3 hover:text-destructive"
                      >
                        <Trash2 className="size-3.5" aria-hidden="true" />
                        <span>
                          {t("resources.closures.table.delete", { defaultValue: "Remove" })}
                        </span>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}

        {/* Modal: Block Time Dialog */}
        <Dialog open={modalOpen} onOpenChange={setModalOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>
                {t("resources.blockTimeModal.title", { defaultValue: "Block Time" })}
              </DialogTitle>
            </DialogHeader>

            <form onSubmit={handleCreateClosure} className="space-y-4 py-2">
              <div className="space-y-2">
                <Label className="text-xs font-semibold">
                  {t("resources.blockTimeModal.reasonType", { defaultValue: "Reason Type" })}
                </Label>
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    variant="outline"
                    type="button"
                    onClick={() => setReasonType("Maintenance")}
                    className={`rounded-nx-md border p-2.5 text-start text-xs font-semibold transition-all ${
                      reasonType === "Maintenance"
                        ? "border-warning/40 bg-warning/10 text-nx-warning-strong ring-1 ring-warning/30"
                        : "hover:bg-nx-raised border-nx-line text-nx-ink-2"
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      <Wrench className="size-3.5" aria-hidden="true" />
                      <span>
                        {t("resources.closures.types.Maintenance", { defaultValue: "Maintenance" })}
                      </span>
                    </div>
                  </Button>

                  <Button
                    variant="outline"
                    type="button"
                    onClick={() => setReasonType("Unavailable")}
                    className={`rounded-nx-md border p-2.5 text-start text-xs font-semibold transition-all ${
                      reasonType === "Unavailable"
                        ? "border-nx-accent bg-nx-accent-wash text-nx-ink ring-1 ring-nx-accent font-bold"
                        : "hover:bg-nx-raised border-nx-line text-nx-ink-2"
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      <Ban className="size-3.5" aria-hidden="true" />
                      <span>
                        {t("resources.closures.types.Unavailable", { defaultValue: "Unavailable" })}
                      </span>
                    </div>
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs">
                    {t("resources.closures.startDate", { defaultValue: "Start Date" })}
                  </Label>
                  <Input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="h-8 text-xs"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">
                    {t("resources.closures.startTime", { defaultValue: "Start Time" })}
                  </Label>
                  <Input
                    type="time"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="h-8 text-xs"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs">
                    {t("resources.closures.endDate", { defaultValue: "End Date" })}
                  </Label>
                  <Input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="h-8 text-xs"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">
                    {t("resources.closures.endTime", { defaultValue: "End Time" })}
                  </Label>
                  <Input
                    type="time"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="h-8 text-xs"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1">
                <Label htmlFor="block-reason" className="text-xs">
                  {t("resources.blockTimeModal.reason", { defaultValue: "Reason / Notes" })}
                </Label>
                <Input
                  id="block-reason"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder={t("resources.blockTimeModal.reasonPlaceholder", {
                    defaultValue: "e.g. Net repair, court resurfacing",
                  })}
                  className="h-8 text-xs"
                  required
                />
              </div>

              <DialogFooter className="pt-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setModalOpen(false)}
                >
                  {t("resources.closures.cancel", { defaultValue: "Cancel" })}
                </Button>
                <Button type="submit" size="sm" disabled={vm.saving} loading={vm.saving}>
                  {t("resources.blockTimeModal.submit", { defaultValue: "Block Time" })}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  );
}
