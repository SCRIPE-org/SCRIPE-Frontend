import type { DashboardThemeSettings } from "../../../domain/entities/StudioDraft";

export interface DashboardFieldsProps {
  settings: DashboardThemeSettings;
  set: <K extends keyof DashboardThemeSettings>(key: K, value: DashboardThemeSettings[K]) => void;
}
