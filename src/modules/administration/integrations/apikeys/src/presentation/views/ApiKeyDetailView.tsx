"use client";

import { useState, useRef } from "react";
import { WifiOff } from "lucide-react";
import { RevokeApiKeyDialog } from "../components/RevokeApiKeyDialog";
import { useIsApiKeyFieldRestricted } from "../viewmodels/useApiKeyRestrictedFields";
import { apiKeyUsageSummary } from "../viewmodels/apiKeyUsageSummary";
import { useBreadcrumbOverride } from "@core/hooks/use-breadcrumb-override";
import { useI18n } from "@core/providers/i18n-provider";
import { useParams, useRouter } from "@core/routing/navigation";
import { useApiKeyDetailViewModel } from "../viewmodels/useApiKeyDetailViewModel";
import { ApiKeyScopeHistory } from "../components/ApiKeyScopeHistory";
import { ApiKeyHeroBand } from "../components/ApiKeyHeroBand";
import { ApiKeyStatsCards } from "../components/ApiKeyStatsCards";
import { ApiKeyChartSection } from "../components/ApiKeyChartSection";
import { ApiKeySettingsPanel, type SettingsDraft } from "../components/ApiKeySettingsPanel";
import { ApiKeyScopesPanel, type ScopeDraft } from "../components/ApiKeyScopesPanel";
import { ApiKeyActivityLog } from "../components/ApiKeyActivityLog";
import { ApiKeyDangerZone } from "../components/ApiKeyDangerZone";
import { RotateKeyDialog } from "../components/RotateKeyDialog";
import { ApiKeyQuickStart } from "../components/ApiKeyQuickStart";
import { LoadingRegion } from "@core/ui/loading-region";
import { Skeleton } from "@core/ui/skeleton";
import { Button } from "@core/ui/button";
import { Alert, AlertTitle, AlertDescription } from "@core/ui/alert";

type DetailModel = ReturnType<typeof useApiKeyDetailViewModel>;

function RetryNotice({ message, retry }: { message: string; retry: () => void }) {
  const { t } = useI18n();
  return (
    <Alert variant="warning" className="flex flex-wrap items-center justify-between gap-3">
      <AlertDescription>{message}</AlertDescription>
      <Button type="button" variant="outline" size="sm" onClick={retry}>
        {t("apikeys.error.retry")}
      </Button>
    </Alert>
  );
}

export default function ApiKeyDetailView() {
  const id = useParams()?.id;
  const { t } = useI18n();
  useBreadcrumbOverride(t("apikeys.detailTitle"));
  // Integrations emits one unpadded base64url segment. The server resolves ownership.
  if (typeof id !== "string" || !id || /[^A-Za-z0-9_-]/.test(id)) return <DetailReadError />;
  return <ApiKeyRecord key={id} id={id} />;
}

function ApiKeyRecord({ id }: { id: string }) {
  const vm = useApiKeyDetailViewModel(id);
  if (!vm.isScopeReady || vm.isDetailLoading) {
    return (
      <LoadingRegion loading className="flex-1 space-y-5">
        <Skeleton className="h-10 w-1/3" />
        <Skeleton className="h-24" />
        <div className="grid gap-5 xl:grid-cols-2">
          <Skeleton className="h-64" />
          <Skeleton className="h-64" />
        </div>
      </LoadingRegion>
    );
  }
  const status = vm.detailError && "status" in vm.detailError ? vm.detailError.status : undefined;
  const retainEdits = status === 503 && vm.canUpdate && vm.lifecycleStatus === "active";
  const failure = vm.detailError || !vm.detail ? <DetailReadError vm={vm} status={status} /> : null;
  if (!vm.detail || (vm.detailError && !retainEdits)) return failure;
  return (
    <EditorSession
      key={JSON.stringify([vm.recordKey, vm.lifecycleStatus, vm.canUpdate])}
      failure={failure}
      vm={vm}
      detail={vm.detail}
    />
  );
}

