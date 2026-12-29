"use client";

import { useState, useRef } from "react";
import { useIsFieldRestricted } from "@core/hooks/use-restricted-fields";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
} from "@core/ui/alert-dialog";
import { useI18n } from "@core/providers/i18n-provider";
import { useParams, useRouter } from "@core/routing/navigation";
import { useApiKeyDetailViewModel } from "../viewmodels/useApiKeyDetailViewModel";
import { ApiKeyHeroBand } from "../components/ApiKeyHeroBand";
import { ApiKeyStatsCards } from "../components/ApiKeyStatsCards";
import { ApiKeyChartSection } from "../components/ApiKeyChartSection";
import { ApiKeySettingsPanel } from "../components/ApiKeySettingsPanel";
import { ApiKeyScopesPanel } from "../components/ApiKeyScopesPanel";
import { ApiKeyActivityLog } from "../components/ApiKeyActivityLog";
import { ApiKeyDangerZone } from "../components/ApiKeyDangerZone";
import { RotateKeyDialog } from "../components/RotateKeyDialog";
import { ApiKeyQuickStart } from "../components/ApiKeyQuickStart";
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
  const params = useParams();
  const id = Array.isArray(params?.id) ? params.id[0] : (params?.id ?? "");
  const vm = useApiKeyDetailViewModel(id);
  const router = useRouter();
  const { t } = useI18n();
  if (!vm.isScopeReady || vm.isDetailLoading) {
    return (
      <div aria-busy="true" className="flex-1 space-y-5">
        <Skeleton className="h-10 w-1/3" />
        <Skeleton className="h-24" />
        <div className="grid gap-5 xl:grid-cols-2">
          <Skeleton className="h-64" />
          <Skeleton className="h-64" />
        </div>
      </div>
    );
  }
  if (vm.detailError || !vm.detail) {
    const status = vm.detailError && "status" in vm.detailError ? vm.detailError.status : undefined;
    const missing = !id || status === 404;
    const denied = status === 401 || status === 403;
    return (
      <div className="mx-auto flex max-w-lg flex-1 flex-col items-center justify-center gap-4 py-8 text-center">
        <h1 className="font-semibold text-nx-ink" role="alert">
          {denied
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
          {!missing && !denied && (
            <Button onClick={() => vm.retryDetail()}>{t("apikeys.error.retry")}</Button>
          )}
        </div>
      </div>
    );
  }
  // Drafts and destructive confirmations belong to one record and authorization context.
  return <KeyDetail key={vm.recordKey} vm={vm} detail={vm.detail} />;
}

