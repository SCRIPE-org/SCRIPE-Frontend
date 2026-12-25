"use client";

import React from "react";
import { useRouter } from "@core/routing/navigation";
import { useContactsOverviewViewModel } from "../viewmodels/useContactsOverviewViewModel";
import { useModuleLocales } from "@core/hooks/use-module-locales";
import { useI18n } from "@core/providers/i18n-provider";
import { resolveIntlLocale } from "@core/common/utils";
import { useBreadcrumbOverride } from "@core/hooks/use-breadcrumb-override";

// Design System Primitives (@core/ui/*)
import { Button } from "@core/ui/button";
import { Badge } from "@core/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@core/ui/card";
import { Skeleton } from "@core/ui/skeleton";
import { EmptyState } from "@core/ui/empty-state";

// Dialogs
import { CreatePersonDialog } from "../components/dialogs/CreatePersonDialog";
import { CreateOrganizationDialog } from "../components/dialogs/CreateOrganizationDialog";

// Icons
import {
  Users,
  User,
  Building,
  AlertTriangle,
  UserPlus,
  Building2,
  ArrowRight,
  Phone,
  Mail,
  ShieldCheck,
  FolderOpen,
} from "lucide-react";

/**
 * Contacts Overview workspace view (/contacts).
 * Provides live operational KPIs, recent contacts, duplicate alerts, and quick creation actions.
 */
