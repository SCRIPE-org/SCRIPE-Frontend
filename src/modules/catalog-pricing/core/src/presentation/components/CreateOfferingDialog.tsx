"use client";

import { Alert, AlertDescription } from "@core/ui/alert";
import { Button } from "@core/ui/button";
import { Checkbox } from "@core/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@core/ui/dialog";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { useI18n } from "@core/providers/i18n-provider";
import type { PricingUnit } from "../../domain/entities/CatalogPricing";
import type { useCatalogOfferingsViewModel } from "../viewmodels/useCatalogOfferingsViewModel";
import { CatalogScopeSelectors } from "./CatalogScopeSelectors";

const NONE_TAX = "__none__";
const PRICING_UNITS: readonly PricingUnit[] = [
  "PerSession",
  "PerHour",
  "PerParticipant",
  "PerDay",
  "Flat",
];

/** Props for {@link CreateOfferingDialog}. */
export interface CreateOfferingDialogProps {
  model: ReturnType<typeof useCatalogOfferingsViewModel>;
  onSuccessToast: (message: string) => void;
}

/** Modal dialog for creating a standalone or OrganizationCore-scoped commercial Offering. */
export function CreateOfferingDialog({ model, onSuccessToast }: CreateOfferingDialogProps) {
  const { t, direction } = useI18n();

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const res = await model.submitCreateOffering();
    if (res.ok) {
      onSuccessToast(t("catalogPricing.offerings.createdToast"));
    }
  };

  return (
    <Dialog open={model.createDialogOpen} onOpenChange={model.setCreateDialogOpen}>
      <DialogContent className="max-w-2xl" dir={direction}>
        <DialogHeader>
          <DialogTitle>{t("catalogPricing.offerings.createTitle")}</DialogTitle>
          <DialogDescription>{t("catalogPricing.offerings.subtitle")}</DialogDescription>
        </DialogHeader>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          {model.formError && (
            <Alert variant="destructive">
              <AlertDescription>{model.formError}</AlertDescription>
            </Alert>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="offering-name">{t("catalogPricing.offerings.fields.name")}</Label>
              <Input
                id="offering-name"
                maxLength={200}
                required
                value={model.name}
                disabled={model.isCreating}
                onChange={(e) => model.setName(e.target.value)}
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="offering-desc">
                {t("catalogPricing.offerings.fields.description")}
              </Label>
              <Input
                id="offering-desc"
                value={model.description}
                disabled={model.isCreating}
                onChange={(e) => model.setDescription(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="offering-currency">
                {t("catalogPricing.offerings.fields.currency")}
              </Label>
              <Input
                id="offering-currency"
                dir="ltr"
                maxLength={3}
                required
                value={model.currencyCode}
                disabled={model.isCreating}
                onChange={(e) => model.setCurrencyCode(e.target.value.toUpperCase())}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="offering-unit">
                {t("catalogPricing.offerings.fields.pricingUnit")}
              </Label>
              <Select
                value={model.pricingUnit}
                onValueChange={(val) => model.setPricingUnit(val as PricingUnit)}
                disabled={model.isCreating}
              >
                <SelectTrigger id="offering-unit">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PRICING_UNITS.map((unit) => (
                    <SelectItem key={unit} value={unit}>
                      {t(`catalogPricing.offerings.units.${unit}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="offering-price">
                {t("catalogPricing.offerings.fields.initialUnitPrice")}
              </Label>
              <Input
                id="offering-price"
                type="number"
                dir="ltr"
                min={0}
                step="0.01"
                value={model.initialUnitPrice}
                disabled={model.isCreating}
                onChange={(e) => model.setInitialUnitPrice(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="offering-tax">
                {t("catalogPricing.offerings.fields.taxCategory")}
              </Label>
              <Select
                value={model.taxCategoryId || NONE_TAX}
                onValueChange={(val) => model.setTaxCategoryId(val === NONE_TAX ? "" : val)}
                disabled={model.isCreating}
              >
                <SelectTrigger id="offering-tax">
                  <SelectValue placeholder={t("catalogPricing.offerings.fields.noTax")} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE_TAX}>
                    {t("catalogPricing.offerings.fields.noTax")}
                  </SelectItem>
                  {model.taxCategories.map((tax) => (
                    <SelectItem key={tax.id} value={tax.id}>
                      {tax.name} ({(tax.ratePercentage * 100).toFixed(2)}%)
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <CatalogScopeSelectors
            idPrefix="create-offering"
            branches={model.scopeOptions.branches}
            sites={model.scopeOptions.sites}
            departments={model.scopeOptions.departments}
            branchId={model.branchId}
            siteId={model.siteId}
            departmentId={model.departmentId}
            onBranchChange={model.setBranchId}
            onSiteChange={model.setSiteId}
            onDepartmentChange={model.setDepartmentId}
            showBranches={model.scopeOptions.canViewBranches}
            showSites={model.scopeOptions.canViewSites}
            showDepartments={model.scopeOptions.canViewDepartments}
            disabled={model.isCreating}
            labels={{
              branch: t("catalogPricing.offerings.fields.branch"),
              site: t("catalogPricing.offerings.fields.site"),
              department: t("catalogPricing.offerings.fields.department"),
              noneScope: t("catalogPricing.offerings.fields.noneScope"),
            }}
          />

          {model.canManageTax && (
            <div className="space-y-3 rounded-lg border border-nx-line bg-nx-raised p-3">
              <p className="text-xs font-medium text-nx-ink-2">
                {t("catalogPricing.offerings.taxCardSubtitle")}
              </p>
              <div className="grid gap-3 sm:grid-cols-3">
                <Input
                  aria-label={t("catalogPricing.offerings.taxName")}
                  placeholder={t("catalogPricing.offerings.taxName")}
                  value={model.newTaxName}
                  disabled={model.isCreatingTax}
                  onChange={(e) => model.setNewTaxName(e.target.value)}
                />
                <Input
                  dir="ltr"
                  aria-label={t("catalogPricing.offerings.taxCode")}
                  placeholder={t("catalogPricing.offerings.taxCode")}
                  value={model.newTaxCode}
                  disabled={model.isCreatingTax}
                  onChange={(e) => model.setNewTaxCode(e.target.value.toUpperCase())}
                />
                <Input
                  type="number"
                  dir="ltr"
                  min={0}
                  max={100}
                  step="0.01"
                  aria-label={t("catalogPricing.offerings.taxRate")}
                  placeholder={t("catalogPricing.offerings.taxRate")}
                  value={model.newTaxRate}
                  disabled={model.isCreatingTax}
                  onChange={(e) => model.setNewTaxRate(e.target.value)}
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Checkbox
                    id="offering-tax-inclusive"
                    checked={model.newTaxInclusive}
                    disabled={model.isCreatingTax}
                    onCheckedChange={(checked) => model.setNewTaxInclusive(checked === true)}
                  />
                  <Label htmlFor="offering-tax-inclusive" className="cursor-pointer text-xs">
                    {t("catalogPricing.offerings.taxInclusive")}
                  </Label>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={model.isCreatingTax}
                  onClick={() => {
                    void model.submitCreateTax().then((res) => {
                      if (res.ok) onSuccessToast(t("catalogPricing.offerings.taxCreatedToast"));
                    });
                  }}
                >
                  {model.isCreatingTax
                    ? t("catalogPricing.offerings.creatingTaxAction")
                    : t("catalogPricing.offerings.createTaxAction")}
                </Button>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={model.isCreating}
              onClick={() => model.setCreateDialogOpen(false)}
            >
              {t("catalogPricing.common.cancel")}
            </Button>
            <Button type="submit" disabled={model.isCreating}>
              {model.isCreating
                ? t("catalogPricing.offerings.creatingAction")
                : t("catalogPricing.offerings.createAction")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