function KeyDetail({
  vm,
  detail,
}: {
  vm: DetailModel;
  detail: NonNullable<DetailModel["detail"]>;
}) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const router = useRouter();
  const { t } = useI18n();
  const restricted = useIsFieldRestricted("integrations");
  const [revokeOpen, setRevokeOpen] = useState(false);
  const trigger = useRef<HTMLElement | null>(null);
  const { canUpdate, canDelete } = vm;
  const active = detail.status === "active";
  const recovery = vm.writeNotice
    ? t(vm.writeNotice.rejected ? "apikeys.error.checkAccess" : "apikeys.error.checkResult")
    : undefined;
  function requestRevoke() {
    if (!canDelete || !active || vm.isBusy) return;
    trigger.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setRevokeOpen(true);
  }

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-5 bg-nx-ground pb-12">
      <ApiKeyHeroBand
        detail={detail}
        isRotating={vm.isRotating}
        isRevoking={vm.isRevoking}
        busy={vm.isBusy}
        onRotate={vm.rotate}
        onRevoke={requestRevoke}
        canRotate={canUpdate}
        rotationUnconfirmed={vm.rotationUnconfirmed}
        headingRef={headingRef}
        canRevoke={canDelete}
      />
      {(vm.writeNotice?.kind === "revoke" || vm.writeNotice?.kind === "delete") && (
        <Alert variant="warning">
          <AlertDescription>{recovery}</AlertDescription>
        </Alert>
      )}
      {canUpdate && active && vm.rotationUnconfirmed && (
        <Alert variant="warning">
          <AlertTitle>{t("apikeys.rotate.uncertainTitle")}</AlertTitle>
          <AlertDescription>{t("apikeys.rotate.unconfirmed")}</AlertDescription>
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

      <div className="grid min-w-0 gap-5 xl:grid-cols-2 [&>:only-child]:col-span-full">
        <ApiKeySettingsPanel
          detail={detail}
          isUpdating={vm.isBusy}
          isSaving={vm.savingEditor === "settings"}
          recovery={vm.writeNotice?.kind === "settings" ? recovery : undefined}
          onUpdate={vm.update}
          canUpdate={canUpdate}
        />
        <ApiKeyScopesPanel
          detail={detail}
          isUpdating={vm.isBusy}
          isSaving={vm.savingEditor === "scopes"}
          recovery={vm.writeNotice?.kind === "scopes" ? recovery : undefined}
          catalogFailed={vm.permissionsFailed}
          onRetryCatalog={() => vm.retryPermissions()}
          onUpdateScopes={(scopes) => vm.update({ scopes })}
          canUpdate={canUpdate}
          permissions={vm.permissions}
          isLoading={vm.isPermissionsLoading}
        />
      </div>
      <div className="grid min-w-0 gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] [&>:only-child]:col-span-full">
        {vm.statsFailed ? (
          <RetryNotice message={t("apikeys.error.stats")} retry={() => vm.retryStats()} />
        ) : (
          vm.stats && <ApiKeyStatsCards stats={vm.stats} isLoading={vm.isStatsLoading} />
        )}
        {vm.chartFailed ? (
          <RetryNotice message={t("apikeys.error.chart")} retry={() => vm.retryChart()} />
        ) : vm.stats?.totalHits === 0 && active ? (
          <ApiKeyQuickStart />
        ) : (
          <ApiKeyChartSection
            data={vm.chartData}
            isLoading={vm.isChartLoading}
            onRangeChange={vm.handleChartRangeChange}
          />
        )}
      </div>
      {vm.activityFailed ? (
        <RetryNotice message={t("apikeys.error.activity")} retry={vm.refetchActivity} />
      ) : (
        <ApiKeyActivityLog
          activity={vm.activity}
          isLoading={vm.isActivityLoading}
          page={vm.activityParams.page}
          pageSize={vm.activityParams.pageSize ?? 50}
          sortBy={vm.activityParams.sortBy}
          sortDesc={vm.activityParams.sortDesc ?? true}
          onPageChange={vm.handleActivityPageChange}
          onFilterChange={vm.handleActivityFilterChange}
          onSortChange={vm.handleActivitySortChange}
          onRefresh={vm.refetchActivity}
        />
      )}
      <ApiKeyDangerZone
        detail={detail}
        onRevoke={requestRevoke}
        onDeletePermanently={async () => {
          if (await vm.deleteKey()) router.push("/integrations/apikeys");
        }}
        busy={vm.isBusy}
        canRevoke={canDelete}
        canDeletePermanently={canDelete}
      />
      {canDelete && active && (
        <AlertDialog open={revokeOpen} onOpenChange={setRevokeOpen}>
          <AlertDialogContent
            onCloseAutoFocus={(event) => {
              event.preventDefault();
              const button = trigger.current;
              if (button?.isConnected && !button.matches(":disabled")) button.focus();
              else headingRef.current?.focus();
            }}
          >
            <AlertDialogHeader>
              <AlertDialogTitle>{t("apikeys.revokeConfirmTitle")}</AlertDialogTitle>
              <AlertDialogDescription>
                {!restricted("name") && (
                  <bdi className="mb-2 block font-semibold text-nx-ink [overflow-wrap:anywhere]">
                    {detail.name}
                  </bdi>
                )}
                {t("apikeys.revokeConfirmDesc")}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
              <AlertDialogAction
                disabled={vm.isBusy}
                onClick={() => vm.revokeKey()}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                {t("apikeys.revoke")}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
      <RotateKeyDialog rotatedKey={vm.rotatedKey} onClose={vm.clearRotatedKey} />
    </div>
  );
}
