export type LegalPageId = "terms" | "privacy" | "security";

export type LegalInlineNode =
  | string
  | { b: string }
  | { mailto: string }
  | { link: { href: string; label: string } };

export type LegalBlock =
  | { kind: "p"; nodes: LegalInlineNode[] }
  | { kind: "ul"; items: LegalInlineNode[][] };

export interface LegalSection {
  id: string;
  title: string;
  blocks: LegalBlock[];
}

export interface LegalDocument {
  id: LegalPageId;
  eyebrow: string;
  title: string;
  lead: string;
  version: string;
  contactLabel: string;
  contactEmail: string;
  noteTitle: string;
  noteBody: string;
  tocTitle: string;
  sections: LegalSection[];
  crossTitle: string;
  crossBody: string;
  crossCta: string;
  crossHref: string;
  backLabel: string;
  copyright: string;
  footerLabels: {
    terms: string;
    privacy: string;
    security: string;
  };
  navAriaLabel: string;
}

const CONTACT_EMAIL = "support@scripe.org";

const TERMS_EN: LegalDocument = {
  id: "terms",
  eyebrow: "SCRIPE Legal",
  title: "Terms of Service",
  lead: "These Terms govern access to SCRIPE — the modular, multi-tenant operating platform institutions run their venues, academies, and operations on.",
  version: "Version 1.0 · 2 January 2027",
  contactLabel: "Questions:",
  contactEmail: CONTACT_EMAIL,
  noteTitle: "Written for SCRIPE institutions",
  noteBody:
    "These pages reflect how SCRIPE actually works — multi-tenant workspaces, plan-based billing, institution-owned data, and governed branding. Questions: support@scripe.org.",
  tocTitle: "On this page",
  crossTitle: "Privacy Policy",
  crossBody: "How we handle personal data — roles, security, retention, and your rights.",
  crossCta: "Read the Privacy Policy",
  crossHref: "/privacy",
  backLabel: "Back",
  copyright: "© 2027 Scripe Enterprise",
  footerLabels: { terms: "Terms", privacy: "Privacy", security: "Security" },
  navAriaLabel: "Legal documents",
  sections: [
    {
      id: "terms-1",
      title: "The service",
      blocks: [
        {
          kind: "p",
          nodes: [
            "SCRIPE is a ",
            { b: "modular, multi-tenant operating platform" },
            " for sports and related businesses. Depending on the plan and modules selected, it may include Venue, Academy, Football Intelligence, and Club bundles, as well as general-business and ERP modules where offered.",
          ],
        },
        {
          kind: "p",
          nodes: [
            "Access is provided as ",
            { b: "software-as-a-service" },
            " through ",
            { b: "admin.scripe.org" },
            ", tenant subdomains, and verified custom domains. Each institution works inside its own workspace, with governed branding — its name, logo, approved colours, and domain — presented alongside SCRIPE.",
          ],
        },
        {
          kind: "p",
          nodes: [
            "Modules, features, and limits vary by plan. Features identified as beta, preview, or early access may change or be withdrawn before general release.",
          ],
        },
      ],
    },
    {
      id: "terms-2",
      title: "Accounts & workspaces",
      blocks: [
        {
          kind: "p",
          nodes: [
            "Signup is available ",
            { b: "only through SCRIPE" },
            ". The person who creates a workspace is its ",
            { b: "owner" },
            " and is responsible for its users, roles, and permissions, and for everything done under accounts they invite or approve.",
          ],
        },
        {
          kind: "p",
          nodes: [
            "A registered account does not by itself grant entitlement, a tenant, or a role. Access follows the selected plan, workspace approval, and the role assigned inside the workspace. Invitations are separate from signup and never elevate a role on their own.",
          ],
        },
        {
          kind: "p",
          nodes: [
            "You are responsible for safeguarding your credentials — passwords, passkeys, magic links, one-time codes, and API keys — and for notifying us promptly at ",
            { mailto: CONTACT_EMAIL },
            " if you suspect unauthorised access. Sign-in methods such as passkeys, phone or QR codes, and enterprise SSO remain subject to the workspace's security policy.",
          ],
        },
      ],
    },
    {
      id: "terms-3",
      title: "Plans, trials & billing",
      blocks: [
        {
          kind: "p",
          nodes: [
            "Plans, limits, and prices are shown at signup in the billing currency (",
            { b: "EGP" },
            " where applicable). Limits may cover branches, admins, CRM leads, storage, API requests, email and SMS messaging, AI credits, webhooks, custom domains, and audit-log retention.",
          ],
        },
        {
          kind: "p",
          nodes: [
            "Paid plans ",
            { b: "renew until cancelled" },
            ". A trial converts to a paid plan only as stated at checkout. Fees are non-refundable except where required by law or expressly stated otherwise; taxes may apply where required.",
          ],
        },
        {
          kind: "p",
          nodes: [
            "We may change prices with ",
            { b: "advance notice" },
            "; changes apply at renewal, never retroactively to a period already paid. If payment fails, we may restrict or suspend the workspace after notice, until the balance is settled.",
          ],
        },
      ],
    },
    {
      id: "terms-4",
      title: "Customer data",
      blocks: [
        {
          kind: "p",
          nodes: [
            "The institution ",
            { b: "owns its workspace data" },
            " — members, players, bookings, payment records, and content it enters or uploads. SCRIPE processes that data only to provide, secure, and improve the service, as described in the Privacy Policy.",
          ],
        },
        {
          kind: "p",
          nodes: [
            "The institution is responsible for having the lawful basis and consents needed for the data it enters, including data about minors enrolled through its programmes.",
          ],
        },
        {
          kind: "p",
          nodes: [
            "On termination, ",
            { b: "export is available for a reasonable period" },
            ", after which workspace data is deleted in line with the Privacy Policy and the workspace's retention settings. Backups cycle out on a fixed schedule.",
          ],
        },
      ],
    },
    {
      id: "terms-5",
      title: "Acceptable use",
      blocks: [
        { kind: "p", nodes: ["You agree not to:"] },
        {
          kind: "ul",
          items: [
            ["use SCRIPE for any unlawful purpose, or upload content you have no right to share;"],
            [
              "bypass or attempt to bypass tenancy isolation, permissions, SSO, or other security controls;",
            ],
            ["scrape, probe, or reverse engineer the platform except as permitted by law;"],
            [
              "interfere with other tenants, overload the platform, or circumvent plan limits, API rate limits, or messaging quotas;",
            ],
            ["send spam or unlawful communications through SCRIPE messaging tools."],
          ],
        },
        {
          kind: "p",
          nodes: [
            "Agents and AI features act ",
            { b: "within workspace permissions and human-approval rules" },
            ". They never bypass domain rules, and the workspace owner remains responsible for actions approved inside the workspace.",
          ],
        },
      ],
    },
    {
      id: "terms-6",
      title: "Third parties & integrations",
      blocks: [
        {
          kind: "p",
          nodes: [
            "Connectors, payment providers, identity providers (SSO / SAML / OIDC), messaging services, and AI providers are subject to ",
            { b: "their own terms" },
            ". Enabling an integration authorises the data exchange that integration requires.",
          ],
        },
        {
          kind: "p",
          nodes: [
            "Through SCRIPE Connect, workspaces may use APIs, webhooks, and API keys within plan limits. You are responsible for keys issued to your workspace, for the systems you connect, and for revoking access when it is no longer needed.",
          ],
        },
        {
          kind: "p",
          nodes: [
            "We are not responsible for third-party services we do not control, but we will use reasonable efforts to keep supported integrations working as described.",
          ],
        },
      ],
    },
    {
      id: "terms-7",
      title: "Availability & support",
      blocks: [
        {
          kind: "p",
          nodes: [
            "We aim for high availability but ",
            { b: "do not guarantee uninterrupted service" },
            ". Planned maintenance is announced where practical, and we will communicate material incidents through the product or by email.",
          ],
        },
        {
          kind: "p",
          nodes: [
            "Support is available at ",
            { mailto: CONTACT_EMAIL },
            ". Response targets, service credits, or dedicated support apply only where a plan or written agreement expressly provides them.",
          ],
        },
      ],
    },
    {
      id: "terms-8",
      title: "Intellectual property",
      blocks: [
        {
          kind: "p",
          nodes: [
            "SCRIPE, its software, brand, and documentation remain ours. Customer content and tenant branding remain the customer's. Governed branding — name, logo, approved colours, and domain — does not transfer any SCRIPE rights.",
          ],
        },
        {
          kind: "p",
          nodes: [
            "You grant us the limited rights needed to host, process, and display customer content in order to operate the service. If you send us suggestions or feedback, we may use them to improve SCRIPE without obligation to you.",
          ],
        },
      ],
    },
    {
      id: "terms-9",
      title: "Suspension & termination",
      blocks: [
        {
          kind: "p",
          nodes: [
            "We may suspend access for ",
            { b: "material breach, security risk, or non-payment" },
            ", with notice where practical. Where the risk allows, we will give a reasonable opportunity to cure before suspension becomes termination.",
          ],
        },
        {
          kind: "p",
          nodes: [
            "Either party may terminate in line with the plan terms. Accrued fees remain due. After termination, the export and deletion process in Section 4 applies, and clauses that by their nature should survive — including customer data, intellectual property, liability, and governing law — continue to apply.",
          ],
        },
      ],
    },
    {
      id: "terms-10",
      title: "Liability",
      blocks: [
        {
          kind: "p",
          nodes: [
            "To the extent permitted by law, each party's total liability arising from these Terms is limited to the ",
            { b: "fees paid in the 12 months before the claim" },
            ". Neither party is liable for indirect or consequential loss, including lost profits or lost data, except where such loss results from a breach of Section 4 or 5.",
          ],
        },
        {
          kind: "p",
          nodes: [
            'The service is provided on an "as available" basis; we disclaim warranties to the extent permitted by law. Nothing in these Terms limits liability that cannot be limited by law.',
          ],
        },
      ],
    },
    {
      id: "terms-11",
      title: "Changes to these Terms",
      blocks: [
        {
          kind: "p",
          nodes: [
            "We may update these Terms as the platform evolves. ",
            { b: "Material changes are announced in-product or by email before taking effect." },
            " Continued use after the effective date is acceptance of the updated Terms; if you do not agree, you may cancel before they take effect.",
          ],
        },
      ],
    },
    {
      id: "terms-12",
      title: "Governing law & contact",
      blocks: [
        {
          kind: "p",
          nodes: [
            "These Terms are between the customer and ",
            { b: "Scripe Enterprise" },
            ", the provider of the SCRIPE platform.",
          ],
        },
        {
          kind: "p",
          nodes: ["Questions about these Terms: ", { mailto: CONTACT_EMAIL }, "."],
        },
      ],
    },
  ],
};

