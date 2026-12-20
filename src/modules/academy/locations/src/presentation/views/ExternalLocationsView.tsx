"use client";

import { useState, useEffect, useMemo, useCallback, type FormEvent } from "react";
import Link from "@core/routing/link";
import Image from "@core/routing/image";
import {
  MapPin,
  Plus,
  RefreshCw,
  Navigation,
  ShieldAlert,
  ArrowLeft,
  Eye,
  AlertCircle,
} from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { usePermission } from "@core/hooks/use-permission";
import { useModuleLocales } from "@core/hooks/use-module-locales";
import { useDetailSheetUrlState } from "@core/hooks/use-detail-sheet-url-state";
import { CellIdentity, CellStatusDot } from "@core/crud/cells";
import {
  GenericCrudView,
  type CrudAction,
  type CrudColumn,
  type CrudConfig,
  type StatGridItem,
} from "@core/crud/components/generic-crud-view";
import { GenericSelect, type GenericSelectOption } from "@core/crud/components/generic-select";
import { PageHeader } from "@core/ui/page-header";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@core/ui/card";
import { Button } from "@core/ui/button";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { Textarea } from "@core/ui/textarea";
import { Badge } from "@core/ui/badge";
import { Alert, AlertTitle, AlertDescription } from "@core/ui/alert";
import { EmptyState } from "@core/ui/empty-state";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@core/ui/dialog";
import {
  DetailSheet,
  DetailSheetHeader,
  DetailSheetBody,
  DetailSheetFooter,
} from "@core/ui/detail-sheet";
import { AcademyWorkspaceGate, preferredName } from "@modules/academy/shared";
import type { ExternalLocation } from "../../domain/entities/ExternalLocation";
import { useExternalLocationsViewModel } from "../viewmodels/useExternalLocationsViewModel";

function getLocationThumbnail(name?: string | null, address?: string | null): string | null {
  const terms = [name, address].filter(Boolean).join(" ").toLowerCase();
  if (terms.includes("alpha"))
    return "/images/academy/backgrounds/venue-photography/qa-field-alpha-thumb-reference.webp";
  if (terms.includes("beta"))
    return "/images/academy/backgrounds/venue-photography/qa-field-beta-thumb-reference.webp";
  if (terms.includes("gamma"))
    return "/images/academy/backgrounds/venue-photography/qa-field-gamma-thumb-reference.webp";
  if (terms.includes("dome") || terms.includes("indoor"))
    return "/images/academy/backgrounds/venue-photography/indoor-dome-thumb-reference.webp";
  if (terms.includes("hall") || terms.includes("main"))
    return "/images/academy/backgrounds/venue-photography/main-hall-thumb-reference.webp";
  if (terms.includes("west") || terms.includes("ground"))
    return "/images/academy/backgrounds/venue-photography/west-training-ground-thumb-reference.webp";
  if (terms.includes("pitch") || terms.includes("field") || terms.includes("stadium"))
    return "/images/academy/backgrounds/venue-photography/qa-field-alpha-thumb-reference.webp";
  return null;
}