function DetailReadError({ vm, status }: { vm?: DetailModel; status?: unknown }) {
  const router = useRouter();
  const { t } = useI18n();
  const missing = !vm || status === 404;
  const denied = status === 401 || status === 403;
  const waiting = !missing && !denied && vm.detailPaused;
  return (
    <div className="mx-auto flex max-w-lg flex-1 flex-col items-center justify-center gap-4 py-8 text-center">
      {waiting && <WifiOff className="size-6 text-nx-ink-2" aria-hidden="true" />}
      <h1 className="font-semibold text-nx-ink" aria-live={waiting ? "polite" : "assertive"}>
        {waiting
          ? t("apikeys.error.waitingForConnection")
          : denied
            ? t("apikeys.error.denied")
            : missing
              ? t("apikeys.error.notFound")
              : vm.detail
                ? t("apikeys.error.refresh")
                : t("apikeys.error.load")}
      </h1>
      <div className="flex flex-wrap gap-3">
        <Button variant="outline" onClick={() => router.push("/integrations/apikeys")}>
          {t("apikeys.backToList")}
        </Button>
        {!waiting && !missing && !denied && (
          <Button onClick={() => vm.retryDetail()}>{t("apikeys.error.retry")}</Button>
        )}
      </div>
    </div>
  );
}

type LoadedDetail = { vm: DetailModel; detail: NonNullable<DetailModel["detail"]> };

// A temporary read failure may preserve edits, never the old DOM or a confirmation.
function EditorSession({ vm, detail, failure }: LoadedDetail & { failure: React.ReactNode }) {
  const settings = useState<SettingsDraft | null>(null);
  const scopes = useState<ScopeDraft | null>(null);
  if (failure) return failure;
  return <KeyDetail vm={vm} detail={detail} settings={settings} scopes={scopes} />;
}