const TERMS_AR: LegalDocument = {
  id: "terms",
  eyebrow: "الشؤون القانونية في SCRIPE",
  title: "شروط الخدمة",
  lead: "تحكم هذه الشروط الوصول إلى SCRIPE — منصة التشغيل المعيارية متعددة المستأجرين التي تُدير المؤسسات عبرها منشآتها وأكاديمياتها وعملياتها.",
  version: "الإصدار 1.0 · 2 يناير 2027",
  contactLabel: "للاستفسارات:",
  contactEmail: CONTACT_EMAIL,
  noteTitle: "مُصاغة لمؤسسات SCRIPE",
  noteBody:
    "تعكس هذه الصفحات كيف تعمل SCRIPE فعلياً — مساحات عمل متعددة المستأجرين، وفوترة حسب الباقة، وبيانات مملوكة للمؤسسة، وهوية بصرية محكومة. للاستفسارات: support@scripe.org.",
  tocTitle: "في هذه الصفحة",
  crossTitle: "سياسة الخصوصية",
  crossBody: "كيف نتعامل مع البيانات الشخصية — الأدوار، والأمان، والاحتفاظ، وحقوقك.",
  crossCta: "اقرأ سياسة الخصوصية",
  crossHref: "/privacy",
  backLabel: "رجوع",
  copyright: "© 2027 Scripe Enterprise",
  footerLabels: { terms: "الشروط", privacy: "الخصوصية", security: "الأمان" },
  navAriaLabel: "الوثائق القانونية",
  sections: [
    {
      id: "terms-1",
      title: "الخدمة",
      blocks: [
        {
          kind: "p",
          nodes: [
            "تُعد SCRIPE ",
            { b: "منصة تشغيل معيارية متعددة المستأجرين" },
            " للمؤسسات الرياضية والأنشطة المرتبطة بها. وبحسب الباقة والوحدات المختارة، قد تشمل حزم المنشآت والأكاديميات وذكاء كرة القدم والأندية، إضافةً إلى وحدات الأعمال العامة وERP عند توفرها.",
          ],
        },
        {
          kind: "p",
          nodes: [
            "يُتاح الوصول بنموذج ",
            { b: "البرمجيات كخدمة (SaaS)" },
            " عبر ",
            { b: "admin.scripe.org" },
            " والنطاقات الفرعية للمستأجرين والنطاقات المخصصة الموثّقة. تعمل كل مؤسسة داخل مساحة عمل مستقلة بهوية بصرية محكومة — الاسم والشعار والألوان المعتمدة والنطاق — معروضة بجانب SCRIPE.",
          ],
        },
        {
          kind: "p",
          nodes: [
            "تختلف الوحدات والمزايا والحدود حسب الباقة. وقد تتغير المزايا المصنفة كتجريبية أو معاينة أو وصول مبكر أو تُسحب قبل الإطلاق العام.",
          ],
        },
      ],
    },
    {
      id: "terms-2",
      title: "الحسابات ومساحات العمل",
      blocks: [
        {
          kind: "p",
          nodes: [
            "يتاح إنشاء الحساب ",
            { b: "حصراً عبر SCRIPE" },
            ". الشخص الذي يُنشئ مساحة العمل هو ",
            { b: "مالكها" },
            " والمسؤول عن مستخدميها وأدوارها وصلاحياتها وعن جميع الأنشطة التي تتم عبر الحسابات التي يدعوها أو يعتمدها.",
          ],
        },
        {
          kind: "p",
          nodes: [
            "الحساب المسجّل لا يمنح وحده أي استحقاق أو مستأجر أو دور. يخضع الوصول للباقة المختارة وموافقة مساحة العمل والدور المُعيَّن داخلها. الدعوات منفصلة عن التسجيل ولا ترفع أي دور من تلقاء نفسها.",
          ],
        },
        {
          kind: "p",
          nodes: [
            "تتحمل مسؤولية حماية بيانات اعتمادك — كلمات المرور ومفاتيح المرور والروابط السحرية ورموز التحقق ومفاتيح API — وإبلاغنا فوراً عبر ",
            { mailto: CONTACT_EMAIL },
            " عند الاشتباه بأي وصول غير مصرح به. تظل وسائل الدخول خاضعة لسياسة الأمان الخاصة بمساحة العمل.",
          ],
        },
      ],
    },
    {
      id: "terms-3",
      title: "الباقات والتجارب والفوترة",
      blocks: [
        {
          kind: "p",
          nodes: [
            "تُعرض الباقات والحدود والأسعار عند التسجيل بعملة الفوترة (",
            { b: "الجنيه المصري EGP" },
            " حيثما ينطبق). قد تشمل الحدود الفروع والمسؤولين والعملاء المحتملين والتخزين وطلبات API والرسائل ورصيد الذكاء الاصطناعي والويب هوك والنطاقات المخصصة ومدة الاحتفاظ بسجلات التدقيق.",
          ],
        },
        {
          kind: "p",
          nodes: [
            "الباقات المدفوعة ",
            { b: "تُجدَّد تلقائياً حتى الإلغاء" },
            ". وتتحول الفترة التجريبية إلى باقة مدفوعة فقط وفق ما يُبيَّن عند الإتمام. الرسوم غير قابلة للاسترداد إلا إذا نصّ القانون أو الاتفاق صراحةً على خلاف ذلك، وقد تُطبَّق الضرائب المقررة.",
          ],
        },
        {
          kind: "p",
          nodes: [
            "يجوز تعديل الأسعار مع ",
            { b: "إشعار مسبق" },
            "، وتُطبَّق التعديلات عند التجديد دون أثر رجعي على أي فترة مدفوعة. وفي حال فشل الدفع، يجوز تقييد أو تعليق مساحة العمل بعد إشعار حتى سداد الرصيد المستحق.",
          ],
        },
      ],
    },
    {
      id: "terms-4",
      title: "بيانات العملاء",
      blocks: [
        {
          kind: "p",
          nodes: [
            "تحتفظ المؤسسة بـ",
            { b: "ملكية بيانات مساحة عملها" },
            " — الأعضاء واللاعبين والحجوزات وسجلات الدفع والمحتوى الذي تُدخله أو ترفعه. تعالج SCRIPE تلك البيانات فقط لتقديم الخدمة وتأمينها وتحسينها وفق سياسة الخصوصية.",
          ],
        },
        {
          kind: "p",
          nodes: [
            "تتحمل المؤسسة مسؤولية توفر الأساس النظامي والموافقات اللازمة للبيانات التي تُدخلها، بما في ذلك بيانات القُصّر المسجَّلين ضمن برامجها.",
          ],
        },
        {
          kind: "p",
          nodes: [
            "عند الإنهاء، ",
            { b: "يتاح تصدير البيانات لفترة معقولة" },
            "، وبعدها تُحذف بيانات مساحة العمل وفق سياسة الخصوصية وإعدادات الاحتفاظ. وتُدَوَّر النسخ الاحتياطية وفق جدول زمني ثابت.",
          ],
        },
      ],
    },
    {
      id: "terms-5",
      title: "الاستخدام المقبول",
      blocks: [
        { kind: "p", nodes: ["توافق على عدم القيام بأي مما يلي:"] },
        {
          kind: "ul",
          items: [
            ["استخدام SCRIPE لأي غرض غير مشروع أو رفع محتوى لا تملك حق مشاركته؛"],
            ["تجاوز أو محاولة تجاوز عزل المستأجرين أو الصلاحيات أو SSO أو أي ضوابط أمنية؛"],
            ["الاستخراج الآلي أو الفحص أو الهندسة العكسية للمنصة إلا بالقدر المسموح به نظاماً؛"],
            ["التأثير على مستأجرين آخرين أو إرهاق المنصة أو الالتفاف على حدود الباقة أو API أو الرسائل؛"],
            ["إرسال رسائل مزعجة أو غير مشروعة عبر أدوات المراسلة في SCRIPE."],
          ],
        },
        {
          kind: "p",
          nodes: [
            "تعمل الوكلاء الذكية ومزايا الذكاء الاصطناعي ",
            { b: "ضمن صلاحيات مساحة العمل وقواعد الموافقة البشرية" },
            "، ولا تتجاوز قواعد النطاق أبداً، ويظل مالك مساحة العمل مسؤولاً عن الإجراءات المعتمدة داخلها.",
          ],
        },
      ],
    },
    {
      id: "terms-6",
      title: "الأطراف الثالثة والتكاملات",
      blocks: [
        {
          kind: "p",
          nodes: [
            "تخضع الموصلات ومزودو الدفع والهوية (SSO / SAML / OIDC) والمراسلة والذكاء الاصطناعي لـ",
            { b: "شروطهم الخاصة" },
            ". وتفعيل أي تكامل يفوّض تبادل البيانات اللازم لعمله.",
          ],
        },
        {
          kind: "p",
          nodes: [
            "عبر SCRIPE Connect يمكن لمساحات العمل استخدام APIs والويب هوك ومفاتيح API ضمن حدود الباقة، وتتحمل مسؤولية المفاتيح الصادرة والأنظمة المتصلة وإلغاء الوصول عند انتفاء الحاجة إليه.",
          ],
        },
        {
          kind: "p",
          nodes: [
            "لا نتحمل مسؤولية خدمات الأطراف الثالثة التي لا نسيطر عليها، لكننا نبذل جهوداً معقولة لإبقاء التكاملات المدعومة تعمل كما هو موصوف.",
          ],
        },
      ],
    },
    {
      id: "terms-7",
      title: "التوافر والدعم",
      blocks: [
        {
          kind: "p",
          nodes: [
            "نسعى لتحقيق توافر مرتفع لكننا ",
            { b: "لا نضمن خدمة دون انقطاع" },
            ". نعلن عن الصيانة المخطط لها حيثما أمكن، ونُبلّغ عن الحوادث الجوهرية داخل المنتج أو بالبريد الإلكتروني.",
          ],
        },
        {
          kind: "p",
          nodes: [
            "يتاح الدعم عبر ",
            { mailto: CONTACT_EMAIL },
            ". وتُطبَّق أهداف الاستجابة أو الأرصدة أو الدعم المخصص فقط إذا نصّت عليها باقة أو اتفاقية مكتوبة.",
          ],
        },
      ],
    },
    {
      id: "terms-8",
      title: "الملكية الفكرية",
      blocks: [
        {
          kind: "p",
          nodes: [
            "تظل SCRIPE وبرمجياتها وعلامتها ووثائقها ملكاً لنا، بينما يظل محتوى العملاء وهوية المستأجر ملكاً لهم. لا تنقل الهوية البصرية المحكومة أي حقوق خاصة بـ SCRIPE.",
          ],
        },
        {
          kind: "p",
          nodes: [
            "تمنحنا الحقوق المحدودة اللازمة لاستضافة محتوى العملاء ومعالجته وعرضه لتشغيل الخدمة. وإذا شاركتنا مقترحات أو ملاحظات، يجوز استخدامها لتحسين SCRIPE دون التزام تجاهك.",
          ],
        },
      ],
    },
    {
      id: "terms-9",
      title: "التعليق والإنهاء",
      blocks: [
        {
          kind: "p",
          nodes: [
            "يجوز تعليق الوصول في حالات ",
            { b: "الإخلال الجوهري أو المخاطر الأمنية أو عدم السداد" },
            " مع إشعار حيثما أمكن. وعندما يسمح مستوى الخطر، نمنح فرصة معقولة للمعالجة قبل تحويل التعليق إلى إنهاء.",
          ],
        },
        {
          kind: "p",
          nodes: [
            "يجوز لأي طرف الإنهاء وفق شروط الباقة، وتبقى الرسوم المستحقة واجبة الدفع. بعد الإنهاء تُطبَّق إجراءات التصدير والحذف الواردة في القسم 4.",
          ],
        },
      ],
    },
    {
      id: "terms-10",
      title: "المسؤولية القانونية",
      blocks: [
        {
          kind: "p",
          nodes: [
            "بالقدر المسموح به نظاماً، يقتصر إجمالي مسؤولية كل طرف الناشئة عن هذه الشروط على ",
            { b: "الرسوم المدفوعة خلال الـ 12 شهراً السابقة للمطالبة" },
            ". ولا يُسأل أي طرف عن الأضرار غير المباشرة أو التبعية، باستثناء ما ينتج عن إخلال بالقسمين 4 أو 5.",
          ],
        },
        {
          kind: "p",
          nodes: [
            'تُقدَّم الخدمة "حسب التوافر"، ونُخلي مسؤوليتنا من الضمانات بالقدر المسموح به نظاماً. ولا يوجد ما يحدّ من أي مسؤولية لا يجوز نظاماً تقييدها.',
          ],
        },
      ],
    },
    {
      id: "terms-11",
      title: "التعديلات على هذه الشروط",
      blocks: [
        {
          kind: "p",
          nodes: [
            "قد نحدّث هذه الشروط مع تطور المنصة. ",
            { b: "تُعلَن التغييرات الجوهرية داخل المنتج أو بالبريد الإلكتروني قبل سريانها." },
            " ويُعد الاستمرار في الاستخدام بعد تاريخ السريان موافقة على الشروط المحدثة.",
          ],
        },
      ],
    },
    {
      id: "terms-12",
      title: "القانون الواجب التطبيق والتواصل",
      blocks: [
        {
          kind: "p",
          nodes: [
            "تُبرَم هذه الشروط بين العميل و",
            { b: "Scripe Enterprise" },
            "، الجهة المزوّدة لمنصة SCRIPE.",
          ],
        },
        {
          kind: "p",
          nodes: ["للاستفسارات حول هذه الشروط: ", { mailto: CONTACT_EMAIL }, "."],
        },
      ],
    },
  ],
};

