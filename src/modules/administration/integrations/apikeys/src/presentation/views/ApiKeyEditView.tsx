"use client";

import { useMemo, useRef, useState, type ReactNode } from "react";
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
import { formatUtc, parseUtcDate, resolveIntlLocale } from "@core/common/utils";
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
import { SectionState } from "@core/ui/section-state";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { Skeleton } from "@core/ui/skeleton";
import { Textarea } from "@core/ui/textarea";
import { VisualOptionCardGrid, type VisualOptionCardItem } from "@core/ui/visual-option-card-grid";
import {
  API_KEY_ICON_COLORS,
  API_KEY_ICON_KEYS,
  API_KEY_RATE_LIMIT_PROFILES,
  API_KEY_USE_CASES,
  API_KEY_USE_CASE_DEFAULTS,
  formatApiKeyDisplayPrefix,
  type ApiKeyIconColor,
  type ApiKeyIconKey,
  type ApiKeyRateLimitProfileId,
  type ApiKeyUseCase,
} from "../../domain/entities/ApiKeyMetadata";
import {
  formatCompactCount,
  resolveApiKeyEnvironmentBadgeVariant,
  resolveApiKeyIcon,
  resolveApiKeyIconTone,
} from "../apiKeyVisualMeta";
import { ApiKeyAddressList } from "../components/ApiKeyAddressList";
import { ApiKeyOriginsList } from "../components/ApiKeyOriginsList";
import { ApiKeySetupGuideLink } from "../components/ApiKeySetupGuideLink";
import { ApiKeyTimestamp, useApiKeyTimeFormat } from "../components/ApiKeyTimestamp";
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
      <div className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className="grid size-8 shrink-0 place-items-center rounded-nx-md border border-nx-line bg-nx-raised text-nx-ink-2"
        >
          <Icon className="size-4" strokeWidth={1.75} />
        </span>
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
  const revokeBtnRef = useRef<HTMLButtonElement>(null);

  const { detailVm, insightsVm, detail, draft, environment } = vm;
  const BackIcon = direction === "rtl" ? ArrowRight : ArrowLeft;
  const number = new Intl.NumberFormat(resolveIntlLocale(language));

  const useCaseCards: VisualOptionCardItem<ApiKeyUseCase>[] = useMemo(
    () =>
      API_KEY_USE_CASES.map((uc) => {
        const def = API_KEY_USE_CASE_DEFAULTS[uc];
        return {
          value: uc,
          title: t(`apikeys.flagship.useCases.${uc}`),
          description: t(`apikeys.flagship.useCases.${uc}Hint`),
          icon: resolveApiKeyIcon(def.iconKey, uc),
          iconTone: def.iconColor,
          disabled: !detailVm.canUpdate || detailVm.isBusy,
        };
      }),
    [detailVm.canUpdate, detailVm.isBusy, t],
  );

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
  const heroTone = resolveApiKeyIconTone(draft.iconColor, draft.useCase, status);
  const selectedIconKey: ApiKeyIconKey =
    draft.iconKey ??
    (draft.useCase ? API_KEY_USE_CASE_DEFAULTS[draft.useCase].iconKey : "key-round");
  const selectedIconColor: ApiKeyIconColor =
    draft.iconColor ??
    (draft.useCase ? API_KEY_USE_CASE_DEFAULTS[draft.useCase].iconColor : "slate");
  const createdDate = parseUtcDate(detail.createdAt);
  const expiresDate = parseUtcDate(detail.expiresAt);
  const lastUsedDate = parseUtcDate(detail.lastUsedAt);
  const insights = insightsVm.insights;
  const recentBarData = (insights?.dailyVolume ?? []).slice(-7).map((point) => ({
    date: point.date,
    requests: point.requests,
  }));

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
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => router.push(`/integrations/apikeys/${id}`)}
          className="-ms-2 h-7 gap-1.5 px-2 text-xs font-medium text-nx-ink-3 hover:text-nx-ink"
        >
          <BackIcon className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
          {t("apikeys.flagship.edit.viewDetails")}
        </Button>
      </div>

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

      {/* Main Horizontal 2-Col Sections | Sticky Right Rail */}
      <div className="grid min-w-0 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_21rem]">
        <Card className="min-w-0 divide-y divide-nx-line overflow-hidden p-0">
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

            <div className="space-y-2">
              <span className="block text-sm font-medium text-nx-ink">
                {t("apikeys.flagship.wizard.useCaseStepLabel")}
              </span>
              <VisualOptionCardGrid
                options={useCaseCards}
                value={draft.useCase ?? "custom"}
                columns={4}
                ariaLabel={t("apikeys.flagship.wizard.useCaseStepLabel")}
                onChange={(uc) => vm.selectUseCase(uc)}
              />
              {draft.useCase === "custom" && (
                <div className="grid gap-4 rounded-nx-md border border-nx-line bg-nx-raised/40 p-3 sm:grid-cols-2">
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
                      className="flex items-center gap-1 rounded-nx-sm border border-nx-accent-fill-border/60 bg-nx-accent-wash ps-2.5 pe-0.5 py-0.5"
                    >
                      <bdi dir="ltr" className="font-mono text-xs font-medium text-nx-ink">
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

          {/* 3. Expiration Policy & Immutable Environment */}
          <SectionRow
            icon={CalendarClock}
            title={t("apikeys.flagship.edit.expirationSection")}
            hint={t("apikeys.flagship.edit.expirationHint")}
          >
            <div className="grid gap-3 sm:grid-cols-2">
              {!restricted("expiresAt") && (
                <div className="rounded-nx-md border border-nx-line bg-nx-raised/40 p-3 text-xs">
                  <div className="text-nx-ink-3">{t("apikeys.expiresAt")}</div>
                  <div className="mt-1 font-semibold text-nx-ink">
                    {expiresDate ? (
                      <ApiKeyTimestamp value={expiresDate} format={timeFormat} />
                    ) : (
                      t("apikeys.neverExpires")
                    )}
                  </div>
                </div>
              )}
              <div className="rounded-nx-md border border-nx-line bg-nx-raised/40 p-3 text-xs">
                <div className="text-nx-ink-3">{t("apikeys.flagship.table.environment")}</div>
                <div className="mt-1 flex items-center gap-2">
                  <Badge variant={resolveApiKeyEnvironmentBadgeVariant(environment)}>
                    {t(`apikeys.flagship.environments.${environment}`)}
                  </Badge>
                  <LockKeyhole className="size-3.5 text-nx-ink-3" aria-hidden="true" />
                </div>
                <p className="mt-1.5 text-nx-ink-3">
                  {t("apikeys.flagship.environments.immutableNote")}
                </p>
              </div>
            </div>
          </SectionRow>

          {/* 4. Network & Origins */}
          {(!restricted("ipWhitelist") || !restricted("allowedOrigins")) && (
            <SectionRow
              icon={Network}
              title={t("apikeys.flagship.edit.networkSection")}
              hint={t("apikeys.flagship.edit.networkHint")}
            >
              {!restricted("ipWhitelist") && (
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
              {!restricted("allowedOrigins") && (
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
                <Label htmlFor="edit-rate-profile">{t("apikeys.settings.rateLimit")}</Label>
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
                      {vm.ownerOptions.map((member) => (
                        <SelectItem key={member.userId} value={member.userId}>
                          {member.displayName}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : (
                  <p className="rounded-nx-md border border-nx-line bg-nx-raised/40 px-3 py-2 text-xs text-nx-ink-3">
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

        {/* Right Intelligence Rail */}
        <aside className="min-w-0 space-y-4 xl:sticky xl:top-4">
          <Card className="min-w-0 gap-0">
            <CardHeader className="border-b border-nx-line px-4 py-3">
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
                    <ApiKeyTimestamp value={createdDate} format={timeFormat} />
                  </div>
                </div>
              )}
              <div>
                <div className="text-nx-ink-3">{t("apikeys.lastUsed")}</div>
                <div className="mt-0.5 font-medium text-nx-ink">
                  {lastUsedDate ? (
                    <ApiKeyTimestamp value={lastUsedDate} format={timeFormat} />
                  ) : (
                    t("apikeys.flagship.table.neverUsed")
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="min-w-0 gap-0">
            <CardHeader className="border-b border-nx-line px-4 py-3">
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
                      <bdi dir="ltr" className="text-2xl font-semibold tabular-nums text-nx-ink">
                        {insights ? formatCompactCount(insights.totalRequests, language) : "—"}
                      </bdi>
                      <div className="text-xs text-nx-ink-3">
                        {t("apikeys.flagship.edit.recentUsageSubtitle")}
                      </div>
                    </div>
                    {insights && insights.deltaPct !== null && (
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-medium tabular-nums ${
                          insights.deltaPct >= 0 ? "text-nx-success" : "text-nx-danger"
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
                      xTickFormatter={(val) => {
                        try {
                          return formatUtc(val, "MMM d");
                        } catch {
                          return val;
                        }
                      }}
                      series={[
                        {
                          key: "requests",
                          label: t("apikeys.flagship.detail.requests"),
                          color: "var(--nx-accent-fill-border)",
                          barRadius: [5, 5, 0, 0],
                          barMaxWidth: 28,
                        },
                      ]}
                    />
                  </SectionState>
                </>
              )}
            </CardContent>
          </Card>

          <Card className="min-w-0 gap-0">
            <CardHeader className="border-b border-nx-line px-4 py-3">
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
      <footer className="sticky bottom-0 z-10 flex flex-wrap items-center justify-between gap-3 rounded-nx-lg border border-nx-line bg-nx-surface/95 px-4 py-3 backdrop-blur-xs sm:px-5">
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
              className="gap-2 border-destructive/40 text-destructive hover:bg-destructive/10"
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
            className="gap-2 px-5 font-semibold"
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
