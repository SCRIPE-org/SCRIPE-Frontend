"use client";

import { Search, X } from "lucide-react";
import { Alert, AlertDescription } from "@core/ui/alert";
import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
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
import type { useCatalogPriceQuotesViewModel } from "../viewmodels/useCatalogPriceQuotesViewModel";
import { CatalogScopeSelectors } from "./CatalogScopeSelectors";

/** Props for {@link CalculateQuoteDialog}. */
export interface CalculateQuoteDialogProps {
  model: ReturnType<typeof useCatalogPriceQuotesViewModel>;
  onSuccessToast: (message: string) => void;
}

/**
 * Modal dialog for calculating server-authoritative Price Quotes for published Offerings
 * across Branch, Site, and Department scopes without requiring Venue resources.
 */
export function CalculateQuoteDialog({ model, onSuccessToast }: CalculateQuoteDialogProps) {
  const { t, direction } = useI18n();

  const selectableOfferings = model.venueEnabled
    ? model.publishedOfferings
    : model.publishedOfferings.filter((item) => !item.schedulableResourceId);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const res = await model.submitCalculateQuote();
    if (res.ok) {
      onSuccessToast(t("catalogPricing.quotes.calculatedToast"));
    }
  };

  return (
    <Dialog open={model.calculateDialogOpen} onOpenChange={model.setCalculateDialogOpen}>
      <DialogContent className="max-w-2xl" dir={direction}>
        <DialogHeader>
          <DialogTitle>{t("catalogPricing.quotes.calculateTitle")}</DialogTitle>
          <DialogDescription>{t("catalogPricing.quotes.subtitle")}</DialogDescription>
        </DialogHeader>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          {model.formError && (
            <Alert variant="destructive">
              <AlertDescription>{model.formError}</AlertDescription>
            </Alert>
          )}

          {!model.venueEnabled && model.selectedOffering?.schedulableResourceId && (
            <Alert variant="warning">
              <AlertDescription>
                {t("catalogPricing.quotes.fields.rentalRequiresVenueWarning")}
              </AlertDescription>
            </Alert>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="quote-offering">{t("catalogPricing.quotes.fields.offering")}</Label>
            <Select
              value={model.selectedOfferingId}
              onValueChange={model.setSelectedOfferingId}
              disabled={model.isCalculating}
            >
              <SelectTrigger id="quote-offering">
                <SelectValue placeholder={t("catalogPricing.quotes.fields.selectOffering")} />
              </SelectTrigger>
              <SelectContent>
                {selectableOfferings.map((offering) => (
                  <SelectItem key={offering.id} value={offering.id}>
                    {offering.name} ({offering.defaultCurrencyCode})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {model.canSearchContacts ? (
            <div className="space-y-2">
              <Label htmlFor="quote-contact-search">
                {t("catalogPricing.quotes.fields.contactSearch")}
              </Label>
              {model.selectedContact ? (
                <div className="flex items-center justify-between gap-2 rounded-lg border border-nx-line bg-nx-raised p-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-nx-ink">
                      {model.selectedContact.displayName}
                    </p>
                    {model.selectedContact.email && (
                      <p className="truncate text-xs text-nx-ink-2" dir="ltr">
                        {model.selectedContact.email}
                      </p>
                    )}
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => model.setSelectedContact(null)}
                  >
                    <X className="size-4" />
                    <span>{t("catalogPricing.quotes.fields.clearContact")}</span>
                  </Button>
                </div>
              ) : (
                <>
                  <div className="relative">
                    <Search
                      aria-hidden="true"
                      className="pointer-events-none absolute start-3 top-2.5 size-4 text-nx-ink-3"
                    />
                    <Input
                      id="quote-contact-search"
                      className="ps-9"
                      placeholder={t("catalogPricing.quotes.fields.contactPlaceholder")}
                      value={model.contactSearchQuery}
                      disabled={model.isCalculating}
                      onChange={(e) => model.setContactSearchQuery(e.target.value)}
                    />
                  </div>
                  {model.contacts.length > 0 ? (
                    <div className="max-h-36 overflow-y-auto rounded-lg border border-nx-line divide-y divide-nx-line">
                      {model.contacts.map((contact) => (
                        <Button
                          key={contact.id}
                          type="button"
                          variant="ghost"
                          onClick={() => model.setSelectedContact(contact)}
                          className="h-auto w-full justify-between rounded-none px-3 py-2 text-start font-normal"
                        >
                          <span className="truncate font-medium text-nx-ink">
                            {contact.displayName}
                          </span>
                          {contact.contactKind && (
                            <Badge variant="outline" className="ms-2 shrink-0 text-xs">
                              {contact.contactKind}
                            </Badge>
                          )}
                        </Button>
                      ))}
                    </div>
                  ) : (
                    !model.contactsLoading && (
                      <p className="text-xs text-nx-ink-2">
                        {t("catalogPricing.quotes.fields.noContactsFound")}
                      </p>
                    )
                  )}
                </>
              )}
            </div>
          ) : (
            <div className="space-y-1.5">
              <Label htmlFor="quote-contact-manual">
                {t("catalogPricing.quotes.fields.contactManualId")}
              </Label>
              <Input
                id="quote-contact-manual"
                dir="ltr"
                value={model.manualContactId}
                disabled={model.isCalculating}
                onChange={(e) => model.setManualContactId(e.target.value)}
              />
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="quote-quantity">{t("catalogPricing.quotes.fields.quantity")}</Label>
              <Input
                id="quote-quantity"
                type="number"
                dir="ltr"
                min={1}
                step={1}
                required
                value={model.quantity}
                disabled={model.isCalculating}
                onChange={(e) => model.setQuantity(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="quote-currency">{t("catalogPricing.quotes.fields.currency")}</Label>
              <Input
                id="quote-currency"
                dir="ltr"
                maxLength={3}
                required
                value={model.currencyCode}
                disabled={model.isCalculating}
                onChange={(e) => model.setCurrencyCode(e.target.value.toUpperCase())}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="quote-start">{t("catalogPricing.quotes.fields.startUtc")}</Label>
              <Input
                id="quote-start"
                type="datetime-local"
                dir="ltr"
                required
                value={model.requestedStartUtc}
                disabled={model.isCalculating}
                onChange={(e) => model.setRequestedStartUtc(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="quote-end">{t("catalogPricing.quotes.fields.endUtc")}</Label>
              <Input
                id="quote-end"
                type="datetime-local"
                dir="ltr"
                required
                value={model.requestedEndUtc}
                disabled={model.isCalculating}
                onChange={(e) => model.setRequestedEndUtc(e.target.value)}
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="quote-expires">
                {t("catalogPricing.quotes.fields.expiresAtUtc")}
              </Label>
              <Input
                id="quote-expires"
                type="datetime-local"
                dir="ltr"
                required
                value={model.expiresAtUtc}
                disabled={model.isCalculating}
                onChange={(e) => model.setExpiresAtUtc(e.target.value)}
              />
            </div>
          </div>

          <CatalogScopeSelectors
            idPrefix="calc-quote"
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
            disabled={model.isCalculating}
            labels={{
              branch: t("catalogPricing.quotes.fields.branch"),
              site: t("catalogPricing.quotes.fields.site"),
              department: t("catalogPricing.quotes.fields.department"),
              noneScope: t("catalogPricing.quotes.fields.noneScope"),
            }}
          />

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={model.isCalculating}
              onClick={() => model.setCalculateDialogOpen(false)}
            >
              {t("catalogPricing.common.cancel")}
            </Button>
            <Button type="submit" disabled={model.isCalculating}>
              {model.isCalculating
                ? t("catalogPricing.quotes.calculatingAction")
                : t("catalogPricing.quotes.calculateAction")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
