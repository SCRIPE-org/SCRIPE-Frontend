/**
 * Sovereign Finance Module Dependency Injection Container
 *
 * Completely independent of Venue and SportsCore modules.
 * View -> ViewModel (hook) -> Repository -> Service -> IApiService -> HTTP
 */

import { getModuleApiService } from "@/core/services/api-factory";
import { getAuthContainer } from "@modules/auth/di";
import type { IApiService } from "@core/interfaces/api.interface";
import { queryClient } from "@core/query-client";
import { useAppStore } from "@core/store/useAppStore";

import { FinanceService } from "./src/data/services/FinanceService";
import { FinanceScopeLookupService } from "./src/data/services/FinanceScopeLookupService";
import { FinanceRepository } from "./src/data/repositories/FinanceRepository";
import { FinanceScopeLookupRepository } from "./src/data/repositories/FinanceScopeLookupRepository";
import type { IFinanceRepository } from "./src/domain/interfaces/IFinanceRepository";
import type { IFinanceService } from "./src/domain/interfaces/IFinanceService";
import { AccountingAccountService } from "./accounts/src/data/services/AccountingAccountService";
import { AccountingAccountRepository } from "./accounts/src/data/repositories/AccountingAccountRepository";
import type { IAccountingAccountRepository } from "./accounts/src/domain/interfaces/IAccountingAccountRepository";
import { AccountingPeriodService } from "./periods/src/data/services/AccountingPeriodService";
import { AccountingPeriodRepository } from "./periods/src/data/repositories/AccountingPeriodRepository";
import type { IAccountingPeriodRepository } from "./periods/src/domain/interfaces/IAccountingPeriodRepository";
import { JournalEntryService } from "./journals/src/data/services/JournalEntryService";
import { JournalEntryRepository } from "./journals/src/data/repositories/JournalEntryRepository";
import type { IJournalEntryRepository } from "./journals/src/domain/interfaces/IJournalEntryRepository";
import { GeneralLedgerService } from "./ledger/src/data/services/GeneralLedgerService";
import { GeneralLedgerRepository } from "./ledger/src/data/repositories/GeneralLedgerRepository";
import type { IGeneralLedgerRepository } from "./ledger/src/domain/interfaces/IGeneralLedgerRepository";
import { TrialBalanceService } from "./trial-balance/src/data/services/TrialBalanceService";
import { TrialBalanceRepository } from "./trial-balance/src/data/repositories/TrialBalanceRepository";
import type { ITrialBalanceRepository } from "./trial-balance/src/domain/interfaces/ITrialBalanceRepository";
import { ExpenseService } from "./expenses/src/data/services/ExpenseService";
import { ExpenseRepository } from "./expenses/src/data/repositories/ExpenseRepository";
import type { IExpenseRepository } from "./expenses/src/domain/interfaces/IExpenseRepository";
import type {
  IFinanceScopeLookupRepository,
  IFinanceScopeLookupService,
} from "./src/domain/interfaces/IFinanceScopeLookupService";

const wiredLifecycleApis = new WeakSet<IApiService>();

function wireModuleApiLifecycle(api: IApiService): void {
  if (wiredLifecycleApis.has(api)) return;
  wiredLifecycleApis.add(api);

  if (typeof api.setRefreshHandler === "function") {
    api.setRefreshHandler(async () => {
      const { authRepository } = getAuthContainer();
      const result = await authRepository.refreshToken();
      if (result.kind === "err") {
        authRepository.clearTokens();
        return null;
      }
      return result.value.accessToken;
    });
  }

  if (typeof api.setLogoutHandler === "function") {
    api.setLogoutHandler(() => {
      useAppStore.getState().logout();
      queryClient.clear();
    });
  }
}

/**
 * Dependency graph exposed by the sovereign Finance container.
 */
export interface FinanceContainer {
  accountingAccountRepository: IAccountingAccountRepository;
  accountingPeriodRepository: IAccountingPeriodRepository;
  journalEntryRepository: IJournalEntryRepository;
  generalLedgerRepository: IGeneralLedgerRepository;
  trialBalanceRepository: ITrialBalanceRepository;
  expenseRepository: IExpenseRepository;
  financeRepository: IFinanceRepository;
  scopeLookupRepository: IFinanceScopeLookupRepository;
}

let cachedContainer: FinanceContainer | null = null;

/**
 * Returns the memoized sovereign Finance DI container wired with auth lifecycle handlers.
 */
export function getFinanceContainer(): FinanceContainer {
  if (cachedContainer) return cachedContainer;

  const financeApi = getModuleApiService("FINANCE");
  const orgApi = getModuleApiService("ORGANIZATIONCORE");
  const partyApi = getModuleApiService("PARTYKERNEL");
  wireModuleApiLifecycle(financeApi);
  wireModuleApiLifecycle(orgApi);
  wireModuleApiLifecycle(partyApi);

  const financeService: IFinanceService = new FinanceService(financeApi);
  const scopeService: IFinanceScopeLookupService = new FinanceScopeLookupService(orgApi, partyApi);

  cachedContainer = {
    accountingAccountRepository: new AccountingAccountRepository(new AccountingAccountService(financeApi, orgApi)),
    accountingPeriodRepository: new AccountingPeriodRepository(new AccountingPeriodService(financeApi, orgApi)),
    journalEntryRepository: new JournalEntryRepository(new JournalEntryService(financeApi, orgApi)),
    generalLedgerRepository: new GeneralLedgerRepository(new GeneralLedgerService(financeApi)),
    trialBalanceRepository: new TrialBalanceRepository(new TrialBalanceService(financeApi)),
    expenseRepository: new ExpenseRepository(new ExpenseService(financeApi, orgApi)),
    financeRepository: new FinanceRepository(financeService),
    scopeLookupRepository: new FinanceScopeLookupRepository(scopeService),
  };

  return cachedContainer;
}

/** Resets cached Finance DI container for deterministic unit tests. */
export function resetFinanceContainerForTests(): void {
  cachedContainer = null;
}
