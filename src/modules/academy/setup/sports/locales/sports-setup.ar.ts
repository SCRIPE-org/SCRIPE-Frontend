export const ar = {
  academy: {
    sportsSetup: {
      title: "إعدادات الرياضات والتخصصات",
      subtitle: "تفعيل وتعطيل الرياضات المعتمدة سيادياً في أكاديميتك من الكتالوج المركزي دون تكرار.",
      breadcrumbs: {
        academy: "لوحة الأكاديمية",
        settings: "الإعدادات والمواقع",
        current: "إعدادات الرياضات",
      },
      actions: {
        syncRegistry: "تحديث الكتالوج",
        addSport: "إضافة رياضة",
        enableSport: "تفعيل الرياضة",
        disableSport: "تعطيل الرياضة",
        enable: "تفعيل",
        close: "إغلاق",
      },
      kpi: {
        configuredSports: "الرياضات المفعلة",
        activeDisciplines: "التخصصات النشطة",
        linkedPrograms: "البرامج المرتبطة بالرياضات",
        catalogParity: "حالة الكتالوج",
        verified: "معتمد",
        unavailable: "غير متاح",
      },
      registry: {
        title: "سجل الرياضات المعتمد",
        sportsCount: "{count} رياضة",
        searchPlaceholder: "بحث في الرياضات أو التخصصات...",
        emptySearch: "لا توجد رياضات مطابقة لبحثك.",
        canonicalUnavailable:
          "سجل SportsCore المركزي فارغ. اطلب من المسؤول تشغيل بذرة SportsCore الإنتاجية المعتمدة قبل إعداد رياضات الأكاديمية.",
        disciplinesAndPrograms: "{disciplines} تخصص · {programs} برنامج",
      },
      config: {
        title: "تكوين الرياضة المختارة",
        selectedSport: "الرياضة المحددة",
        defaultDescription: "ربط رياضي معتمد · إعدادات المنشأة",
        tabs: {
          overview: "نظرة عامة على الرياضة",
          disciplines: "التخصصات",
          programs: "البرامج المرتبطة",
        },
        metrics: {
          disciplines: "التخصصات",
          programs: "البرامج",
          status: "الحالة",
        },
        supportedDisciplines: "التخصصات المعتمدة للرياضة",
        noDisciplines: "لا توجد تخصصات نشطة محملة لهذه الرياضة.",
        disciplineActive: "معتمد",
        canonicalNote:
          "إعدادات الرياضات تضبط استخدام الرياضات في الأكاديمية من كتالوج SportsCore المركزي وتبقى التقييمات التخصصية مستقلة.",
        selectPrompt: "الرجاء اختيار رياضة من السجل.",
        noProgramsSummary: "يوجد {count} برنامج نشط مرتبط بهذه الرياضة.",
      },
      status: {
        enabled: "مفعلة",
        disabled: "معطلة",
        active: "نشط",
      },
      dialog: {
        title: "إضافة وتفعيل رياضة معتمدة",
        subtitle: "البحث والتفعيل المباشر من كتالوج الرياضات السيادي دون تكرار.",
        searchPlaceholder: "بحث في الرياضات المعتمدة...",
        availableTitle: "الرياضات المتاحة للتفعيل ({count})",
        allEnabled: "جميع الرياضات المطابقة مفعلة بالفعل.",
        noMatches: "لا توجد رياضات معتمدة مطابقة لهذا البحث.",
        canonicalUnavailable:
          "لا توجد رياضات معتمدة متاحة. التحديث لا ينشئ التصنيف المركزي؛ يجب على المسؤول تشغيل بذرة SportsCore المعتمدة.",
        alreadyEnabledTitle: "الرياضات المفعلة مسبقاً ({count})",
        codeLabel: "الرمز: {code}",
      },
      confirm: {
        disableTitle: "تعطيل الرياضة",
        disableDescription:
          'هل تريد تعطيل رياضة "{name}" لهذه الأكاديمية؟ ستبقى البرامج الحالية قائمة دون إتاحة إنشاء عروض جديدة لها.',
        confirmDisable: "تعطيل الرياضة",
      },
      toast: {
        enabled: 'تم تفعيل رياضة "{name}" بنجاح وأصبحت متاحة في البرامج وتسجيل الرياضيين.',
        disabled: 'تم تعطيل رياضة "{name}" بنجاح في الأكاديمية.',
        loadFailed: "تعذر تحميل كتالوج إعدادات الرياضات.",
        actionFailed: "تعذر تحديث حالة الرياضة.",
      },
      unauthorized: {
        title: "غير مصرح",
        description: "ليس لديك صلاحية لإدارة إعدادات الرياضات في الأكاديمية.",
      },
    },
  },
};
