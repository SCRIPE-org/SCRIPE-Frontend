/** Deterministic Venue Resource Calendar slots & bookings. */
export const VENUE_CALENDAR_HOURS = [
  "08:00",
  "09:00",
  "10:00",
  "11:00",
  "12:00",
  "13:00",
  "14:00",
  "15:00",
] as const;

/** Deterministic court/pitch lanes for Surface 3. */
export const VENUE_LANE_FIXTURES = [
  {
    id: "court-1",
    nameEn: "Center Padel Court A",
    nameAr: "ملعب البادل المركزي أ",
    typeEn: "Indoor Padel",
    typeAr: "بادل داخلي",
    blocks: [
      {
        id: "b1",
        startCol: 1,
        spanCols: 2,
        labelEn: "Youth Training",
        labelAr: "تدريب الناشئين",
        tone: "success" as const,
      },
      {
        id: "b2",
        startCol: 5,
        spanCols: 2,
        labelEn: "Club Match",
        labelAr: "مباراة النادي",
        tone: "info" as const,
      },
    ],
  },
  {
    id: "court-2",
    nameEn: "Center Padel Court B",
    nameAr: "ملعب البادل المركزي ب",
    typeEn: "Indoor Padel",
    typeAr: "بادل داخلي",
    blocks: [
      {
        id: "b3",
        startCol: 2,
        spanCols: 3,
        labelEn: "Academy League",
        labelAr: "دوري الأكاديمية",
        tone: "warning" as const,
      },
    ],
  },
  {
    id: "court-3",
    nameEn: "Championship Turf 1",
    nameAr: "ملعب العشب الرئيسي 1",
    typeEn: "7v7 Football",
    typeAr: "كرة قدم 7×7",
    blocks: [
      {
        id: "b4",
        startCol: 0,
        spanCols: 2,
        labelEn: "First Team Drills",
        labelAr: "تدريب الفريق الأول",
        tone: "success" as const,
      },
      {
        id: "b5",
        startCol: 4,
        spanCols: 3,
        labelEn: "Corporate Cup",
        labelAr: "كأس الشركات",
        tone: "info" as const,
      },
    ],
  },
  {
    id: "court-4",
    nameEn: "Tennis Hard Court 2",
    nameAr: "ملعب التنس الصلب 2",
    typeEn: "Outdoor Hard",
    typeAr: "تنس خارجي",
    blocks: [
      {
        id: "b6",
        startCol: 3,
        spanCols: 2,
        labelEn: "Private Coaching",
        labelAr: "تدريب خاص",
        tone: "success" as const,
      },
    ],
  },
] as const;

/** Deterministic dashboard KPI & Recharts data for Surface 4. */
export const DASHBOARD_KPI_FIXTURES = [
  {
    id: "kpi-rev",
    labelEn: "Monthly Revenue",
    labelAr: "الإيراد الشهري",
    value: "SAR 758,500",
    trend: 14.2,
  },
  {
    id: "kpi-util",
    labelEn: "Court Utilization",
    labelAr: "إشغال الملاعب",
    value: "84.6%",
    trend: 5.8,
  },
  {
    id: "kpi-active",
    labelEn: "Active Contracts",
    labelAr: "العقود النشطة",
    value: "48",
    trend: 3.1,
  },
  {
    id: "kpi-churn",
    labelEn: "Pending Renewals",
    labelAr: "تجديدات معلقة",
    value: "6",
    trend: -2.4,
  },
] as const;

/** Monthly revenue series for Recharts BarChart. */
export const REVENUE_CHART_DATA = [
  { monthEn: "Jul", monthAr: "يوليو", revenue: 420 },
  { monthEn: "Aug", monthAr: "أغسطس", revenue: 485 },
  { monthEn: "Sep", monthAr: "سبتمبر", revenue: 540 },
  { monthEn: "Oct", monthAr: "أكتوبر", revenue: 610 },
  { monthEn: "Nov", monthAr: "نوفمبر", revenue: 690 },
  { monthEn: "Dec", monthAr: "ديسمبر", revenue: 758 },
] as const;

/** Zone utilization series for Recharts AreaChart. */
export const UTILIZATION_CHART_DATA = [
  { slot: "08:00", padel: 62, turf: 54 },
  { slot: "10:00", padel: 78, turf: 68 },
  { slot: "12:00", padel: 64, turf: 52 },
  { slot: "14:00", padel: 82, turf: 74 },
  { slot: "16:00", padel: 95, turf: 91 },
  { slot: "18:00", padel: 98, turf: 94 },
] as const;
