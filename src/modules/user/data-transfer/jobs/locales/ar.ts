/**
 * Arabic translations for data transfer jobs sub-module.
 */
export const ar = {
  adminDataTransferJobs: {
    title: "مهام وعمليات النقل",
    subtitle:
      "مراقبة حية وتتبع للتقدم وإدارة ملفات المخرجات لجميع مسارات الاستيراد والتصدير والترحيل الخلفية.",
    searchPlaceholder: "البحث برمز المهمة أو الكيان أو اسم الملف...",
    empty: {
      title: "لا توجد مهام نقل",
      description: "لم يتم العثور على أي مهام نقل تطابق معايير التصفية المحددة.",
      unfilteredTitle: "لا توجد مهام نقل بعد",
      unfilteredDescription:
        "شغّل استوديو الاستيراد أو صدّر البيانات من أحد الكيانات لجدولة أول مهمة نقل خلفية.",
    },
    error: {
      title: "تعذر تحميل مهام النقل",
      description: "حدث خطأ غير متوقع أثناء جلب بيانات مراقبة المهام الخلفية.",
    },
    kpis: {
      totalJobs: "إجمالي المهام",
      activeJobs: "قيد التنفيذ / بالانتظار",
      completedJobs: "مكتملة بنجاح",
      failedJobs: "فاشلة / ملغاة",
    },
    columns: {
      jobId: "رمز المهمة",
      kind: "النوع",
      entityKey: "الكيان المستهدف",
      status: "حالة التنفيذ",
      progress: "التقدم",
      rowsSummary: "المعالج / الإجمالي",
      metrics: "المعتمد / المرفوض",
      createdAt: "تاريخ الإنشاء",
      actions: "الإجراءات",
    },
    kinds: {
      Import: "استيراد",
      Export: "تصدير",
      Migration: "ترحيل",
      MultiSheetMigration: "ترحيل متعدد الجداول",
    },
    statuses: {
      Queued: "في الانتظار",
      Pending: "قيد الانتظار",
      Running: "جارٍ التنفيذ",
      Completed: "مكتمل",
      CompletedWithErrors: "مكتمل مع أخطاء",
      Failed: "فشل",
      Cancelled: "ملغي",
      Expired: "منتهي الصلاحية",
    },
    actions: {
      cancel: "إلغاء المهمة",
      cancelPrompt: "إلغاء تنفيذ هذه المهمة؟",
      downloadRejected: "تنزيل المرفوضات",
      downloadExport: "تنزيل المخرجات",
      launchStudio: "تشغيل الاستوديو",
      refresh: "تحديث البيانات",
      jobIdCopied: "تم نسخ رمز المهمة إلى الحافظة.",
    },
    modes: {
      Insert: "إدراج",
      Update: "تحديث",
      Upsert: "إدراج وتحديث",
      AppendOnly: "إضافة فقط",
      UpdateOnly: "تحديث فقط",
    },
    onboardingModes: {
      None: "لا يوجد",
      SkipExisting: "تخطي الموجود",
      StagedPendingInvite: "حساب مهيأ بانتظار الدعوة",
      ThrottledActivationEmails: "رسائل تفعيل مجدولة",
      OneTimeAutoPassword: "كلمة مرور مؤقتة لمرة واحدة",
    },
    tenantRequired: {
      title: "مطلوب سياق المستأجر",
      description:
        "مهام تبادل البيانات والتنفيذ مرتبطة بمستأجر محدد. يرجى التبديل إلى سياق مستأجر نشط لعرض المهام وتنفيذها.",
      switchHint:
        "استخدم مبدّل مساحة عمل المستأجر في الشريط العلوي أو انقر على «اختيار مساحة عمل مستأجر» للتبديل في نفس الصفحة.",
      goToTenants: "اختيار مساحة عمل مستأجر",
      retry: "إعادة التحقق من السياق",
    },
    cancelDialog: {
      title: "إلغاء مهمة النقل",
      description:
        "هل أنت متأكد من رغبتك في طلب إلغاء المهمة {jobId}؟ سيتم إيقاف الدفعات النشطة بأمان مع الحفاظ على السجلات المعتمدة.",
      confirm: "نعم، قم بإلغاء المهمة",
      cancelling: "جارٍ إلغاء المهمة...",
      success: "تم طلب الإلغاء بنجاح.",
      error: "فشل طلب إلغاء المهمة.",
    },
    download: {
      starting: "جارٍ تجهيز الملف للتنزيل...",
      success: "تم تنزيل الملف بنجاح.",
      failed: "فشل في تنزيل ملف المخرجات.",
    },
    filters: {
      allStatuses: "كافة الحالات",
      allKinds: "كافة الأنواع",
    },
    detail: {
      fileName: "ملف المصدر",
      importMode: "نمط الاستيراد",
      onboardingMode: "نمط التأهيل",
      fileFormat: "صيغة الملف",
      startedAt: "بدأت في",
      completedAt: "اكتملت في",
      expiresAt: "تنتهي الصلاحية",
      errorSummary: "ملخص الخطأ",
      validRows: "الصفوف الصالحة",
      createdUpdatedRows: "المُنشأ / المُحدّث",
    },
    studioPicker: {
      title: "اختيار الكيان المستهدف لاستوديو الاستيراد",
      description:
        "اختر الكيان المفعّل للمستأجر الذي تريد الاستيراد إليه. يتم عرض الكيانات المتاحة حسب الباقة النشطة وصلاحيات الاستيراد.",
      entityLabel: "الكيان المستهدف",
      entityPlaceholder: "اختر كياناً قابلاً للاستيراد...",
      confirm: "فتح استوديو الاستيراد",
      loadingCatalog: "جارٍ تحميل فهرس كيانات المستأجر...",
      emptyTitle: "لا توجد كيانات قابلة للاستيراد",
      emptyDescription:
        "لا توجد كيانات تسمح باستيراد الجداول حالياً وفقاً لباقة المستأجر أو صلاحيات دورك.",
      noImportableActionTooltip: "لا توجد كيانات قابلة للاستيراد لهذا المستأجر أو الدور.",
      multiSheetTag: "متعدد الجداول",
    },
  },
};
