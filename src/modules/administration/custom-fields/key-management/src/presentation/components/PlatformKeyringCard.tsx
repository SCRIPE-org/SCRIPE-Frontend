"use client";

import { useI18n } from "@core/providers/i18n-provider";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@core/ui/card";
import { Badge } from "@core/ui/badge";
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from "@core/ui/table";
import { CellStatusDot } from "@core/crud";
import { ShieldCheck, KeyRound, Cpu, Layers, Server, CheckCircle2 } from "lucide-react";
import type { TenantKeyStatus } from "../../domain/entities/TenantKeyStatus";
import type { MigrationSession } from "../../domain/entities/MigrationSession";
import { ClusterRewrapCard } from "./ClusterRewrapCard";

interface PlatformKeyringCardProps {
  status: TenantKeyStatus | null;
  activeSession?: MigrationSession | null;
  onStartClusterRewrap?: () => void;
  isStartingRewrap?: boolean;
  onCancelRewrap?: (sessionId: string) => void;
  isCancellingRewrap?: boolean;
}

/**
 * Documentation for PlatformKeyringCard
 */
export function PlatformKeyringCard({
  status,
  activeSession,
  onStartClusterRewrap,
  isStartingRewrap,
  onCancelRewrap,
  isCancellingRewrap,
}: PlatformKeyringCardProps) {
  const { t } = useI18n();

  const activeKeyId =
    status?.activeVersion && status.activeVersion > 0
      ? status.activeVersion
      : status?.currentPlatformKeyId && status.currentPlatformKeyId > 0
        ? status.currentPlatformKeyId
        : 1;
  const cipherSuite = status?.algorithm ?? "AES-256-GCM + HKDF-SHA256";
  const providerType = status?.providerType ?? "Environment Keyring (Local)";
  const minVersion = status?.minDecryptionVersion ?? 1;

  const catalogItems =
    status?.distribution && status.distribution.length > 0
      ? status.distribution
      : [{ platformKeyId: activeKeyId, tenantKeyVersion: 1, recordCount: 0, percentage: 100 }];

  return (
    <div className="space-y-6">
      <Card className="border border-nx-line">
        <CardHeader className="flex flex-row items-center justify-between pb-4">
          <div className="flex items-center gap-3">
            <div className="rounded-nx-lg border border-nx-line bg-nx-accent-wash p-2.5 text-nx-accent">
              <ShieldCheck className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <CardTitle className="text-lg text-nx-ink">
                  {t("customFieldsSecurity.platformKeyringTitle")}
                </CardTitle>
                <Badge variant="success" className="gap-1 text-xs">
                  <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                  {t("customFieldsSecurity.operational")}
                </Badge>
              </div>
              <CardDescription className="text-xs text-nx-ink-3">
                {t("customFieldsSecurity.platformKeyringDesc")}
              </CardDescription>
            </div>
          </div>
          <Badge variant="outline" className="hidden border-nx-line text-xs text-nx-ink-2 sm:flex">
            {providerType}
          </Badge>
        </CardHeader>

        <CardContent className="grid grid-cols-2 gap-4 border-t border-nx-line pt-3 text-sm sm:grid-cols-4">
          <div className="rounded-nx-md border border-nx-line bg-nx-raised p-3">
            <div className="mb-1 flex items-center gap-2 text-xs text-nx-ink-3">
              <ShieldCheck className="h-3.5 w-3.5 text-nx-accent" aria-hidden="true" />
              <span>{t("customFieldsSecurity.masterKeyStatus")}</span>
            </div>
            <span className="font-semibold text-success">
              {t("customFieldsSecurity.activeStatus")}
            </span>
          </div>

          <div className="rounded-nx-md border border-nx-line bg-nx-raised p-3">
            <div className="mb-1 flex items-center gap-2 text-xs text-nx-ink-3">
              <KeyRound className="h-3.5 w-3.5 text-nx-accent" aria-hidden="true" />
              <span>{t("customFieldsSecurity.activeKeyId")}</span>
            </div>
            <span className="text-base font-semibold text-nx-ink tabular-nums" dir="ltr">
              #{activeKeyId}
            </span>
          </div>

          <div className="rounded-nx-md border border-nx-line bg-nx-raised p-3">
            <div className="mb-1 flex items-center gap-2 text-xs text-nx-ink-3">
              <Cpu className="h-3.5 w-3.5 text-nx-accent" aria-hidden="true" />
              <span>{t("customFieldsSecurity.cipherSuite")}</span>
            </div>
            <code className="font-mono text-xs font-semibold text-nx-ink" dir="ltr">
              {cipherSuite}
            </code>
          </div>

          <div className="rounded-nx-md border border-nx-line bg-nx-raised p-3">
            <div className="mb-1 flex items-center gap-2 text-xs text-nx-ink-3">
              <Layers className="h-3.5 w-3.5 text-nx-accent" aria-hidden="true" />
              <span>{t("customFieldsSecurity.isolationModel")}</span>
            </div>
            <span className="text-xs font-semibold text-nx-ink">
              {t("customFieldsSecurity.dualEnvelope")}
            </span>
          </div>
        </CardContent>
      </Card>

      <Card className="border-nx-line">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2 text-base text-nx-ink">
                <Server className="h-4 w-4 text-nx-accent" aria-hidden="true" />
                {t("customFieldsSecurity.keyCatalogTitle")}
              </CardTitle>
              <CardDescription className="mt-1 text-xs text-nx-ink-3">
                {t("customFieldsSecurity.keyCatalogDesc")}
              </CardDescription>
            </div>
            <Badge variant="secondary" className="text-xs tabular-nums">
              {catalogItems.length} {catalogItems.length === 1 ? "Slot" : "Slots"}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="overflow-hidden rounded-nx-md border border-nx-line bg-nx-surface">
            <Table>
              <TableHeader sticky>
                <TableRow className="border-b border-nx-line bg-nx-raised hover:bg-nx-raised">
                  <TableHead className="text-xs">{t("customFieldsSecurity.colKeyId")}</TableHead>
                  <TableHead className="text-xs">{t("customFieldsSecurity.colCipher")}</TableHead>
                  <TableHead className="text-xs">
                    {t("customFieldsSecurity.colMinVersion")}
                  </TableHead>
                  <TableHead className="text-xs">{t("customFieldsSecurity.colSource")}</TableHead>
                  <TableHead className="text-end text-xs">
                    {t("customFieldsSecurity.colStatus")}
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {catalogItems.map((item) => {
                  const isActive = item.platformKeyId === activeKeyId;
                  return (
                    <TableRow
                      key={item.platformKeyId}
                      className="transition-colors hover:bg-nx-hover"
                    >
                      <TableCell className="text-xs font-semibold text-nx-ink tabular-nums">
                        <span className="inline-flex items-center gap-1.5" dir="ltr">
                          <KeyRound className="h-3.5 w-3.5 text-nx-accent" aria-hidden="true" />#
                          {item.platformKeyId}
                        </span>
                      </TableCell>
                      <TableCell className="text-xs text-nx-ink-2">
                        <code className="font-mono text-xs" dir="ltr">
                          AES-256-GCM
                        </code>
                      </TableCell>
                      <TableCell className="text-xs text-nx-ink-2 tabular-nums" dir="ltr">
                        v{minVersion}
                      </TableCell>
                      <TableCell className="text-xs text-nx-ink-2">{providerType}</TableCell>
                      <TableCell className="text-end">
                        <div className="flex justify-end">
                          <CellStatusDot
                            tone={isActive ? "success" : "neutral"}
                            label={
                              isActive
                                ? t("customFieldsSecurity.activeStatus")
                                : t("customFieldsSecurity.standbyStatus")
                            }
                          />
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {onStartClusterRewrap && (
        <ClusterRewrapCard
          activeSession={activeSession ?? null}
          onStartClusterRewrap={onStartClusterRewrap}
          isStartingRewrap={Boolean(isStartingRewrap)}
          onCancelRewrap={onCancelRewrap ?? (() => {})}
          isCancellingRewrap={Boolean(isCancellingRewrap)}
        />
      )}

      <div className="space-y-1.5 rounded-xl border border-info/20 bg-info/5 p-4 text-xs text-info">
        <div className="flex items-center gap-2 font-medium">
          <Layers className="h-4 w-4 text-info" />
          <span>{t("customFieldsSecurity.architectureNoteTitle")}</span>
        </div>
        <p className="leading-relaxed text-nx-ink-2">
          {t("customFieldsSecurity.architectureNoteBody")}
        </p>
      </div>
    </div>
  );
}
