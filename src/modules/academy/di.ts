/**
 * SCRIPE Academy Workspace DI Container
 *
 * Provides dependency injection for the sovereign "academy" workspace.
 * Clean Architecture Pattern:
 * - Services wrap IApiService (API calls only)
 * - Repositories use Services and map Models -> Entities
 * - ViewModels use Repositories
 */
import { getModuleApiService } from "@/core/services/api-factory";
import { AcademyOverviewService } from "./academy-overview/src/data/services/AcademyOverviewService";
import { AcademyOverviewRepository } from "./academy-overview/src/data/repositories/AcademyOverviewRepository";
import type { IAcademyOverviewRepository } from "./academy-overview/src/domain/interfaces/IAcademyOverviewRepository";

import { AcademyProgramsService } from "./programs/src/data/services/AcademyProgramsService";
import { AcademyProgramsRepository } from "./programs/src/data/repositories/AcademyProgramsRepository";
import type { IAcademyProgramsRepository } from "./programs/src/domain/interfaces/IAcademyProgramsRepository";

import { ProgramOfferingsService } from "./offerings/src/data/services/ProgramOfferingsService";
import { ProgramOfferingsRepository } from "./offerings/src/data/repositories/ProgramOfferingsRepository";
import type { IProgramOfferingsRepository } from "./offerings/src/domain/interfaces/IProgramOfferingsRepository";

import { AcademySeasonsService } from "./seasons/src/data/services/AcademySeasonsService";
import { AcademySeasonsRepository } from "./seasons/src/data/repositories/AcademySeasonsRepository";
import type { IAcademySeasonsRepository } from "./seasons/src/domain/interfaces/IAcademySeasonsRepository";

import { ExternalLocationsService } from "./locations/src/data/services/ExternalLocationsService";
import { ExternalLocationsRepository } from "./locations/src/data/repositories/ExternalLocationsRepository";
import type { IExternalLocationsRepository } from "./locations/src/domain/interfaces/IExternalLocationsRepository";

import { AcademyAthletesService } from "./athletes/src/data/services/AcademyAthletesService";
import { AcademyAthletesRepository } from "./athletes/src/data/repositories/AcademyAthletesRepository";
import type { IAcademyAthletesRepository } from "./athletes/src/domain/interfaces/IAcademyAthletesRepository";

import { AcademyTrialsService } from "./trials/src/data/services/AcademyTrialsService";
import { AcademyTrialsRepository } from "./trials/src/data/repositories/AcademyTrialsRepository";
import type { IAcademyTrialsRepository } from "./trials/src/domain/interfaces/IAcademyTrialsRepository";

import { AcademyEnrollmentsService } from "./enrollments/src/data/services/AcademyEnrollmentsService";
import { AcademyEnrollmentsRepository } from "./enrollments/src/data/repositories/AcademyEnrollmentsRepository";
import type { IAcademyEnrollmentsRepository } from "./enrollments/src/domain/interfaces/IAcademyEnrollmentsRepository";

import { TrainingGroupsService } from "./groups/src/data/services/TrainingGroupsService";
import { TrainingGroupsRepository } from "./groups/src/data/repositories/TrainingGroupsRepository";
import type { ITrainingGroupsRepository } from "./groups/src/domain/interfaces/ITrainingGroupsRepository";

import { SessionsService } from "./sessions/src/data/services/SessionsService";
import { SessionsRepository } from "./sessions/src/data/repositories/SessionsRepository";
import type { ISessionsRepository } from "./sessions/src/domain/interfaces/ISessionsRepository";
import { AttendanceRepository } from "./attendance/src/data/repositories/AttendanceRepository";
import { AttendanceService } from "./attendance/src/data/services/AttendanceService";
import type { IAttendanceRepository } from "./attendance/src/domain/interfaces/IAttendanceRepository";

import { AcademyFinanceService } from "./fees-receivables/src/data/services/AcademyFinanceService";
import { AcademyFinanceRepository } from "./fees-receivables/src/data/repositories/AcademyFinanceRepository";
import type { IAcademyFinanceRepository } from "./fees-receivables/src/domain/interfaces/IAcademyFinanceRepository";

import { AcademyAnalyticsService } from "./analytics-reports/src/data/services/AcademyAnalyticsService";
import { AcademyAnalyticsRepository } from "./analytics-reports/src/data/repositories/AcademyAnalyticsRepository";
import type { IAcademyAnalyticsRepository } from "./analytics-reports/src/domain/interfaces/IAcademyAnalyticsRepository";

import { AcademySportsService } from "./setup/sports/src/data/services/AcademySportsService";
import { AcademySportsRepository } from "./setup/sports/src/data/repositories/AcademySportsRepository";
import type { IAcademySportsRepository } from "./setup/sports/src/domain/interfaces/IAcademySportsRepository";

export interface IAcademyServiceLocator {
  attendanceRepository: IAttendanceRepository;
  sessionsRepository: ISessionsRepository;
  overviewRepository: IAcademyOverviewRepository;
  programsRepository: IAcademyProgramsRepository;
  offeringsRepository: IProgramOfferingsRepository;
  seasonsRepository: IAcademySeasonsRepository;
  locationsRepository: IExternalLocationsRepository;
  athletesRepository: IAcademyAthletesRepository;
  trialsRepository: IAcademyTrialsRepository;
  enrollmentsRepository: IAcademyEnrollmentsRepository;
  groupsRepository: ITrainingGroupsRepository;
  feesReceivablesRepository: IAcademyFinanceRepository;
  analyticsRepository: IAcademyAnalyticsRepository;
  setupSportsRepository: IAcademySportsRepository;
}