const PRIVACY_EN: LegalDocument = {
  id: "privacy",
  eyebrow: "SCRIPE Legal",
  title: "Privacy Policy",
  lead: "How SCRIPE handles personal data — as processor for the institutions that own workspace data, and as controller for accounts, billing, and security.",
  version: "Version 1.0 · 2 January 2027",
  contactLabel: "Questions:",
  contactEmail: CONTACT_EMAIL,
  noteTitle: "Written for SCRIPE institutions",
  noteBody:
    "These pages reflect how SCRIPE actually works — multi-tenant workspaces, plan-based billing, institution-owned data, and governed branding. Questions: support@scripe.org.",
  tocTitle: "On this page",
  crossTitle: "Terms of Service",
  crossBody: "The rules for using SCRIPE — plans, workspaces, acceptable use, and liability.",
  crossCta: "Read the Terms of Service",
  crossHref: "/terms",
  backLabel: "Back",
  copyright: "© 2027 Scripe Enterprise",
  footerLabels: { terms: "Terms", privacy: "Privacy", security: "Security" },
  navAriaLabel: "Legal documents",
  sections: [
    {
      id: "privacy-1",
      title: "Our roles",
      blocks: [
        {
          kind: "p",
          nodes: [
            "For ",
            { b: "workspace data" },
            " — the members, players, bookings, and records an institution enters — the ",
            { b: "institution is the controller" },
            " and ",
            { b: "SCRIPE is the processor" },
            ", acting on the institution's instructions.",
          ],
        },
        {
          kind: "p",
          nodes: [
            "For ",
            { b: "account, billing, security, and product-analytics data" },
            ", SCRIPE is the controller and decides how that data is processed, as described in this Policy.",
          ],
        },
      ],
    },
    {
      id: "privacy-2",
      title: "Data we process",
      blocks: [
        { kind: "p", nodes: ["Depending on how SCRIPE is used, we process:"] },
        {
          kind: "ul",
          items: [
            [{ b: "Account identity" }, " — name, work email, and phone number;"],
            [
              { b: "Authentication and security data" },
              " — password hashes, passkeys, SSO identifiers, session records, and audit logs;",
            ],
            [
              { b: "Workspace data" },
              " the institution enters — members and players (including minors where the institution enrols them), guardians, bookings, attendance, payment metadata, and communications;",
            ],
            [{ b: "Uploaded media and video" }, ", where those features are used;"],
            [{ b: "Device and log data" }, " needed to operate and secure the service;"],
            [{ b: "Support correspondence" }, " when you contact us."],
          ],
        },
        {
          kind: "p",
          nodes: [
            { b: "Card data is handled by payment providers" },
            " and is not stored by SCRIPE.",
          ],
        },
      ],
    },
    {
      id: "privacy-3",
      title: "Why we process it",
      blocks: [
        {
          kind: "p",
          nodes: [
            "We process personal data to ",
            { b: "provide and secure the service" },
            "; to authenticate users, including by passkey, magic link, phone or QR code, and SSO; to bill plans; to prevent abuse; to meet legal duties; and to improve the product.",
          ],
        },
        {
          kind: "p",
          nodes: [
            "AI features process workspace data ",
            { b: "only within that workspace's permissions" },
            " and human-approval rules. ",
            { b: "We do not sell personal data." },
          ],
        },
      ],
    },
    {
      id: "privacy-4",
      title: "Minors",
      blocks: [
        {
          kind: "p",
          nodes: [
            "Player data for minors is entered and controlled through the ",
            { b: "institution and guardian relationship" },
            ". Institutions must have the lawful basis and consents required for the minors they enrol.",
          ],
        },
        {
          kind: "p",
          nodes: [
            "SCRIPE does not offer public consumer signup for minors. Requests about a minor's data should be directed to the institution that enrolled them; we will support the institution in responding.",
          ],
        },
      ],
    },
    {
      id: "privacy-5",
      title: "Sharing & sub-processors",
      blocks: [
        {
          kind: "p",
          nodes: [
            "We share personal data only as needed to run SCRIPE: with ",
            { b: "sub-processors" },
            " for hosting, email and SMS, payments, identity, analytics, and AI, under contract and only for the purposes described here; with integrations a workspace chooses to enable; and where disclosure is required by law.",
          ],
        },
        {
          kind: "p",
          nodes: [
            "We do not sell personal data, and we do not share it for third-party advertising.",
          ],
        },
      ],
    },
    {
      id: "privacy-6",
      title: "Security",
      blocks: [
        {
          kind: "p",
          nodes: [
            "Security is a design requirement, not an add-on. Measures include ",
            {
              b: "encryption in transit, tenant isolation, access controls and role permissions, audit logging",
            },
            " (retention per plan), breach-screened passwords, passkey support, and a governed credential lifecycle for API keys and webhooks.",
          ],
        },
        {
          kind: "p",
          nodes: [
            "No method of transmission or storage is perfectly secure. If you believe you have found a security issue, report it to ",
            { mailto: CONTACT_EMAIL },
            ". The full picture is on our ",
            { link: { href: "/security-policy", label: "Security page" } },
            ". Where a personal-data breach requires notification, we will notify affected customers and authorities as required by law.",
          ],
        },
      ],
    },
    {
      id: "privacy-7",
      title: "Retention",
      blocks: [
        {
          kind: "p",
          nodes: [
            "Workspace data is retained while the workspace is active, and for the ",
            { b: "export and deletion period" },
            " after termination. Audit logs are retained per plan. Backups cycle out on a fixed schedule, and data may be kept longer where a legal duty requires it.",
          ],
        },
      ],
    },
    {
      id: "privacy-8",
      title: "Your rights",
      blocks: [
        {
          kind: "p",
          nodes: [
            "Subject to applicable law, you may request ",
            { b: "access, correction, export, deletion, restriction, or objection" },
            " in relation to your personal data.",
          ],
        },
        {
          kind: "p",
          nodes: [
            "For workspace data, exercise these rights through the ",
            { b: "workspace owner" },
            " (the institution that controls that data). For account data, contact ",
            { mailto: CONTACT_EMAIL },
            ". We may verify identity before acting, and legal limits may apply to some requests.",
          ],
        },
      ],
    },
    {
      id: "privacy-9",
      title: "Cookies",
      blocks: [
        {
          kind: "p",
          nodes: [
            "SCRIPE uses ",
            { b: "essential cookies and similar technologies" },
            " for authentication, security, and preferences such as language and theme. We do not use advertising cookies.",
          ],
        },
      ],
    },
    {
      id: "privacy-10",
      title: "International transfers",
      blocks: [
        {
          kind: "p",
          nodes: [
            "Data may be processed in the regions where our providers operate, with appropriate safeguards in place for any international transfer.",
          ],
        },
      ],
    },
    {
      id: "privacy-11",
      title: "Changes & contact",
      blocks: [
        {
          kind: "p",
          nodes: [
            "We may update this Policy as the platform and the law evolve. ",
            { b: "Material changes are announced before taking effect." },
          ],
        },
        {
          kind: "p",
          nodes: ["Privacy contact: ", { mailto: CONTACT_EMAIL }, "."],
        },
      ],
    },
  ],
};

