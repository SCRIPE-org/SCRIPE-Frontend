"use client";

import type { Language } from "@core/providers/i18n-provider";
import { Button } from "@core/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@core/ui/card";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { Switch } from "@core/ui/switch";
import { Textarea } from "@core/ui/textarea";
import { pickFixtureText } from "../fixtures/deterministic-fixtures";
import {
  BakeoffSkeleton,
  BakeoffStateFrame,
  LoadingRegion,
  getPreviewPortalThemeClassName,
} from "./BakeoffSkeletonAdapters";
import type { BakeoffContenderId, BakeoffLifecycleState } from "../types/bakeoff-types";

/** Props for Surface 5 (Custom-Field Dynamic Form). */
export interface SurfaceCustomFieldFormProps {
  contender: BakeoffContenderId;
  state: BakeoffLifecycleState;
  direction: "ltr" | "rtl";
  language: Language;
  reducedMotion: boolean;
  themeOverride?: "light" | "dark" | null;
  onRetry: () => void;
  tb: (key: string) => string;
}

/**
 * Surface 5: Custom-Field Form preserving section headings, field labels,
 * `colSpan: 1 | 2` grid geometry, and exact `40px`/`80px` control heights during hydration.
 */
export function SurfaceCustomFieldForm({
  contender,
  state,
  direction,
  language,
  reducedMotion,
  themeOverride = null,
  onRetry,
  tb,
}: SurfaceCustomFieldFormProps) {
  const isLoading = state === "initial_loading";

  return (
    <Card className="border-nx-line bg-nx-surface" data-testid="surface-custom-field-form">
      <CardHeader className="pb-3">
        <CardTitle className="text-base">
          {tb("skeletonBakeoff.surfaces.customFieldForm.title")}
        </CardTitle>
        <p className="text-xs text-nx-ink-3">
          {tb("skeletonBakeoff.surfaces.customFieldForm.subtitle")}
        </p>
      </CardHeader>

      <CardContent>
        <BakeoffStateFrame
          state={state}
          emptyTitle={tb("skeletonBakeoff.surfaces.customFieldForm.emptyTitle")}
          errorTitle={tb("skeletonBakeoff.surfaces.customFieldForm.errorTitle")}
          retryLabel={tb("skeletonBakeoff.surfaces.customFieldForm.retry")}
          refreshingLabel={tb("skeletonBakeoff.surfaces.flsTable.refreshingPill")}
          onRetry={onRetry}
        >
          <LoadingRegion
            loading={isLoading}
            label={tb("skeletonBakeoff.surfaces.customFieldForm.loadingLabel")}
            testId="custom-field-form-region"
            className="space-y-6"
          >
            <section className="space-y-3 rounded-nx-lg border border-nx-line bg-nx-raised p-4">
              <h3 className="text-sm font-semibold text-nx-ink">
                {tb("skeletonBakeoff.surfaces.customFieldForm.sectionCore")}
              </h3>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="poc-club-name">
                    {pickFixtureText("Club Name", "اسم النادي", language)}
                  </Label>
                  {isLoading ? (
                    <BakeoffSkeleton
                      contender={contender}
                      shape="control"
                      direction={direction}
                      reducedMotion={reducedMotion}
                      className="w-full"
                    />
                  ) : (
                    <Input
                      id="poc-club-name"
                      defaultValue={pickFixtureText(
                        "Riyadh Falcons Academy",
                        "أكاديمية صقور الرياض",
                        language,
                      )}
                      readOnly
                    />
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="poc-package-tier">
                    {pickFixtureText("Package Tier", "فئة الباقة", language)}
                  </Label>
                  {isLoading ? (
                    <BakeoffSkeleton
                      contender={contender}
                      shape="control"
                      direction={direction}
                      reducedMotion={reducedMotion}
                      className="w-full"
                    />
                  ) : (
                    <Select dir={direction} defaultValue="enterprise">
                      <SelectTrigger id="poc-package-tier">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className={getPreviewPortalThemeClassName(themeOverride)}>
                        <SelectItem value="enterprise">
                          {pickFixtureText("Sports Enterprise", "باقة المؤسسات", language)}
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="poc-contract-val">
                    {pickFixtureText("Annual Value (SAR)", "القيمة السنوية (SAR)", language)}
                  </Label>
                  {isLoading ? (
                    <BakeoffSkeleton
                      contender={contender}
                      shape="control"
                      direction={direction}
                      reducedMotion={reducedMotion}
                      className="w-full"
                    />
                  ) : (
                    <Input id="poc-contract-val" type="number" defaultValue="185000" readOnly />
                  )}
                </div>

                <div className="flex h-10 items-center justify-between self-end rounded-nx-control border border-nx-line bg-nx-surface px-3">
                  <Label htmlFor="poc-auto-renew">
                    {pickFixtureText("Auto-Renew Enabled", "تفعيل التجديد التلقائي", language)}
                  </Label>
                  {isLoading ? (
                    <BakeoffSkeleton
                      contender={contender}
                      shape="chip"
                      direction={direction}
                      reducedMotion={reducedMotion}
                      className="h-6 w-11"
                    />
                  ) : (
                    <Switch id="poc-auto-renew" defaultChecked />
                  )}
                </div>
              </div>
            </section>

            <section className="space-y-3 rounded-nx-lg border border-nx-line bg-nx-raised p-4">
              <h3 className="text-sm font-semibold text-nx-ink">
                {tb("skeletonBakeoff.surfaces.customFieldForm.sectionCustom")}
              </h3>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="poc-fed-id">
                    {pickFixtureText("Federation License ID", "رقم ترخيص الاتحاد", language)}
                  </Label>
                  {isLoading ? (
                    <BakeoffSkeleton
                      contender={contender}
                      shape="control"
                      direction={direction}
                      reducedMotion={reducedMotion}
                      className="w-full"
                    />
                  ) : (
                    <Input id="poc-fed-id" defaultValue="SA-FED-2026-884" readOnly />
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="poc-sport">
                    {pickFixtureText("Primary Sport", "الرياضة الأساسية", language)}
                  </Label>
                  {isLoading ? (
                    <BakeoffSkeleton
                      contender={contender}
                      shape="control"
                      direction={direction}
                      reducedMotion={reducedMotion}
                      className="w-full"
                    />
                  ) : (
                    <Input
                      id="poc-sport"
                      defaultValue={pickFixtureText(
                        "Padel & Football",
                        "البادل وكرة القدم",
                        language,
                      )}
                      readOnly
                    />
                  )}
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="poc-notes">
                    {pickFixtureText("Operational Notes", "ملاحظات تشغيلية", language)}
                  </Label>
                  {isLoading ? (
                    <BakeoffSkeleton
                      contender={contender}
                      shape="block"
                      direction={direction}
                      reducedMotion={reducedMotion}
                      className="h-20 w-full rounded-nx-control"
                    />
                  ) : (
                    <Textarea
                      id="poc-notes"
                      defaultValue={pickFixtureText(
                        "Includes floodlit championship turf priority access.",
                        "يشمل أولوية الوصول لملعب البطولات المضاء.",
                        language,
                      )}
                      readOnly
                    />
                  )}
                </div>
              </div>
            </section>

            <div className="flex items-center justify-end gap-2">
              <Button type="button" variant="outline" disabled={isLoading}>
                {tb("skeletonBakeoff.surfaces.customFieldForm.cancelBtn")}
              </Button>
              <Button type="button" variant="default" disabled={isLoading}>
                {tb("skeletonBakeoff.surfaces.customFieldForm.submitBtn")}
              </Button>
            </div>
          </LoadingRegion>
        </BakeoffStateFrame>
      </CardContent>
    </Card>
  );
}
