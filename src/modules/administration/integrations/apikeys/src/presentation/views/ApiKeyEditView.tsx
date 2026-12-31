"use client";

import { useRef, useState, type ReactNode } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Ban,
  BarChart3,
  Bell,
  CalendarClock,
  FileKey,
  Gauge,
  KeyRound,
  Link2,
  ListChecks,
  LockKeyhole,
  Network,
  Save,
  TrendingDown,
  TrendingUp,
  UserRound,
  X,
  type LucideIcon,
} from "lucide-react";
import { resolveIntlLocale, parseUtcDate } from "@core/common/utils";
import { CellStatusDot, type CellStatusDotTone } from "@core/crud";
import { useBreadcrumbOverride } from "@core/hooks/use-breadcrumb-override";
import { useI18n } from "@core/providers/i18n-provider";
import { useParams, useRouter } from "@core/routing/navigation";
import { Alert, AlertDescription } from "@core/ui/alert";
import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@core/ui/card";
import { Checkbox } from "@core/ui/checkbox";
import { ScripeBarChart } from "@core/ui/chart";
import { EntityIconTile } from "@core/ui/entity-icon-tile";
import { IdentityNoticeBanner } from "@core/ui/identity-notice-banner";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { LoadingRegion } from "@core/ui/loading-region";
import { RadioGroup, RadioGroupItem } from "@core/ui/radio-group";
import { SectionState } from "@core/ui/section-state";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { Skeleton } from "@core/ui/skeleton";
import { Textarea } from "@core/ui/textarea";
import {
  API_KEY_ICON_COLORS,
  API_KEY_ICON_KEYS,
  API_KEY_RATE_LIMIT_PROFILES,
  API_KEY_USE_CASES,
  API_KEY_USE_CASE_DEFAULTS,
  formatApiKeyDisplayPrefix,
  resolveApiKeyOwnerInitials,
  type ApiKeyIconColor,
  type ApiKeyIconKey,
  type ApiKeyRateLimitProfileId,
  type ApiKeyUseCase,
} from "../../domain/entities/ApiKeyMetadata";
import {
  formatCompactCount,
  formatLocalizedChartDate,
  formatShortHumanDate,
  resolveApiKeyEnvironmentBadgeVariant,
  resolveApiKeyIcon,
} from "../apiKeyVisualMeta";
import { ApiKeyAddressList } from "../components/ApiKeyAddressList";
import { ApiKeyOriginsList } from "../components/ApiKeyOriginsList";
import { ApiKeySetupGuideLink } from "../components/ApiKeySetupGuideLink";
import { useApiKeyTimeFormat } from "../components/ApiKeyTimestamp";
import { RevokeApiKeyDialog } from "../components/RevokeApiKeyDialog";
import { useApiKeyEditViewModel } from "../viewmodels/useApiKeyEditViewModel";
import { useApiKeyOwnerOptions } from "../viewmodels/useApiKeyOwnerOptions";
import { useIsApiKeyFieldRestricted } from "../viewmodels/useApiKeyRestrictedFields";

const STATUS_DOT_TONE: Record<"active" | "revoked" | "expired" | "unknown", CellStatusDotTone> = {
  active: "success",
  revoked: "danger",
  expired: "warning",
  unknown: "neutral",
};

function SectionRow({
  icon: Icon,
  title,
  hint,
  children,
}: {
  icon: LucideIcon;
  title: string;
  hint: string;
  children: ReactNode;
}) {
  return (
    <section className="grid grid-cols-1 gap-4 p-5 md:grid-cols-[14rem_minmax(0,1fr)] md:gap-6">
      <div className="flex items-start gap-2.5">
        <Icon
          className="mt-0.5 h-[18px] w-[18px] shrink-0 text-nx-ink-3"
          strokeWidth={1.5}
          aria-hidden="true"
        />
        <div className="min-w-0 space-y-0.5">
          <h2 className="text-sm font-semibold text-nx-ink">{title}</h2>
          <p className="text-xs leading-relaxed text-nx-ink-3">{hint}</p>
        </div>
      </div>
      <div className="min-w-0 space-y-4">{children}</div>
    </section>
  );
}

/**
 * Dedicated Flagship API Key Edit Screen (`/integrations/apikeys/$id/edit`).
 * Keeps `environment` strictly immutable and never displays or requests secrets.
 */
export default function ApiKeyEditView() {
  const id = useParams()?.id;
  const { t } = useI18n();
  useBreadcrumbOverride(t("apikeys.flagship.edit.title"));
  if (typeof id !== "string" || !id || /[^A-Za-z0-9_-]/.test(id)) {
    return <EditErrorState missing />;
  }
  return <ApiKeyEditSession key={id} id={id} />;
}

function EditErrorState({
  missing,
  denied,
  onRetry,
}: {
  missing?: boolean;
  denied?: boolean;
  onRetry?: () => void;
}) {
  const router = useRouter();
  const { t } = useI18n();
  return (
    <div className="mx-auto flex max-w-lg flex-1 flex-col items-center justify-center gap-4 py-10 text-center">
      <h1 className="text-base font-semibold text-nx-ink">
        {denied
          ? t("apikeys.error.denied")
          : missing
            ? t("apikeys.error.notFound")
            : t("apikeys.error.load")}
      </h1>
      <div className="flex flex-wrap gap-3">
        <Button variant="outline" onClick={() => router.push("/integrations/apikeys")}>
          {t("apikeys.backToList")}
        </Button>
        {onRetry && !missing && !denied && (
          <Button onClick={onRetry}>{t("apikeys.error.retry")}</Button>
        )}
      </div>
    </div>
  );
}