const PRIVACY_AR: LegalDocument = {
  id: "privacy",
  eyebrow: "الشؤون القانونية في SCRIPE",
  title: "سياسة الخصوصية",
  lead: "كيف تتعامل SCRIPE مع البيانات الشخصية — بصفتها معالجاً للمؤسسات المالكة لبيانات مساحة العمل، ومتحكماً لبيانات الحسابات والفوترة والأمان.",
  version: "الإصدار 1.0 · 2 يناير 2027",
  contactLabel: "للاستفسارات:",
  contactEmail: CONTACT_EMAIL,
  noteTitle: "مُصاغة لمؤسسات SCRIPE",
  noteBody:
    "تعكس هذه الصفحات كيف تعمل SCRIPE فعلياً — مساحات عمل متعددة المستأجرين، وفوترة حسب الباقة، وبيانات مملوكة للمؤسسة، وهوية بصرية محكومة. للاستفسارات: support@scripe.org.",
  tocTitle: "في هذه الصفحة",
  crossTitle: "شروط الخدمة",
  crossBody: "القواعد المنظمة لاستخدام SCRIPE — الباقات ومساحات العمل والاستخدام المقبول والمسؤولية.",
  crossCta: "اقرأ شروط الخدمة",
  crossHref: "/terms",
  backLabel: "رجوع",
  copyright: "© 2027 Scripe Enterprise",
  footerLabels: { terms: "الشروط", privacy: "الخصوصية", security: "الأمان" },
  navAriaLabel: "الوثائق القانونية",
  sections: [
    {
      id: "privacy-1",
      title: "أدوارنا",
      blocks: [
        {
          kind: "p",
          nodes: [
            "بالنسبة لـ",
            { b: "بيانات مساحة العمل" },
            " — الأعضاء واللاعبين والحجوزات والسجلات التي تُدخلها المؤسسة — فإن ",
            { b: "المؤسسة هي المتحكم" },
            " و",
            { b: "SCRIPE هي المعالج" },
            " وتعمل وفق تعليمات المؤسسة.",
          ],
        },
        {
          kind: "p",
          nodes: [
            "أما بالنسبة لـ",
            { b: "بيانات الحساب والفوترة والأمان وتحليلات المنتج" },
            "، فإن SCRIPE هي المتحكم وتحدد كيفية معالجتها وفق هذه السياسة.",
          ],
        },
      ],
    },
    {
      id: "privacy-2",
      title: "البيانات التي نعالجها",
      blocks: [
        { kind: "p", nodes: ["بحسب طريقة استخدام SCRIPE، قد نعالج:"] },
        {
          kind: "ul",
          items: [
            [{ b: "هوية الحساب" }, " — الاسم والبريد الإلكتروني للعمل ورقم الهاتف؛"],
            [{ b: "بيانات المصادقة والأمان" }, " — بصمات كلمات المرور ومفاتيح المرور ومعرفات SSO وسجلات الجلسات والتدقيق؛"],
            [{ b: "بيانات مساحة العمل" }, " — الأعضاء واللاعبون (بما في ذلك القُصّر عند تسجيلهم من المؤسسة) وأولياء الأمور والحجوزات والحضور وبيانات الدفع الوصفية والمراسلات؛"],
            [{ b: "الوسائط والفيديو المرفوع" }, " عند استخدام تلك المزايا؛"],
            [{ b: "بيانات الجهاز والسجلات" }, " اللازمة لتشغيل الخدمة وتأمينها؛"],
            [{ b: "مراسلات الدعم" }, " عند تواصلك معنا."],
          ],
        },
        {
          kind: "p",
          nodes: [{ b: "تُعالج بيانات البطاقات عبر مزودي الدفع" }, " ولا تخزّنها SCRIPE."],
        },
      ],
    },
    {
      id: "privacy-3",
      title: "لماذا نعالجها",
      blocks: [
        {
          kind: "p",
          nodes: [
            "نعالج البيانات الشخصية لـ",
            { b: "تقديم الخدمة وتأمينها" },
            "، ولمصادقة المستخدمين (بما يشمل مفاتيح المرور والروابط السحرية ورموز الهاتف وQR وSSO)، وفوترة الباقات، ومنع إساءة الاستخدام، والامتثال للالتزامات النظامية، وتحسين المنتج.",
          ],
        },
        {
          kind: "p",
          nodes: [
            "تعالج مزايا الذكاء الاصطناعي بيانات مساحة العمل ",
            { b: "ضمن صلاحيات تلك المساحة فقط" },
            " وقواعد الموافقة البشرية. ",
            { b: "نحن لا نبيع البيانات الشخصية." },
          ],
        },
      ],
    },
    {
      id: "privacy-4",
      title: "القُصّر",
      blocks: [
        {
          kind: "p",
          nodes: [
            "تُدخَل بيانات اللاعبين القُصّر وتُدار من خلال ",
            { b: "علاقة المؤسسة وولي الأمر" },
            ". ويجب على المؤسسات توفر الأساس النظامي والموافقات المطلوبة للقُصّر الذين تسجلهم.",
          ],
        },
        {
          kind: "p",
          nodes: [
            "لا تتيح SCRIPE تسجيلاً عاماً للمستهلكين القُصّر. وتُوجَّه الطلبات الخاصة ببيانات القاصر إلى المؤسسة التي سجلته، وسنساند المؤسسة في الرد.",
          ],
        },
      ],
    },
    {
      id: "privacy-5",
      title: "المشاركة والمعالجون الفرعيون",
      blocks: [
        {
          kind: "p",
          nodes: [
            "نشارك البيانات الشخصية فقط بالقدر اللازم لتشغيل SCRIPE: مع ",
            { b: "المعالجين الفرعيين" },
            " للاستضافة والبريد والرسائل والمدفوعات والهوية والتحليلات والذكاء الاصطناعي بموجب عقود وللأغراض المذكورة هنا فقط، ومع التكاملات التي تختارها مساحة العمل، أو عند الإلزام النظامي.",
          ],
        },
        { kind: "p", nodes: ["لا نبيع البيانات الشخصية ولا نشاركها لأغراض إعلانية لطرف ثالث."] },
      ],
    },
    {
      id: "privacy-6",
      title: "الأمان",
      blocks: [
        {
          kind: "p",
          nodes: [
            "الأمان متطلب تصميمي أساسي وليس إضافة لاحقة. تشمل الضوابط ",
            { b: "التشفير أثناء النقل، وعزل المستأجرين، وضوابط الوصول والأدوار، وسجلات التدقيق" },
            " (وفق مدة الاحتفاظ بالباقة)، وفحص كلمات المرور المسربة، ودعم مفاتيح المرور، ودورة حياة محكومة لمفاتيح API والويب هوك.",
          ],
        },
        {
          kind: "p",
          nodes: [
            "لا توجد وسيلة نقل أو تخزين آمنة بنسبة 100%. عند الاشتباه بثغرة أمنية، يُرجى الإبلاغ عبر ",
            { mailto: CONTACT_EMAIL },
            ". التفاصيل الكاملة متاحة في ",
            { link: { href: "/security-policy", label: "صفحة الأمان" } },
            ". وعند وقوع خرق يتطلب الإخطار، نُبلّغ العملاء المتأثرين والجهات المختصة وفق القانون.",
          ],
        },
      ],
    },
    {
      id: "privacy-7",
      title: "الاحتفاظ بالبيانات",
      blocks: [
        {
          kind: "p",
          nodes: [
            "تُحفَظ بيانات مساحة العمل طوال فترة نشاطها، وخلال ",
            { b: "فترة التصدير والحذف" },
            " بعد الإنهاء. وتُحفَظ سجلات التدقيق حسب الباقة، وتُدَوَّر النسخ الاحتياطية وفق جدول ثابت.",
          ],
        },
      ],
    },
    {
      id: "privacy-8",
      title: "حقوقك",
      blocks: [
        {
          kind: "p",
          nodes: [
            "وفق الأنظمة المطبقة، يمكنك طلب ",
            { b: "الاطلاع أو التصحيح أو التصدير أو الحذف أو التقييد أو الاعتراض" },
            " بشأن بياناتك الشخصية.",
          ],
        },
        {
          kind: "p",
          nodes: [
            "لبيانات مساحة العمل، تُمارَس هذه الحقوق عبر ",
            { b: "مالك مساحة العمل" },
            " (المؤسسة المتحكمة). ولبيانات الحساب، تواصل عبر ",
            { mailto: CONTACT_EMAIL },
            ". وقد نتحقق من الهوية قبل التنفيذ.",
          ],
        },
      ],
    },
    {
      id: "privacy-9",
      title: "ملفات تعريف الارتباط",
      blocks: [
        {
          kind: "p",
          nodes: [
            "تستخدم SCRIPE ",
            { b: "ملفات تعريف ارتباط أساسية" },
            " للمصادقة والأمان وحفظ التفضيلات مثل اللغة والمظهر، ولا نستخدم ملفات إعلانية.",
          ],
        },
      ],
    },
    {
      id: "privacy-10",
      title: "النقل الدولي للبيانات",
      blocks: [
        {
          kind: "p",
          nodes: [
            "قد تُعالَج البيانات في المناطق التي يعمل بها مزودونا مع تطبيق الضمانات المناسبة لأي نقل دولي.",
          ],
        },
      ],
    },
    {
      id: "privacy-11",
      title: "التغييرات والتواصل",
      blocks: [
        {
          kind: "p",
          nodes: [
            "قد نحدّث هذه السياسة مع تطور المنصة والأنظمة. ",
            { b: "تُعلَن التغييرات الجوهرية قبل سريانها." },
          ],
        },
        { kind: "p", nodes: ["للتواصل حول الخصوصية: ", { mailto: CONTACT_EMAIL }, "."] },
      ],
    },
  ],
};

