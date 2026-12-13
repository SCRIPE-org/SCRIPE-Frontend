"use client";

import { useState } from "react";
import { GenericForm, type FieldConfig, type FieldOption } from "@core/ui/forms/generic-form";
import { useI18n } from "@core/providers/i18n-provider";
import type { AccountType, AccountingAccount, AccountingAccountInput, NormalBalance } from "../../domain/entities/AccountingAccount";

interface Props {
  legalEntityId: string;
  account?: AccountingAccount;
  currentParent?: FieldOption;
  defaultParent?: FieldOption;
  defaultAccountType?: AccountType;
  searchParents: (term: string, accountType?: AccountType) => Promise<FieldOption[]>;
  onSubmit: (input: AccountingAccountInput) => Promise<void>;
  onCancel: () => void;
  isLoading?: boolean;
}

const ROOT_ACCOUNT = "__root_account__";

function defaultNormalBalance(accountType: AccountType): string {
  return accountType === 1 || accountType === 5 ? "1" : "2";
}

/** Form for an account in the selected legal entity. Server validation remains authoritative. */
export function AccountingAccountForm({
  legalEntityId,
  account,
  currentParent,
  defaultParent,
  defaultAccountType,
  searchParents,
  onSubmit,
  onCancel,
  isLoading,
}: Props) {
  const { t } = useI18n();
  const initialType: AccountType = account?.accountType ?? defaultAccountType ?? 1;
  const [selectedType, setSelectedType] = useState<AccountType>(initialType);
  const resolvedParent = currentParent ?? defaultParent;

  const fields: FieldConfig[] = [
    { name: "code", label: t("financeAccounts.code"), type: "text", required: true, maxLength: 50 },
    { name: "nameEn", label: t("financeAccounts.nameEn"), type: "text", required: true, maxLength: 200 },
    { name: "nameAr", label: t("financeAccounts.nameAr"), type: "text", required: true, maxLength: 200 },
    {
      name: "accountType",
      label: t("financeAccounts.type"),
      type: "select",
      required: true,
      options: ["asset", "liability", "equity", "revenue", "expense"].map((key, i) => ({
        value: String(i + 1),
        label: t(`financeAccounts.${key}`),
      })),
      onChange: (val) => {
        const nextType = (Number(val) || 1) as AccountType;
        setSelectedType(nextType);
        return account
          ? { parentAccountId: ROOT_ACCOUNT }
          : { parentAccountId: ROOT_ACCOUNT, normalBalance: defaultNormalBalance(nextType) };
      },
    },
    {
      name: "parentAccountId",
      label: t("financeAccounts.parent"),
      type: "searchable-select",
      searchType: "server",
      options: [{ value: ROOT_ACCOUNT, label: t("financeAccounts.root") }, ...(resolvedParent ? [resolvedParent] : [])],
      searchPlaceholder: t("financeAccounts.parentSearch"),
      onServerSearch: async (term) => [
        { value: ROOT_ACCOUNT, label: t("financeAccounts.root") },
        ...(await searchParents(term, selectedType)),
      ],
    },
    {
      name: "normalBalance",
      label: t("financeAccounts.normalBalance"),
      type: "select",
      required: true,
      options: [
        { value: "1", label: t("financeAccounts.debit") },
        { value: "2", label: t("financeAccounts.credit") },
      ],
    },
    { name: "isPostable", label: t("financeAccounts.postable"), type: "switch" },
    ...(account ? [{ name: "isActive", label: t("financeAccounts.active"), type: "switch" as const }] : []),
  ];

  return (
    <GenericForm
      fields={fields}
      initialValues={{
        code: account?.code ?? "",
        nameEn: account?.nameEn ?? "",
        nameAr: account?.nameAr ?? "",
        accountType: String(initialType),
        parentAccountId: account?.parentAccountId ?? defaultParent?.value ?? ROOT_ACCOUNT,
        normalBalance: account ? String(account.normalBalance) : defaultNormalBalance(initialType),
        isPostable: account?.isPostable ?? true,
        isActive: account?.isActive ?? true,
      }}
      isLoading={isLoading}
      onCancel={onCancel}
      onSubmit={async (data) => {
        await onSubmit({
          code: String(data.code).trim(),
          nameEn: String(data.nameEn).trim(),
          nameAr: String(data.nameAr).trim(),
          legalEntityId,
          parentAccountId: !data.parentAccountId || data.parentAccountId === ROOT_ACCOUNT ? null : data.parentAccountId,
          accountType: Number(data.accountType) as AccountType,
          normalBalance: Number(data.normalBalance) as NormalBalance,
          isPostable: Boolean(data.isPostable),
          isActive: account ? Boolean(data.isActive) : true,
          rowVersion: account?.rowVersion ?? 0,
        });
      }}
    />
  );
}
