import type { Language } from "@core/providers/i18n-provider";

/** Deterministic synthetic row for Surface 1 (Dynamic FLS DataTable). */
export interface BakeoffContractRow {
  id: string;
  clubEn: string;
  clubAr: string;
  packageEn: string;
  packageAr: string;
  status: "Active" | "Pending" | "Expiring";
  statusAr: string;
  amountSar: number;
  renewalDate: string;
  utilizationPct: number;
  autoRenew: boolean;
}

/** Deterministic synthetic rows (0 Math.random, 0 API calls). */
export const CONTRACT_TABLE_FIXTURES: readonly BakeoffContractRow[] = [
  {
    id: "ctr-101",
    clubEn: "Riyadh Falcons Academy",
    clubAr: "أكاديمية صقور الرياض",
    packageEn: "Sports Enterprise",
    packageAr: "باقة المؤسسات الرياضية",
    status: "Active",
    statusAr: "نشط",
    amountSar: 185000,
    renewalDate: "2027-03-15",
    utilizationPct: 92,
    autoRenew: true,
  },
  {
    id: "ctr-102",
    clubEn: "Jeddah Padel Arena",
    clubAr: "ساحة جدة للبادل",
    packageEn: "Venue Pro",
    packageAr: "باقة الملاعب الاحترافية",
    status: "Pending",
    statusAr: "قيد المراجعة",
    amountSar: 64500,
    renewalDate: "2027-01-20",
    utilizationPct: 68,
    autoRenew: false,
  },
  {
    id: "ctr-103",
    clubEn: "Diriyah Athletic Club",
    clubAr: "نادي الدرعية الرياضي",
    packageEn: "Sports Ultra",
    packageAr: "باقة ألترا الرياضية",
    status: "Active",
    statusAr: "نشط",
    amountSar: 240000,
    renewalDate: "2027-06-01",
    utilizationPct: 96,
    autoRenew: true,
  },
  {
    id: "ctr-104",
    clubEn: "Khobar Tennis Hub",
    clubAr: "مركز الخبر للتنس",
    packageEn: "Venue Growth",
    packageAr: "باقة نمو الملاعب",
    status: "Expiring",
    statusAr: "قريب الانتهاء",
    amountSar: 42000,
    renewalDate: "2026-12-28",
    utilizationPct: 54,
    autoRenew: false,
  },
  {
    id: "ctr-105",
    clubEn: "Al-Ula Equestrian",
    clubAr: "نادي العلا للفروسية",
    packageEn: "Sports Enterprise",
    packageAr: "باقة المؤسسات الرياضية",
    status: "Active",
    statusAr: "نشط",
    amountSar: 148000,
    renewalDate: "2027-04-10",
    utilizationPct: 81,
    autoRenew: true,
  },
  {
    id: "ctr-106",
    clubEn: "Dammam Indoor Courts",
    clubAr: "ملاعب الدمام المغطاة",
    packageEn: "Venue Pro",
    packageAr: "باقة الملاعب الاحترافية",
    status: "Active",
    statusAr: "نشط",
    amountSar: 79000,
    renewalDate: "2027-02-14",
    utilizationPct: 75,
    autoRenew: true,
  },
];

/** 7 deterministic CRM Kanban pipeline stages. */
export interface KanbanStageFixture {
  key: string;
  labelEn: string;
  labelAr: string;
  dotClass: string;
  skeletonCardCount: number;
  totalSar: string;
  cards: readonly {
    id: string;
    titleEn: string;
    titleAr: string;
    owner: string;
    amountSar: string;
  }[];
}

