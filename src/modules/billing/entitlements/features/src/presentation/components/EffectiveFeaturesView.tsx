/**
 * EffectiveFeaturesView — Tenant's resolved features (edition + overrides).
 *
 * Groups features by category and displays edition, override, and effective values.
 * Used when the viewer is a tenant admin or during super admin drill-down.
 */
"use client";

import { useMemo } from "react";
import { CellStatusDot } from "@core/crud";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@core/ui/card";
import { EmptyState } from "@core/ui/empty-state";
import { ErrorMessage } from "@core/ui/error-message";
import { PageHeader } from "@core/ui/page-header";
import { Skeleton } from "@core/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@core/ui/table";
import { Inbox, Layers3 } from "lucide-react";
import type { TenantEffectiveFeature } from "../../domain/entities/TenantEffectiveFeature";
import { FeatureValueBadge } from "./FeatureValueBadge";

interface EffectiveFeaturesViewProps {
  features: TenantEffectiveFeature[];
  isLoading: boolean;
  error: Error | null;
  t: (key: string) => string;
  language: string;
}

/**
 * Presentation UI component rendering the effective features view.
 */
export function EffectiveFeaturesView({
  features,
  isLoading,
  error,
  t,
  language,
}: EffectiveFeaturesViewProps) {
  const grouped = useMemo(() => {
    const groups: Record<string, TenantEffectiveFeature[]> = {};
    for (const f of features) {
      const cat = f.category || "General";
      if (!groups[cat]) groups[cat] = [];
      groups[cat].push(f);
    }
    return groups;
  }, [features]);

  if (isLoading) {
    return (
      <div
        role="status"
        aria-busy="true"
        aria-label={t("common.loading")}
        className="space-y-4 p-6"
      >
        <Skeleton shape="title" />
        <Skeleton shape="block" className="h-64 w-full" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6">
        <ErrorMessage message={`${t("common.error")}: ${error.message}`} />
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6">
      <PageHeader
        icon={Layers3}
        title={t("entitlements.features.effectiveTitle")}
        description={t("entitlements.features.effectiveDescription")}
      />

      {Object.entries(grouped).map(([category, categoryFeatures]) => (
        <Card key={category} className="border-nx-line">
          <CardHeader className="border-b border-nx-line pb-3">
            <CardTitle className="text-lg text-nx-ink">{category}</CardTitle>
            <CardDescription className="tabular-nums">
              {categoryFeatures.length} {t("entitlements.features.featureCount")}
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader sticky>
                <TableRow className="border-nx-line">
                  <TableHead>{t("entitlements.features.displayName")}</TableHead>
                  <TableHead>{t("entitlements.features.featureName")}</TableHead>
                  <TableHead className="text-center">
                    {t("entitlements.features.editionValue")}
                  </TableHead>
                  <TableHead className="text-center">
                    {t("entitlements.features.overrideValue")}
                  </TableHead>
                  <TableHead className="text-center">
                    {t("entitlements.features.effectiveValue")}
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {categoryFeatures.map((feature) => (
                  <TableRow key={feature.featureId} className="border-nx-line">
                    <TableCell className="font-medium text-nx-ink">
                      {feature.getDisplayName(language)}
                    </TableCell>
                    <TableCell>
                      <span className="text-xs text-nx-ink-2 tabular-nums">{feature.name}</span>
                    </TableCell>
                    <TableCell className="text-center tabular-nums">
                      <FeatureValueBadge
                        value={feature.editionValue}
                        valueType={feature.valueType}
                      />
                    </TableCell>
                    <TableCell className="text-center tabular-nums">
                      {feature.hasOverride ? (
                        <CellStatusDot
                          tone="warning"
                          label={feature.overrideValue ?? ""}
                          className="tabular-nums"
                        />
                      ) : (
                        <span className="text-nx-ink-3 tabular-nums">—</span>
                      )}
                    </TableCell>
                    <TableCell className="text-center tabular-nums">
                      <FeatureValueBadge
                        value={feature.effectiveValue}
                        valueType={feature.valueType}
                        isEffective
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      ))}

      {features.length === 0 && (
        <EmptyState icon={Inbox} title={t("entitlements.features.noFeatures")} size="lg" />
      )}
    </div>
  );
}