export function ExternalLocationsView() {
  useModuleLocales(() => import("../../../locales"), "academy.locations");
  const { t, language, direction } = useI18n();
  const lang = language === "ar" ? "ar" : "en";

  const vm = useExternalLocationsViewModel();
  const { state, openCreateDialog, closeCreateDialog, createLocation, reload } = vm;
  const detailSheet = useDetailSheetUrlState({ paramName: "locationId" });

  const [branchId, setBranchId] = useState("");
  const [nameEn, setNameEn] = useState("");
  const [nameAr, setNameAr] = useState("");
  const [address, setAddress] = useState("");
  const [contactName, setContactName] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [formErrors, setFormErrors] = useState<{ nameEn?: string; nameAr?: string }>({});
  const canCreateTenantWide = usePermission("branches.scope-override");

  useEffect(() => {
    if (!canCreateTenantWide && !branchId && state.branches[0]) {
      setBranchId(state.branches[0].id);
    }
  }, [branchId, canCreateTenantWide, state.branches]);

  useEffect(() => {
    if (!state.isCreateOpen) setFormErrors({});
  }, [state.isCreateOpen]);

  const branchOptions: GenericSelectOption[] = useMemo(
    () => [
      ...(canCreateTenantWide
        ? [{ value: "", label: t("academyLocations.dialog.branchNone") }]
        : []),
      ...state.branches.map((branch) => ({
        value: branch.id,
        label: preferredName(branch.nameEn, branch.nameAr, lang),
      })),
    ],
    [canCreateTenantWide, lang, state.branches, t],
  );

  const resolveBranchLabel = useCallback(
    (id?: string | null) => {
      if (!id) return t("academyLocations.notSpecified");
      return branchOptions.find((opt) => opt.value === id)?.label || id;
    },
    [branchOptions, t],
  );

  const kpiCards: StatGridItem[] = useMemo(() => {
    const activeCount = state.locations.filter((loc) => loc.isActive).length;
    const branchLinkedCount = state.locations.filter((loc) => Boolean(loc.branchId)).length;
    return [
      {
        label: t("academyLocations.kpiTotal"),
        value: state.locations.length,
        featured: true,
      },
      {
        label: t("academyLocations.kpiActive"),
        value: activeCount,
      },
      {
        label: t("academyLocations.kpiBranchLinked"),
        value: branchLinkedCount,
      },
    ];
  }, [state.locations, t]);

  const columns: CrudColumn<ExternalLocation>[] = useMemo(
    () => [
      {
        key: "nameEn",
        label: t("academyLocations.columns.name"),
        sortable: true,
        locked: true,
        priority: "core",
        render: (_val, location) => {
          const thumb = getLocationThumbnail(location.nameEn, location.address);
          return (
            <CellIdentity
              leading={
                <div className="relative flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-nx-line bg-nx-raised">
                  {thumb ? (
                    <Image
                      src={thumb}
                      alt=""
                      fill
                      unoptimized
                      aria-hidden="true"
                      className="object-cover"
                    />
                  ) : (
                    <MapPin className="size-4 text-nx-accent" aria-hidden="true" />
                  )}
                </div>
              }
              primary={preferredName(location.nameEn, location.nameAr, lang)}
              secondary={location.address}
            />
          );
        },
      },
      {
        key: "branchId",
        label: t("academyLocations.columns.branch"),
        sortable: true,
        priority: "secondary",
        render: (_val, location) => (
          <span className="text-xs text-nx-ink-2">{resolveBranchLabel(location.branchId)}</span>
        ),
      },
      {
        key: "contactName",
        label: t("academyLocations.columns.contact"),
        priority: "secondary",
        render: (_val, location) => (
          <CellIdentity
            primary={location.contactName || t("academyLocations.unavailable")}
            secondary={location.contactPhone}
          />
        ),
      },
      {
        key: "isActive",
        label: t("academyLocations.columns.status"),
        sortable: true,
        priority: "core",
        render: (_val, location) => (
          <CellStatusDot
            label={
              location.isActive
                ? t("academyLocations.statusActive")
                : t("academyLocations.statusInactive")
            }
            tone={location.isActive ? "success" : "neutral"}
          />
        ),
      },
    ],
    [lang, resolveBranchLabel, t],
  );

  const selectedLocation = useMemo(
    () => state.locations.find((loc) => loc.id === detailSheet.selectedId) ?? null,
    [detailSheet.selectedId, state.locations],
  );

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors = {
      ...(!nameEn.trim() ? { nameEn: t("academyLocations.validation.nameEnRequired") } : {}),
      ...(!nameAr.trim() ? { nameAr: t("academyLocations.validation.nameArRequired") } : {}),
    };
    if (Object.keys(nextErrors).length > 0) {
      setFormErrors(nextErrors);
      return;
    }
    setFormErrors({});
    const saved = await createLocation({
      branchId: branchId || null,
      nameEn: nameEn.trim(),
      nameAr: nameAr.trim(),
      address: address.trim() || null,
      contactName: contactName.trim() || null,
      contactPhone: contactPhone.trim() || null,
      notes: notes.trim() || null,
    });
    if (saved) {
      setBranchId("");
      setNameEn("");
      setNameAr("");
      setAddress("");
      setContactName("");
      setContactPhone("");
      setNotes("");
    }
  }

  const crudConfig: CrudConfig<ExternalLocation> = {
    tableId: "academy.locations",
    defaultSummaryCollapsed: true,
    titleKey: "academyLocations.title",
    subtitleKey: "academyLocations.subtitle",
    resource: "academy.locations",
    hidePageHeader: true,
    hideAddButton: true,
    hideActionButtons: true,
    stickyActions: true,
    viewModes: ["Table", "CardGrid"],
    defaultView: "Table",
    viewSwitchPosition: "toolbar",
    integratedToolbar: true,
    kpiStyle: "compact",
    kpiCollapsible: true,
    enableDensityToggle: true,
    kpiCards,
    searchConfig: {
      enabled: true,
      placeholder: t("academyLocations.searchPlaceholder"),
    },
    permissions: {
      canView: vm.canView,
      canCreate: vm.canCreate,
      canUpdate: false,
      canDelete: false,
    },
    columns,
    getItemDisplayName: (loc) => preferredName(loc.nameEn, loc.nameAr, lang),
    getActions: (): CrudAction<ExternalLocation>[] => [
      {
        label: t("academyLocations.viewDetails"),
        icon: <Eye className="size-3.5" aria-hidden="true" />,
        onClick: (loc) => detailSheet.open(loc.id),
      },
    ],
    customTableProps: {
      selectedRowId: detailSheet.selectedId ?? undefined,
      onRowClick: (loc: ExternalLocation) => detailSheet.open(loc.id),
      searchValue: vm.searchValue,
      onSearch: vm.handleSearchChange,
      searchPlaceholder: t("academyLocations.searchPlaceholder"),
    },
    renderCardGridItem: (location, actions) => {
      const thumb = getLocationThumbnail(location.nameEn, location.address);
      return (
        <Card
          key={location.id}
          className="overflow-hidden border border-nx-line bg-nx-surface transition-colors hover:border-primary/40"
        >
          <div className="relative h-32 w-full bg-nx-raised">
            {thumb ? (
              <Image
                src={thumb}
                alt=""
                fill
                unoptimized
                aria-hidden="true"
                className="object-cover"
              />
            ) : (
              <div className="flex size-full items-center justify-center">
                <MapPin className="size-8 text-nx-accent" aria-hidden="true" />
              </div>
            )}
            <div className="absolute end-3 top-3">
              <Badge variant={location.isActive ? "default" : "outline"}>
                {location.isActive
                  ? t("academyLocations.statusActive")
                  : t("academyLocations.statusInactive")}
              </Badge>
            </div>
          </div>
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-bold text-nx-ink">
              {preferredName(location.nameEn, location.nameAr, lang)}
            </CardTitle>
            <CardDescription className="text-xs text-nx-ink-2">
              {location.address || t("academyLocations.addressUnavailable")}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 pt-0">
            <div className="text-xs text-nx-ink-2">
              {t("academyLocations.columns.branch")}: {resolveBranchLabel(location.branchId)}
            </div>
            {actions}
          </CardContent>
        </Card>
      );
    },
  };

  const emptyStateNode = (
    <EmptyState
      icon={MapPin}
      title={
        vm.searchValue.trim()
          ? t("academyLocations.noSearchResults")
          : t("academyLocations.emptyTitle")
      }
      description={vm.searchValue.trim() ? undefined : t("academyLocations.emptyDesc")}
      action={
        vm.canCreate && !vm.searchValue.trim() ? (
          <Button type="button" size="sm" onClick={openCreateDialog} className="gap-2 text-xs">
            <Plus className="size-3.5" aria-hidden="true" />
            {t("academyLocations.addFirstLocation")}
          </Button>
        ) : undefined
      }
    />
  );

  return (
    <AcademyWorkspaceGate routePattern="/academy/locations">
      {!vm.canView ? (
        <div className="mx-auto my-12 max-w-xl p-6" dir={direction}>
          <Alert variant="destructive">
            <ShieldAlert className="size-4" aria-hidden="true" />
            <AlertTitle className="font-semibold text-nx-ink">
              {t("academyLocations.accessRestrictedTitle")}
            </AlertTitle>
            <AlertDescription className="mt-2 text-xs text-nx-ink-2">
              {t("academyLocations.accessRestrictedDesc")}
            </AlertDescription>
          </Alert>
        </div>
      ) : (
        <div className="mx-auto max-w-[1600px] space-y-6 p-4 text-nx-ink sm:p-6" dir={direction}>
          <PageHeader
            icon={MapPin}
            title={t("academyLocations.title")}
            description={t("academyLocations.subtitle")}
            actions={
              <div className="flex flex-wrap items-center gap-2">
                <Button asChild variant="outline" size="sm" className="gap-1.5 text-xs">
                  <Link href="/academy">
                    <ArrowLeft className="size-3.5" aria-hidden="true" />
                    {t("academyLocations.operationsHub")}
                  </Link>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => void reload()}
                  disabled={state.stage === "loading"}
                  className="gap-1.5 text-xs"
                >
                  <RefreshCw
                    className={`size-3.5 ${state.stage === "loading" ? "animate-spin" : ""}`}
                    aria-hidden="true"
                  />
                  {t("academyLocations.refresh")}
                </Button>
                {vm.canCreate && (
                  <Button
                    type="button"
                    size="sm"
                    onClick={openCreateDialog}
                    className="gap-1.5 text-xs"
                  >
                    <Plus className="size-3.5" aria-hidden="true" />
                    {t("academyLocations.addLocation")}
                  </Button>
                )}
              </div>
            }
          />

          {state.stage === "error" && state.errorMessage && (
            <Alert
              variant="destructive"
              className="flex flex-wrap items-center justify-between gap-3"
            >
              <div className="flex items-start gap-2">
                <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <div>
                  <AlertTitle>{t("academyLocations.errorTitle")}</AlertTitle>
                  <AlertDescription>{state.errorMessage}</AlertDescription>
                </div>
              </div>
              <Button type="button" variant="outline" size="sm" onClick={() => void reload()}>
                {t("academyLocations.retry")}
              </Button>
            </Alert>
          )}

          <GenericCrudView<ExternalLocation>
            config={crudConfig}
            columns={columns}
            viewModel={vm}
            pagination={vm.pagination}
            emptyState={emptyStateNode}
          />

          <DetailSheet
            open={detailSheet.isOpen && Boolean(selectedLocation)}
            onOpenChange={detailSheet.onOpenChange}
            title={
              selectedLocation
                ? preferredName(selectedLocation.nameEn, selectedLocation.nameAr, lang)
                : t("academyLocations.detail.subtitle")
            }
            description={t("academyLocations.detail.subtitle")}
            width="md"
          >
            {selectedLocation && (
              <>
                <DetailSheetHeader>
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant={selectedLocation.isActive ? "default" : "outline"}>
                      {selectedLocation.isActive
                        ? t("academyLocations.statusActive")
                        : t("academyLocations.statusInactive")}
                    </Badge>
                  </div>
                  <h2 className="mt-2 text-lg font-bold text-nx-ink">
                    {preferredName(selectedLocation.nameEn, selectedLocation.nameAr, lang)}
                  </h2>
                  <p className="mt-0.5 text-xs text-nx-ink-2">
                    {selectedLocation.address || t("academyLocations.addressUnavailable")}
                  </p>
                </DetailSheetHeader>

                <DetailSheetBody className="space-y-5 p-6">
                  <div className="relative isolate flex min-h-[140px] items-end overflow-hidden rounded-xl border border-nx-line bg-nx-raised p-4">
                    <div className="pointer-events-none absolute inset-0 z-0">
                      <Image
                        src="/images/academy/backgrounds/venue-photography/football-pitch-night-hero.webp"
                        alt=""
                        fill
                        unoptimized
                        aria-hidden="true"
                        className="object-cover object-center opacity-75 dark:opacity-60"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-nx-surface to-transparent" />
                    </div>
                    <div className="relative z-10 flex w-full items-center justify-between gap-2">
                      <span className="text-sm font-bold text-nx-ink">
                        {preferredName(selectedLocation.nameEn, selectedLocation.nameAr, lang)}
                      </span>
                      <Badge
                        variant="outline"
                        className="border-primary/20 bg-nx-accent-wash text-nx-accent"
                      >
                        {selectedLocation.isActive
                          ? t("academyLocations.statusActive")
                          : t("academyLocations.statusInactive")}
                      </Badge>
                    </div>
                  </div>

                  <dl className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <dt className="text-xs text-nx-ink-2">
                        {t("academyLocations.detail.status")}
                      </dt>
                      <dd className="font-medium text-nx-ink">
                        {selectedLocation.isActive
                          ? t("academyLocations.statusActive")
                          : t("academyLocations.statusInactive")}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-nx-ink-2">
                        {t("academyLocations.detail.contactPerson")}
                      </dt>
                      <dd className="font-medium text-nx-ink">
                        {selectedLocation.contactName || t("academyLocations.unavailable")}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-nx-ink-2">
                        {t("academyLocations.detail.contactPhone")}
                      </dt>
                      <dd className="font-medium text-nx-ink">
                        {selectedLocation.contactPhone || t("academyLocations.unavailable")}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-nx-ink-2">
                        {t("academyLocations.detail.branch")}
                      </dt>
                      <dd className="break-all font-mono text-xs text-nx-ink">
                        {resolveBranchLabel(selectedLocation.branchId)}
                      </dd>
                    </div>
                  </dl>

                  {selectedLocation.notes && (
                    <div>
                      <h3 className="text-xs font-semibold text-nx-ink">
                        {t("academyLocations.detail.notes")}
                      </h3>
                      <p className="mt-1 whitespace-pre-wrap text-sm text-nx-ink-2">
                        {selectedLocation.notes}
                      </p>
                    </div>
                  )}

                  <p className="rounded-lg border border-nx-line p-3 text-xs text-nx-ink-2">
                    {selectedLocation.availabilityDisclaimer ||
                      t("academyLocations.availabilityUnverified")}
                  </p>
                </DetailSheetBody>

                <DetailSheetFooter>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={!selectedLocation.address}
                    onClick={() =>
                      selectedLocation.address &&
                      window.open(
                        `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                          selectedLocation.address,
                        )}`,
                        "_blank",
                        "noopener,noreferrer",
                      )
                    }
                    className="me-auto gap-1.5"
                  >
                    <Navigation className="size-4" aria-hidden="true" />
                    {t("academyLocations.getDirections")}
                  </Button>
                  <Button type="button" variant="outline" onClick={detailSheet.close}>
                    {t("academyLocations.close")}
                  </Button>
                </DetailSheetFooter>
              </>
            )}
          </DetailSheet>

          <Dialog
            open={state.isCreateOpen}
            onOpenChange={(open) => (open ? openCreateDialog() : closeCreateDialog())}
          >
            <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>{t("academyLocations.dialog.title")}</DialogTitle>
                <DialogDescription>{t("academyLocations.dialog.description")}</DialogDescription>
              </DialogHeader>

              <form noValidate onSubmit={handleSubmit} className="space-y-3">
                <div className="space-y-1.5">
                  <Label htmlFor="location-name-en">
                    {t("academyLocations.dialog.nameEnLabel")}
                  </Label>
                  <Input
                    id="location-name-en"
                    required
                    value={nameEn}
                    onChange={(event) => {
                      setNameEn(event.target.value);
                      if (formErrors.nameEn) {
                        setFormErrors((current) => ({ ...current, nameEn: undefined }));
                      }
                    }}
                    aria-invalid={Boolean(formErrors.nameEn) || undefined}
                    aria-describedby={formErrors.nameEn ? "location-name-en-error" : undefined}
                  />
                  {formErrors.nameEn && (
                    <p
                      id="location-name-en-error"
                      className="text-xs text-destructive"
                      role="alert"
                    >
                      {formErrors.nameEn}
                    </p>
                  )}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="location-name-ar">
                    {t("academyLocations.dialog.nameArLabel")}
                  </Label>
                  <Input
                    id="location-name-ar"
                    required
                    dir="rtl"
                    value={nameAr}
                    onChange={(event) => {
                      setNameAr(event.target.value);
                      if (formErrors.nameAr) {
                        setFormErrors((current) => ({ ...current, nameAr: undefined }));
                      }
                    }}
                    aria-invalid={Boolean(formErrors.nameAr) || undefined}
                    aria-describedby={formErrors.nameAr ? "location-name-ar-error" : undefined}
                  />
                  {formErrors.nameAr && (
                    <p
                      id="location-name-ar-error"
                      className="text-xs text-destructive"
                      role="alert"
                    >
                      {formErrors.nameAr}
                    </p>
                  )}
                </div>
                <div className="space-y-1.5">
                  <Label>{t("academyLocations.dialog.branchLabel")}</Label>
                  <GenericSelect
                    searchable
                    options={branchOptions}
                    value={branchId}
                    onValueChange={(val: string | string[]) =>
                      setBranchId(Array.isArray(val) ? (val[0] ?? "") : val)
                    }
                    placeholder={t("academyLocations.dialog.branchPlaceholder")}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="location-address">
                    {t("academyLocations.dialog.addressLabel")}
                  </Label>
                  <Input
                    id="location-address"
                    value={address}
                    onChange={(event) => setAddress(event.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="location-contact">
                    {t("academyLocations.dialog.contactLabel")}
                  </Label>
                  <Input
                    id="location-contact"
                    value={contactName}
                    onChange={(event) => setContactName(event.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="location-phone">{t("academyLocations.dialog.phoneLabel")}</Label>
                  <Input
                    id="location-phone"
                    value={contactPhone}
                    onChange={(event) => setContactPhone(event.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="location-notes">{t("academyLocations.dialog.notesLabel")}</Label>
                  <Textarea
                    id="location-notes"
                    value={notes}
                    onChange={(event) => setNotes(event.target.value)}
                  />
                </div>
                {state.errorMessage && (
                  <Alert variant="destructive">
                    <AlertDescription>{state.errorMessage}</AlertDescription>
                  </Alert>
                )}
                <DialogFooter>
                  <Button type="button" variant="outline" onClick={closeCreateDialog}>
                    {t("academyLocations.cancel")}
                  </Button>
                  <Button type="submit" disabled={state.submitting}>
                    {state.submitting
                      ? t("academyLocations.saving")
                      : t("academyLocations.saveLocation")}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      )}
    </AcademyWorkspaceGate>
  );
}