export const ContactsOverviewView = React.memo(function ContactsOverviewView() {
  useModuleLocales(() => import("../../../locales"), "contacts.party");
  const router = useRouter();
  const { t, language } = useI18n();
  const intlLocale = resolveIntlLocale(language);

  useBreadcrumbOverride(t("party.overview.title") || "Contacts Overview");

  const vm = useContactsOverviewViewModel();

  const formatDate = (isoString?: string) => {
    if (!isoString) return "—";
    try {
      return new Intl.DateTimeFormat(intlLocale, {
        year: "numeric",
        month: "short",
        day: "numeric",
      }).format(new Date(isoString));
    } catch {
      return isoString;
    }
  };

  if (vm.isLoading) {
    return (
      <div className="mx-auto max-w-7xl space-y-6">
        <Skeleton className="h-12 w-64 rounded-lg" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, idx) => (
            <Skeleton key={idx} className="h-28 w-full rounded-xl" />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <Skeleton className="h-80 w-full rounded-xl lg:col-span-2" />
          <Skeleton className="h-80 w-full rounded-xl" />
        </div>
      </div>
    );
  }

  if (vm.isError) {
    return (
      <div className="mx-auto max-w-7xl py-8">
        <EmptyState
          icon={AlertTriangle}
          title={t("party.overview.loadErrorTitle")}
          description={t("party.overview.loadErrorDesc")}
          action={
            <Button variant="outline" onClick={() => void vm.refetch()}>
              {t("party.overview.retry")}
            </Button>
          }
        />
      </div>
    );
  }

  const formatMergeStatus = (status: string): string => {
    switch (status) {
      case "Pending":
        return t("party.overview.mergeStatuses.Pending");
      case "Confirmed":
        return t("party.overview.mergeStatuses.Confirmed");
      case "Resolved":
        return t("party.overview.mergeStatuses.Resolved");
      case "Dismissed":
        return t("party.overview.mergeStatuses.Dismissed");
      case "Merged":
        return t("party.overview.mergeStatuses.Merged");
      default:
        return status;
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* ── Page Header & Quick Actions ─────────────────────────────── */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-nx-ink">
            {t("party.overview.title")}
          </h1>
          <p className="text-sm text-nx-ink-3">{t("party.overview.subtitle")}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {vm.permissions.canCreatePerson && (
            <Button
              variant="default"
              size="sm"
              onClick={() => vm.setIsCreatePersonOpen(true)}
              className="gap-1.5 text-xs"
            >
              <UserPlus className="h-4 w-4" />
              <span>{t("party.directory.addPerson")}</span>
            </Button>
          )}

          {vm.permissions.canCreateOrganization && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => vm.setIsCreateOrgOpen(true)}
              className="gap-1.5 text-xs"
            >
              <Building2 className="h-4 w-4" />
              <span>{t("party.directory.addOrganization")}</span>
            </Button>
          )}

          <Button
            variant="secondary"
            size="sm"
            onClick={() => router.push("/contacts/directory")}
            className="gap-1.5 text-xs"
          >
            <FolderOpen className="h-4 w-4" />
            <span>{t("party.overview.openDirectory")}</span>
          </Button>
        </div>
      </div>

      {/* ── KPI Summary Cards ──────────────────────────────────────── */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="border-nx-line overflow-hidden bg-nx-surface transition-colors hover:border-nx-line-hi">
          <Button
            type="button"
            variant="ghost"
            onClick={() => router.push("/contacts/directory")}
            className="h-auto w-full justify-between whitespace-normal rounded-xl p-5 text-start font-normal hover:bg-transparent"
          >
            <span className="space-y-1">
              <span className="block text-xs font-medium text-nx-ink-3">
                {t("party.overview.totalContacts")}
              </span>
              <span
                className="block text-2xl font-bold text-nx-ink tabular-nums"
                data-testid="kpi-total-contacts"
              >
                {vm.totalContacts}
              </span>
            </span>
            <span
              aria-hidden="true"
              className="bg-nx-accent-wash flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-nx-accent"
            >
              <Users className="h-5 w-5" />
            </span>
          </Button>
        </Card>

        <Card className="border-nx-line overflow-hidden bg-nx-surface transition-colors hover:border-nx-line-hi">
          <Button
            type="button"
            variant="ghost"
            onClick={() => router.push("/contacts/directory?partyType=Person")}
            className="h-auto w-full justify-between whitespace-normal rounded-xl p-5 text-start font-normal hover:bg-transparent"
          >
            <span className="space-y-1">
              <span className="block text-xs font-medium text-nx-ink-3">
                {t("party.overview.peopleCount")}
              </span>
              <span
                className="block text-2xl font-bold text-nx-ink tabular-nums"
                data-testid="kpi-people-count"
              >
                {vm.peopleCount}
              </span>
            </span>
            <span
              aria-hidden="true"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-info/10 text-info"
            >
              <User className="h-5 w-5" />
            </span>
          </Button>
        </Card>

        <Card className="border-nx-line overflow-hidden bg-nx-surface transition-colors hover:border-nx-line-hi">
          <Button
            type="button"
            variant="ghost"
            onClick={() => router.push("/contacts/directory?partyType=Organization")}
            className="h-auto w-full justify-between whitespace-normal rounded-xl p-5 text-start font-normal hover:bg-transparent"
          >
            <span className="space-y-1">
              <span className="block text-xs font-medium text-nx-ink-3">
                {t("party.overview.organizationsCount")}
              </span>
              <span
                className="block text-2xl font-bold text-nx-ink tabular-nums"
                data-testid="kpi-organizations-count"
              >
                {vm.organizationsCount}
              </span>
            </span>
            <span
              aria-hidden="true"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-success/10 text-success"
            >
              <Building className="h-5 w-5" />
            </span>
          </Button>
        </Card>

        <Card className="border-nx-line bg-nx-surface">
          <CardContent className="flex items-center justify-between p-5">
            <div className="space-y-1">
              <p className="text-xs font-medium text-nx-ink-3">
                {t("party.overview.duplicateAlerts")}
              </p>
              <p className="text-2xl font-bold text-nx-ink tabular-nums" data-testid="kpi-duplicate-alerts">
                {vm.duplicateAlertsCount}
              </p>
            </div>
            <div
              aria-hidden="true"
              className="flex h-11 w-11 items-center justify-center rounded-xl bg-warning/10 text-nx-warning-strong"
            >
              <AlertTriangle className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ── Main Content Grid: Recent Contacts & Duplicate Alerts ───── */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Recent Contacts */}
        <Card
          className="border-nx-line bg-nx-surface lg:col-span-2"
          data-testid="recent-contacts-card"
        >
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <div>
              <CardTitle className="text-base font-semibold text-nx-ink">
                {t("party.overview.recentContacts")}
              </CardTitle>
              <p className="mt-0.5 text-xs text-nx-ink-3">
                {t("party.overview.recentContactsDesc")}
              </p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => router.push("/contacts/directory")}
              className="gap-1 text-xs text-nx-accent"
            >
              <span>{t("party.overview.viewAllDirectory")}</span>
              <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
            </Button>
          </CardHeader>
          <CardContent>
            {vm.recentContacts.length === 0 ? (
              <EmptyState
                icon={Users}
                title={t("party.overview.noRecentContacts")}
                description={t("party.directory.emptySubtitle")}
              />
            ) : (
              <div className="divide-nx-line divide-y">
                {vm.recentContacts.map((party) => (
                  <div
                    key={party.id}
                    className="flex flex-col justify-between gap-3 py-3 sm:flex-row sm:items-center"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="bg-nx-accent-wash flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-xs font-bold text-nx-accent">
                        {party.initials}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="truncate text-sm font-medium text-nx-ink">
                            {party.displayName}
                          </span>
                          <Badge
                            variant={party.isPerson ? "info" : "success"}
                            className="py-0 text-[10px]"
                          >
                            {party.isPerson
                              ? t("party.types.Person")
                              : t("party.types.Organization")}
                          </Badge>
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-3 text-xs text-nx-ink-3">
                          {party.primaryPhone && (
                            <span className="inline-flex items-center gap-1">
                              <Phone className="h-3 w-3" aria-hidden="true" />
                              <bdi dir="ltr">{party.primaryPhone}</bdi>
                            </span>
                          )}
                          {party.primaryEmail && (
                            <span className="inline-flex max-w-[200px] items-center gap-1 truncate">
                              <Mail className="h-3 w-3" aria-hidden="true" />
                              <bdi dir="ltr">{party.primaryEmail}</bdi>
                            </span>
                          )}
                          <span>{formatDate(party.createdAt)}</span>
                        </div>
                      </div>
                    </div>

                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => router.push(`/contacts/directory/${party.id}`)}
                      className="gap-1 self-start text-xs sm:self-auto"
                    >
                      <span>{t("party.directory.openProfile")}</span>
                      <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Duplicate Alerts & Quick Actions */}
        <div className="space-y-6">
          <Card className="border-nx-line bg-nx-surface" data-testid="attention-card">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center justify-between text-base font-semibold text-nx-ink">
                <span className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-nx-warning-strong" />
                  <span>{t("party.overview.duplicateAlerts")}</span>
                </span>
                <Badge variant="outline" className="text-xs">
                  {vm.duplicateAlertsCount}
                </Badge>
              </CardTitle>
              <p className="text-xs text-nx-ink-3">{t("party.overview.duplicateAlertsDesc")}</p>
            </CardHeader>
            <CardContent>
              {vm.mergeCandidates.length === 0 ? (
                <div className="border-nx-line bg-nx-raised flex items-center gap-3 rounded-lg border p-4">
                  <ShieldCheck className="h-5 w-5 shrink-0 text-success" />
                  <p className="text-xs text-nx-ink-2">{t("party.overview.noDuplicates")}</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {vm.mergeCandidates.map((candidate) => (
                    <div
                      key={candidate.id}
                      className="space-y-2 rounded-lg border border-warning/30 bg-warning/5 p-3 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <Badge variant="warning">{formatMergeStatus(candidate.status)}</Badge>
                        <span className="font-semibold text-nx-ink">
                          {Math.round((candidate.matchScore ?? 0) * 100)}%
                        </span>
                      </div>
                      <p className="text-nx-ink-2">{candidate.reason}</p>
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-7 w-full text-xs"
                        onClick={() =>
                          router.push(`/contacts/directory/${candidate.primaryContactId}`)
                        }
                      >
                        {t("party.profile.reviewMerge")}
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Quick Actions Card */}
          <Card className="border-nx-line bg-nx-surface">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-semibold text-nx-ink">
                {t("party.overview.quickActions")}
              </CardTitle>
              <p className="text-xs text-nx-ink-3">{t("party.overview.quickActionsDesc")}</p>
            </CardHeader>
            <CardContent className="space-y-2">
              {vm.permissions.canCreatePerson && (
                <Button
                  variant="outline"
                  className="w-full justify-between text-xs"
                  onClick={() => vm.setIsCreatePersonOpen(true)}
                >
                  <span className="inline-flex items-center gap-2">
                    <UserPlus className="h-4 w-4 text-nx-accent" />
                    <span>{t("party.directory.addPerson")}</span>
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
                </Button>
              )}

              {vm.permissions.canCreateOrganization && (
                <Button
                  variant="outline"
                  className="w-full justify-between text-xs"
                  onClick={() => vm.setIsCreateOrgOpen(true)}
                >
                  <span className="inline-flex items-center gap-2">
                    <Building2 className="h-4 w-4 text-success" />
                    <span>{t("party.directory.addOrganization")}</span>
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
                </Button>
              )}

              <Button
                variant="outline"
                className="w-full justify-between text-xs"
                onClick={() => router.push("/contacts/directory")}
              >
                <span className="inline-flex items-center gap-2">
                  <FolderOpen className="h-4 w-4 text-nx-ink-2" />
                  <span>{t("party.overview.openDirectory")}</span>
                </span>
                <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* ── Creation Dialogs ───────────────────────────────────────── */}
      <CreatePersonDialog
        open={vm.isCreatePersonOpen}
        onOpenChange={vm.setIsCreatePersonOpen}
        onSubmit={async (input) => {
          const newId = await vm.handleCreatePerson(input);
          if (newId) {
            router.push(`/contacts/directory/${newId}`);
          }
          return newId;
        }}
      />

      <CreateOrganizationDialog
        open={vm.isCreateOrgOpen}
        onOpenChange={vm.setIsCreateOrgOpen}
        onSubmit={async (input) => {
          const newId = await vm.handleCreateOrganization(input);
          if (newId) {
            router.push(`/contacts/directory/${newId}`);
          }
          return newId;
        }}
      />
    </div>
  );
});