function ApiKeyEditSession({ id }: { id: string }) {
  const ownerQuery = useApiKeyOwnerOptions(true);
  const vm = useApiKeyEditViewModel(id, { ownerOptions: ownerQuery.options });
  const router = useRouter();
  const { t, direction, language = "en" } = useI18n();
  const restricted = useIsApiKeyFieldRestricted();
  const timeFormat = useApiKeyTimeFormat();
  const [revokeOpen, setRevokeOpen] = useState(false);
  const [networkMode, setNetworkMode] = useState<"origins" | "ip" | "none" | null>(null);
  const [minExpiryDate] = useState(() =>
    new Date(Date.now() + 86_400_000).toISOString().slice(0, 10),
  );
  const revokeBtnRef = useRef<HTMLButtonElement>(null);

  const { detailVm, insightsVm, detail, draft, environment } = vm;
  const BackIcon = direction === "rtl" ? ArrowRight : ArrowLeft;
  const number = new Intl.NumberFormat(resolveIntlLocale(language));

  if (!detailVm.isScopeReady || detailVm.isDetailLoading) {
    return (
      <LoadingRegion loading className="flex-1 space-y-5">
        <Skeleton className="h-24 w-full" />
        <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_21rem]">
          <Skeleton className="h-96" />
          <Skeleton className="h-80" />
        </div>
      </LoadingRegion>
    );
  }

  const errorStatus =
    detailVm.detailError && "status" in detailVm.detailError
      ? detailVm.detailError.status
      : undefined;
  if (detailVm.detailError || !detail || !draft) {
    return (
      <EditErrorState
        missing={errorStatus === 404 || (!detailVm.detailError && !detail)}
        denied={errorStatus === 401 || errorStatus === 403}
        onRetry={() => detailVm.retryDetail()}
      />
    );
  }

  if (!detailVm.canUpdate) {
    return <EditErrorState denied />;
  }

  const isPrefixRestricted = restricted("prefix");
  const displayPrefix = isPrefixRestricted
    ? undefined
    : formatApiKeyDisplayPrefix(detail.prefix, environment);
  const status = detailVm.lifecycleStatus ?? detail.status;
  const active = status === "active";
  const disabled = detailVm.isBusy || !active;
  const HeroIcon = resolveApiKeyIcon(draft.iconKey, draft.useCase);
  const heroTone = status === "revoked" ? "rose" : "slate";
  const selectedIconKey: ApiKeyIconKey =
    draft.iconKey ??
    (draft.useCase ? API_KEY_USE_CASE_DEFAULTS[draft.useCase].iconKey : "key-round");
  const selectedIconColor: ApiKeyIconColor =
    draft.iconColor ??
    (draft.useCase ? API_KEY_USE_CASE_DEFAULTS[draft.useCase].iconColor : "slate");
  const createdDate = parseUtcDate(detail.createdAt);
  const lastUsedDate = parseUtcDate(detail.lastUsedAt);
  const insights = insightsVm.insights;
  const recentBarData = (insights?.dailyVolume ?? []).slice(-7).map((point) => ({
    date: point.date,
    requests: point.requests,
  }));
  const originEntries = draft.allowedOrigins
    .split(",")
    .map((v) => v.trim())
    .filter(Boolean);
  const ipEntries = draft.ipWhitelist
    .split(",")
    .map((v) => v.trim())
    .filter(Boolean);
  const hasOrigins = originEntries.length > 0;
  const hasIps = ipEntries.length > 0;
  const effectiveNetworkMode: "origins" | "ip" | "none" =
    networkMode ?? (hasOrigins ? "origins" : hasIps ? "ip" : "none");
  const showOriginsEditor =
    effectiveNetworkMode === "origins" || vm.validation.originErrors.length > 0;
  const showIpEditor = effectiveNetworkMode === "ip" || Boolean(vm.validation.ipIssue);
  const activeOwnerLabel =
    draft.ownerUserId !== null
      ? (vm.ownerOptions.find((m) => m.userId === draft.ownerUserId)?.displayName ??
        insights?.owner?.displayName ??
        detail.ownerName ??
        t("apikeys.flagship.owner.unassigned"))
      : t("apikeys.flagship.owner.unassigned");

  const canSave =
    active &&
    vm.isDirty &&
    !vm.validation.hasValidationErrors &&
    !detailVm.isBusy &&
    detailVm.canUpdate;

  const handleSave = async () => {
    if (!canSave) return;
    const ok = await vm.save();
    if (ok) {
      router.push(`/integrations/apikeys/${id}`);
    }
  };

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-4 pb-20">
      {/* Full-Width Split Identity & Secret-Unavailable Notice Banner */}
      <IdentityNoticeBanner
        icon={HeroIcon}
        iconTone={heroTone}
        title={restricted("name") ? t("apikeys.flagship.edit.title") : detail.name}
        subtitle={t("apikeys.flagship.edit.subtitle")}
        publicId={displayPrefix || undefined}
        publicIdLabel={t("apikeys.prefix")}
        canCopyPublicId={!isPrefixRestricted && Boolean(displayPrefix)}
        copyLabel={t("apikeys.copyPrefix")}
        copiedLabel={t("apikeys.copied")}
        badge={
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={resolveApiKeyEnvironmentBadgeVariant(environment)}>
              {t(`apikeys.flagship.environments.${environment}`)}
            </Badge>
            {!restricted("status") && (
              <CellStatusDot label={t(`apikeys.status.${status}`)} tone={STATUS_DOT_TONE[status]} />
            )}
          </div>
        }
        noticeIcon={LockKeyhole}
        noticeTone="warning"
        noticeTitle={t("apikeys.flagship.edit.secretUnavailableTitle")}
        noticeDescription={t("apikeys.flagship.edit.secretUnavailableDesc")}
      />

      {detailVm.writeNotice && (
        <Alert variant="warning">
          <AlertDescription>{t(detailVm.writeNotice.recovery)}</AlertDescription>
        </Alert>
      )}

      {/* Main Horizontal 2-Col Sections (8) | Sticky Right Rail (4) */}
      <div className="grid min-w-0 items-start gap-5 lg:grid-cols-12">
        <Card className="min-w-0 divide-y divide-[color:color-mix(in_srgb,var(--nx-line)_60%,transparent)] overflow-hidden rounded-2xl p-0 lg:col-span-8">
          {/* 1. Basic Information */}
          <SectionRow
            icon={FileKey}
            title={t("apikeys.flagship.edit.basicSection")}
            hint={t("apikeys.flagship.edit.basicHint")}
          >
            {!restricted("name") && (
              <div className="space-y-1.5">
                <Label htmlFor="edit-key-name">{t("apikeys.name")}</Label>
                <Input
                  id="edit-key-name"
                  maxLength={100}
                  value={draft.name}
                  disabled={disabled}
                  aria-invalid={Boolean(vm.validation.nameError)}
                  onChange={(e) => vm.updateField("name", e.target.value)}
                />
                {vm.validation.nameError && (
                  <p role="alert" className="text-xs font-medium text-destructive">
                    {t(vm.validation.nameError)}
                  </p>
                )}
              </div>
            )}

            {!restricted("description") && (
              <div className="space-y-1.5">
                <Label htmlFor="edit-key-desc">{t("apikeys.settings.desc")}</Label>
                <Textarea
                  id="edit-key-desc"
                  rows={2}
                  maxLength={500}
                  value={draft.description}
                  disabled={disabled}
                  placeholder={t("apikeys.settings.descPlaceholder")}
                  onChange={(e) => vm.updateField("description", e.target.value)}
                />
              </div>
            )}

            {!restricted("useCase") && (
              <div className="space-y-2">
                <Label htmlFor="edit-use-case">
                  {t("apikeys.flagship.wizard.useCaseStepLabel")}
                </Label>
                <Select
                  value={draft.useCase ?? "custom"}
                  disabled={disabled}
                  onValueChange={(next) => vm.selectUseCase(next as ApiKeyUseCase)}
                >
                  <SelectTrigger id="edit-use-case" className="bg-nx-surface">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {API_KEY_USE_CASES.map((uc) => {
                      const def = API_KEY_USE_CASE_DEFAULTS[uc];
                      const Icon = resolveApiKeyIcon(def.iconKey, uc);
                      return (
                        <SelectItem key={uc} value={uc}>
                          <span className="inline-flex items-center gap-2">
                            <Icon
                              className="size-3.5 shrink-0 text-nx-ink-3"
                              strokeWidth={1.5}
                              aria-hidden="true"
                            />
                            <span>{t(`apikeys.flagship.useCases.${uc}`)}</span>
                          </span>
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
                {draft.useCase === "custom" && (
                  <div className="grid gap-4 rounded-nx-md border border-nx-line bg-[color:color-mix(in_srgb,var(--nx-raised)_40%,var(--nx-surface))] p-3 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <span className="block text-xs font-medium text-nx-ink-2">
                        {t("apikeys.flagship.wizard.customIconLabel")}
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {API_KEY_ICON_KEYS.map((key) => {
                          const Icon = resolveApiKeyIcon(key, "custom");
                          const activeIcon = selectedIconKey === key;
                          return (
                            <Button
                              key={key}
                              type="button"
                              size="icon"
                              variant={activeIcon ? "secondary" : "outline"}
                              disabled={disabled}
                              aria-pressed={activeIcon}
                              aria-label={key}
                              onClick={() => vm.updateField("iconKey", key)}
                            >
                              <Icon className="size-4" aria-hidden="true" />
                            </Button>
                          );
                        })}
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <span className="block text-xs font-medium text-nx-ink-2">
                        {t("apikeys.flagship.wizard.customColorLabel")}
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {API_KEY_ICON_COLORS.map((color) => {
                          const activeColor = selectedIconColor === color;
                          return (
                            <Button
                              key={color}
                              type="button"
                              size="sm"
                              variant={activeColor ? "secondary" : "outline"}
                              disabled={disabled}
                              aria-pressed={activeColor}
                              onClick={() => vm.updateField("iconColor", color)}
                              className="gap-1.5"
                            >
                              <EntityIconTile
                                icon={resolveApiKeyIcon(selectedIconKey, "custom")}
                                tone={color}
                                size="sm"
                              />
                              {t(`apikeys.flagship.iconColors.${color}`)}
                            </Button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </SectionRow>

          {/* 2. Scopes (narrow-only on existing keys) */}
          {!restricted("scopes") && (
            <SectionRow
              icon={ListChecks}
              title={t("apikeys.flagship.edit.scopesSection")}
              hint={t("apikeys.flagship.edit.scopesHint")}
            >
              {draft.scopes.length > 0 ? (
                <ul className="flex flex-wrap gap-2">
                  {draft.scopes.map((code) => (
                    <li
                      key={code}
                      className="flex items-center gap-1 rounded-md border-transparent bg-[color:color-mix(in_srgb,var(--nx-raised)_85%,var(--nx-surface))] ps-2.5 pe-0.5 py-0.5"
                    >
                      <bdi dir="ltr" className="font-mono text-xs font-normal text-nx-ink-2">
                        {code}
                      </bdi>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        disabled={
                          disabled ||
                          draft.scopes.length <= 1 ||
                          detailVm.isPermissionsLoading ||
                          detailVm.permissionsFailed
                        }
                        aria-label={t("apikeys.guide.remove", { code })}
                        onClick={() =>
                          vm.updateField(
                            "scopes",
                            draft.scopes.filter((item) => item !== code),
                          )
                        }
                        className="size-6 min-h-0"
                      >
                        <X className="size-3" aria-hidden="true" />
                      </Button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-nx-ink-3">{t("apikeys.noScopesSelected")}</p>
              )}
            </SectionRow>
          )}

          {/* 3. Interactive Expiration Policy */}
          {!restricted("expiresAt") && (
            <SectionRow
              icon={CalendarClock}
              title={t("apikeys.flagship.edit.expirationSection")}
              hint={t("apikeys.flagship.edit.expirationHint")}
            >
              <RadioGroup
                dir={direction}
                value={draft.expirationMode}
                disabled={disabled}
                onValueChange={(next) => {
                  const mode = next as "never" | "date";
                  vm.updateField("expirationMode", mode);
                  if (mode === "never") vm.updateField("expiresAtDate", "");
                }}
                className="flex flex-wrap gap-2"
              >
                <Label className="flex min-h-9 cursor-pointer items-center gap-2 rounded-lg border border-[color:color-mix(in_srgb,var(--nx-line)_75%,transparent)] bg-nx-surface px-3 py-1.5 text-xs font-medium hover:border-nx-line-hi has-[[data-state=checked]]:border-[color:color-mix(in_srgb,var(--nx-accent-fill)_60%,var(--nx-line))] has-[[data-state=checked]]:bg-[color:color-mix(in_srgb,var(--nx-accent-fill)_10%,var(--nx-surface))] dark:has-[[data-state=checked]]:bg-nx-accent-wash">
                  <RadioGroupItem value="never" />
                  {t("apikeys.flagship.edit.expirationNoLimit")}
                </Label>
                <Label className="flex min-h-9 cursor-pointer items-center gap-2 rounded-lg border border-[color:color-mix(in_srgb,var(--nx-line)_75%,transparent)] bg-nx-surface px-3 py-1.5 text-xs font-medium hover:border-nx-line-hi has-[[data-state=checked]]:border-[color:color-mix(in_srgb,var(--nx-accent-fill)_60%,var(--nx-line))] has-[[data-state=checked]]:bg-[color:color-mix(in_srgb,var(--nx-accent-fill)_10%,var(--nx-surface))] dark:has-[[data-state=checked]]:bg-nx-accent-wash">
                  <RadioGroupItem value="date" />
                  {t("apikeys.flagship.edit.expirationSpecificDate")}
                </Label>
              </RadioGroup>
              {draft.expirationMode === "date" && (
                <div className="max-w-xs space-y-1.5">
                  <Label htmlFor="edit-expires-date">
                    {t("apikeys.flagship.edit.expirationDateLabel")}
                  </Label>
                  <Input
                    id="edit-expires-date"
                    type="date"
                    dir="ltr"
                    min={minExpiryDate}
                    disabled={disabled}
                    value={draft.expiresAtDate}
                    aria-invalid={Boolean(vm.validation.expirationDateError)}
                    onChange={(e) => vm.updateField("expiresAtDate", e.target.value)}
                  />
                  {vm.validation.expirationDateError && (
                    <p role="alert" className="text-xs font-medium text-destructive">
                      {t(vm.validation.expirationDateError)}
                    </p>
                  )}
                </div>
              )}
            </SectionRow>
          )}

          {/* 4. Network & Origins (3-mode selector) */}
          {(!restricted("ipWhitelist") || !restricted("allowedOrigins")) && (
            <SectionRow
              icon={Network}
              title={t("apikeys.flagship.edit.networkSection")}
              hint={t("apikeys.flagship.edit.networkHint")}
            >
              <RadioGroup
                dir={direction}
                value={effectiveNetworkMode}
                disabled={disabled}
                onValueChange={(next) => {
                  const mode = next as "origins" | "ip" | "none";
                  setNetworkMode(mode);
                }}
                className="flex flex-wrap gap-2"
              >
                {!restricted("allowedOrigins") && (
                  <Label className="flex min-h-9 cursor-pointer items-center gap-2 rounded-lg border border-[color:color-mix(in_srgb,var(--nx-line)_75%,transparent)] bg-nx-surface px-3 py-1.5 text-xs font-medium hover:border-nx-line-hi has-[[data-state=checked]]:border-[color:color-mix(in_srgb,var(--nx-accent-fill)_60%,var(--nx-line))] has-[[data-state=checked]]:bg-[color:color-mix(in_srgb,var(--nx-accent-fill)_10%,var(--nx-surface))] dark:has-[[data-state=checked]]:bg-nx-accent-wash">
                    <RadioGroupItem value="origins" />
                    {t("apikeys.flagship.edit.networkModeOrigins")}
                  </Label>
                )}
                {!restricted("ipWhitelist") && (
                  <Label className="flex min-h-9 cursor-pointer items-center gap-2 rounded-lg border border-[color:color-mix(in_srgb,var(--nx-line)_75%,transparent)] bg-nx-surface px-3 py-1.5 text-xs font-medium hover:border-nx-line-hi has-[[data-state=checked]]:border-[color:color-mix(in_srgb,var(--nx-accent-fill)_60%,var(--nx-line))] has-[[data-state=checked]]:bg-[color:color-mix(in_srgb,var(--nx-accent-fill)_10%,var(--nx-surface))] dark:has-[[data-state=checked]]:bg-nx-accent-wash">
                    <RadioGroupItem value="ip" />
                    {t("apikeys.flagship.edit.networkModeIp")}
                  </Label>
                )}
                <Label className="flex min-h-9 cursor-pointer items-center gap-2 rounded-lg border border-[color:color-mix(in_srgb,var(--nx-line)_75%,transparent)] bg-nx-surface px-3 py-1.5 text-xs font-medium hover:border-nx-line-hi has-[[data-state=checked]]:border-[color:color-mix(in_srgb,var(--nx-accent-fill)_60%,var(--nx-line))] has-[[data-state=checked]]:bg-[color:color-mix(in_srgb,var(--nx-accent-fill)_10%,var(--nx-surface))] dark:has-[[data-state=checked]]:bg-nx-accent-wash">
                  <RadioGroupItem value="none" disabled={hasOrigins || hasIps} />
                  {t("apikeys.flagship.edit.networkModeNone")}
                </Label>
              </RadioGroup>

              {!restricted("ipWhitelist") && showIpEditor && (
                <ApiKeyAddressList
                  id="edit-ipWhitelist"
                  value={draft.ipWhitelist}
                  disabled={disabled}
                  error={
                    vm.validation.ipIssue ? t(`apikeys.guide.${vm.validation.ipIssue}`) : undefined
                  }
                  onChange={(next) => vm.updateField("ipWhitelist", next)}
                />
              )}
              {!restricted("ipWhitelist") && !showIpEditor && hasIps && (
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={disabled}
                    onClick={() => setNetworkMode("ip")}
                    className="h-auto gap-1.5 rounded-full border-[color:color-mix(in_srgb,var(--nx-line)_75%,transparent)] bg-[color:color-mix(in_srgb,var(--nx-raised)_60%,var(--nx-surface))] px-3 py-1 text-xs font-medium text-nx-ink-2 hover:bg-nx-hover hover:text-nx-ink"
                  >
                    <LockKeyhole className="size-3.5 shrink-0 text-nx-ink-3" aria-hidden="true" />
                    <span>
                      {t("apikeys.flagship.edit.preservedIpChip", {
                        count: number.format(ipEntries.length),
                      })}
                    </span>
                  </Button>
                </div>
              )}
              {!restricted("allowedOrigins") && showOriginsEditor && (
                <ApiKeyOriginsList
                  id="edit-allowedOrigins"
                  value={draft.allowedOrigins}
                  environment={environment}
                  disabled={disabled}
                  error={
                    vm.validation.originErrors.length > 0
                      ? t(`apikeys.flagship.origins.${vm.validation.originErrors[0].code}`)
                      : undefined
                  }
                  onChange={(next) => vm.updateField("allowedOrigins", next)}
                />
              )}
              {!restricted("allowedOrigins") && !showOriginsEditor && hasOrigins && (
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={disabled}
                    onClick={() => setNetworkMode("origins")}
                    className="h-auto gap-1.5 rounded-full border-[color:color-mix(in_srgb,var(--nx-line)_75%,transparent)] bg-[color:color-mix(in_srgb,var(--nx-raised)_60%,var(--nx-surface))] px-3 py-1 text-xs font-medium text-nx-ink-2 hover:bg-nx-hover hover:text-nx-ink"
                  >
                    <LockKeyhole className="size-3.5 shrink-0 text-nx-ink-3" aria-hidden="true" />
                    <span>
                      {t("apikeys.flagship.edit.preservedOriginsChip", {
                        count: number.format(originEntries.length),
                      })}
                    </span>
                  </Button>
                </div>
              )}
            </SectionRow>
          )}

          {/* 5. Rate Limits & Quotas */}
          <SectionRow
            icon={Gauge}
            title={t("apikeys.flagship.edit.limitsSection")}
            hint={t("apikeys.flagship.edit.limitsHint")}
          >
            {!restricted("rateLimitPerMinute") && (
              <div className="space-y-1.5">
                <Label htmlFor="edit-rate-profile">{t("apikeys.stats.rateLimit")}</Label>
                <Select
                  value={vm.rateLimitProfileId}
                  disabled={disabled}
                  onValueChange={(next) => {
                    const match = API_KEY_RATE_LIMIT_PROFILES.find((p) => p.id === next);
                    if (match) vm.applyRateLimitProfile(match.id as ApiKeyRateLimitProfileId);
                  }}
                >
                  <SelectTrigger id="edit-rate-profile" className="bg-nx-surface">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {API_KEY_RATE_LIMIT_PROFILES.map((profile) => (
                      <SelectItem
                        key={profile.id}
                        value={profile.id}
                        disabled={profile.id === "platform_default" && !vm.canClearRateLimit}
                      >
                        {t(`apikeys.flagship.rateLimitProfiles.${profile.id}`)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-3">
              {!restricted("rateLimitPerMinute") && (
                <div className="space-y-1.5">
                  <Label htmlFor="edit-rate-limit">{t("apikeys.settings.rateLimit")}</Label>
                  <Input
                    id="edit-rate-limit"
                    type="number"
                    min={1}
                    max={2147483647}
                    value={draft.rateLimitPerMinute}
                    disabled={disabled}
                    aria-invalid={vm.validation.rateLimitInvalid}
                    onChange={(e) => vm.updateField("rateLimitPerMinute", e.target.value)}
                  />
                </div>
              )}
              {!restricted("monthlyQuota") && (
                <div className="space-y-1.5">
                  <Label htmlFor="edit-monthly-quota">{t("apikeys.settings.quota")}</Label>
                  <Input
                    id="edit-monthly-quota"
                    type="number"
                    min={1}
                    max={2147483647}
                    value={draft.monthlyQuota}
                    disabled={disabled}
                    aria-invalid={vm.validation.monthlyQuotaInvalid}
                    onChange={(e) => vm.updateField("monthlyQuota", e.target.value)}
                  />
                </div>
              )}
              {!restricted("alertThresholdPercent") && (
                <div className="space-y-1.5">
                  <Label htmlFor="edit-alert-threshold">{t("apikeys.settings.alert")}</Label>
                  <Input
                    id="edit-alert-threshold"
                    type="number"
                    min={0}
                    max={100}
                    value={draft.alertThresholdPercent}
                    disabled={disabled}
                    aria-invalid={vm.validation.alertThresholdInvalid}
                    onChange={(e) => vm.updateField("alertThresholdPercent", e.target.value)}
                  />
                </div>
              )}
            </div>
          </SectionRow>

          {/* 6. Notifications */}
          {(!restricted("notifyOnExpiry") || !restricted("notifyOnUnusualActivity")) && (
            <SectionRow
              icon={Bell}
              title={t("apikeys.flagship.edit.notificationsSection")}
              hint={t("apikeys.flagship.edit.notificationsHint")}
            >
              <div className="space-y-3">
                {!restricted("notifyOnExpiry") && (
                  <div className="flex items-start gap-2.5">
                    <Checkbox
                      id="edit-notifyOnExpiry"
                      checked={draft.notifyOnExpiry}
                      disabled={disabled}
                      onCheckedChange={(checked) =>
                        vm.updateField("notifyOnExpiry", Boolean(checked))
                      }
                    />
                    <div className="grid gap-0.5 leading-snug">
                      <Label htmlFor="edit-notifyOnExpiry" className="cursor-pointer">
                        {t("apikeys.flagship.notifications.notifyOnExpiry")}
                      </Label>
                      <p className="text-xs text-nx-ink-3">
                        {t("apikeys.flagship.notifications.notifyOnExpiryHint")}
                      </p>
                    </div>
                  </div>
                )}
                {!restricted("notifyOnUnusualActivity") && (
                  <div className="flex items-start gap-2.5">
                    <Checkbox
                      id="edit-notifyOnUnusualActivity"
                      checked={draft.notifyOnUnusualActivity}
                      disabled={disabled}
                      onCheckedChange={(checked) =>
                        vm.updateField("notifyOnUnusualActivity", Boolean(checked))
                      }
                    />
                    <div className="grid gap-0.5 leading-snug">
                      <Label htmlFor="edit-notifyOnUnusualActivity" className="cursor-pointer">
                        {t("apikeys.flagship.notifications.notifyOnUnusualActivity")}
                      </Label>
                      <p className="text-xs text-nx-ink-3">
                        {t("apikeys.flagship.notifications.notifyOnUnusualActivityHint")}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </SectionRow>
          )}

          {/* 7. Ownership (steward-only) */}
          {(!restricted("ownerUserId") || Boolean(insights?.creator?.displayName)) && (
            <SectionRow
              icon={UserRound}
              title={t("apikeys.flagship.edit.ownershipSection")}
              hint={t("apikeys.flagship.edit.ownershipHint")}
            >
              {!restricted("ownerUserId") &&
                (vm.ownerOptions.length > 0 ? (
                  <Select
                    value={draft.ownerUserId ?? "__unassigned__"}
                    disabled={disabled}
                    onValueChange={(next) =>
                      vm.updateField("ownerUserId", next === "__unassigned__" ? null : next)
                    }
                  >
                    <SelectTrigger
                      aria-label={t("apikeys.flagship.owner.label")}
                      className="bg-nx-surface"
                    >
                      <SelectValue placeholder={t("apikeys.flagship.owner.placeholder")} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__unassigned__">
                        {t("apikeys.flagship.owner.unassigned")}
                      </SelectItem>
                      {vm.ownerOptions.map((member) => {
                        const initials =
                          member.initials || resolveApiKeyOwnerInitials(member.displayName);
                        return (
                          <SelectItem key={member.userId} value={member.userId}>
                            <span className="inline-flex items-center gap-2">
                              <span
                                aria-hidden="true"
                                className="grid size-5 shrink-0 place-items-center rounded-full border border-[color:color-mix(in_srgb,var(--nx-line)_75%,transparent)] bg-nx-raised text-[10px] font-medium text-nx-ink-2"
                              >
                                {initials.slice(0, 2)}
                              </span>
                              <span>{member.displayName}</span>
                            </span>
                          </SelectItem>
                        );
                      })}
                    </SelectContent>
                  </Select>
                ) : (
                  <p className="rounded-nx-md border border-nx-line bg-[color:color-mix(in_srgb,var(--nx-raised)_40%,var(--nx-surface))] px-3 py-2 text-xs text-nx-ink-3">
                    {t("apikeys.flagship.owner.pickerUnavailable")}
                  </p>
                ))}
              {insights?.creator?.displayName && (
                <p className="text-xs text-nx-ink-2">
                  {t("apikeys.flagship.owner.createdBy", { name: insights.creator.displayName })}
                </p>
              )}
              <p className="text-xs text-nx-ink-3">{t("apikeys.flagship.owner.stewardHint")}</p>
            </SectionRow>
          )}
        </Card>

        {/* Sticky Right Intelligence Rail */}
        <aside className="min-w-0 space-y-4 self-start lg:sticky lg:top-6 lg:col-span-4">
          <Card className="min-w-0 gap-0 rounded-2xl">
            <CardHeader className="border-b border-[color:color-mix(in_srgb,var(--nx-line)_60%,transparent)] px-4 py-3">
              <CardTitle className="flex items-center gap-2 text-sm font-semibold text-nx-ink">
                <KeyRound className="size-4 text-nx-ink-3" strokeWidth={1.75} aria-hidden="true" />
                {t("apikeys.flagship.edit.summaryTitle")}
              </CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-3 p-4 text-xs">
              <div>
                <div className="text-nx-ink-3">{t("apikeys.flagship.table.status")}</div>
                <div className="mt-1">
                  <CellStatusDot
                    label={t(`apikeys.status.${status}`)}
                    tone={STATUS_DOT_TONE[status]}
                  />
                </div>
              </div>
              <div>
                <div className="text-nx-ink-3">{t("apikeys.flagship.table.environment")}</div>
                <div className="mt-1">
                  <Badge variant={resolveApiKeyEnvironmentBadgeVariant(environment)}>
                    {t(`apikeys.flagship.environments.${environment}`)}
                  </Badge>
                </div>
              </div>
              {createdDate && (
                <div>
                  <div className="text-nx-ink-3">{t("apikeys.createdAt")}</div>
                  <div className="mt-0.5 font-medium text-nx-ink">
                    <time
                      dateTime={createdDate.toISOString()}
                      title={`${timeFormat.timeZone} · ${createdDate.toISOString()}`}
                    >
                      {formatShortHumanDate(createdDate, language)}
                    </time>
                  </div>
                </div>
              )}
              <div>
                <div className="text-nx-ink-3">{t("apikeys.lastUsed")}</div>
                <div className="mt-0.5 font-medium text-nx-ink">
                  {lastUsedDate ? (
                    <time
                      dateTime={lastUsedDate.toISOString()}
                      title={`${timeFormat.timeZone} · ${lastUsedDate.toISOString()}`}
                    >
                      {formatShortHumanDate(lastUsedDate, language)}
                    </time>
                  ) : (
                    t("apikeys.flagship.table.neverUsed")
                  )}
                </div>
              </div>
              {!restricted("rateLimitPerMinute") && (
                <div>
                  <div className="text-nx-ink-3">{t("apikeys.stats.rateLimit")}</div>
                  <div className="mt-0.5 font-medium text-nx-ink tabular-nums">
                    {draft.rateLimitPerMinute.trim() &&
                    Number.isFinite(Number(draft.rateLimitPerMinute))
                      ? t("apikeys.flagship.edit.perMinuteShort", {
                          count: number.format(Number(draft.rateLimitPerMinute)),
                        })
                      : t("apikeys.flagship.rateLimitProfiles.platform_default")}
                  </div>
                </div>
              )}
              {!restricted("ownerUserId") && (
                <div>
                  <div className="text-nx-ink-3">{t("apikeys.flagship.owner.label")}</div>
                  <div className="mt-0.5 truncate font-medium text-nx-ink">{activeOwnerLabel}</div>
                </div>
              )}
              <p className="col-span-2 flex items-start gap-1.5 text-[11px] leading-relaxed text-nx-ink-3">
                <LockKeyhole className="mt-0.5 size-3 shrink-0 text-nx-ink-3" aria-hidden="true" />
                <span>{t("apikeys.flagship.environments.immutableNote")}</span>
              </p>
              {!restricted("scopes") && draft.scopes.length > 0 && (
                <div className="col-span-2 border-t border-[color:color-mix(in_srgb,var(--nx-line)_60%,transparent)] pt-3">
                  <div className="mb-1.5 text-nx-ink-3">{t("apikeys.flagship.table.scopes")}</div>
                  <div className="flex flex-wrap gap-1">
                    {draft.scopes.slice(0, 6).map((code) => (
                      <Badge
                        key={code}
                        variant="secondary"
                        dir="ltr"
                        className="rounded-md border-transparent bg-[color:color-mix(in_srgb,var(--nx-raised)_85%,var(--nx-surface))] px-1.5 py-0.5 font-mono text-[11px] font-normal text-nx-ink-2"
                      >
                        {code}
                      </Badge>
                    ))}
                    {draft.scopes.length > 6 && (
                      <span className="inline-flex items-center px-1 text-[11px] font-medium text-nx-ink-3">
                        +{number.format(draft.scopes.length - 6)}
                      </span>
                    )}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="min-w-0 gap-0 rounded-2xl">
            <CardHeader className="border-b border-[color:color-mix(in_srgb,var(--nx-line)_60%,transparent)] px-4 py-3">
              <CardTitle className="flex items-center gap-2 text-sm font-semibold text-nx-ink">
                <BarChart3 className="size-4 text-nx-ink-3" strokeWidth={1.75} aria-hidden="true" />
                {t("apikeys.flagship.edit.recentUsageTitle")}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 p-4">
              {insightsVm.isUnavailable ? (
                <p className="py-4 text-center text-xs text-nx-ink-3">
                  {t("apikeys.flagship.intelligence.unavailable")}
                </p>
              ) : (
                <>
                  <div className="flex items-baseline justify-between gap-2">
                    <div>
                      <bdi className="text-2xl font-semibold tabular-nums text-nx-ink">
                        {insights ? formatCompactCount(insights.totalRequests, language) : "—"}
                      </bdi>
                      <div className="text-xs text-nx-ink-3">
                        {t("apikeys.flagship.edit.recentUsageSubtitle")}
                      </div>
                    </div>
                    {insights && insights.deltaPct !== null && (
                      <div className="text-end">
                        <span
                          className={`inline-flex items-center gap-1 text-xs font-medium tabular-nums ${
                            insights.deltaPct >= 0
                              ? "text-emerald-700 dark:text-emerald-400"
                              : "text-rose-700 dark:text-rose-400"
                          }`}
                        >
                          {insights.deltaPct >= 0 ? (
                            <TrendingUp className="size-3.5" aria-hidden="true" />
                          ) : (
                            <TrendingDown className="size-3.5" aria-hidden="true" />
                          )}
                          <bdi dir="ltr">
                            {insights.deltaPct >= 0 ? "+" : ""}
                            {number.format(Number(insights.deltaPct.toFixed(1)))}%
                          </bdi>
                        </span>
                        <div className="text-[11px] text-nx-ink-3">
                          {t("apikeys.flagship.edit.deltaVsPrevious7d")}
                        </div>
                      </div>
                    )}
                  </div>
                  <SectionState
                    isLoading={insightsVm.isLoading}
                    isEmpty={recentBarData.length === 0}
                    emptyMessage={t("apikeys.chart.noData")}
                    height={140}
                    skeletonType="chart"
                  >
                    <ScripeBarChart
                      ariaLabel={t("apikeys.flagship.edit.recentUsageTitle")}
                      data={recentBarData}
                      xKey="date"
                      height={140}
                      compactAxes
                      showLegend={false}
                      xTickFormatter={(val) => formatLocalizedChartDate(val, language)}
                      series={[
                        {
                          key: "requests",
                          label: t("apikeys.flagship.detail.requests"),
                          color: "var(--nx-accent-fill)",
                          barRadius: [6, 6, 0, 0],
                          barMaxWidth: 32,
                        },
                      ]}
                    />
                  </SectionState>
                </>
              )}
            </CardContent>
          </Card>

          <Card className="min-w-0 gap-0 rounded-2xl">
            <CardHeader className="border-b border-[color:color-mix(in_srgb,var(--nx-line)_60%,transparent)] px-4 py-3">
              <CardTitle className="flex items-center gap-2 text-sm font-semibold text-nx-ink">
                <Link2 className="size-4 text-nx-ink-3" strokeWidth={1.75} aria-hidden="true" />
                {t("apikeys.flagship.edit.relatedTitle")}
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col items-start gap-1.5 p-3">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => router.push(`/integrations/apikeys/${id}`)}
                className="w-full justify-start gap-2 text-xs text-nx-ink"
              >
                <BackIcon className="size-3.5" aria-hidden="true" />
                {t("apikeys.flagship.edit.viewDetails")}
              </Button>
              <ApiKeySetupGuideLink />
            </CardContent>
          </Card>
        </aside>
      </div>

      {/* Sticky Bottom Action Footer */}
      <footer className="sticky bottom-0 z-10 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[color:color-mix(in_srgb,var(--nx-line)_65%,transparent)] bg-[color:color-mix(in_srgb,var(--nx-surface)_95%,transparent)] px-4 py-3 shadow-[0_1px_2px_rgba(16,24,40,0.04)] backdrop-blur-xs sm:px-5">
        <div className="text-xs font-medium text-nx-warning-strong">
          {vm.isDirty ? t("apikeys.flagship.edit.unsavedChanges") : null}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={detailVm.isBusy}
            onClick={() => router.push(`/integrations/apikeys/${id}`)}
          >
            {t("apikeys.flagship.edit.cancel")}
          </Button>
          {detailVm.canRevoke && active && (
            <Button
              ref={revokeBtnRef}
              type="button"
              variant="outline"
              disabled={detailVm.isBusy}
              onClick={() => setRevokeOpen(true)}
              className="gap-2 border-rose-200/80 bg-rose-50/80 text-rose-600 hover:border-rose-300 hover:bg-rose-100/70 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-300 dark:hover:bg-rose-950/50"
            >
              <Ban className="size-4" aria-hidden="true" />
              {t("apikeys.revoke")}
            </Button>
          )}
          <Button
            type="button"
            disabled={!canSave}
            loading={Boolean(detailVm.savingEditor)}
            onClick={() => void handleSave()}
            className="gap-2 px-5 font-semibold disabled:border-[color:color-mix(in_srgb,var(--nx-accent-fill)_45%,var(--nx-line))] disabled:bg-[color:color-mix(in_srgb,var(--nx-accent-fill)_32%,var(--nx-surface))] disabled:text-nx-ink-2 disabled:opacity-100 dark:disabled:border-nx-line dark:disabled:bg-nx-raised dark:disabled:text-nx-ink-2"
          >
            <Save className="size-4" aria-hidden="true" />
            {detailVm.savingEditor
              ? t("apikeys.flagship.edit.saving")
              : t("apikeys.flagship.edit.saveChanges")}
          </Button>
        </div>
      </footer>

      {detailVm.canRevoke && active && (
        <RevokeApiKeyDialog
          name={detail.name}
          open={revokeOpen}
          disabled={detailVm.isBusy}
          onCancel={() => setRevokeOpen(false)}
          onConfirm={() => {
            setRevokeOpen(false);
            void detailVm.revokeKey();
          }}
          restoreFocus={() => revokeBtnRef.current?.focus()}
        />
      )}
    </div>
  );
}
