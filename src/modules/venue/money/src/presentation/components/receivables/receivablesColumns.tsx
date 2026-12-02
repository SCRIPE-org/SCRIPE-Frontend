import { resolveIntlLocale } from "@core/common/utils";
import { CellDate, CellIdentity, CellNumeric, CellStatusDot } from "@core/crud/cells";
import type { DataGridColumn } from "@core/crud/table";
import type { MoneyInvoice } from "../../../domain/entities/Money";
import {
  formatInvoiceStatusLabel,
  getInvoiceStatusTone,
} from "./receivablesFormatters";

interface BuildReceivablesColumnsParams {
  language: string;
  t: (key: string, params?: Record<string, string | number>) => string;
}

function resolveCurrencyCode(currency: string | null | undefined): string | undefined {
  const trimmed = currency?.trim();
  if (!trimmed || trimmed.toUpperCase() === "UNSPECIFIED") {
    return undefined;
  }
  return trimmed.toUpperCase();
}

/**
 * Builds column definitions for Receivables GenericCrudView Table rendering.
 */
export function buildReceivablesColumns({
  language,
  t,
}: BuildReceivablesColumnsParams): DataGridColumn<MoneyInvoice>[] {
  const intlLocale = resolveIntlLocale(language);

  return [
    {
      key: "invoiceNumber",
      label: t("money.receivables.columns.invoiceNumber"),
      sortable: true,
      locked: true,
      priority: "core",
      width: "160px",
      minWidth: 155,
      render: (value: string) => (
        <span className="whitespace-nowrap font-mono text-xs font-semibold text-nx-ink" dir="ltr">
          {value}
        </span>
      ),
    },
    {
      key: "status",
      label: t("money.receivables.columns.status"),
      sortable: true,
      priority: "core",
      groupable: true,
      render: (_value: string, item: MoneyInvoice) => (
        <CellStatusDot
          label={formatInvoiceStatusLabel(item.status, t)}
          tone={getInvoiceStatusTone(item)}
        />
      ),
    },
    {
      key: "payerDisplayName",
      label: t("money.receivables.columns.payer"),
      sortable: true,
      priority: "core",
      width: "150px",
      minWidth: 115,
      maxWidth: 190,
      render: (_value: string | null | undefined, item: MoneyInvoice) => (
        <CellIdentity
          primary={item.payerDisplayName?.trim() || t("money.receivables.payerUnavailable")}
        />
      ),
    },
    {
      key: "effectiveTotalAmount",
      label: t("money.receivables.columns.effectiveTotal"),
      sortable: true,
      priority: "core",
      numeric: true,
      align: "end",
      render: (value: number, item: MoneyInvoice) => {
        const currency = resolveCurrencyCode(item.currencyCode);
        return (
          <CellNumeric
            value={value}
            format={currency ? "currency" : "number"}
            currency={currency}
            minimumFractionDigits={2}
            maximumFractionDigits={2}
            locale={intlLocale}
            emphasize
          />
        );
      },
    },
    {
      key: "paidAmount",
      label: t("money.receivables.columns.paid"),
      sortable: true,
      priority: "secondary",
      numeric: true,
      align: "end",
      render: (value: number, item: MoneyInvoice) => {
        const currency = resolveCurrencyCode(item.currencyCode);
        return (
          <CellNumeric
            value={value}
            format={currency ? "currency" : "number"}
            currency={currency}
            minimumFractionDigits={2}
            maximumFractionDigits={2}
            locale={intlLocale}
            tone="positive"
          />
        );
      },
    },
    {
      key: "outstandingAmount",
      label: t("money.receivables.columns.outstanding"),
      sortable: true,
      priority: "core",
      numeric: true,
      align: "end",
      render: (value: number, item: MoneyInvoice) => {
        const currency = resolveCurrencyCode(item.currencyCode);
        return (
          <CellNumeric
            value={value}
            format={currency ? "currency" : "number"}
            currency={currency}
            minimumFractionDigits={2}
            maximumFractionDigits={2}
            locale={intlLocale}
            tone={value > 0 ? "negative" : "default"}
            emphasize={value > 0}
          />
        );
      },
    },
    {
      key: "issuedAtUtc",
      label: t("money.receivables.columns.issuedAt"),
      sortable: true,
      priority: "secondary",
      render: (value: string) => <CellDate value={value} format="medium" locale={intlLocale} />,
    },
    {
      key: "dueAtUtc",
      label: t("money.receivables.columns.dueAt"),
      sortable: true,
      priority: "detail",
      render: (value: string | null) => (
        <CellDate value={value} format="short" locale={intlLocale} muted />
      ),
    },
  ];
}
