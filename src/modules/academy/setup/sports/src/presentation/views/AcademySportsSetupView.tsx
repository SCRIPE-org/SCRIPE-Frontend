"use client";

import React, { useState } from "react";
import Link from "@core/routing/link";
import { useI18n } from "@core/providers/i18n-provider";
import { AcademyWorkspaceGate } from "@modules/academy/shared";
import { Alert, AlertDescription, AlertTitle } from "@core/ui/alert";
import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@core/ui/card";
import { ConfirmationDialog } from "@core/ui/confirmation-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@core/ui/dialog";
import { Input } from "@core/ui/input";
import { LoadingRegion } from "@core/ui/loading-region";
import { CardGridSkeleton, TableSkeleton } from "@core/ui/skeleton-composites";
import { PageHeader } from "@core/ui/page-header";
import { StatGrid } from "@core/ui/stat-card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@core/ui/tabs";
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  Check,
  Layers,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  Trophy,
} from "lucide-react";
import type { AcademySetupSport } from "../../domain/entities/AcademySetupSport";
import {
  useAcademySportsSetupViewModel,
  type SportsSetupTab,
} from "../viewmodels/useAcademySportsSetupViewModel";

export function resolveSportsDialogEmptyKey(
  totalSports: number,
  filteredSports: number,
  availableSports: number,
  hasSearch: boolean,
): string | null {
  if (totalSports === 0) return "academy.sportsSetup.dialog.canonicalUnavailable";
  if (hasSearch && filteredSports === 0) return "academy.sportsSetup.dialog.noMatches";
  if (availableSports === 0) return "academy.sportsSetup.dialog.allEnabled";
  return null;
}