function KeyDetail({
  vm,
  detail,
  settings,
  scopes,
}: LoadedDetail & {
  settings: React.ComponentProps<typeof ApiKeySettingsPanel>["draftState"];
  scopes: React.ComponentProps<typeof ApiKeyScopesPanel>["draftState"];
}) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const router = useRouter();
  const { t } = useI18n();

  // A refresh can replace an active credential without changing the record ID.
  // Retire only the confirmation on a new snapshot, leaving both editors intact.
  const [revokeFor, setRevokeFor] = useState<typeof detail | null>(null);
  if (revokeFor && revokeFor !== detail) setRevokeFor(null);
  const trigger = useRef<HTMLElement | null>(null);
  const { canUpdate, canDelete } = vm;
  const active = vm.lifecycleStatus === "active";
  const restricted = useIsApiKeyFieldRestricted();
  // The chart derives rates from grouped counts. The log also filters by its row fields.
  const showChart = ![
    "period",
    "totalHits",
    "successHits",
    "failureHits",
    "avgResponseTimeMs",
  ].some(restricted);
  const showActivity =
    !restricted("items") &&
    !restricted("totalCount") &&
    !["id", "endpoint", "method", "statusCode", "responseTimeMs", "ipAddress", "requestedAt"].some(
      (field) => restricted(field) || restricted("items." + field),
    );
  const unused =
    active &&
    !vm.verifyingDetail &&
    !vm.statsFailed &&
    !vm.isStatsLoading &&
    vm.statsSettled &&
    vm.stats != null &&
    apiKeyUsageSummary(vm.stats, restricted).state === "unused";
  const recovery = vm.writeNotice ? t(vm.writeNotice.recovery) : undefined;
  function requestRevoke() {
    if (!vm.canRevoke || !active || vm.isBusy) return;
    trigger.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setRevokeFor(detail);
  }

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-3.5 bg-nx-ground pb-4">
      <ApiKeyHeroBand
        detail={detail}
        isRotating={vm.isRotating}
        verifying={vm.verifyingDetail}
        isRevoking={vm.isRevoking}
        busy={vm.isBusy}
        onRotate={vm.rotate}
        onRevoke={requestRevoke}
        canRotate={canUpdate}
        rotationUnconfirmed={vm.rotationUnconfirmed || vm.rotationReceiptLost}
        headingRef={headingRef}
        canRevoke={vm.canRevoke}
      />
      {vm.detailPaused ? (
        <Alert variant="warning">
          <WifiOff aria-hidden="true" />
          <AlertDescription>{t("apikeys.error.cachedDetails")}</AlertDescription>
        </Alert>
      ) : (
        vm.lifecycleStatus === "unknown" &&
        !vm.verifyingDetail && (
          <RetryNotice message={t("apikeys.error.lifecycle")} retry={() => vm.retryDetail()} />
        )
      )}
      {(vm.writeNotice?.kind === "revoke" || vm.writeNotice?.kind === "delete") && (
        <Alert variant="warning">
          <AlertDescription>{recovery}</AlertDescription>
        </Alert>
      )}
      {canUpdate && active && (vm.rotationUnconfirmed || vm.rotationReceiptLost) && (
        <Alert variant="warning">
          <AlertTitle>
            {vm.rotationReceiptLost
              ? t("apikeys.rotate.receiptLostTitle")
              : t("apikeys.rotate.uncertainTitle")}
          </AlertTitle>
          <AlertDescription>
            {vm.rotationReceiptLost
              ? t("apikeys.rotate.receiptLost")
              : t("apikeys.rotate.unconfirmed")}
          </AlertDescription>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="mt-3"
            onClick={() => {
              vm.acknowledgeRotation();
              headingRef.current?.focus();
            }}
          >
            {t("apikeys.rotate.checked")}
          </Button>
        </Alert>
      )}

      {vm.statsFailed ? (
        <RetryNotice message={t("apikeys.error.stats")} retry={() => vm.retryStats()} />
      ) : (
        vm.stats && <ApiKeyStatsCards stats={vm.stats} isLoading={vm.isStatsLoading} />
      )}
      <div className="grid min-w-0 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(22rem,32%)]">
        <div className="grid min-w-0 gap-4 empty:hidden xl:has-[+:empty]:col-span-full">
          {showChart &&
            (!unused || vm.chartFailed) &&
            (vm.chartFailed ? (
              <RetryNotice message={t("apikeys.error.chart")} retry={() => vm.retryChart()} />
            ) : (
              <ApiKeyChartSection
                view={vm.chartView}
                onViewChange={vm.setChartView}
                range={vm.chartRange}
                data={vm.chartData}
                isLoading={vm.isChartLoading}
                onRangeChange={vm.handleChartRangeChange}
              />
            ))}
          {active && !vm.verifyingDetail && !vm.detailError && (
            <ApiKeyQuickStart firstUse={unused && showChart && !vm.chartFailed} />
          )}
          <ApiKeyScopesPanel
            draftState={scopes}
            detail={detail}
            isUpdating={vm.isBusy}
            isSaving={vm.savingEditor === "scopes"}
            recovery={vm.writeNotice?.kind === "scopes" ? recovery : undefined}
            catalogFailed={vm.permissionsFailed}
            catalogPaused={vm.permissionsPaused}
            onRetryCatalog={() => vm.retryPermissions()}
            onUpdateScopes={(scopes) => vm.update({ scopes })}
            canUpdate={canUpdate}
            permissions={vm.permissions}
            isLoading={vm.isPermissionsLoading}
          />
        </div>
        <div className="grid min-w-0 gap-4 empty:hidden">
          <ApiKeySettingsPanel
            draftState={settings}
            detail={detail}
            isUpdating={vm.isBusy}
            isSaving={vm.savingEditor === "settings"}
            recovery={vm.writeNotice?.kind === "settings" ? recovery : undefined}
            onUpdate={vm.update}
            canUpdate={canUpdate}
          />
          <ApiKeyScopeHistory detail={detail} />
        </div>
      </div>
      {showActivity &&
        (vm.activityFailed ? (
          <RetryNotice message={t("apikeys.error.activity")} retry={vm.refetchActivity} />
        ) : (
          <ApiKeyActivityLog
            activity={vm.activity}
            isLoading={vm.isActivityLoading}
            params={vm.activityParams}
            onPageChange={vm.handleActivityPageChange}
            onFilterChange={vm.handleActivityFilterChange}
            onSortChange={vm.handleActivitySortChange}
            onRefresh={vm.refetchActivity}
          />
        ))}
      <ApiKeyDangerZone
        detail={detail}
        onRevoke={requestRevoke}
        onDeletePermanently={async () => {
          if (await vm.deleteKey()) router.push("/integrations/apikeys");
        }}
        busy={vm.isBusy}
        canRevoke={vm.canRevoke}
        canDeletePermanently={canDelete}
      />
      {vm.canRevoke && active && (
        <RevokeApiKeyDialog
          name={detail.name}
          open={revokeFor === detail}
          disabled={vm.isBusy}
          onCancel={() => setRevokeFor(null)}
          onConfirm={() => {
            if (revokeFor !== detail) return;
            setRevokeFor(null);
            void vm.revokeKey();
          }}
          restoreFocus={() => {
            const button = trigger.current;
            if (button?.isConnected && !button.matches(":disabled")) button.focus();
            else headingRef.current?.focus();
          }}
        />
      )}
      <RotateKeyDialog
        rotatedKey={vm.rotatedKey}
        onClose={vm.clearRotatedKey}
        restoreFocus={() => headingRef.current?.focus()}
      />
    </div>
  );
}
