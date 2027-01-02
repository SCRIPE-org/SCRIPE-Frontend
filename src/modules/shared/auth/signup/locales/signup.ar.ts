export const ar = {
  signup: {
    createWorkspace: "أنشئ حساب مؤسستك",
    getStarted: "ابدأ مع سكرايب في أقل من دقيقتين",

    // تسميات خطوات المعالج
    steps: {
      organization: "نوع المؤسسة",
      plan: "الخطة",
      account: "الحساب",
      verify: "التحقق",
      workspace: "مساحة العمل",
      review: "المراجعة",
      setup: "الإعداد",
      welcome: "مرحباً",
    },
    stepper: {
      label: "تقدم التسجيل",
    },

    // الشريط العلوي الثابت
    header: {
      haveAccount: "هل لديك حساب بالفعل؟",
      signIn: "تسجيل الدخول",
    },

    // الهيكل — العناصر المشتركة عبر جميع مراحل المعالج الجديد
    shell: {
      themeToLight: "التبديل إلى الوضع الفاتح",
      themeToDark: "التبديل إلى الوضع الداكن",
      preview: "معاينة",
      institutions: "المؤسسات",
      enterprise: "المؤسسات الكبرى",
      enterpriseWorkspace: "مساحة عمل المؤسسة",
      poweredBy: "مدعوم من سكرايب",
      switchLanguage: "تغيير اللغة",
      langEn: "EN",
      langAr: "عربي",
      stepOfTotal: "الخطوة {{current}} من {{total}}",
      legalFooter: "إعداد آمن لمساحة العمل",
      privacy: "الخصوصية",
      terms: "الشروط",
      security: "الأمان",
    },

    // شاشة الترحيب (إعادة تصميم Elevate الجديدة — المرحلة F2)
    welcome: {
      // نصوص احتياطية فقط — المحتوى الحي يأتي من getWelcomeContent()، وتُعرض هذه
      // النصوص إذا تعذّر الوصول إلى نقطة المحتوى حتى لا تظهر الشاشة فارغة.
      eyebrow: "أنشئ مساحة عملك",
      headlineLine1: "أسّس",
      headlineLine2: "مؤسستك",
      headlineFallback: "انقل ناديك إلى SCRIPE",
      subcopyFallback: "أخبرنا عن مؤسستك وسنوصي لك بالخطة المناسبة. لا حاجة لبطاقة ائتمان.",
      ctaFallback: "ابدأ الآن",
      signIn: "تسجيل الدخول",
      freeExplore: "استكشف مجاناً",
      setupMinutes: "جاهز خلال دقائق",
      cancelAnytime: "إلغاء في أي وقت",
      trustedByFallback: "من الأندية والأكاديميات تعمل على SCRIPE",
      // تسميات الأقسام
      proofTitle: "موثوق به ممن يأخذون اللعبة على محمل الجد",
      complianceTitle: "مُدقّق ومتوافق",
      logosTitle: "يدعم فرقاً في مختلف القطاعات",
      // الحالات
      loadError: "تعذّر تحميل أحدث التفاصيل، لكن يمكنك المتابعة بأمان.",
      retry: "إعادة المحاولة",
      reassurance: "لا حاجة لبطاقة ائتمان للبدء.",
    },

    // عنصر نائب مؤقت للمراحل التي لم تُبنَ بعد (يُحذف بعد F1–F2)
    stub: {
      title: "قيد التجميع",
      body: "هذه الخطوة من تجربة التسجيل الجديدة قيد الإنشاء.",
      phaseLabel: "المرحلة: {{phase}}",
      back: "رجوع",
    },

    // الخطوة 1 — الخطة
    plan: {
      title: "اختر خطتك",
      subtitle: "حدد الخطة التي تناسب احتياجاتك",
      monthly: "شهري",
      annual: "سنوي",
      mo: "شهر",
      yr: "سنة",
      free: "مجاني",
      custom: "تسعير مخصص",
      startFree: "ابدأ مجاناً",
      choosePlan: "اختر {{plan}}",
      loadFailed: "فشل تحميل الخطط. يرجى المحاولة مرة أخرى.",
      contactSales: "تواصل مع المبيعات",
      compareAll: "قارن جميع المزايا",
      showComparison: "قارن بين جميع الخطط والمزايا",
      hideComparison: "إخفاء المقارنة",
      savePercent: "وفّر {{percent}}%",
      billedAnnually: "يُفوتر سنوياً",
      trialDays: "تجربة مجانية لمدة {{days}} يوم",
      freeTagline: "ابدأ مجاناً",
      allCategories: "الكل",
      included: "مشمول",
      notIncluded: "غير مشمول",
      categoryFilterLabel: "تصفية حسب القطاع",
      billingCycleLabel: "دورة الفوترة",
      compareTitle: "قارن جميع الخطط",
      compareSubtitle: "اطلع على ما تتضمنه كل خطة بالتفصيل",
      noFeatures: "لا توجد مزايا مُعدّة بعد. أضف مزايا من لوحة الإدارة.",
      noFeaturesData: "لا تتوفر بيانات مزايا لهذه الخطة بعد.",
      scrollToCompare: "مرر للأسفل لمقارنة جميع الميزات",
      comparePricesNote: "جميع الأسعار معروضة بالـ {{currency}}. الاشتراك السنوي يُدفع كدفعة واحدة.",
      feature: "الميزة",
      featureSingle: "ميزة",
      featurePlural: "ميزات",
      unlimited: "غير محدود",
      expandAll: "توسيع الكل",
      collapseAll: "طي الكل",
      expandSection: "توسيع القسم",
      collapseSection: "طي القسم",
      featuresCount: "{{count}} ميزات في {{categoriesCount}} فئات",
      featuresHeader: "الميزات",
      features: "الميزات",
      forever: "للأبد",
      currencyNote: "الأسعار بـ {{currency}}",
      currencyLockedNote: "الأسعار معروضة بـ {{currency}} بناءً على موقعك",
      currencyDetected: "تم اكتشاف العملة من موقعك",
      whyRecommended: "لماذا نوصي بهذه الخطة",
      detected: "مُكتشَف",
      searchCurrency: "ابحث عن عملة…",
      noCurrencyFound: "لا توجد عملة",
      selectCurrency: "اختر العملة",
      inheritanceText: "كل مميزات {{prevEditionName}}، بالإضافة إلى:",
      recommended: "موصى به لك",
      recommendedForYou: "موصى به لك",
      fxConvertedTooltip: "سعر تقريبي. يُحسب بالدولار الأمريكي عند الدفع.",
      approximateNote: "تقريباً",
      legacyFeatures: {
        basic: "المزايا الأساسية",
        singleUser: "مستخدم واحد",
        communitySupport: "دعم المجتمع",
      },
    },

    // مرحلة الخطط (إعادة تصميم Elevate — F4). مساحة منفصلة عن `plan` القديمة؛
    // نصوص الواجهة فقط — أسماء الإصدارات وتسميات المزايا تأتي من الـ API.
    plans: {
      title: "اختر الخطة التي تناسبك",
      subtitle:
        "الأسعار محددة حسب منطقتك وتُفوتر بعملتك المحلية. يمكنك تبديل القطاع أو دورة الفوترة في أي وقت.",
      industry: {
        prefix: "خطط لقطاع",
        ariaLabel: "اختر القطاع",
      },
      billing: {
        label: "دورة الفوترة",
        monthly: "شهري",
        annual: "سنوي",
        save: "وفّر {{percent}}%",
      },
      region: {
        line: "الأسعار بـ {{currency}} · {{country}}",
        lineNoCountry: "الأسعار بـ {{currency}}",
      },
      badge: {
        recommended: "موصى به لك",
        mostPopular: "الأكثر شيوعاً",
        bestValue: "أفضل قيمة",
      },
      price: {
        free: "مجاني",
        forever: "للأبد",
        custom: "مخصص",
        perMonth: "شهر",
        perYear: "{{price}} / سنة",
        approx: "تقريباً",
        approxTooltip: "سعر تقريبي. يُحسب بالدولار الأمريكي عند الدفع.",
      },
      cta: {
        free: "ابدأ مجاناً",
        trial: "ابدأ تجربة {{days}} يوم",
        subscribe: "اشترك — {{price}}/شهر",
        contactSales: "تواصل مع المبيعات",
      },
      feature: {
        unlimited: "غير محدود",
      },
      compare: {
        show: "قارن جميع المزايا",
        hide: "إخفاء المقارنة",
        title: "قارن جميع المزايا",
        subtitle: "كل حدّ وميزة، جنباً إلى جنب.",
        featuresColumn: "المزايا",
        close: "إغلاق المقارنة",
      },
      footer: {
        noHiddenFees: "بدون رسوم خفية",
        cancelAnytime: "إلغاء في أي وقت",
        secureCheckout: "دفع آمن",
      },
      error: {
        title: "تعذّر تحميل الخطط",
        body: "حدث ما قطع الاتصال. يرجى المحاولة مرة أخرى.",
        retry: "إعادة المحاولة",
      },
      empty: "لا توجد خطط متاحة لهذا القطاع بعد.",
    },

    // الخطوة 2 — الحساب
    account: {
      // إعادة تصميم Elevate (F5) — عنوان المرحلة وزر الإجراء المتكيّف
      stepChip: "الخطوة 2 من 5 — الحساب",
      heroLine1: "أسّس",
      heroLine2: "مؤسستك",
      heroSub: "أنشئ حسابك لإعداد مساحة عملك. ستكون مالك مساحة العمل لمؤسستك.",
      featSecure: "إعداد آمن بمعايير مؤسسية",
      featSecureDesc: "تبقى بياناتك خاصة ومحمية",
      featTeams: "مُصمّم للفرق والفروع",
      featTeamsDesc: "أدِر الأعضاء والمساحات والموارد في مكان واحد",
      featMinutes: "إعداد خلال دقائق",
      featMinutesDesc: "يمكنك دعوة فريقك بعد التحقق",
      activeChip: "نشط",
      planIncluded: "مختارة",
      title: "أنشئ حسابك",
      subtitle: "ستكون مالك مساحة العمل.",
      continueFree: "إنشاء الحساب",
      back: "رجوع",
      fullName: "الاسم الكامل",
      fullNamePlaceholder: "أحمد محمد",
      workEmail: "البريد الإلكتروني للعمل",
      emailPlaceholder: "ahmed@institution.edu",
      password: "كلمة المرور",
      passwordPlaceholder: "12 حرفاً على الأقل",
      acceptTerms: "أوافق على",
      termsOfService: "شروط الخدمة",
      privacyPolicy: "سياسة الخصوصية",
      and: "و",
      continue: "متابعة",
      alreadyHaveAccount: "لديك حساب بالفعل؟",
      signIn: "تسجيل الدخول",
      trustCue: "تشفير 256 بت · لا حاجة لبطاقة ائتمان",
      passwordStrength: {
        veryWeak: "ضعيفة جداً",
        weak: "ضعيفة",
        fair: "مقبولة",
        good: "جيدة",
        strong: "قوية",
      },
    },

    // قوة كلمة المرور
    password: {
      veryWeak: "ضعيفة جداً",
      weak: "ضعيفة",
      fair: "مقبولة",
      strong: "قوية",
      veryStrong: "قوية جداً",
    },

    // الخطوة 3 — التحقق
    verification: {
      heroLine1: "رمز واحد.",
      heroLine2: "وتفتح مؤسستك.",
      heroSub: "أدخل الرمز المكون من 6 أرقام المرسل إلى بريدك لتأكيد حسابك وفتح مساحة عمل مؤسستك.",
      trustSecure: "تحقق آمن",
      trustProtected: "بياناتك تبقى محمية",
      trustInstitutions: "مُصمّم للمؤسسات",
      didntReceive: "لم يصلك الرمز؟",
      codeExpiresNote: "تنتهي صلاحية هذا الرمز خلال 10 دقائق. لا تشاركه مع أحد.",
      title: "تحقق من بريدك الإلكتروني",
      sentCode: "أرسلنا رمز تحقق مكوناً من 6 أرقام إلى",
      enterCode: "يرجى إدخال الرمز المكون من 6 أرقام.",
      verifyAndContinue: "تحقق ومتابعة",
      resendCode: "إعادة إرسال الرمز",
      resendIn: "إعادة الإرسال خلال {{seconds}} ثانية",
      back: "رجوع",
      invalidCode: "رمز غير صالح أو منتهي الصلاحية. يرجى المحاولة مرة أخرى.",
      verificationFailed: "فشل التحقق. يرجى المحاولة مرة أخرى.",
      // إعادة تصميم Elevate (F6)
      codeInputLabel: "أدخل رمز التحقق المكون من 6 أرقام",
      changeEmail: "تغيير البريد الإلكتروني",
    },

    // الخطوة 4 — مساحة العمل
    workspace: {
      heroLine1: "سمِّ",
      heroLine2: "مؤسستك.",
      heroSub: "جهّز مساحة العمل التي ستستضيف مؤسستك وأعضاءك وسجلاتك. يمكنك تعديل الهوية لاحقاً.",
      trustPrivate: "مساحة عملك خاصة وآمنة.",
      trustPrivateDesc: "فقط الأعضاء المدعوون يمكنهم الوصول إليها.",
      title: "إعداد مساحة العمل",
      subtitle: "هكذا ستظهر مؤسستك عبر سكرايب.",
      orgName: "اسم المؤسسة",
      orgNamePlaceholder: "نادي النيل الرياضي",
      workspaceUrl: "عنوان مساحة العمل",
      subdomainPlaceholder: "nile",
      createWorkspace: "إنشاء مساحة العمل",
      subdomainTaken: "هذا النطاق الفرعي مأخوذ بالفعل.",
      subdomainReserved: "هذا النطاق الفرعي محجوز.",
      subdomainInvalid: "صيغة غير صالحة. استخدم أحرفاً صغيرة وأرقاماً وشرطات.",
      trySuggestion: 'جرّب "{{suggestion}}"؟',
      operationalUsername: "اسم مستخدم المسؤول",
      operationalUsernamePlaceholder: "user",
      usernameHint: "اسم مستخدم تسجيل الدخول النهائي سيكون: ",
      back: "رجوع",
      // إعادة تصميم Elevate (F7)
      continue: "متابعة",
      subdomainAvailableShort: "متاح — هذا العنوان جاهز للاستخدام.",
      previewLabel: "معاينة رابط مساحة العمل: {{url}}",
      uploadLogo: "رفع الشعار",
      logoSpec: "PNG أو SVG أو JPEG أو WebP، حتى 2 ميجابايت",
      logoPreview: "معاينة الشعار",
      logoPreviewHint: "معاينة محلية — يكتمل الرفع داخل إعدادات مساحة العمل.",
      logoTooLarge: "يجب أن يكون حجم الشعار 2 ميجابايت أو أقل.",
      logoInvalidType: "اختر صورة بصيغة PNG أو SVG أو JPEG أو WebP.",
      logoReplace: "استبدال",
      logoUpload: "رفع",
      logoRemove: "إزالة",
      brandColor: "لون العلامة التجارية",
      brandColorSuffix: "هو لون علامتك التجارية الأساسي.",
      byContinuing: "بالمتابعة، فإنك توافق على",
      colors: {
        lime: "ليموني",
        graphite: "جرافيت",
        silver: "فضي",
        white: "أبيض",
        slate: "رمادي داكن",
        navy: "كحلي",
      },
    },

    // الخطوة 6 — الإعداد
    provisioning: {
      creatingWorkspace: "إنشاء مساحة العمل",
      settingDefaults: "إعداد الافتراضيات",
      registeringAccount: "تسجيل حسابك",
      configuringPermissions: "إعداد الصلاحيات",
      almostReady: "أوشك الانتهاء…",
      usuallyTakes: "يستغرق ذلك عادةً بضع ثوانٍ",
    },

    // الخطوة 7 — الإكمال
    complete: {
      welcomeTitle: "مؤسستك أصبحت مفتوحة.",
      workspaceReady: "مساحة العمل {{name}} نشطة وجاهزة.",
      workspaceLiveAt: "مساحة عملك متاحة الآن على",
      workspaceSignInHint: "سجّل الدخول بحساب المالك لدعوة فريقك وإعداد فروعك.",
      inviteTeam: "ادعُ أعضاء فريقك",
      customizeBranding: "خصّص هوية العلامة التجارية",
      exploreModules: "استكشف الوحدات والمزايا",
      redirecting: "جارٍ التحويل…",
      goToWorkspace: "الانتقال لتسجيل الدخول",
      backToStart: "العودة للبداية",
    },

    // عام
    common: {
      back: "رجوع",
      optional: "اختياري",
      backLabel: "العودة إلى السؤال السابق",
      loading: "جاري التحميل...",
    },

    // أخطاء
    errors: {
      fullNameRequired: "يرجى إدخال اسمك الكامل.",
      fullNameMin: "يرجى إدخال اسمك الكامل.",
      fullNameMax: "يجب ألا يتجاوز الاسم 100 حرف.",
      emailRequired: "يرجى إدخال عنوان بريدك الإلكتروني.",
      emailInvalid: "يرجى إدخال عنوان بريد إلكتروني صالح.",
      passwordMinLength: "يجب أن تكون كلمة المرور 12 حرفاً على الأقل.",
      passwordUppercase: "أضف حرفاً كبيراً واحداً على الأقل.",
      passwordLowercase: "أضف حرفاً صغيراً واحداً على الأقل.",
      passwordNumber: "أضف رقماً واحداً على الأقل.",
      termsRequired: "يجب الموافقة على شروط الخدمة.",
      workspaceNameRequired: "يرجى إدخال اسم مساحة العمل.",
      workspaceNameMin: "يجب أن يكون اسم مساحة العمل حرفين على الأقل.",
      workspaceNameMax: "يجب ألا يتجاوز اسم مساحة العمل 100 حرف.",
      subdomainMinLength: "يجب أن يكون النطاق الفرعي 3 أحرف على الأقل.",
      subdomainMaxLength: "يجب ألا يتجاوز النطاق الفرعي 63 حرفاً.",
      subdomainFormat: "استخدم أحرفاً إنجليزية صغيرة وأرقاماً وشرطات.",
      subdomainUnavailable: "يرجى اختيار نطاق فرعي متاح.",
      usernameMax: "يجب ألا يتجاوز اسم المستخدم 50 حرفاً.",
      timezoneRequired: "يرجى اختيار المنطقة الزمنية.",
      companyMax: "يجب ألا يتجاوز اسم الشركة 200 حرف.",
      noteMax: "يجب ألا تتجاوز الملاحظة 1000 حرف.",
      phoneInvalid: "يرجى إدخال رقم هاتف صالح.",
      emailVerificationExpired: "انتهت صلاحية التحقق من البريد. يرجى العودة والتحقق مرة أخرى.",
      signupFailed: "فشل التسجيل. يرجى المحاولة مرة أخرى.",
      domainRestrictionTitle: "التسجيل مقيد",
      domainRestrictionDescription:
        "التسجيل متاح فقط على المنصة الرئيسية. يرجى زيارة نطاق المنصة للتسجيل.",
      domainRestrictionLinkText: "الذهاب إلى صفحة التسجيل الرئيسية",
    },

    // حقوق النشر
    copyright: "جميع الحقوق محفوظة",

    // الخطوة 0 — الفئة
    category: {
      title: "ما الذي يصف مؤسستك بشكل أفضل؟",
      subtitle: "سنعرض لك الخطط المناسبة لصناعتك.",
      allIndustries: "جميع الصناعات",
      continue: "متابعة",
      fromPrice: "من {{price}}/شهر",
      freeAvailable: "خطة مجانية متاحة",
      notSure: "لست متأكداً؟ ابدأ بالعامة",
      skipButton: "تخطي - اعرض جميع الخطط",
    },

    // الخطوة 0b — الاستكشاف الذكي (3 أسئلة تحاورية)
    discovery: {
      badge: "اكتشاف ذكي · نجد لك الخطة المثالية",
      loadError: "تعذر تحميل الأسئلة. يمكنك تخطيها والانتقال مباشرة إلى الخطط.",
      // عناوين الأسئلة (تأثير الكتابة المتحركة)
      seePlans: "اكتشف الخطط المناسبة لك",
      q1Title: "ما طبيعة عملك؟",
      q2Title: "كم حجم فريقك؟",
      q3Title: "ما أهم شيء بالنسبة لك؟",

      // العناوين الفرعية
      q1Sub: "سنخصص توصيات الخطط لتناسب قطاع عملك.",
      q2Sub: "سنطابق الميزات والحصص مع حجم فريقك.",
      q3Sub: "سنبرز الميزة الأهم بالنسبة لك في خطتك الموصى بها.",

      // إجراءات التخطي
      skipQ: "تخطي · سأختار لاحقاً",
      skipToPlans: "تخطي · أرني الخطط",
      skipAll: "تخطي جميع الأسئلة · اذهب مباشرة إلى الخطط",
      q3Confirm: "تم · أظهر خطتي",
      q3MaxReached: "تم تحديد ٣ من ٣ (الحد الأقصى)",
      q3Count: "تم تحديد {{count}} من {{max}}",
      q3GroupLabel: "اختر أهم أولوياتك (حتى ٣)",
      selected: "محدد",
      limitReached: "تم الوصول للحد الأقصى",
      q3ConfirmLabel: "تأكيد الأولويات ورؤية الخطة الموصى بها",
      skipToPlansLabel: "تخطي الأولويات والانتقال مباشرة إلى الخطط",

      // س2 — تسميات حجم الفريق
      teamSize: {
        solo: "منفرد",
        soloSub: "أنا وحدي",
        small: "صغير",
        smallSub: "٢ – ١٠ أشخاص",
        medium: "متوسط",
        mediumSub: "١١ – ٥٠ شخصاً",
        growing: "نامٍ",
        growingSub: "٥١ – ٢٠٠ شخص",
        enterprise: "مؤسسي",
        enterpriseSub: "٢٠٠+ شخص",
      },

      // س3 — تسميات الأولويات (عامة)
      priority: {
        analytics: "التحليلات والرؤى",
        automation: "الأتمتة وسير العمل",
        security: "الأمان والامتثال",
        collaboration: "تعاون الفريق",
        integrations: "التكاملات وواجهات API",
        support: "دعم العملاء",
        speed: "السرعة والأداء",
        customization: "التخصيص",
        // خاص بـ ERP
        multiTenant: "متعدد المستأجرين",
        compliance: "الامتثال التنظيمي",
        apiAccess: "الوصول لواجهة API",
        whiteLabel: "العلامة البيضاء",
        sso: "الدخول الأحادي (SSO)",
        // خاص بالرعاية الصحية
        hipaa: "امتثال HIPAA",
        patientData: "أمان بيانات المرضى",
        audit: "سجلات التدقيق",
        dedicatedSupport: "دعم مخصص",
      },

      // تلميح التوصية (يظهر قبل السؤال الثالث)
      hint: {
        free: "المجانية",
        pro: "برو",
        ultra: "ألترا",
        enterprise: "المؤسسية",
        message: "بناءً على ملفك، سنبرز خطة {{plan}} لك.",
      },

      // مؤشر حالة التقييم الذكي
      scoring: "نجد أفضل خطة لك…",

      // تسميات التنقل / الحالة (Task 32)
      skip: "تخطي",
      pickUpTo: "اختر حتى {{max}}",
      next: "التالي",
      back: "رجوع",
      loading: "جارٍ تحميل الأسئلة...",
      error: "تعذّر تحميل الأسئلة",
      retry: "حاول مرة أخرى",

      // ── مرحلة الاكتشاف التكيّفية (إعادة تصميم Elevate — F3) ────────────────
      // نصوص الواجهة فقط؛ نص الأسئلة والخيارات يصل مترجماً من الـ API.
      stage: {
        eyebrow: "الاستكشاف",
        progressLabel: "تقدّم الاكتشاف",
        next: "التالي",
        back: "رجوع",
        skipStep: "تخطّي هذا",
        skipAll: "تخطّي إلى الخطط",
        skipToPlans: "تخطّي إلى الخطط",
        seePlans: "اعرض خطتي",
        topPriority: "الأهم",
        selected: "محدد",
        select: "اختيار",
        changeAnytime: "يمكنك تغيير هذا في أي وقت.",
        benefitTailored: "إعداد مخصص",
        benefitModules: "وحدات ملائمة",
        benefitData: "بياناتك بطريقتك",

        // المعاينة الحيّة للملف (العمود الجانبي / مضمّنة على الجوال)
        profileTitle: "ملفك",
        profileEmpty: "أجب عن بضعة أسئلة وسنصمّم خطة تناسب طريقة عملك.",
        profileBuilding: "إليك ما لدينا حتى الآن.",
        profileTease: "سنستخدم هذا لنوصي بالخطة الأنسب لك.",

        // استرداد الخطأ / الحالة الفارغة
        errorTitle: "تعذّر تحميل الأسئلة",
        errorBody: "حدث ما قاطع الاتصال. حاول مرة أخرى، أو انتقل مباشرة إلى الخطط.",
        retry: "حاول مرة أخرى",
      },
    },

    // تواصل مع المبيعات
    contactSales: {
      title: "تحدث مع فريق المبيعات",
      subtitle: "أخبرنا عن فريقك وسنصمم خطة تناسبك.",
      interested: "مهتم بـ:",
      company: "اسم الشركة",
      companyPlaceholder: "شركة أكمي",
      companyRequired: "يرجى إدخال اسم شركتك.",
      companySize: "حجم الشركة",
      noteLabel: "هل هناك ما تود مشاركته؟",
      notePlaceholder: "الجدول الزمني، المتطلبات المحددة، التكاملات التي تحتاجها…",
      cta: "طلب عرض توضيحي",
      successTitle: "سنتواصل معك قريباً!",
      successSubtitle: "سيتواصل معك فريق المبيعات خلال ١–٢ أيام عمل.",
      fallback: "أو راسلنا على {{email}}",
      backToPlans: "رجوع إلى الخطط",
      phone: "رقم الهاتف",
      phonePlaceholder: "+966 55 000 0000",
      whatsNext: "ما الذي سيحدث بعد ذلك",
      next1: "يراجع فريقنا متطلباتك",
      next2: "ستتلقى دعوة لعرض توضيحي مخصص",
      next3: "تسعير مخصص يناسب عملك",
      yourAnswers: "ملفك الشخصي",
      people: "أشخاص",
    },

    // الخطوة 5 — المراجعة
    review: {
      freeTitle: "أنت جاهز!",
      freeSubtitle: "راجع تفاصيلك وأنشئ مساحة عملك.",
      createWorkspace: "أنشئ مساحة عملك",
      trialTitle: "ابدأ تجربتك المجانية لمدة {{days}} يوم",
      trialSubtitle: "أضف بطاقة في صفحة الدفع الآمنة - لن يتم خصم أي مبلغ خلال التجربة.",
      trialStarts: "تجربة مجانية لمدة {{days}} يوم - تبدأ عند إتمام الدفع",
      thenPrice: "ثم {{price}}/{{cycle}}",
      cancelAnytime: "إلغاء في أي وقت",
      reminder: "سنذكّرك قبل 3 أيام من أي رسوم",
      startTrialCta: "ابدأ التجربة المجانية - تابع إلى الدفع الآمن",
      checkoutTitle: "راجع خطتك",
      checkoutSubtitle: "يرجى تأكيد تفاصيلك قبل الانتقال إلى الدفع الآمن.",
      billedTotal: "يُفوتر اليوم",
      checkoutCta: "تابع إلى الدفع الآمن",
      planLabel: "الخطة",
      billingLabel: "الفوترة",
      workspaceLabel: "مساحة العمل",
      accountLabel: "الحساب",
      perMonth: "شهر",
      perYear: "سنة",
      editPlan: "تعديل الخطة",
      launchWorkspace: "أطلق مساحة عملك",
      goToCheckout: "الانتقال إلى الدفع",
      changePlan: "تغيير الخطة",
      promoHint: "هل لديك رمز ترويجي؟ طبّقه في صفحة الدفع الآمنة.",
      paymentPageNote: "ستتم إعادة توجيهك إلى صفحة دفع آمنة باللغة الإنجليزية.",
      checkoutCanceled: "تم إلغاء الدفع - يمكنك المحاولة مرة أخرى أو تغيير خطتك.",
      dismiss: "إغلاق",
      // إعادة التصميم (F8) — نص زر الإجراء حسب وضع الدفع
      createWorkspaceCta: "إطلاق مساحة العمل",
      startTrialShortCta: "ابدأ التجربة",
      subscribeCta: "اشترك — {{price}}",
      verified: "تم التحقق",
      noCardRequired: "لا حاجة لبطاقة",
      byLaunching: "بإطلاق مساحة العمل، فإنك توافق على",
    },

    // صفحة الإنهاء (بعد Stripe)
    finalize: {
      processing: "جارٍ إعداد مساحة عملك…",
      waiting: "جارٍ تأكيد الدفع مع مزود الدفع.",
      slow: "يكتمل هذا عادةً خلال 15 دقيقة - سنرسل لك رابط الوصول بالبريد.",
      paymentConfirmed: "تم تأكيد الدفع!",
      opening: "جارٍ فتح مساحة عملك…",
      successTitle: "مساحة عملك جاهزة!",
      redirecting: "جارٍ نقلك إلى لوحة التحكم…",
      directSuccessTitle: "تم تأكيد الدفع",
      directSuccessSubtitle:
        "تم تجهيز مساحة عملك. تحقق من بريدك الإلكتروني للحصول على رابط الإعداد الآمن.",
      reviewRequiredTitle: "تم استلام الدفع - يحتاج إلى مراجعة",
      reviewRequiredSubtitle:
        "تم تحصيل الدفع لكن لم نتمكن من إكمال التفعيل تلقائياً. يمكن للدعم المطابقة باستخدام المرجع أدناه.",
      supportReference: "مرجع الدعم: {{reference}}",
      failed: "لم يكتمل التسجيل. لم يتم خصم أي مبلغ من بطاقتك.",
      expired: "انتهت صلاحية هذا الرابط.",
      startAgain: "ابدأ تسجيلاً جديداً - لم يتم خصم أي مبلغ",
      consumedTitle: "اكتمل التسجيل مسبقاً",
      consumedSubtitle: "مساحة عملك جاهزة - سجّل الدخول باستخدام بياناتك.",
      changePlan: "تغيير الخطة",
      timeoutTitle: "يستغرق الأمر وقتاً أطول من المعتاد",
      timeoutSubtitle: "لا يزال الإعداد جارياً. سنرسل لك رابط مساحة العمل بمجرد اكتمالها.",
    },

    // دورة الفوترة
    billing: {
      monthly: "شهري",
      yearly: "سنوي",
    },

    // نافذة استئناف التسجيل
    resume: {
      title: "استئناف تسجيلك",
      subtitle: "لديك جلسة تسجيل معلقة. هل تريد المتابعة؟",
      pendingPlan: "الخطة المعلقة: {{plan}}",
      pendingPlanLabel: "الخطة المعلقة",
      continue: "متابعة التسجيل",
      changePlan: "اختيار خطة مختلفة",
      startFresh: "البدء من جديد",
    },
    activate: {
      title: "تفعيل مساحة العمل",
      subtitle: "مساحة عملك مغلقة حالياً بسبب تعذر الدفع أو انتهاء صلاحية جلسته.",
      retryCheckout: "إعادة محاولة الدفع",
      changePlan: "تغيير الخطة / خفضها",
      signOut: "تسجيل الخروج",
      or: "أو",
      contactSupport: "إذا كنت تعتقد أن هذا خطأ، يرجى التواصل مع الدعم.",
      downgradeFree: "خفض الخطة إلى مجانية للتفعيل الفوري",
      confirmDowngradeTitle: "التحويل للخطة المجانية",
      confirmDowngradeText:
        "هل أنت متأكد من التحويل للخطة المجانية؟ ستفقد الوصول إلى الميزات المتقدمة، ولكن سيتم تفعيل مساحة عملك فوراً.",
      confirmDowngradeCta: "نعم، التحويل",
      cancel: "إلغاء",
      processing: "جاري العمل...",
    },
  },

  // ── أسباب التوصية ────────────────────────────────────────────────────────
  // مساحة أسماء علوية (شقيقة لـ signup): الخادم يرسل مفاتيح "recommendation.reason.*"
  // المجردة من GET /auth/signup/recommendation وتُعرض كما هي على بطاقة الخطة.
  recommendation: {
    reason: {
      scored: "مُختار بناءً على ملفك",
      catalog_empty: "نقطة انطلاق ممتازة — يمكنك تغيير الخطة في أي وقت",
      team: {
        solo: "مناسب للمؤسس الفردي",
        small: "يناسب فريقًا صغيرًا",
        medium: "ينمو مع فريقك المتنامي",
        large: "مصمم للفرق الكبيرة",
        enterprise: "جاهز لمستوى المؤسسات",
        unknown: "مرن لأي حجم فريق",
      },
      priority: {
        security: "يلبي احتياجات الأمان والامتثال لديك",
        scale: "يتعامل مع احتياجات التوسع وواجهات API",
        support: "يشمل مستوى الدعم الذي تريده",
      },
      vertical_match: "مُصمم خصيصًا لمجال عملك",
    },
  },
};