export function AcademySportsSetupView() {
  const { t, language, direction } = useI18n();
  const vm = useAcademySportsSetupViewModel();

  const localizeSportName = (sport: AcademySetupSport) =>
    language === "ar" ? sport.nameAr || sport.nameEn : sport.nameEn || sport.nameAr;

  const localizeSportDescription = (sport: AcademySetupSport) =>
    (language === "ar"
      ? sport.descriptionAr || sport.descriptionEn
      : sport.descriptionEn || sport.descriptionAr) ||
    t("academy.sportsSetup.config.defaultDescription");

  if (!vm.canView) {
    return (
      <AcademyWorkspaceGate routePattern="/academy/setup/sports">
        <div className="p-6" dir={direction}>
          <Alert variant="destructive">
            <ShieldAlert className="h-4 w-4" />
            <AlertTitle>{t("academy.sportsSetup.unauthorized.title")}</AlertTitle>
            <AlertDescription>{t("academy.sportsSetup.unauthorized.description")}</AlertDescription>
          </Alert>
        </div>
      </AcademyWorkspaceGate>
    );
  }

  return (
    <AcademyWorkspaceGate routePattern="/academy/setup/sports">
      <div className="mx-auto max-w-[1600px] space-y-6 p-4 text-nx-ink sm:p-6" dir={direction}>
        <PageHeader
          title={t("academy.sportsSetup.title")}
          description={t("academy.sportsSetup.subtitle")}
          icon={Trophy}
          eyebrow={
            <div className="flex items-center gap-2 text-xs text-nx-ink-3">
              <Link
                href="/academy"
                className="flex items-center gap-1 text-nx-ink-2 hover:underline"
              >
                <ArrowLeft className="h-3.5 w-3.5 rtl:rotate-180" />
                <span>{t("academy.sportsSetup.breadcrumbs.academy")}</span>
              </Link>
              <span>/</span>
              <span>{t("academy.sportsSetup.breadcrumbs.settings")}</span>
              <span>/</span>
              <span className="font-semibold text-nx-ink">
                {t("academy.sportsSetup.breadcrumbs.current")}
              </span>
            </div>
          }
          actions={
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={vm.refresh}
                disabled={vm.loading || vm.refreshing}
                className="gap-2"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 text-nx-accent ${vm.loading || vm.refreshing ? "animate-spin" : ""}`}
                />
                <span>{t("academy.sportsSetup.actions.syncRegistry")}</span>
              </Button>
              {vm.canUpdate && (
                <Button
                  type="button"
                  size="sm"
                  onClick={() => vm.setIsAddSportOpen(true)}
                  className="gap-1.5"
                >
                  <Plus className="h-4 w-4" />
                  <span>{t("academy.sportsSetup.actions.addSport")}</span>
                </Button>
              )}
            </div>
          }
        />

        <StatGrid
          columns={4}
          items={[
            {
              label: t("academy.sportsSetup.kpi.configuredSports"),
              value: vm.enabledCount,
              icon: Trophy,
              featured: true,
            },
            {
              label: t("academy.sportsSetup.kpi.activeDisciplines"),
              value: vm.disciplines.length,
              icon: Activity,
            },
            {
              label: t("academy.sportsSetup.kpi.linkedPrograms"),
              value: vm.activeProgramsTotal,
              icon: Layers,
            },
            {
              label: t("academy.sportsSetup.kpi.catalogParity"),
              value:
                vm.sports.length > 0
                  ? t("academy.sportsSetup.kpi.verified")
                  : t("academy.sportsSetup.kpi.unavailable"),
              icon: Check,
            },
          ]}
        />

        {vm.error && (
          <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertTitle>{t("academy.sportsSetup.toast.loadFailed")}</AlertTitle>
            <AlertDescription className="text-xs">{vm.error}</AlertDescription>
          </Alert>
        )}

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <Card className="flex h-[580px] flex-col overflow-hidden border-nx-line bg-nx-surface lg:col-span-5">
            <CardHeader className="flex flex-row items-center justify-between border-b border-nx-line bg-nx-raised px-5 py-3">
              <CardTitle className="text-sm font-bold text-nx-ink">
                {t("academy.sportsSetup.registry.title")}
              </CardTitle>
              <span className="text-xs text-nx-ink-3 tabular-nums">
                {t("academy.sportsSetup.registry.sportsCount", {
                  count: vm.sports.length,
                })}
              </span>
            </CardHeader>
            <CardContent className="flex flex-1 flex-col space-y-3 overflow-hidden p-4">
              <div className="relative">
                <Search className="pointer-events-none absolute start-3 top-2.5 h-4 w-4 text-nx-ink-3" />
                <Input
                  type="text"
                  placeholder={t("academy.sportsSetup.registry.searchPlaceholder")}
                  value={vm.searchQuery}
                  onChange={(e) => vm.setSearchQuery(e.target.value)}
                  className="ps-9"
                />
              </div>

              <div className="flex-1 space-y-2 overflow-y-auto pe-1">
                {vm.loading ? (
                  <LoadingRegion loading={true}>
                    <TableSkeleton rows={5} columns={1} />
                  </LoadingRegion>
                ) : vm.sports.length === 0 ? (
                  <div className="p-6 text-center text-xs text-nx-ink-3">
                    {t("academy.sportsSetup.registry.canonicalUnavailable")}
                  </div>
                ) : vm.filteredSports.length === 0 ? (
                  <div className="p-6 text-center text-xs text-nx-ink-3">
                    {t("academy.sportsSetup.registry.emptySearch")}
                  </div>
                ) : (
                  vm.filteredSports.map((sport) => {
                    const isSelected = vm.selectedSport?.id === sport.id;
                    return (
                      <Button
                        key={sport.id}
                        type="button"
                        variant="ghost"
                        onClick={() => vm.setSelectedSportId(sport.id)}
                        className={`flex h-auto w-full items-center justify-between rounded-nx-lg border p-3.5 text-start transition-colors ${
                          isSelected
                            ? "border-primary/30 bg-nx-accent-wash hover:bg-nx-accent-wash"
                            : "border-nx-line bg-nx-raised hover:border-nx-line-hi hover:bg-nx-hover"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-nx-md border border-primary/20 bg-nx-accent-wash text-nx-accent">
                            <Trophy className="h-4 w-4" />
                          </div>
                          <div>
                            <div className="text-sm font-bold text-nx-ink">
                              {localizeSportName(sport)}
                            </div>
                            <div className="text-xs text-nx-ink-3 tabular-nums">
                              {sport.code} · {sport.activeProgramsCount}{" "}
                              {t("academy.sportsSetup.config.metrics.programs")}
                            </div>
                          </div>
                        </div>

                        <Badge variant={sport.isEnabled ? "accent" : "neutral"}>
                          {sport.isEnabled
                            ? t("academy.sportsSetup.status.enabled")
                            : t("academy.sportsSetup.status.disabled")}
                        </Badge>
                      </Button>
                    );
                  })
                )}
              </div>
            </CardContent>
          </Card>

          <Card className="flex h-[580px] flex-col overflow-hidden border-nx-line bg-nx-surface lg:col-span-7">
            <CardHeader className="flex flex-row items-center justify-between border-b border-nx-line bg-nx-raised px-5 py-3">
              <CardTitle className="text-sm font-bold text-nx-ink">
                {t("academy.sportsSetup.config.title")}
              </CardTitle>
              {vm.selectedSport && vm.canUpdate && (
                <Button
                  type="button"
                  size="sm"
                  variant={vm.selectedSport.isEnabled ? "destructive" : "default"}
                  onClick={() => vm.requestToggleSport(vm.selectedSport!)}
                  disabled={vm.actionInProgressId === vm.selectedSport.id}
                >
                  {vm.actionInProgressId === vm.selectedSport.id ? (
                    <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                  ) : vm.selectedSport.isEnabled ? (
                    t("academy.sportsSetup.actions.disableSport")
                  ) : (
                    t("academy.sportsSetup.actions.enableSport")
                  )}
                </Button>
              )}
            </CardHeader>

            <CardContent className="flex flex-1 flex-col space-y-4 overflow-y-auto p-5">
              {vm.selectedSport ? (
                <>
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="text-xs font-medium text-nx-ink-3">
                        {t("academy.sportsSetup.config.selectedSport")}
                      </div>
                      <h2 className="mt-1 flex items-center gap-2.5 text-xl font-semibold text-nx-ink">
                        <span>{localizeSportName(vm.selectedSport)}</span>
                      </h2>
                      <p className="mt-1 text-xs text-nx-ink-3">
                        {localizeSportDescription(vm.selectedSport)}
                      </p>
                    </div>
                    <Badge variant={vm.selectedSport.isEnabled ? "accent" : "neutral"}>
                      {vm.selectedSport.isEnabled
                        ? t("academy.sportsSetup.status.enabled")
                        : t("academy.sportsSetup.status.disabled")}
                    </Badge>
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    <div className="rounded-nx-lg border border-nx-line bg-nx-raised p-3 text-center">
                      <div className="text-xs font-medium text-nx-ink-3">
                        {t("academy.sportsSetup.config.metrics.disciplines")}
                      </div>
                      <div className="mt-0.5 font-mono text-2xl font-bold text-nx-accent tabular-nums">
                        {vm.disciplines.length}
                      </div>
                    </div>
                    <div className="rounded-nx-lg border border-nx-line bg-nx-raised p-3 text-center">
                      <div className="text-xs font-medium text-nx-ink-3">
                        {t("academy.sportsSetup.config.metrics.programs")}
                      </div>
                      <div className="mt-0.5 font-mono text-2xl font-bold text-nx-ink tabular-nums">
                        {vm.selectedSport.activeProgramsCount}
                      </div>
                    </div>
                    <div className="rounded-nx-lg border border-nx-line bg-nx-raised p-3 text-center">
                      <div className="text-xs font-medium text-nx-ink-3">
                        {t("academy.sportsSetup.config.metrics.status")}
                      </div>
                      <div className="mt-1 text-sm font-semibold text-nx-ink">
                        {vm.selectedSport.isEnabled
                          ? t("academy.sportsSetup.status.enabled")
                          : t("academy.sportsSetup.status.disabled")}
                      </div>
                    </div>
                  </div>

                  <Tabs
                    value={vm.activeTab}
                    onValueChange={(value) => vm.setActiveTab(value as SportsSetupTab)}
                  >
                    <TabsList>
                      <TabsTrigger value="overview">
                        {t("academy.sportsSetup.config.tabs.overview")}
                      </TabsTrigger>
                      <TabsTrigger value="disciplines">
                        {t("academy.sportsSetup.config.tabs.disciplines")}
                      </TabsTrigger>
                      <TabsTrigger value="programs">
                        {t("academy.sportsSetup.config.tabs.programs")}
                      </TabsTrigger>
                    </TabsList>

                    <TabsContent value="overview" className="space-y-4 pt-3">
                      <div className="rounded-nx-lg border border-primary/20 bg-nx-accent-wash p-3 text-xs leading-relaxed text-nx-ink">
                        {t("academy.sportsSetup.config.canonicalNote")}
                      </div>
                    </TabsContent>

                    <TabsContent value="disciplines" className="space-y-3 pt-3">
                      <div className="text-xs font-medium text-nx-ink-3">
                        {t("academy.sportsSetup.config.supportedDisciplines")}
                      </div>
                      {vm.loadingDisciplines ? (
                        <LoadingRegion loading={true}>
                          <CardGridSkeleton
                            count={2}
                            className="sm:grid-cols-2 md:grid-cols-2 xl:grid-cols-2"
                          />
                        </LoadingRegion>
                      ) : vm.disciplines.length === 0 ? (
                        <div className="rounded-nx-lg border border-dashed border-nx-line p-4 text-center text-xs text-nx-ink-3">
                          {t("academy.sportsSetup.config.noDisciplines")}
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          {vm.disciplines.map((discipline) => (
                            <div
                              key={discipline.id}
                              className="rounded-nx-lg border border-nx-line bg-nx-raised p-3"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <strong className="text-xs font-bold text-nx-ink">
                                  {language === "ar"
                                    ? discipline.nameAr || discipline.nameEn
                                    : discipline.nameEn || discipline.nameAr}
                                </strong>
                                <Badge variant="neutral">
                                  {t("academy.sportsSetup.config.disciplineActive")}
                                </Badge>
                              </div>
                              <p className="mt-1 font-mono text-xs text-nx-ink-3">
                                {discipline.code}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}
                    </TabsContent>

                    <TabsContent value="programs" className="pt-3">
                      <div className="rounded-nx-lg border border-nx-line bg-nx-raised p-4 text-xs text-nx-ink-2">
                        {t("academy.sportsSetup.config.noProgramsSummary", {
                          count: vm.selectedSport.activeProgramsCount,
                        })}
                      </div>
                    </TabsContent>
                  </Tabs>
                </>
              ) : (
                <div className="flex h-48 items-center justify-center text-xs text-nx-ink-3">
                  {t("academy.sportsSetup.config.selectPrompt")}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <AddSportDialog
          isOpen={vm.isAddSportOpen}
          onClose={() => vm.setIsAddSportOpen(false)}
          sports={vm.sports}
          onEnableSport={(sport) => vm.requestToggleSport(sport)}
          actionInProgressId={vm.actionInProgressId}
          canUpdate={vm.canUpdate}
          localizeSportName={localizeSportName}
        />

        <ConfirmationDialog
          open={vm.disableConfirm.isOpen}
          onOpenChange={(open) => {
            if (!open) vm.disableConfirm.cancel();
          }}
          title={vm.disableConfirm.options.title}
          description={vm.disableConfirm.options.description}
          confirmText={vm.disableConfirm.options.confirmButtonText}
          variant={vm.disableConfirm.options.variant}
          isLoading={vm.disableConfirm.isPending}
          preventAutoClose
          onConfirm={() => void vm.disableConfirm.execute()}
        />
      </div>
    </AcademyWorkspaceGate>
  );
}

function AddSportDialog({
  isOpen,
  onClose,
  sports,
  onEnableSport,
  actionInProgressId,
  canUpdate,
  localizeSportName,
}: {
  isOpen: boolean;
  onClose: () => void;
  sports: AcademySetupSport[];
  onEnableSport: (sport: AcademySetupSport) => void;
  actionInProgressId: string | null;
  canUpdate: boolean;
  localizeSportName: (sport: AcademySetupSport) => string;
}) {
  const { t } = useI18n();
  const [filterQuery, setFilterQuery] = useState("");

  const q = filterQuery.trim().toLowerCase();
  const filtered = q
    ? sports.filter(
        (s) =>
          s.code.toLowerCase().includes(q) ||
          s.nameEn.toLowerCase().includes(q) ||
          s.nameAr.toLowerCase().includes(q),
      )
    : sports;

  const availableToEnable = filtered.filter((s) => !s.isEnabled);
  const alreadyEnabled = filtered.filter((s) => s.isEnabled);
  const emptyKey = resolveSportsDialogEmptyKey(
    sports.length,
    filtered.length,
    availableToEnable.length,
    q.length > 0,
  );

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>{t("academy.sportsSetup.dialog.title")}</DialogTitle>
          <DialogDescription>{t("academy.sportsSetup.dialog.subtitle")}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="relative">
            <Search className="pointer-events-none absolute start-3 top-2.5 h-4 w-4 text-nx-ink-3" />
            <Input
              type="text"
              placeholder={t("academy.sportsSetup.dialog.searchPlaceholder")}
              value={filterQuery}
              onChange={(e) => setFilterQuery(e.target.value)}
              className="ps-9"
            />
          </div>

          <div className="max-h-96 space-y-4 overflow-y-auto pe-1">
            <div className="space-y-2">
              <div className="text-xs font-semibold text-nx-accent">
                {t("academy.sportsSetup.dialog.availableTitle", {
                  count: availableToEnable.length,
                })}
              </div>
              {emptyKey ? (
                <div className="rounded-nx-lg border border-dashed border-nx-line p-3 text-center text-xs text-nx-ink-3">
                  {t(emptyKey)}
                </div>
              ) : (
                availableToEnable.map((sport) => {
                  const isBusy = actionInProgressId === sport.id;
                  return (
                    <div
                      key={sport.id}
                      className="flex items-center justify-between rounded-nx-lg border border-nx-line bg-nx-raised p-3"
                    >
                      <div>
                        <div className="text-xs font-bold text-nx-ink">
                          {localizeSportName(sport)}
                        </div>
                        <div className="font-mono text-xs text-nx-ink-3">
                          {t("academy.sportsSetup.dialog.codeLabel", {
                            code: sport.code,
                          })}
                        </div>
                      </div>
                      {canUpdate && (
                        <Button
                          type="button"
                          size="sm"
                          disabled={isBusy}
                          onClick={() => onEnableSport(sport)}
                          className="gap-1.5"
                        >
                          {isBusy ? (
                            <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Plus className="h-3.5 w-3.5" />
                          )}
                          <span>{t("academy.sportsSetup.actions.enable")}</span>
                        </Button>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            <div className="space-y-2 border-t border-nx-line pt-3">
              <div className="text-xs font-semibold text-nx-ink-3">
                {t("academy.sportsSetup.dialog.alreadyEnabledTitle", {
                  count: alreadyEnabled.length,
                })}
              </div>
              {alreadyEnabled.map((sport) => (
                <div
                  key={sport.id}
                  className="flex items-center justify-between rounded-nx-lg border border-nx-line bg-nx-surface p-2.5"
                >
                  <div>
                    <div className="text-xs font-bold text-nx-ink-2">
                      {localizeSportName(sport)}
                    </div>
                    <div className="font-mono text-xs text-nx-ink-3">
                      {t("academy.sportsSetup.dialog.codeLabel", {
                        code: sport.code,
                      })}
                    </div>
                  </div>
                  <Badge variant="accent">
                    <Check className="h-3 w-3" />
                    <span>{t("academy.sportsSetup.status.active")}</span>
                  </Badge>
                </div>
              ))}
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            {t("academy.sportsSetup.actions.close")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
