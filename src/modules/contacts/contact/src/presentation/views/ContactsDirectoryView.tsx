"use client";

import React, { memo, useState, useCallback } from "react";
import { useRouter } from "@core/routing/navigation";
import { useContactsDirectoryViewModel } from "../viewmodels/useContactsDirectoryViewModel";
import { useModuleLocales } from "@core/hooks/use-module-locales";
import { useI18n } from "@core/providers/i18n-provider";
import { resolveIntlLocale } from "@core/common/utils";
import { Button } from "@core/ui/button";
import { Skeleton } from "@core/ui/skeleton";
import { EmptyState } from "@core/ui/empty-state";
import { DataExchangeToolbarActions } from "@core/data-exchange";
import { ContactStatsCards } from "../components/ContactStatsCards";
import { ContactToolbar } from "../components/ContactToolbar";
import { ContactTableSection } from "../components/ContactTableSection";
import { ContactGridSection } from "../components/ContactGridSection";
import { ContactsDirectoryDialogs } from "../components/ContactsDirectoryDialogs";
import { Search, UserPlus, Building2, Users, RefreshCw, AlertTriangle } from "lucide-react";

/**
 * Enterprise contact directory view supporting table/grid slicing, search, filtering, and create dialogs.
 * Strict FE-V001 compliance (<= 280 lines) with modularized presentation sub-components.
 */
export const ContactsDirectoryView = memo(function ContactsDirectoryView() {
  useModuleLocales(() => import("../../../locales"), "contacts.contact");
  const router = useRouter();
  const { t, language } = useI18n();
  const intlLocale = resolveIntlLocale(language);

  const vm = useContactsDirectoryViewModel();
  const [isQuickLookupOpen, setIsQuickLookupOpen] = useState(false);

  const handleNavigateToProfile = useCallback(
    (contactId: string) => {
      router.push(`/contacts/directory/${contactId}`);
    },
    [router],
  );

  const formatDate = useCallback(
    (isoString?: string) => {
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
    },
    [intlLocale],
  );

  return (
    <div className="space-y-6">
      {/* Top Header & Actions */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-nx-ink sm:text-3xl">
            {t("contact.directory.title")}
          </h1>
          <p className="mt-1 text-sm text-nx-ink-2">{t("contact.directory.description")}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsQuickLookupOpen(true)}
            className="gap-1.5"
            data-testid="open-contact-picker-btn"
          >
            <Search className="h-4 w-4 text-nx-accent" />
            <span>{t("contact.picker.findExisting") || "Quick Lookup"}</span>
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => vm.refetch()}
            disabled={vm.isFetching || !vm.isScopeReady}
            className="gap-1.5"
          >
            <RefreshCw className={`h-4 w-4 ${vm.isFetching ? "animate-spin" : ""}`} />
            <span className="sr-only sm:not-sr-only">
              {t("contact.directory.refresh") || "Refresh"}
            </span>
          </Button>

          <DataExchangeToolbarActions
            entityKey={
              vm.selectedType === "Organization" ? "contacts.organization" : "contacts.person"
            }
            enableMultiSheetMigration
            onImportComplete={() => vm.refetch()}
          />

          {vm.permissions.canCreatePerson && (
            <Button onClick={() => vm.setIsCreatePersonOpen(true)} className="gap-2">
              <UserPlus className="h-4 w-4" />
              <span>{t("contact.directory.newPerson")}</span>
            </Button>
          )}

          {vm.permissions.canCreateOrg && (
            <Button
              variant="secondary"
              onClick={() => vm.setIsCreateOrgOpen(true)}
              className="gap-2"
            >
              <Building2 className="h-4 w-4" />
              <span>{t("contact.directory.newOrganization")}</span>
            </Button>
          )}
        </div>
      </div>

      {/* Metric / Stats Filter Chips */}
      <ContactStatsCards
        stats={vm.stats}
        selectedType={vm.selectedType}
        onSelectType={vm.setSelectedType}
      />

      {/* Search, Sort, View Controls */}
      <ContactToolbar
        searchTerm={vm.searchTerm}
        onSearchChange={vm.setSearchTerm}
        sortBy={vm.sortBy}
        onSortChange={vm.setSortBy}
        viewMode={vm.viewMode}
        onViewModeChange={vm.setViewMode}
      />

      {/* Content View */}
      {vm.isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-16 w-full rounded-xl" />
          ))}
        </div>
      ) : vm.isError ? (
        <EmptyState
          icon={AlertTriangle}
          title={t("contact.directory.loadErrorTitle")}
          description={vm.error?.message || t("contact.directory.loadErrorDesc")}
          action={
            <Button variant="outline" onClick={() => void vm.refetch()}>
              {t("contact.directory.retry")}
            </Button>
          }
        />
      ) : vm.contacts.length === 0 ? (
        <EmptyState
          icon={Users}
          title={t("contact.directory.emptyTitle")}
          description={t("contact.directory.emptyDesc")}
          action={
            vm.searchTerm || vm.selectedType !== "all" ? (
              <Button
                variant="outline"
                onClick={() => {
                  vm.setSearchTerm("");
                  vm.setSelectedType("all");
                }}
              >
                {t("contact.directory.emptyAction")}
              </Button>
            ) : undefined
          }
        />
      ) : vm.viewMode === "table" ? (
        <ContactTableSection
          contacts={vm.contacts}
          formatDate={formatDate}
          onNavigateToProfile={handleNavigateToProfile}
          onPreviewContact={vm.setPreviewContact}
          onEditContact={vm.setEditingContact}
          onDeleteContact={vm.setDeletingContact}
          canEdit={vm.permissions.canEdit}
          canDelete={vm.permissions.canDelete}
          sortColumn={vm.tableSortColumn}
          sortDirection={vm.tableSortDirection}
          onSortChange={vm.handleTableSortChange}
        />
      ) : (
        <ContactGridSection
          contacts={vm.contacts}
          formatDate={formatDate}
          onNavigateToProfile={handleNavigateToProfile}
          onPreviewContact={vm.setPreviewContact}
          onEditContact={vm.setEditingContact}
          onDeleteContact={vm.setDeletingContact}
          canEdit={vm.permissions.canEdit}
          canDelete={vm.permissions.canDelete}
        />
      )}

      {/* Pagination */}
      {vm.totalPages > 1 && (
        <div className="border-nx-line flex items-center justify-between border-t pt-4">
          <div className="text-xs text-nx-ink-2">
            {t("contact.directory.paginationInfo", {
              page: vm.page,
              totalPages: vm.totalPages,
              total: vm.totalCount,
            }) || `Page ${vm.page} of ${vm.totalPages} (${vm.totalCount} items)`}
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => vm.setPage(Math.max(1, vm.page - 1))}
              disabled={vm.page <= 1}
            >
              {t("common.previous") || "Previous"}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => vm.setPage(Math.min(vm.totalPages, vm.page + 1))}
              disabled={vm.page >= vm.totalPages}
            >
              {t("common.next") || "Next"}
            </Button>
          </div>
        </div>
      )}

      {/* Dialogs & Sheets */}
      <ContactsDirectoryDialogs
        vm={vm}
        isQuickLookupOpen={isQuickLookupOpen}
        onQuickLookupOpenChange={setIsQuickLookupOpen}
        onNavigateToProfile={handleNavigateToProfile}
      />
    </div>
  );
});
