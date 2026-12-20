import { useI18n } from "@core/providers/i18n-provider";
import { Button } from "@core/ui/button";
import { DollarSign, Globe } from "lucide-react";
import { SUPPORTED_CURRENCIES } from "@core/constants/currencies";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@core/ui/dialog";
import { GenericSelect } from "@core/crud/components/generic-select";
import type { GenericSelectOption } from "@core/crud/components/generic-select";
import { Label } from "@core/ui/label";
import type { DialogProps } from "./subscriptionTypes";

export function CurrencyDialog({
  vm,
  open: changeCurrencyOpen,
  onOpenChange: setChangeCurrencyOpen,
  selectedCurrency,
  setSelectedCurrency,
}: DialogProps & { selectedCurrency: string; setSelectedCurrency: (value: string) => void }) {
  const { t } = useI18n();
  const { subscription } = vm;
  const currencyOptions: GenericSelectOption[] = SUPPORTED_CURRENCIES.map((c) => ({
    value: c.code,
    label: `${c.flag} ${c.code} — ${c.name}`,
  }));

  return (
    <Dialog open={changeCurrencyOpen} onOpenChange={setChangeCurrencyOpen}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{t("tenant.changeCurrency")}</DialogTitle>
          <DialogDescription>{t("tenant.changeCurrencyDesc")}</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-2">
          {subscription && subscription.currency && (
            <div className="space-y-1 rounded-nx-md bg-nx-raised p-3">
              <p className="text-xs text-nx-ink-2">{t("tenant.currentCurrency")}</p>
              <p className="flex items-center gap-1.5 text-sm font-medium">
                {SUPPORTED_CURRENCIES.find((c) => c.code === subscription.currency)?.flag ? (
                  <span aria-hidden="true">
                    {SUPPORTED_CURRENCIES.find((c) => c.code === subscription.currency)?.flag}
                  </span>
                ) : (
                  <Globe className="h-3.5 w-3.5 text-nx-ink-2" aria-hidden="true" />
                )}
                {subscription.currency}
              </p>
            </div>
          )}
          <div className="space-y-2">
            <Label>{t("tenant.newCurrency")}</Label>
            <GenericSelect
              options={currencyOptions}
              value={selectedCurrency}
              onValueChange={(v: string | string[]) => setSelectedCurrency(v as string)}
              placeholder={t("tenant.selectCurrency")}
            />
          </div>
          <div className="flex items-center gap-2 rounded-nx-md border border-info/30 bg-info/5 p-3 text-sm text-info">
            <DollarSign className="h-4 w-4 shrink-0" />
            <span>{t("tenant.changeCurrencyInfo")}</span>
          </div>
        </div>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => setChangeCurrencyOpen(false)}
            disabled={vm.isChangingCurrency}
          >
            {t("common.cancel")}
          </Button>
          <Button
            onClick={() => {
              if (selectedCurrency && selectedCurrency !== subscription?.currency) {
                vm.changeCurrency(selectedCurrency);
                setChangeCurrencyOpen(false);
              }
            }}
            disabled={!selectedCurrency || selectedCurrency === subscription?.currency}
            loading={vm.isChangingCurrency}
          >
            {!vm.isChangingCurrency && <Globe className="me-2 h-4 w-4" />}
            {vm.isChangingCurrency ? t("common.saving") : t("tenant.changeCurrency")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
