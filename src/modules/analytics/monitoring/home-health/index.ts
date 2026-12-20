/** Home uses Monitoring's existing authorization, polling and incident selection. */
import { usePlatformHealthViewModel } from "../platform-health/src/presentation/viewmodels/usePlatformHealthViewModel";

export { usePlatformHealthViewModel };
export type HomeHealth = ReturnType<typeof usePlatformHealthViewModel>;
export type {
  ModuleHealth,
  PlatformHealth,
} from "../platform-health/src/domain/entities/PlatformHealth";
