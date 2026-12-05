/**
 * Arabic translations for data exchange presets sub-module.
 */
export const ar = {
  adminDataTransferPresets: {
    title: "نماذج المطابقة المحفوظة",
    subtitle:
      "قوالب مطابقة الأعمدة المؤسسية المحفوظة لمسارات استيراد المستأجر لضمان معالجة بيانات موحدة وقابلة للتكرار.",
    searchPlaceholder: "البحث في النماذج بالاسم أو الكيان أو النمط...",
    empty: {
      title: "لا توجد نماذج مطابقة",
      description: "لم يتم العثور على أي نماذج مطابقة تطابق معايير التصفية الحالية.",
      unfilteredTitle: "لا توجد نماذج مطابقة بعد",
      unfilteredDescription:
        "أنشئ نموذجاً في استوديو الاستيراد لحفظ تعيينات الأعمدة القابلة لإعادة الاستخدام لهذا المستأجر.",
    },
    error: {
      title: "تعذر تحميل نماذج المطابقة",
      description: "حدث خطأ غير متوقع أثناء جلب نماذج المطابقة المحفوظة.",
    },
    kpis: {
      totalPresets: "إجمالي النماذج",
      defaultPresets: "النماذج الافتراضية",
      entitiesCovered: "الكيانات المغطاة",
      totalMappings: "إجمالي الحقول المطابقة",
    },
    columns: {
      name: "اسم النموذج",
      entityKey: "الكيان المستهدف",
      importMode: "نمط الاستيراد",
      mappingsCount: "الأعمدة المطابقة",
      isDefault: "افتراضي",
      createdAt: "تاريخ الإنشاء",
      actions: "الإجراءات",
    },
    columnsCount: "{count} أعمدة",
    modes: {
      Insert: "إدراج",
      Update: "تحديث",
      Upsert: "إدراج وتحديث",
      AppendOnly: "إضافة فقط",
      UpdateOnly: "تحديث فقط",
    },
    actions: {
      delete: "حذف النموذج",
      deletePrompt: "هل أنت متأكد من رغبتك في حذف هذا النموذج؟",
      refresh: "تحديث النماذج",
      createInStudio: "إنشاء نموذج في الاستوديو",
      useInStudio: "استخدام النموذج في استوديو الاستيراد",
      setDefault: "تعيين كافتراضي",
    },
    toast: {
      setDefaultSuccess: "تم تعيين نموذج المطابقة كافتراضي بنجاح.",
      setDefaultError: "فشل تعيين نموذج المطابقة كافتراضي.",
      deleteSuccess: "تم حذف نموذج المطابقة بنجاح.",
      deleteError: "فشل حذف نموذج المطابقة.",
    },
    deleteDialog: {
      title: "حذف نموذج المطابقة",
      description:
        'هل أنت متأكد من رغبتك في حذف النموذج "{name}"؟ سيتعين على المستخدمين مطابقة الأعمدة يدوياً في عمليات الاستيراد المستقبلية للكيان {entityKey}.',
      confirm: "حذف النموذج",
      deleting: "جارٍ حذف النموذج...",
      success: "تم حذف النموذج بنجاح.",
      error: "فشل حذف النموذج.",
    },
    status: {
      isDefaultBadge: "افتراضي",
      customBadge: "مخصص",
    },
    tenantRequired: {
      title: "مطلوب تحديد مساحة عمل مستأجر",
      description:
        "نماذج مطابقة الأعمدة المحفوظة تابعة لمساحة عمل مستأجر نشطة. يرجى اختيار مستأجر أو انتحال سياقه قبل إدارة النماذج.",
      switchHint:
        "استخدم مبدّل مساحة عمل المستأجر في الشريط العلوي أو انقر على «اختيار مساحة عمل مستأجر» للتبديل في نفس الصفحة.",
      goToTenants: "اختيار مساحة عمل مستأجر",
      retry: "إعادة التحقق من السياق",
    },
    filters: {
      allEntities: "كافة الكيانات",
      entityLabel: "الكيان",
      placeholder: "تصفية حسب الكيان...",
    },
    studioPicker: {
      title: "اختيار الكيان المستهدف للنموذج الجديد",
      description:
        "اختر الكيان المفعّل للمستأجر الذي تريد إعداد نموذج مطابقة أعمدة محفوظ له في استوديو الاستيراد.",
      entityLabel: "الكيان المستهدف",
      entityPlaceholder: "اختر كياناً قابلاً للاستيراد...",
      confirm: "فتح استوديو الاستيراد",
      loadingCatalog: "جارٍ تحميل فهرس كيانات المستأجر...",
      emptyTitle: "لا توجد كيانات قابلة للاستيراد",
      emptyDescription: "لا توجد كيانات تسمح بالاستيراد حالياً وفقاً لباقة المستأجر أو صلاحيات دورك.",
      noImportableActionTooltip: "لا توجد كيانات قابلة للاستيراد لهذا المستأجر أو الدور.",
    },
    detail: {
      sourceColumn: "عمود المصدر",
      targetField: "الحقل المستهدف",
    },
  },
};