class AcademyContainer implements IAcademyServiceLocator {
  private _attendanceRepository?: IAttendanceRepository;
  private _sessionsRepository?: ISessionsRepository;
  private _overviewRepository?: IAcademyOverviewRepository;
  private _programsRepository?: IAcademyProgramsRepository;
  private _offeringsRepository?: IProgramOfferingsRepository;
  private _seasonsRepository?: IAcademySeasonsRepository;
  private _locationsRepository?: IExternalLocationsRepository;
  private _athletesRepository?: IAcademyAthletesRepository;
  private _trialsRepository?: IAcademyTrialsRepository;
  private _enrollmentsRepository?: IAcademyEnrollmentsRepository;
  private _groupsRepository?: ITrainingGroupsRepository;
  private _feesReceivablesRepository?: IAcademyFinanceRepository;
  private _analyticsRepository?: IAcademyAnalyticsRepository;
  private _setupSportsRepository?: IAcademySportsRepository;

  get overviewRepository(): IAcademyOverviewRepository {
    if (!this._overviewRepository) {
      const api = getModuleApiService("ACADEMY");
      const service = new AcademyOverviewService(api);
      this._overviewRepository = new AcademyOverviewRepository(service);
    }
    return this._overviewRepository;
  }

  get programsRepository(): IAcademyProgramsRepository {
    if (!this._programsRepository) {
      const api = getModuleApiService("ACADEMY");
      const service = new AcademyProgramsService(api);
      this._programsRepository = new AcademyProgramsRepository(service);
    }
    return this._programsRepository;
  }

  get offeringsRepository(): IProgramOfferingsRepository {
    if (!this._offeringsRepository) {
      const api = getModuleApiService("ACADEMY");
      const orgApi = getModuleApiService("ORGANIZATIONCORE");
      const service = new ProgramOfferingsService(api, orgApi);
      this._offeringsRepository = new ProgramOfferingsRepository(service);
    }
    return this._offeringsRepository;
  }

  get seasonsRepository(): IAcademySeasonsRepository {
    if (!this._seasonsRepository) {
      const api = getModuleApiService("ACADEMY");
      const service = new AcademySeasonsService(api);
      this._seasonsRepository = new AcademySeasonsRepository(service);
    }
    return this._seasonsRepository;
  }

  get locationsRepository(): IExternalLocationsRepository {
    if (!this._locationsRepository) {
      const api = getModuleApiService("ACADEMY");
      const service = new ExternalLocationsService(api);
      this._locationsRepository = new ExternalLocationsRepository(service);
    }
    return this._locationsRepository;
  }

  get athletesRepository(): IAcademyAthletesRepository {
    if (!this._athletesRepository) {
      const api = getModuleApiService("ACADEMY");
      const service = new AcademyAthletesService(api);
      this._athletesRepository = new AcademyAthletesRepository(service);
    }
    return this._athletesRepository;
  }

  get trialsRepository(): IAcademyTrialsRepository {
    if (!this._trialsRepository) {
      const api = getModuleApiService("ACADEMY");
      const service = new AcademyTrialsService(api);
      this._trialsRepository = new AcademyTrialsRepository(service);
    }
    return this._trialsRepository;
  }

  get enrollmentsRepository(): IAcademyEnrollmentsRepository {
    if (!this._enrollmentsRepository) {
      const api = getModuleApiService("ACADEMY");
      const service = new AcademyEnrollmentsService(api);
      this._enrollmentsRepository = new AcademyEnrollmentsRepository(service);
    }
    return this._enrollmentsRepository;
  }

  get sessionsRepository(): ISessionsRepository {
    if (!this._sessionsRepository) {
      this._sessionsRepository = new SessionsRepository(
        new SessionsService(getModuleApiService("ACADEMY")),
      );
    }
    return this._sessionsRepository;
  }

  get attendanceRepository(): IAttendanceRepository {
    if (!this._attendanceRepository) {
      this._attendanceRepository = new AttendanceRepository(
        new AttendanceService(getModuleApiService("ACADEMY")),
      );
    }
    return this._attendanceRepository;
  }

  get groupsRepository(): ITrainingGroupsRepository {
    if (!this._groupsRepository) {
      const api = getModuleApiService("ACADEMY");
      const service = new TrainingGroupsService(api);
      this._groupsRepository = new TrainingGroupsRepository(service);
    }
    return this._groupsRepository;
  }

  get feesReceivablesRepository(): IAcademyFinanceRepository {
    if (!this._feesReceivablesRepository) {
      const api = getModuleApiService("ACADEMY");
      const service = new AcademyFinanceService(api);
      this._feesReceivablesRepository = new AcademyFinanceRepository(service);
    }
    return this._feesReceivablesRepository;
  }

  get analyticsRepository(): IAcademyAnalyticsRepository {
    if (!this._analyticsRepository) {
      const api = getModuleApiService("ACADEMY");
      const service = new AcademyAnalyticsService(api);
      this._analyticsRepository = new AcademyAnalyticsRepository(service);
    }
    return this._analyticsRepository;
  }

  get setupSportsRepository(): IAcademySportsRepository {
    if (!this._setupSportsRepository) {
      const api = getModuleApiService("ACADEMY");
      const service = new AcademySportsService(api);
      this._setupSportsRepository = new AcademySportsRepository(service);
    }
    return this._setupSportsRepository;
  }
}

const containerInstance = new AcademyContainer();

export function useAcademyServiceLocator(): IAcademyServiceLocator {
  return containerInstance;
}
