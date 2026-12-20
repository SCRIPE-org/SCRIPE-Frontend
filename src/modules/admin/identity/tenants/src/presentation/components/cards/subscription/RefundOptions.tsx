import { useI18n } from "@core/providers/i18n-provider";
import { useConvertedAmount } from "@core/hooks/useConvertedAmount";
import { parseLocalizedNumber } from "@core/utils/number-parser";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { RadioGroup, RadioGroupItem } from "@core/ui/radio-group";
import type { SubscriptionViewModel } from "./subscriptionTypes";

export function RefundOptions({
  mode,
  subscription,
  refundType,
  setRefundType,
  customAmount,
  setCustomAmount,
}: {
  mode: "suspend" | "cancel";
  subscription: SubscriptionViewModel["subscription"];
  refundType: string;
  setRefundType: (value: string) => void;
  customAmount: string;
  setCustomAmount: (value: string) => void;
}) {
  const { t } = useI18n();
  const { formatDisplay } = useConvertedAmount();
  return (
    <div className="space-y-3 rounded-nx-md border border-nx-line p-3">
      <Label className="text-sm font-medium">{t("tenant.refundOption")}</Label>
      <RadioGroup
        aria-label={t("tenant.refundOption")}
        value={refundType}
        onValueChange={setRefundType}
        className="space-y-2"
      >
        <div className="relative flex cursor-pointer items-start gap-3 rounded-nx-md border border-nx-line p-3 hover:bg-nx-hover">
          <RadioGroupItem value="None" id={mode + "-refund-none"} className="mt-0.5" />
          <div>
            <Label
              htmlFor={mode + "-refund-none"}
              className="cursor-pointer font-medium after:absolute after:inset-0"
            >
              {t("tenant.noRefund")}
            </Label>
            <p className="text-xs text-nx-ink-2">{t("tenant.noRefundDesc")}</p>
          </div>
        </div>
        <div className="relative flex cursor-pointer items-start gap-3 rounded-nx-md border border-nx-line p-3 hover:bg-nx-hover">
          <RadioGroupItem value="Full" id={mode + "-refund-full"} className="mt-0.5" />
          <div>
            <Label
              htmlFor={mode + "-refund-full"}
              className="cursor-pointer font-medium after:absolute after:inset-0"
            >
              {t("tenant.fullRefund")}
            </Label>
            <p className="text-xs text-nx-ink-2">
              {t("tenant.fullRefundDesc")}
              {subscription?.totalAmount != null && subscription.totalAmount > 0 && (
                <span className="ms-1 font-semibold tabular-nums text-success">
                  ({formatDisplay(subscription.totalAmount, subscription?.currency || "USD")})
                </span>
              )}
            </p>
          </div>
        </div>
        <div className="relative flex cursor-pointer items-start gap-3 rounded-nx-md border border-nx-line p-3 hover:bg-nx-hover">
          <RadioGroupItem value="ProRata" id={mode + "-refund-prorata"} className="mt-0.5" />
          <div>
            <Label
              htmlFor={mode + "-refund-prorata"}
              className="cursor-pointer font-medium after:absolute after:inset-0"
            >
              {t("tenant.proRataRefund")}
            </Label>
            <p className="text-xs text-nx-ink-2">{t("tenant.proRataRefundDesc")}</p>
          </div>
        </div>
        <div className="relative flex cursor-pointer items-start gap-3 rounded-nx-md border border-nx-line p-3 hover:bg-nx-hover">
          <RadioGroupItem value="Custom" id={mode + "-refund-custom"} className="mt-0.5" />
          <div className="flex-1">
            <Label
              htmlFor={mode + "-refund-custom"}
              className="cursor-pointer font-medium after:absolute after:inset-0"
            >
              {t("tenant.customRefund")}
            </Label>
            <p className="text-xs text-nx-ink-2">{t("tenant.customRefundDesc")}</p>
            {refundType === "Custom" && (
              <div className="relative mt-2">
                <div className="flex items-center gap-2">
                  <Input
                    type="text"
                    aria-label={t("tenant.customRefund")}
                    value={customAmount}
                    onChange={(e) => setCustomAmount(e.target.value)}
                    placeholder={t("tenant.customAmountPlaceholder")}
                    className="max-w-[200px] font-mono"
                  />
                  <span className="text-sm font-medium text-nx-ink-2">
                    {subscription?.currency || "USD"}
                  </span>
                </div>
                {customAmount &&
                  !isNaN(parseLocalizedNumber(customAmount) ?? NaN) &&
                  subscription?.exchangeRateToUsd &&
                  subscription.currency !== "USD" && (
                    <p className="mt-1 text-xs tabular-nums text-nx-ink-2">
                      ≈{" "}
                      {formatDisplay(
                        (parseLocalizedNumber(customAmount) ?? 0) * subscription.exchangeRateToUsd,
                        "USD",
                      )}
                    </p>
                  )}
              </div>
            )}
          </div>
        </div>
      </RadioGroup>
    </div>
  );
}