const SECURITY_EN: LegalDocument = {
  id: "security",
  eyebrow: "SCRIPE Trust",
  title: "Security",
  lead: "How SCRIPE protects institution workspaces — authentication, tenant isolation, permissions, encryption, and audit — and how to report a problem.",
  version: "Version 1.0 · 2 January 2027",
  contactLabel: "Report an issue:",
  contactEmail: CONTACT_EMAIL,
  noteTitle: "Security, by design",
  noteBody:
    "Passkey-first sign-in, tenant isolation, least-privilege roles, audit, and agents that act only within permission — the controls SCRIPE is built around. No certification is claimed on this page.",
  tocTitle: "On this page",
  crossTitle: "Privacy Policy",
  crossBody: "How we handle personal data — roles, security, retention, and your rights.",
  crossCta: "Read the Privacy Policy",
  crossHref: "/privacy",
  backLabel: "Back",
  copyright: "© 2027 Scripe Enterprise",
  footerLabels: { terms: "Terms", privacy: "Privacy", security: "Security" },
  navAriaLabel: "Legal documents",
  sections: [
    {
      id: "security-1",
      title: "Security by design",
      blocks: [
        {
          kind: "p",
          nodes: [
            "SCRIPE holds the operating record of institutions — members, players, bookings, and payments — so ",
            { b: "security is a gate, not a feature" },
            ". A capability that cannot respect workspace boundaries, permissions, and audit does not ship.",
          ],
        },
        {
          kind: "p",
          nodes: [
            "This page describes the controls SCRIPE is built around. Controls are stated plainly, as built — including certifications, which we do not claim until they are earned and verifiable.",
          ],
        },
      ],
    },
    {
      id: "security-2",
      title: "Authentication",
      blocks: [
        {
          kind: "p",
          nodes: [
            "Sign-in is ",
            { b: "passkey-first" },
            ": passkeys are phishing-resistant and never leave the user's device. Workspaces may also allow:",
          ],
        },
        {
          kind: "ul",
          items: [
            [
              { b: "Magic links" },
              " — single-use, short-lived sign-in links sent to the account email;",
            ],
            [
              { b: "Phone and QR codes" },
              " — one-time codes for verified numbers, and QR approval from a signed-in device;",
            ],
            [
              { b: "Enterprise SSO" },
              " — SAML and OIDC with the institution's identity provider, so joiners and leavers are governed centrally;",
            ],
            [
              { b: "Passwords" },
              " — where used, screened against known breaches and stored only as strong hashes.",
            ],
          ],
        },
        {
          kind: "p",
          nodes: [
            { b: "Multi-factor authentication" },
            " adds a second proof beyond the first. Which methods are available is set by the workspace's security policy and plan; an institution can require stronger methods than the platform default, never weaker ones.",
          ],
        },
        {
          kind: "p",
          nodes: [
            "Sessions can be reviewed and revoked, and sensitive actions may require signing in again. If you suspect unauthorised access, contact ",
            { mailto: CONTACT_EMAIL },
            " immediately.",
          ],
        },
      ],
    },
    {
      id: "security-3",
      title: "Tenant isolation",
      blocks: [
        {
          kind: "p",
          nodes: [
            "Every institution works inside its ",
            { b: "own workspace" },
            ", reached through its subdomain or verified custom domain. That address identifies the workspace — it ",
            { b: "grants no access by itself" },
            ". Access still requires an account, an approved membership, and a role inside that workspace.",
          ],
        },
        {
          kind: "p",
          nodes: [
            "Data, files, and configuration are ",
            { b: "scoped to the workspace" },
            " at every layer, so a request from one tenant cannot read or modify another tenant's records. A registered account alone confers no entitlement, tenant, or role.",
          ],
        },
      ],
    },
    {
      id: "security-4",
      title: "Permissions & roles",
      blocks: [
        {
          kind: "p",
          nodes: [
            "Access inside a workspace follows ",
            { b: "least privilege" },
            ": people get the role their job needs, and no more. The workspace owner governs admins, roles, and permissions, and remains responsible for accounts they invite or approve.",
          ],
        },
        {
          kind: "p",
          nodes: [
            { b: "Invitations never elevate a role on their own" },
            " — accepting one joins the workspace at the role the owner assigned, nothing higher. The same discipline covers machine access: API keys and webhooks are scoped to a workspace, governed through a credential lifecycle, and revocable the moment they are no longer needed.",
          ],
        },
      ],
    },
    {
      id: "security-5",
      title: "Encryption",
      blocks: [
        {
          kind: "p",
          nodes: [
            "Data is ",
            { b: "encrypted in transit" },
            " between your browser, SCRIPE, and connected services.",
          ],
        },
        {
          kind: "p",
          nodes: [
            "Data at rest is ",
            { b: "encrypted in storage" },
            ". Passwords are never stored in plain text, only as strong hashes, and secrets such as API keys are shown once and stored so they cannot be read back.",
          ],
        },
      ],
    },
    {
      id: "security-6",
      title: "Audit logs",
      blocks: [
        {
          kind: "p",
          nodes: [
            "Security-relevant actions are recorded in an ",
            { b: "audit log" },
            " — who did what, in which workspace, and when — covering sign-ins, role and permission changes, and sensitive operations.",
          ],
        },
        {
          kind: "p",
          nodes: [
            { b: "Retention follows the plan" },
            ": higher plans keep audit history longer, and the retention that applies to your workspace is the one stated for your plan at signup.",
          ],
        },
      ],
    },
    {
      id: "security-7",
      title: "Governed branding",
      blocks: [
        {
          kind: "p",
          nodes: [
            "An institution's name, logo, approved colours, and domain appear beside SCRIPE so members feel they are entering ",
            { b: "their own platform" },
            ". That branding is governed: it is presentation, not policy.",
          ],
        },
        {
          kind: "p",
          nodes: [
            "Branding ",
            { b: "cannot change security policy" },
            " — it cannot weaken authentication, bypass SSO or MFA, alter permissions, or hide that SCRIPE operates the platform. The sign-in experience a tenant customises is the same governed template every workspace uses.",
          ],
        },
      ],
    },
    {
      id: "security-8",
      title: "Agents & AI",
      blocks: [
        {
          kind: "p",
          nodes: [
            "Agents and AI features are designed to act ",
            { b: "only within the permissions of the workspace and user they serve" },
            ", under human-approval rules for consequential actions. They ",
            { b: "never bypass domain rules" },
            ", tenancy isolation, or role permissions to get something done.",
          ],
        },
        {
          kind: "p",
          nodes: [
            "What an agent does is attributable and auditable like any other action in the workspace, and the workspace owner can revoke its access. AI processing of workspace data follows the ",
            { link: { href: "/privacy", label: "Privacy Policy" } },
            ".",
          ],
        },
      ],
    },
    {
      id: "security-9",
      title: "Backups & retention",
      blocks: [
        {
          kind: "p",
          nodes: [
            "Workspace data is backed up so it can be recovered after failure, and ",
            { b: "backups cycle out on a fixed schedule" },
            ".",
          ],
        },
        {
          kind: "p",
          nodes: [
            "Retention follows the workspace's plan and settings. On termination, ",
            { b: "export is available for a reasonable period" },
            ", after which workspace data is deleted and backups age out on their cycle, except where a legal duty requires keeping it longer.",
          ],
        },
      ],
    },
    {
      id: "security-10",
      title: "Report a vulnerability",
      blocks: [
        {
          kind: "p",
          nodes: [
            "If you believe you have found a security issue, report it to ",
            { mailto: CONTACT_EMAIL },
            " with enough detail to reproduce it. Please do not access, modify, or retain other institutions' data while investigating, and give us a reasonable chance to fix the issue before disclosing it publicly.",
          ],
        },
        {
          kind: "p",
          nodes: [
            "We review every report and respond through the same address. ",
            { b: "No certification is claimed on this page" },
            " — controls are described as they are built, not as badges.",
          ],
        },
        {
          kind: "p",
          nodes: [
            "Where a personal-data breach requires notification, we will notify affected customers and authorities as required by law.",
          ],
        },
      ],
    },
  ],
};

