"use client";

import { Alert, AlertDescription } from "@core/ui/alert";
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
import { Textarea } from "@core/ui/textarea";
import { useI18n } from "@core/providers/i18n-provider";
import type { useCatalogPriceQuotesViewModel } from "../viewmodels/useCatalogPriceQuotesViewModel";

/** Props for {@link OverrideQuoteDialog}. */
export interface OverrideQuoteDialogProps {
  model: ReturnType<typeof useCatalogPriceQuotesViewModel>;
  onSuccessToast: (message: string) => void;
}

/** Auditable manual override modal for an active Price Quote. */
export function OverrideQuoteDialog({ model, onSuccessToast }: OverrideQuoteDialogProps) {
  const { t, direction } = useI18n();

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const res = await model.submitOverrideQuote();
    if (res.ok) {
      onSuccessToast(t("catalogPricing.quotes.overriddenToast"));
    }
  };

  return (
    <Dialog
      open={Boolean(model.overrideTargetQuote)}
      onOpenChange={(open) => {
        if (!open) {
          model.setOverrideTargetQuote(null);
          model.setOverrideError(null);
        }
      }}
    >
      <DialogContent className="max-w-md" dir={direction}>
        <DialogHeader>
          <DialogTitle>{t("catalogPricing.quotes.overrideTitle")}</DialogTitle>
          <DialogDescription>{model.overrideTargetQuote?.quoteNumber}</DialogDescription>
        </DialogHeader>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          {model.overrideError && (
            <Alert variant="destructive">
              <AlertDescription>{model.overrideError}</AlertDescription>
            </Alert>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="quote-override-amount">
              {t("catalogPricing.quotes.fields.adjustmentAmount")}
            </Label>
            <Input
              id="quote-override-amount"
              type="number"
              dir="ltr"
              step="0.01"
              required
              value={model.adjustmentAmount}
              disabled={model.isOverriding}
              onChange={(e) => model.setAdjustmentAmount(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="quote-override-reason">
              {t("catalogPricing.quotes.fields.overrideReason")}
            </Label>
            <Textarea
              id="quote-override-reason"
              required
              rows={3}
              value={model.overrideReason}
              disabled={model.isOverriding}
              onChange={(e) => model.setOverrideReason(e.target.value)}
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={model.isOverriding}
              onClick={() => model.setOverrideTargetQuote(null)}
            >
              {t("catalogPricing.common.cancel")}
            </Button>
            <Button type="submit" disabled={model.isOverriding}>
              {model.isOverriding
                ? t("catalogPricing.quotes.overridingAction")
                : t("catalogPricing.quotes.overrideAction")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