/** Seven-stage CRM pipeline matching SCRIPE CRM workflow geometry. */
export const KANBAN_STAGE_FIXTURES: readonly KanbanStageFixture[] = [
  {
    key: "new",
    labelEn: "New Lead",
    labelAr: "عميل جديد",
    dotClass: "bg-info",
    skeletonCardCount: 2,
    totalSar: "SAR 95,000",
    cards: [
      {
        id: "k1",
        titleEn: "Qiddiya Youth Pitch",
        titleAr: "ملعب شباب القدية",
        owner: "Tariq M.",
        amountSar: "SAR 55,000",
      },
      {
        id: "k2",
        titleEn: "Abha Padel Complex",
        titleAr: "مجمع أبها للبادل",
        owner: "Noura S.",
        amountSar: "SAR 40,000",
      },
    ],
  },
  {
    key: "contacted",
    labelEn: "Contacted",
    labelAr: "تم التواصل",
    dotClass: "bg-nx-ink-3",
    skeletonCardCount: 2,
    totalSar: "SAR 120,000",
    cards: [
      {
        id: "k3",
        titleEn: "Taif Sports Hall",
        titleAr: "صالة الطائف الرياضية",
        owner: "Faisal A.",
        amountSar: "SAR 72,000",
      },
      {
        id: "k4",
        titleEn: "Hail Court Network",
        titleAr: "شبكة ملاعب حائل",
        owner: "Lama K.",
        amountSar: "SAR 48,000",
      },
    ],
  },
  {
    key: "qualified",
    labelEn: "Qualified",
    labelAr: "مؤهل",
    dotClass: "bg-warning",
    skeletonCardCount: 1,
    totalSar: "SAR 110,000",
    cards: [
      {
        id: "k5",
        titleEn: "Madinah Academy",
        titleAr: "أكاديمية المدينة",
        owner: "Omar R.",
        amountSar: "SAR 110,000",
      },
    ],
  },
  {
    key: "proposal",
    labelEn: "Proposal",
    labelAr: "عرض سعر",
    dotClass: "bg-primary",
    skeletonCardCount: 2,
    totalSar: "SAR 215,000",
    cards: [
      {
        id: "k6",
        titleEn: "Riyadh Tennis Club",
        titleAr: "نادي الرياض للتنس",
        owner: "Sara H.",
        amountSar: "SAR 135,000",
      },
      {
        id: "k7",
        titleEn: "Yanbu Aquatic Hub",
        titleAr: "مركز ينبع المائي",
        owner: "Tariq M.",
        amountSar: "SAR 80,000",
      },
    ],
  },
  {
    key: "negotiation",
    labelEn: "Negotiation",
    labelAr: "تفاوض",
    dotClass: "bg-nx-accent",
    skeletonCardCount: 1,
    totalSar: "SAR 185,000",
    cards: [
      {
        id: "k8",
        titleEn: "Al-Khobar Arena",
        titleAr: "ساحة الخبر",
        owner: "Noura S.",
        amountSar: "SAR 185,000",
      },
    ],
  },
  {
    key: "won",
    labelEn: "Closed Won",
    labelAr: "صفقة ناجحة",
    dotClass: "bg-success",
    skeletonCardCount: 1,
    totalSar: "SAR 240,000",
    cards: [
      {
        id: "k9",
        titleEn: "Diriyah Athletic",
        titleAr: "نادي الدرعية",
        owner: "Omar R.",
        amountSar: "SAR 240,000",
      },
    ],
  },
  {
    key: "lost",
    labelEn: "Closed Lost",
    labelAr: "صفقة مفقودة",
    dotClass: "bg-destructive",
    skeletonCardCount: 1,
    totalSar: "SAR 38,000",
    cards: [
      {
        id: "k10",
        titleEn: "Jubail Mini Pitch",
        titleAr: "ملعب الجبيل المصغر",
        owner: "Faisal A.",
        amountSar: "SAR 38,000",
      },
    ],
  },
];

export {
  DASHBOARD_KPI_FIXTURES,
  REVENUE_CHART_DATA,
  UTILIZATION_CHART_DATA,
  VENUE_CALENDAR_HOURS,
  VENUE_LANE_FIXTURES,
} from "./venue-dashboard-fixtures";

/** Returns localized field text cleanly for deterministic synthetic domain fixtures. */
export function pickFixtureText(enVal: string, arVal: string, language: Language): string {
  return language === "ar" ? arVal : enVal;
}