const SECURITY_AR: LegalDocument = {
  id: "security",
  eyebrow: "الثقة في SCRIPE",
  title: "الأمان",
  lead: "كيف تحمي SCRIPE مساحات عمل المؤسسات — المصادقة، وعزل المستأجرين، والصلاحيات، والتشفير، وسجلات التدقيق — وكيفية الإبلاغ عن أي مشكلة.",
  version: "الإصدار 1.0 · 2 يناير 2027",
  contactLabel: "الإبلاغ عن مشكلة:",
  contactEmail: CONTACT_EMAIL,
  noteTitle: "الأمان بالتصميم",
  noteBody:
    "تسجيل دخول بمفاتيح المرور أولاً، وعزل المستأجرين، وأدوار بأقل صلاحية، وتدقيق، ووكلاء يعملون ضمن الصلاحيات فقط. لا ندّعي أي شهادة غير موثّقة في هذه الصفحة.",
  tocTitle: "في هذه الصفحة",
  crossTitle: "سياسة الخصوصية",
  crossBody: "كيف نتعامل مع البيانات الشخصية — الأدوار، والأمان، والاحتفاظ، وحقوقك.",
  crossCta: "اقرأ سياسة الخصوصية",
  crossHref: "/privacy",
  backLabel: "رجوع",
  copyright: "© 2027 Scripe Enterprise",
  footerLabels: { terms: "الشروط", privacy: "الخصوصية", security: "الأمان" },
  navAriaLabel: "الوثائق القانونية",
  sections: [
    {
      id: "security-1",
      title: "الأمان بالتصميم",
      blocks: [
        {
          kind: "p",
          nodes: [
            "تحفظ SCRIPE السجل التشغيلي للمؤسسات — الأعضاء واللاعبين والحجوزات والمدفوعات — ولذلك فإن ",
            { b: "الأمان بوابة إلزامية وليس ميزة إضافية" },
            ". لا يُطلَق أي قدرات لا تحترم حدود مساحة العمل والصلاحيات والتدقيق.",
          ],
        },
        {
          kind: "p",
          nodes: [
            "تصف هذه الصفحة الضوابط التي بُنيت حولها SCRIPE بوضوح كما هي منفّذة فعلياً — بما في ذلك الشهادات التي لا ندّعيها إلا بعد اكتسابها والتحقق منها.",
          ],
        },
      ],
    },
    {
      id: "security-2",
      title: "المصادقة",
      blocks: [
        {
          kind: "p",
          nodes: [
            "يبدأ تسجيل الدخول بـ",
            { b: "مفاتيح المرور (Passkeys)" },
            " المقاومة للتصيد والتي لا تغادر جهاز المستخدم أبداً. وقد تتيح مساحات العمل أيضاً:",
          ],
        },
        {
          kind: "ul",
          items: [
            [{ b: "الروابط السحرية" }, " — روابط قصيرة العمر أحادية الاستخدام تُرسَل إلى بريد الحساب؛"],
            [{ b: "رموز الهاتف وQR" }, " — رموز لمرة واحدة للأرقام الموثقة وموافقة QR من جهاز مسجّل الدخول؛"],
            [{ b: "الدخول الموحد للمؤسسات (SSO)" }, " — SAML وOIDC لإدارة المنضمين والمغادرين مركزياً؛"],
            [{ b: "كلمات المرور" }, " — تُفحَص ضد التسريبات المعروفة وتُخزَّن كبصمات قوية فقط."],
          ],
        },
        {
          kind: "p",
          nodes: [
            { b: "المصادقة متعددة العوامل (MFA)" },
            " تضيف إثباتاً ثانياً، وتحدد سياسة أمان مساحة العمل الوسائل المتاحة دون إضعاف الحد الأدنى للمنصة.",
          ],
        },
        {
          kind: "p",
          nodes: [
            "يمكن مراجعة الجلسات وإلغاؤها. وعند الاشتباه بوصول غير مصرح به، تواصل فوراً عبر ",
            { mailto: CONTACT_EMAIL },
            ".",
          ],
        },
      ],
    },
    {
      id: "security-3",
      title: "عزل المستأجرين",
      blocks: [
        {
          kind: "p",
          nodes: [
            "تعمل كل مؤسسة داخل ",
            { b: "مساحة عمل مستقلة" },
            " عبر نطاقها الفرعي أو نطاقها المخصص الموثّق. هذا العنوان يحدد مساحة العمل لكنه ",
            { b: "لا يمنح وصولاً بذاته" },
            ".",
          ],
        },
        {
          kind: "p",
          nodes: [
            "تُقيَّد البيانات والملفات والإعدادات على مستوى ",
            { b: "مساحة العمل في كل طبقة" },
            "، فلا يمكن لطلب من مستأجر قراءة أو تعديل سجلات مستأجر آخر.",
          ],
        },
      ],
    },
    {
      id: "security-4",
      title: "الصلاحيات والأدوار",
      blocks: [
        {
          kind: "p",
          nodes: [
            "يتبع الوصول مبدأ ",
            { b: "أقل صلاحية" },
            "، ويدير مالك مساحة العمل المسؤولين والأدوار والصلاحيات.",
          ],
        },
        {
          kind: "p",
          nodes: [
            { b: "الدعوات لا ترفع أي دور من تلقاء نفسها" },
            "، وكذلك تخضع مفاتيح API والويب هوك لدورة حياة محكومة ويمكن إلغاؤها فوراً.",
          ],
        },
      ],
    },
    {
      id: "security-5",
      title: "التشفير",
      blocks: [
        { kind: "p", nodes: ["البيانات ", { b: "مشفّرة أثناء النقل" }, " بين متصفحك وSCRIPE والخدمات المتصلة."] },
        {
          kind: "p",
          nodes: [
            "والبيانات المخزّنة ",
            { b: "مشفّرة في السكون" },
            "، ولا تُخزَّن كلمات المرور بنص صريح، وتُعرَض الأسرار مثل مفاتيح API مرة واحدة فقط.",
          ],
        },
      ],
    },
    {
      id: "security-6",
      title: "سجلات التدقيق",
      blocks: [
        {
          kind: "p",
          nodes: [
            "تُسجَّل الإجراءات الأمنية المهمة في ",
            { b: "سجل تدقيق" },
            " يوضح من فعل ماذا وفي أي مساحة عمل ومتى.",
          ],
        },
        { kind: "p", nodes: [{ b: "تتبع مدة الاحتفاظ الباقة المختارة" }, " كما هو موضّح عند التسجيل."] },
      ],
    },
    {
      id: "security-7",
      title: "الهوية البصرية المحكومة",
      blocks: [
        {
          kind: "p",
          nodes: [
            "يظهر اسم المؤسسة وشعارها وألوانها ونطاقها بجانب SCRIPE لتعزيز تجربة ",
            { b: "منصتهم الخاصة" },
            "، لكن هذه الهوية مظهر بصري وليست سياسة.",
          ],
        },
        {
          kind: "p",
          nodes: [
            "لا تستطيع الهوية البصرية ",
            { b: "تغيير سياسة الأمان" },
            " أو إضعاف المصادقة أو تجاوز SSO أو MFA أو تعديل الصلاحيات.",
          ],
        },
      ],
    },
    {
      id: "security-8",
      title: "الوكلاء والذكاء الاصطناعي",
      blocks: [
        {
          kind: "p",
          nodes: [
            "صُممت الوكلاء ومزايا الذكاء الاصطناعي لتعمل ",
            { b: "ضمن صلاحيات مساحة العمل والمستخدم فقط" },
            " وتحت موافقة بشرية للإجراءات المؤثرة، ",
            { b: "ولا تتجاوز أبداً قواعد النطاق" },
            " أو العزل.",
          ],
        },
        {
          kind: "p",
          nodes: [
            "كل إجراء من الوكيل قابل للتتبع والتدقيق ويمكن لمالك المساحة إلغاء وصوله. تتبع معالجة البيانات بالذكاء الاصطناعي ",
            { link: { href: "/privacy", label: "سياسة الخصوصية" } },
            ".",
          ],
        },
      ],
    },
    {
      id: "security-9",
      title: "النسخ الاحتياطي والاحتفاظ",
      blocks: [
        {
          kind: "p",
          nodes: [
            "تُنسَخ بيانات مساحة العمل احتياطياً للاستعادة عند الأعطال، و",
            { b: "تُدَوَّر النسخ وفق جدول زمني ثابت" },
            ".",
          ],
        },
        {
          kind: "p",
          nodes: [
            "تتبع مدة الاحتفاظ باقة المساحة وإعداداتها، وعند الإنهاء ",
            { b: "يتاح التصدير لفترة معقولة" },
            " ثم تُحذَف البيانات وتنتهي صلاحية النسخ تدريجياً.",
          ],
        },
      ],
    },
    {
      id: "security-10",
      title: "الإبلاغ عن ثغرة أمنية",
      blocks: [
        {
          kind: "p",
          nodes: [
            "إذا اكتشفت مشكلة أمنية، أبلغنا عبر ",
            { mailto: CONTACT_EMAIL },
            " مع تفاصيل كافية لإعادة إنتاجها. نرجو عدم الوصول إلى بيانات مؤسسات أخرى أو تعديلها أثناء الفحص.",
          ],
        },
        {
          kind: "p",
          nodes: [
            "نراجع كل بلاغ ونرد عبر العنوان نفسه. ",
            { b: "لا ندّعي أي شهادة في هذه الصفحة" },
            " — الضوابط موصوفة كما هي مبنية فعلياً وليس كشارات.",
          ],
        },
        {
          kind: "p",
          nodes: ["وعند وجود خرق يتطلب الإخطار النظامي، نُبلّغ العملاء المتأثرين والجهات المختصة وفق القانون."],
        },
      ],
    },
  ],
};

const DOCUMENTS: Record<LegalPageId, Record<"en" | "ar", LegalDocument>> = {
  terms: { en: TERMS_EN, ar: TERMS_AR },
  privacy: { en: PRIVACY_EN, ar: PRIVACY_AR },
  security: { en: SECURITY_EN, ar: SECURITY_AR },
};

export function getLegalDocument(id: LegalPageId, language: string): LegalDocument {
  const lang: "en" | "ar" = language === "ar" ? "ar" : "en";
  return DOCUMENTS[id][lang];
}
