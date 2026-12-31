// =====================================================================
// DDI checker - Production Client Script (EN / FR / AR + RTL/LTR)
// Exact API Integration, Conditional UI & Strict Safety Rules
// =====================================================================

const API_CONFIG = {
    baseUrl: "http://127.0.0.1:8000",
    endpoints: {
        medicines: "/medicines",
        findMedicine: "/find-medicine",
        check: "/check",
        proCompare: "/pro/compare"
    },
    profileStorageKey: "ddi_checker_profile_v1"
};

const NONE_TOKENS = new Set([
    "none", "no", "nothing", "nil", "n/a", "na",
    "aucun", "aucune", "rien", "non",
    "لا", "لا يوجد", "لا شيء", "بدون"
]);

const UNKNOWN_TOKENS = new Set([
    "i don't know", "dont know", "unknown", "unsure", "not sure",
    "je ne sais pas", "inconnu",
    "لا أعرف", "لا اعرف", "غير معروف"
]);

const CHRONIC_CHIPS = [
    { key: "High Blood Pressure", en: "High Blood Pressure", fr: "Hypertension", ar: "ارتفاع ضغط الدم" },
    { key: "Diabetes", en: "Diabetes", fr: "Diabète", ar: "السكري" },
    { key: "Heart Disease", en: "Heart Disease", fr: "Maladie cardiaque", ar: "أمراض القلب" },
    { key: "Kidney Disease", en: "Kidney Disease", fr: "Maladie rénale", ar: "أمراض الكلى" },
    { key: "Liver Disease", en: "Liver Disease", fr: "Maladie hépatique", ar: "أمراض الكبد" },
    { key: "Asthma", en: "Asthma", fr: "Asthme", ar: "الربو" },
    { key: "Stomach Ulcer", en: "Stomach Ulcer", fr: "Ulcère gastrique", ar: "قرحة المعدة" },
    { key: "Bleeding Problem", en: "Bleeding Problem", fr: "Trouble de coagulation", ar: "اضطراب النزيف" },
    { key: "None", en: "None", fr: "Aucun", ar: "لا يوجد" }
];

const ALLERGY_CHIPS = [
    { key: "Penicillin", en: "Penicillin", fr: "Pénicilline", ar: "البنسلين" },
    { key: "Aspirin / NSAIDs", en: "Aspirin / NSAIDs", fr: "Aspirine / AINS", ar: "الأسبرين / مضادات الالتهاب" },
    { key: "Sulfonamides", en: "Sulfonamides", fr: "Sulfamides", ar: "السلفوناميدات" },
    { key: "None", en: "None", fr: "Aucune", ar: "لا يوجد" }
];

const DURATION_OPTIONS = [
    { value: "< 1 hour", en: "< 1 hour", fr: "< 1 heure", ar: "أقل من ساعة" },
    { value: "Today", en: "Today", fr: "Aujourd'hui", ar: "اليوم" },
    { value: "2-6 days", en: "2–6 days", fr: "2–6 jours", ar: "2–6 أيام" },
    { value: "1+ week", en: "1+ week", fr: "1+ semaine", ar: "أسبوع أو أكثر" }
];

const SEVERITY_OPTIONS = [
    { value: "Mild", en: "Mild", fr: "Légère", ar: "خفيفة" },
    { value: "Moderate", en: "Moderate", fr: "Modérée", ar: "متوسطة" },
    { value: "Severe", en: "Severe", fr: "Sévère", ar: "شديدة" }
];

const DOCTOR_CONFIRMED_OPTIONS = [
    { value: "yes", en: "Yes", fr: "Oui", ar: "نعم" },
    { value: "no", en: "No", fr: "Non", ar: "لا" },
    { value: "unknown", en: "Not sure", fr: "Incertain", ar: "غير متأكد" }
];

const EMERGENCY_OPTIONS = [
    { key: "chest_pain", icon: "🫀", en: "Chest pain", fr: "Douleur thoracique", ar: "ألم في الصدر" },
    { key: "breathing", icon: "🫁", en: "Trouble breathing", fr: "Difficulté à respirer", ar: "صعوبة في التنفس" },
    { key: "swelling", icon: "😶‍🌫️", en: "Swollen face or throat", fr: "Visage ou gorge gonflés", ar: "تورم الوجه أو الحلق" },
    { key: "fainting", icon: "💫", en: "Fainting or confusion", fr: "Évanouissement ou confusion", ar: "إغماء أو ارتباك" },
    { key: "weakness", icon: "🗣️", en: "Sudden weakness or speech trouble", fr: "Faiblesse soudaine ou parole", ar: "ضعف مفاجئ أو صعوبة بالكلام" },
    { key: "bleeding", icon: "🩸", en: "Heavy bleeding", fr: "Saignement abondant", ar: "نزيف حاد" },
    { key: "headache", icon: "⚡", en: "Sudden severe headache", fr: "Céphalée soudaine intense", ar: "صداع مفاجئ شديد" }
];

const state = {
    step: 0,
    language: "en",
    medicinesCatalog: [],
    resolvedMedicine: null,
    proKey: "",
    proAuthenticated: false,
    proMeds: [],
    lastProResponse: null,
    lastResult: null,
    isSubmitting: false,
    returnToMedicineAfterEmergency: false,
    saveProfile: true,
    answers: {
        emergency: [],
        age: "",
        sex: "",
        weight_kg: "",
        pregnant: "unknown",
        conditionChips: [],
        otherConditions: "",
        past_history: "",
        allergyChips: [],
        otherAllergies: "",
        allergy_reactions: "",
        current_medicines_text: "",
        herbs_vitamins_text: "",
        symptoms: "",
        symptom_duration: "",
        symptom_severity: "",
        illness_name: "",
        doctor_confirmed: "unknown",
        medicine: "",
        dose: "",
        recommended_by: ""
    }
};

const uiText = {
    en: {
        pageTitle: "DDI checker | Medication Safety Assistant",
        badgeDemo: "Demo",
        backToPatient: "← Back to Patient Mode",
        internBtn: "Clinician / Intern Portal",
        heroKicker: "Deterministic Medication Safety",
        heroTitle: "Know if a medicine is safe to take—before the next dose.",
        appTagline: "DDI checker checks emergency red flags, allergies, chronic conditions, herbs, and drug-drug interactions in plain language designed for patients and older adults.",
        disclaimer: "⚠️ Educational & club demo only — not a medical diagnosis, prescription, or clinical safety guarantee.",
        startPatientCheck: "Start Patient Check",
        previewEyebrow: "Live Verdict Preview",
        previewRedTitle: "RED — Do Not Take",
        previewRedDesc: "Urgent clash or severe allergy trigger",
        previewOrangeTitle: "ORANGE — Ask Pharmacist",
        previewOrangeDesc: "Dose, kidney, or interaction caution",
        previewWhiteTitle: "WHITE — No Rule Alert",
        previewWhiteDesc: "Verify with pharmacist before dosing",
        previewFoodTitle: "Food & Drink Warnings",
        previewFoodDesc: "Flags alcohol, grapefruit, caffeine, or dairy conflicts automatically.",
        statMedicines: "Verified Medicines",
        statPowered: "Powered",
        statLangs: "RTL Ready",
        statDeterministic: "Deterministic",
        loadingText: "Checking 100-medicine rules & DDInter database...",
        footerText: "© 2026 DDI checker | Medication Safety Assistant",
        back: "Back",
        next: "Next",
        noneOfTheseContinue: "None of these — Continue",
        reviewAnswers: "Review Answers",
        dontKnow: "I don't know",
        emergencyTitle: "1. Emergency Check",
        emergencySub: "Select any warning sign happening right now. Any selection stops immediately for emergency care.",
        aboutTitle: "2. About You",
        sexLabel: "Sex",
        male: "Male",
        female: "Female",
        ageLabel: "Age",
        weightLabel: "Weight (kg)",
        pregnantLabel: "Pregnancy or breastfeeding",
        pregYes: "Yes",
        pregNo: "No",
        pregUnknown: "Unknown",
        bgTitle: "3. Medical Background",
        conditionsLabel: "Chronic Conditions",
        otherConditionsLabel: "Other conditions (optional)",
        pastHistoryLabel: "Past illnesses & surgeries",
        allergiesLabel: "Allergies",
        otherAllergiesLabel: "Other allergies (optional)",
        allergyReactionsLabel: "Allergy reaction / severity",
        currentMedsLabel: "Current medicines",
        herbsLabel: "Herbs & vitamins",
        saveProfileLabel: "Save my profile on this device (Steps 2–3)",
        todayTitle: "4. Today's Problem",
        symptomsLabel: "Symptoms",
        durationLabel: "Symptom duration",
        severityLabel: "Severity",
        illnessLabel: "Illness name (if known)",
        doctorLabel: "Doctor confirmed",
        medTitle: "5. Target Medicine",
        medicineLabel: "Medicine name (required)",
        medicinePlaceholder: "Search brand or generic (e.g., Doliprane, ibuprofen)",
        doseLabel: "Dose on the box",
        recommendedLabel: "Recommended by",
        medicineRequiredMsg: "Please enter or select a medicine name before continuing.",
        summaryTitle: "Review Your Answers",
        summarySub: "Confirm your details before looking up the active ingredient.",
        editAnswers: "Edit Answers",
        findIngredient: "Find Active Ingredient",
        ingredientTitle: "Confirm Medicine Ingredient",
        ingredientSubtitle: "Mapping brand or generic name to active ingredient",
        activeIngredient: "Active ingredient",
        notRecognised: "not recognised",
        source: "Source",
        matchedFrom: "Matched from",
        checkWarnings: "Check Warnings",
        emergencyAlertTitle: "Get Emergency Help Now",
        emergencyAlertBody: "Call emergency services or go to the nearest emergency room immediately. Do not take unprescribed medications.",
        startOver: "Start Over",
        reasonsHeader: "Why This Result",
        foodDrinkHeader: "Food & Drink to Avoid",
        guideHeader: "AI Plain-Language Guide",
        printSummary: "Print / Save Summary",
        anotherMedicine: "Check Another Medicine",
        resetAll: "Reset All",
        whiteDisclaimer: "⚠️ Note: A white result indicates no specific warnings were detected in our current ruleset, but it does NOT guarantee the medicine is safe for you.",
        internTitle: "Clinician & Intern Portal",
        portalTag: "Multi-drug interaction comparison via X-Pro-Key authentication",
        internCodeLabel: "Professional Access Key (X-Pro-Key)",
        internCodePlaceholder: "Enter your pro access key",
        internLoginBtn: "Unlock Workspace",
        keyRequired: "Please enter your professional access key.",
        authFailed: "Authentication failed (HTTP 401). Check your X-Pro-Key and try again.",
        workspaceUnlocked: "Workspace ready. Enter at least 2 medicines to compare.",
        interactionHeading: "Multi-Drug Comparison (2+ Medicines)",
        proMedLabel: "Add Medicine",
        proMedPlaceholder: "e.g., warfarin, ibuprofen + aspirin",
        addBtn: "Add",
        compareBtn: "Compare Interactions",
        clearListBtn: "Clear List",
        needTwoMeds: "Add or enter at least 2 medicines to compare.",
        compareFailed: "Could not complete multi-drug comparison. Verify backend connectivity and X-Pro-Key.",
        limitedRestrictionBanner: "Limited Restriction Data: Some medicines are not in medicines.json. Deterministic rule coverage is limited for those items; DDInter pair findings are shown below.",
        noClashes: "No pairwise clashes returned.",
        summarySectionTitle: "Clinical Summary",
        counselingTitle: "Patient Counseling — Food & Drink",
        sourcesTitle: "Official Sources (NHS / EMC)",
        backendCheckFailedTitle: "ORANGE — Safety Check Could Not Be Completed",
        backendCheckFailedAction: "Do not rely on a blank/white verdict. Ask a pharmacist or doctor before taking this medicine.",
        backendCheckFailedReason: "Unable to reach the DDI checker safety engine (/check).",
        levels: {
            red: { badge: "RED", title: "RED — Do Not Take", action: "Do not take this medicine until a doctor or pharmacist reviews it." },
            orange: { badge: "ORANGE", title: "ORANGE — Caution", action: "Ask a pharmacist or doctor before taking this medicine." },
            white: { badge: "WHITE", title: "WHITE — No Rule Alert", action: "No specific warning found in our current ruleset; verify with a pharmacist." }
        }
    },
    fr: {
        pageTitle: "DDI checker | Assistant de sécurité médicamenteuse",
        badgeDemo: "Démo",
        backToPatient: "← Mode patient",
        internBtn: "Portail clinicien / interne",
        heroKicker: "Sécurité médicamenteuse déterministe",
        heroTitle: "Sachez si un médicament est sûr avant la prochaine prise.",
        appTagline: "DDI checker vérifie les urgences, allergies, maladies chroniques, plantes et interactions en langage clair pour les patients et seniors.",
        disclaimer: "⚠️ Démo éducative uniquement — ni diagnostic, ni ordonnance, ni garantie clinique.",
        startPatientCheck: "Démarrer le contrôle",
        previewEyebrow: "Aperçu des verdicts",
        previewRedTitle: "ROUGE — Ne pas prendre",
        previewRedDesc: "Conflit urgent ou allergie sévère",
        previewOrangeTitle: "ORANGE — Demander conseil",
        previewOrangeDesc: "Prudence rénale, posologique ou interaction",
        previewWhiteTitle: "BLANC — Aucune alerte",
        previewWhiteDesc: "À confirmer avec un pharmacien",
        previewFoodTitle: "Aliments et boissons à éviter",
        previewFoodDesc: "Signale alcool, pamplemousse, caféine ou produits laitiers.",
        statMedicines: "Médicaments vérifiés",
        statPowered: "Propulsé",
        statLangs: "RTL prêt",
        statDeterministic: "Déterministe",
        loadingText: "Vérification des règles (100 médicaments) et DDInter...",
        footerText: "© 2026 DDI checker | Assistant de sécurité médicamenteuse",
        back: "Retour",
        next: "Suivant",
        noneOfTheseContinue: "Aucun de ces signes — Continuer",
        reviewAnswers: "Vérifier les réponses",
        dontKnow: "Je ne sais pas",
        emergencyTitle: "1. Contrôle d'urgence",
        emergencySub: "Sélectionnez tout signe d'alerte actuel. Un choix déclenche l'arrêt d'urgence immédiat.",
        aboutTitle: "2. À propos de vous",
        sexLabel: "Sexe",
        male: "Homme",
        female: "Femme",
        ageLabel: "Âge",
        weightLabel: "Poids (kg)",
        pregnantLabel: "Grossesse ou allaitement",
        pregYes: "Oui",
        pregNo: "Non",
        pregUnknown: "Inconnu",
        bgTitle: "3. Antécédents médicaux",
        conditionsLabel: "Maladies chroniques",
        otherConditionsLabel: "Autres maladies (optionnel)",
        pastHistoryLabel: "Maladies et chirurgies passées",
        allergiesLabel: "Allergies",
        otherAllergiesLabel: "Autres allergies (optionnel)",
        allergyReactionsLabel: "Réaction / sévérité allergique",
        currentMedsLabel: "Médicaments actuels",
        herbsLabel: "Plantes et vitamines",
        saveProfileLabel: "Enregistrer mon profil sur cet appareil (étapes 2–3)",
        todayTitle: "4. Problème du jour",
        symptomsLabel: "Symptômes",
        durationLabel: "Durée des symptômes",
        severityLabel: "Sévérité",
        illnessLabel: "Nom de la maladie (si connu)",
        doctorLabel: "Confirmé par un médecin",
        medTitle: "5. Médicament cible",
        medicineLabel: "Nom du médicament (requis)",
        medicinePlaceholder: "Rechercher marque ou DCI (ex. : Doliprane, ibuprofène)",
        doseLabel: "Dose sur la boîte",
        recommendedLabel: "Recommandé par",
        medicineRequiredMsg: "Veuillez saisir ou choisir un médicament avant de continuer.",
        summaryTitle: "Vérifiez vos réponses",
        summarySub: "Confirmez vos informations avant la recherche de substance active.",
        editAnswers: "Modifier",
        findIngredient: "Trouver la substance active",
        ingredientTitle: "Confirmer la substance active",
        ingredientSubtitle: "Correspondance marque / DCI vers la substance active",
        activeIngredient: "Substance active",
        notRecognised: "not recognised",
        source: "Source",
        matchedFrom: "Correspondance",
        checkWarnings: "Vérifier les alertes",
        emergencyAlertTitle: "Consultez les urgences immédiatement",
        emergencyAlertBody: "Appelez les urgences ou rendez-vous à l'hôpital le plus proche. Ne prenez aucun médicament sans avis.",
        startOver: "Recommencer",
        reasonsHeader: "Pourquoi ce résultat",
        foodDrinkHeader: "Aliments et boissons à éviter",
        guideHeader: "Guide IA en langage clair",
        printSummary: "Imprimer / Enregistrer",
        anotherMedicine: "Vérifier un autre médicament",
        resetAll: "Tout réinitialiser",
        whiteDisclaimer: "⚠️ Remarque : un résultat blanc signifie qu'aucune alerte spécifique n'a été détectée, sans garantir l'innocuité.",
        internTitle: "Portail clinicien et interne",
        portalTag: "Comparaison multi-médicaments via X-Pro-Key",
        internCodeLabel: "Clé d'accès professionnelle (X-Pro-Key)",
        internCodePlaceholder: "Entrez votre clé d'accès pro",
        internLoginBtn: "Déverrouiller",
        keyRequired: "Veuillez saisir votre clé d'accès professionnelle.",
        authFailed: "Échec d'authentification (HTTP 401). Vérifiez X-Pro-Key.",
        workspaceUnlocked: "Espace prêt. Ajoutez au moins 2 médicaments.",
        interactionHeading: "Comparaison multi-médicaments (2+)",
        proMedLabel: "Ajouter un médicament",
        proMedPlaceholder: "ex. : warfarine, ibuprofène + aspirine",
        addBtn: "Ajouter",
        compareBtn: "Comparer les interactions",
        clearListBtn: "Effacer",
        needTwoMeds: "Ajoutez au moins 2 médicaments à comparer.",
        compareFailed: "Impossible de terminer la comparaison. Vérifiez le serveur et X-Pro-Key.",
        limitedRestrictionBanner: "Données de restriction limitées : certains médicaments ne figurent pas dans medicines.json. Les résultats DDInter sont affichés ci-dessous.",
        noClashes: "Aucune interaction par paire signalée.",
        summarySectionTitle: "Synthèse clinique",
        counselingTitle: "Conseil patient — Aliments et boissons",
        sourcesTitle: "Sources officielles (NHS / EMC)",
        backendCheckFailedTitle: "ORANGE — Vérification de sécurité incomplète",
        backendCheckFailedAction: "Ne considérez pas ceci comme sûr. Demandez conseil à un pharmacien ou médecin.",
        backendCheckFailedReason: "Impossible de contacter le moteur de sécurité (/check).",
        levels: {
            red: { badge: "ROUGE", title: "ROUGE — Ne pas prendre", action: "Ne prenez pas ce médicament avant l'avis d'un médecin ou pharmacien." },
            orange: { badge: "ORANGE", title: "ORANGE — Prudence", action: "Demandez l'avis d'un pharmacien ou d'un médecin avant la prise." },
            white: { badge: "BLANC", title: "BLANC — Aucune alerte", action: "Aucune alerte dans les règles actuelles ; vérifiez avec un pharmacien." }
        }
    },
    ar: {
        pageTitle: "DDI checker | مساعد سلامة الأدوية",
        badgeDemo: "تجريبي",
        backToPatient: "← العودة لوضع المريض",
        internBtn: "بوابة الأطباء / المتدربين",
        heroKicker: "سلامة دوائية حتمية",
        heroTitle: "اعرف هل الدواء آمناً قبل تناول الجرعة التالية.",
        appTagline: "يفحص DDI checker علامات الطوارئ والحساسية والأمراض المزمنة والأعشاب والتداخلات الدوائية بلغة واضحة للمرضى وكبار السن.",
        disclaimer: "⚠️ عرض تعليمي وتجريبي فقط — ليس تشخيصاً طبياً ولا وصفة علاجية ولا ضماناً سريرياً.",
        startPatientCheck: "ابدأ فحص المريض",
        previewEyebrow: "معاينة النتائج",
        previewRedTitle: "أحمر — لا تتناوله",
        previewRedDesc: "تعارض عاجل أو حساسية شديدة",
        previewOrangeTitle: "برتقالي — استشر الصيدلي",
        previewOrangeDesc: "تنبيه للجرعة أو الكلى أو التداخل",
        previewWhiteTitle: "أبيض — لا تنبيه بالقواعد",
        previewWhiteDesc: "تأكد مع الصيدلي قبل الاستخدام",
        previewFoodTitle: "تحذيرات الطعام والشراب",
        previewFoodDesc: "ينبه تلقائياً لتعارض الكحول أو الجريب فروت أو الكافيين أو الألبان.",
        statMedicines: "دواء موثق",
        statPowered: "مدعوم بـ",
        statLangs: "دعم RTL",
        statDeterministic: "قواعد حتمية",
        loadingText: "جارٍ فحص قواعد 100 دواء وقاعدة DDInter...",
        footerText: "© 2026 DDI checker | مساعد سلامة الأدوية",
        back: "السابق",
        next: "التالي",
        noneOfTheseContinue: "لا شيء من هذه — متابعة",
        reviewAnswers: "مراجعة الإجابات",
        dontKnow: "لا أعرف",
        emergencyTitle: "1. فحص الطوارئ",
        emergencySub: "اختر أي علامة تحذير موجودة الآن. أي اختيار يوقف الفحص فوراً للتوجه للطوارئ.",
        aboutTitle: "2. معلومات عنك",
        sexLabel: "الجنس",
        male: "ذكر",
        female: "أنثى",
        ageLabel: "العمر",
        weightLabel: "الوزن (كغ)",
        pregnantLabel: "الحمل أو الرضاعة",
        pregYes: "نعم",
        pregNo: "لا",
        pregUnknown: "غير معروف",
        bgTitle: "3. الخلفية الطبية",
        conditionsLabel: "الأمراض المزمنة",
        otherConditionsLabel: "أمراض أخرى (اختياري)",
        pastHistoryLabel: "الأمراض والعمليات السابقة",
        allergiesLabel: "الحساسيات",
        otherAllergiesLabel: "حساسيات أخرى (اختياري)",
        allergyReactionsLabel: "تفاعل الحساسية / شدتها",
        currentMedsLabel: "الأدوية الحالية",
        herbsLabel: "الأعشاب والفيتامينات",
        saveProfileLabel: "حفظ ملفي على هذا الجهاز (الخطوتان 2–3)",
        todayTitle: "4. مشكلة اليوم",
        symptomsLabel: "الأعراض",
        durationLabel: "مدة الأعراض",
        severityLabel: "الشدة",
        illnessLabel: "اسم المرض (إن وُجد)",
        doctorLabel: "تأكيد الطبيب",
        medTitle: "5. الدواء المستهدف",
        medicineLabel: "اسم الدواء (مطلوب)",
        medicinePlaceholder: "ابحث بالاسم التجاري أو العلمي (مثال: Doliprane, ibuprofen)",
        doseLabel: "الجرعة على العلبة",
        recommendedLabel: "الموصي به",
        medicineRequiredMsg: "يرجى إدخال أو اختيار اسم الدواء قبل المتابعة.",
        summaryTitle: "مراجعة إجاباتك",
        summarySub: "تأكد من بياناتك قبل البحث عن المادة الفعالة.",
        editAnswers: "تعديل الإجابات",
        findIngredient: "البحث عن المادة الفعالة",
        ingredientTitle: "تأكيد المادة الفعالة",
        ingredientSubtitle: "ربط الاسم التجاري أو العلمي بالمادة الفعالة",
        activeIngredient: "المادة الفعالة",
        notRecognised: "not recognised",
        source: "المصدر",
        matchedFrom: "مطابقة من",
        checkWarnings: "فحص التحذيرات",
        emergencyAlertTitle: "اطلب الإسعاف فوراً",
        emergencyAlertBody: "اتصل بالطوارئ أو توجه لأقرب قسم إسعاف فوراً. لا تتناول أي دواء دون وصفة.",
        startOver: "البدء من جديد",
        reasonsHeader: "سبب هذه النتيجة",
        foodDrinkHeader: "أطعمة ومشروبات يُنصح بتجنبها",
        guideHeader: "دليل الذكاء الاصطناعي بلغة مبسطة",
        printSummary: "طباعة / حفظ الملخص",
        anotherMedicine: "فحص دواء آخر",
        resetAll: "إعادة ضبط الكل",
        whiteDisclaimer: "⚠️ تنبيه: النتيجة البيضاء تعني عدم رصد تحذير محدد ضمن القواعد الحالية، ولا تعني ضمان الأمان.",
        internTitle: "بوابة الأطباء والمتدربين",
        portalTag: "مقارنة عدة أدوية عبر مصادقة X-Pro-Key",
        internCodeLabel: "مفتاح الوصول المهني (X-Pro-Key)",
        internCodePlaceholder: "أدخل مفتاح الوصول المهني",
        internLoginBtn: "فتح مساحة العمل",
        keyRequired: "يرجى إدخال مفتاح الوصول المهني.",
        authFailed: "فشل التحقق (HTTP 401). تحقق من مفتاح X-Pro-Key.",
        workspaceUnlocked: "مساحة العمل جاهزة. أضف دواءين على الأقل للمقارنة.",
        interactionHeading: "مقارنة عدة أدوية (دواءان أو أكثر)",
        proMedLabel: "إضافة دواء",
        proMedPlaceholder: "مثال: warfarin, ibuprofen + aspirin",
        addBtn: "إضافة",
        compareBtn: "مقارنة التداخلات",
        clearListBtn: "مسح القائمة",
        needTwoMeds: "أضف دواءين على الأقل للمقارنة.",
        compareFailed: "تعذر إتمام المقارنة. تحقق من الخادم ومفتاح X-Pro-Key.",
        limitedRestrictionBanner: "بيانات قيود محدودة: بعض الأدوية غير موجودة في medicines.json. تُعرض نتائج DDInter أدناه.",
        noClashes: "لا توجد تداخلات مسجلة بين الأزواج.",
        summarySectionTitle: "الملخص السريري",
        counselingTitle: "إرشاد المريض — الطعام والشراب",
        sourcesTitle: "المصادر الرسمية (NHS / EMC)",
        backendCheckFailedTitle: "برتقالي — تعذر إتمام فحص السلامة",
        backendCheckFailedAction: "لا تعتبر هذا أماناً مؤكداً. استشر صيدلياً أو طبيباً قبل تناول الدواء.",
        backendCheckFailedReason: "تعذر الوصول إلى محرك السلامة (/check).",
        levels: {
            red: { badge: "أحمر", title: "أحمر — لا تتناوله", action: "لا تتناول هذا الدواء حتى يراجعه طبيب أو صيدلي." },
            orange: { badge: "برتقالي", title: "برتقالي — حذر", action: "استشر صيدلياً أو طبيباً قبل تناول هذا الدواء." },
            white: { badge: "أبيض", title: "أبيض — لا تنبيه", action: "لا يوجد تحذير محدد في القواعد الحالية؛ تأكد مع الصيدلي." }
        }
    }
};

const els = {
    languageSelect: document.getElementById("languageSelect"),
    badgeDemo: document.getElementById("badgeDemo"),
    backToPatientBtn: document.getElementById("backToPatientBtn"),
    backToPatientText: document.getElementById("backToPatientText"),
    internBtnText: document.getElementById("internBtnText"),
    openInternModeBtn: document.getElementById("openInternModeBtn"),
    heroInternBtn: document.getElementById("heroInternBtn"),
    heroInternText: document.getElementById("heroInternText"),
    startPatientCheckBtn: document.getElementById("startPatientCheckBtn"),
    startPatientCheckText: document.getElementById("startPatientCheckText"),

    heroKicker: document.getElementById("heroKicker"),
    heroTitle: document.getElementById("heroTitle"),
    appTagline: document.getElementById("appTagline"),
    disclaimerText: document.getElementById("disclaimerText"),
    previewEyebrow: document.getElementById("previewEyebrow"),
    previewRedTitle: document.getElementById("previewRedTitle"),
    previewRedDesc: document.getElementById("previewRedDesc"),
    previewOrangeTitle: document.getElementById("previewOrangeTitle"),
    previewOrangeDesc: document.getElementById("previewOrangeDesc"),
    previewWhiteTitle: document.getElementById("previewWhiteTitle"),
    previewWhiteDesc: document.getElementById("previewWhiteDesc"),
    previewFoodTitle: document.getElementById("previewFoodTitle"),
    previewFoodDesc: document.getElementById("previewFoodDesc"),
    statMedicines: document.getElementById("statMedicines"),
    statPowered: document.getElementById("statPowered"),
    statLangs: document.getElementById("statLangs"),
    statDeterministic: document.getElementById("statDeterministic"),

    landingSection: document.getElementById("landingSection"),
    progressStepper: document.getElementById("progressStepper"),
    wizardSection: document.getElementById("wizardSection"),
    stepContainer: document.getElementById("stepContainer"),
    wizardValidationMsg: document.getElementById("wizardValidationMsg"),
    prevBtn: document.getElementById("prevBtn"),
    dontKnowBtn: document.getElementById("dontKnowBtn"),
    nextBtn: document.getElementById("nextBtn"),

    summarySection: document.getElementById("summarySection"),
    summaryTitle: document.getElementById("summaryTitle"),
    summarySub: document.getElementById("summarySub"),
    summaryList: document.getElementById("summaryList"),
    summaryErrorMsg: document.getElementById("summaryErrorMsg"),
    editAnswersBtn: document.getElementById("editAnswersBtn"),
    confirmMedicineBtn: document.getElementById("confirmMedicineBtn"),

    ingredientConfirmSection: document.getElementById("ingredientConfirmSection"),
    ingredientTitle: document.getElementById("ingredientTitle"),
    ingredientSubtitle: document.getElementById("ingredientSubtitle"),
    ingredientDetails: document.getElementById("ingredientDetails"),
    checkErrorMsg: document.getElementById("checkErrorMsg"),
    backToSummaryBtn: document.getElementById("backToSummaryBtn"),
    runWarningsBtn: document.getElementById("runWarningsBtn"),

    emergencySection: document.getElementById("emergencySection"),
    emergencyTitle: document.getElementById("emergencyTitle"),
    emergencyBody: document.getElementById("emergencyBody"),
    emergencySelectedList: document.getElementById("emergencySelectedList"),
    emergencyRestartBtn: document.getElementById("emergencyRestartBtn"),

    resultSection: document.getElementById("resultSection"),
    resultCard: document.getElementById("resultCard"),
    resultBadge: document.getElementById("resultBadge"),
    resultDurationBadge: document.getElementById("resultDurationBadge"),
    resultTitle: document.getElementById("resultTitle"),
    resultAction: document.getElementById("resultAction"),
    reasonsHeader: document.getElementById("reasonsHeader"),
    resultReasons: document.getElementById("resultReasons"),
    foodDrinkCard: document.getElementById("foodDrinkCard"),
    foodDrinkHeader: document.getElementById("foodDrinkHeader"),
    resultFoodDrink: document.getElementById("resultFoodDrink"),
    guideHeader: document.getElementById("guideHeader"),
    resultExplanation: document.getElementById("resultExplanation"),
    whiteDisclaimer: document.getElementById("whiteDisclaimer"),
    printSummaryBtn: document.getElementById("printSummaryBtn"),
    printSummaryText: document.getElementById("printSummaryText"),
    anotherMedicineBtn: document.getElementById("anotherMedicineBtn"),
    restartBtn: document.getElementById("restartBtn"),

    internSection: document.getElementById("internSection"),
    internTitle: document.getElementById("internTitle"),
    portalTag: document.getElementById("portalTag"),
    internCodeLabel: document.getElementById("internCodeLabel"),
    internCode: document.getElementById("internCode"),
    internLoginForm: document.getElementById("internLoginForm"),
    internLoginBtn: document.getElementById("internLoginBtn"),
    internLoginMessage: document.getElementById("internLoginMessage"),
    internWorkspace: document.getElementById("internWorkspace"),
    interactionHeading: document.getElementById("interactionHeading"),
    proMedLabel: document.getElementById("proMedLabel"),
    proMedInput: document.getElementById("proMedInput"),
    addProMedBtn: document.getElementById("addProMedBtn"),
    proAutocompleteList: document.getElementById("proAutocompleteList"),
    proSelectedChips: document.getElementById("proSelectedChips"),
    checkInteractionsBtn: document.getElementById("checkInteractionsBtn"),
    clearProMedsBtn: document.getElementById("clearProMedsBtn"),
    proRestrictionBanner: document.getElementById("proRestrictionBanner"),
    proSummarySection: document.getElementById("proSummarySection"),
    interactionResults: document.getElementById("interactionResults"),
    proCounselingSection: document.getElementById("proCounselingSection"),
    proSourcesSection: document.getElementById("proSourcesSection"),

    loadingOverlay: document.getElementById("loadingOverlay"),
    loadingText: document.getElementById("loadingText"),
    footerText: document.getElementById("footerText")
};

function t() {
    return uiText[state.language] || uiText.en;
}

function escapeHtml(val) {
    return String(val ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

function setLoading(active, customMsg) {
    state.isSubmitting = active;
    if (els.loadingOverlay) {
        els.loadingOverlay.hidden = !active;
        if (active && els.loadingText) {
            els.loadingText.textContent = customMsg || t().loadingText;
        }
    }
}

function parseListArray(raw) {
    if (!raw) return [];
    const text = String(raw).trim();
    if (!text) return [];
    const lower = text.toLowerCase();
    if (NONE_TOKENS.has(lower) || UNKNOWN_TOKENS.has(lower)) return [];
    return text
        .split(/[,،;\n]+/)
        .map((s) => s.trim())
        .filter((s) => s && !NONE_TOKENS.has(s.toLowerCase()) && !UNKNOWN_TOKENS.has(s.toLowerCase()));
}

function splitMultiDrugInput(raw) {
    if (!raw) return [];
    return String(raw)
        .split(/(?:,|،|\+|\band\b|\bet\b|\bو\b)/i)
        .map((s) => s.trim())
        .filter(Boolean);
}

function isNoneOrEmpty(raw) {
    if (!raw) return true;
    const lower = String(raw).trim().toLowerCase();
    return !lower || NONE_TOKENS.has(lower);
}

function getCombinedConditions() {
    const chips = state.answers.conditionChips.filter((c) => c !== "None");
    const extra = parseListArray(state.answers.otherConditions);
    return Array.from(new Set([...chips, ...extra]));
}

// Fix 1: Expand "Aspirin / NSAIDs" into ["aspirin", "nsaid"], lowercase & deduplicate
function getCombinedAllergies() {
    const expanded = [];
    state.answers.allergyChips.forEach((chip) => {
        if (!chip || chip === "None") return;
        const norm = chip.trim().toLowerCase();
        if (norm === "aspirin / nsaids" || norm === "aspirin/nsaids") {
            expanded.push("aspirin", "nsaid");
        } else {
            expanded.push(norm);
        }
    });

    parseListArray(state.answers.otherAllergies).forEach((item) => {
        const norm = item.trim().toLowerCase();
        if (norm === "aspirin / nsaids" || norm === "aspirin/nsaids") {
            expanded.push("aspirin", "nsaid");
        } else if (norm) {
            expanded.push(norm);
        }
    });

    return Array.from(new Set(expanded));
}

function hasAnyAllergySelection() {
    const hasChip = state.answers.allergyChips.some((c) => c && c !== "None");
    const hasOther = parseListArray(state.answers.otherAllergies).length > 0;
    return hasChip || hasOther;
}

function saveProfileIfEnabled() {
    if (!state.saveProfile) return;
    try {
        const profile = {
            age: state.answers.age,
            sex: state.answers.sex,
            weight_kg: state.answers.weight_kg,
            pregnant: state.answers.pregnant,
            conditionChips: state.answers.conditionChips,
            otherConditions: state.answers.otherConditions,
            past_history: state.answers.past_history,
            allergyChips: state.answers.allergyChips,
            otherAllergies: state.answers.otherAllergies,
            allergy_reactions: state.answers.allergy_reactions,
            current_medicines_text: state.answers.current_medicines_text,
            herbs_vitamins_text: state.answers.herbs_vitamins_text
        };
        localStorage.setItem(API_CONFIG.profileStorageKey, JSON.stringify(profile));
    } catch {
        // Ignore storage errors
    }
}

function loadSavedProfile() {
    try {
        const raw = localStorage.getItem(API_CONFIG.profileStorageKey);
        if (!raw) return;
        const p = JSON.parse(raw);
        Object.assign(state.answers, {
            age: p.age ?? "",
            sex: p.sex ?? "",
            weight_kg: p.weight_kg ?? "",
            pregnant: p.pregnant ?? "unknown",
            conditionChips: Array.isArray(p.conditionChips) ? p.conditionChips : [],
            otherConditions: p.otherConditions ?? "",
            past_history: p.past_history ?? "",
            allergyChips: Array.isArray(p.allergyChips) ? p.allergyChips : [],
            otherAllergies: p.otherAllergies ?? "",
            allergy_reactions: p.allergy_reactions ?? "",
            current_medicines_text: p.current_medicines_text ?? "",
            herbs_vitamins_text: p.herbs_vitamins_text ?? ""
        });
    } catch {
        // Ignore malformed localStorage
    }
}

// Fix 3: Read GET /medicines response { items: [{ canonical, names }] } + fallbacks
async function fetchMedicinesCatalog() {
    try {
        const res = await fetch(`${API_CONFIG.baseUrl}${API_CONFIG.endpoints.medicines}`);
        if (!res.ok) return;
        const data = await res.json();

        const rawItems = Array.isArray(data?.items)
            ? data.items
            : (Array.isArray(data?.medicines) ? data.medicines : (Array.isArray(data) ? data : []));

        const seen = new Set();
        const flat = [];

        rawItems.forEach((entry) => {
            if (typeof entry === "string") {
                const name = entry.trim();
                const key = name.toLowerCase();
                if (name && !seen.has(key)) {
                    seen.add(key);
                    flat.push({ brand: name, generic: "" });
                }
                return;
            }

            const canonical = String(entry?.canonical || entry?.generic || entry?.name || "").trim();
            const names = Array.isArray(entry?.names) ? entry.names : [];

            if (canonical) {
                const cKey = canonical.toLowerCase();
                if (!seen.has(cKey)) {
                    seen.add(cKey);
                    flat.push({ brand: canonical, generic: canonical });
                }
            }

            names.forEach((n) => {
                const label = String(n || "").trim();
                const nKey = label.toLowerCase();
                if (label && !seen.has(nKey)) {
                    seen.add(nKey);
                    flat.push({ brand: label, generic: canonical });
                }
            });
        });

        state.medicinesCatalog = flat;
    } catch {
        // Graceful offline degradation
    }
}

function getAutocompleteMatches(query) {
    const q = String(query || "").trim().toLowerCase();
    if (!q || !state.medicinesCatalog.length) return [];
    return state.medicinesCatalog
        .filter((m) => m.brand.toLowerCase().includes(q) || m.generic.toLowerCase().includes(q))
        .slice(0, 8);
}

function bindAutocomplete(inputEl, dropdownEl, onSelect) {
    if (!inputEl || !dropdownEl) return;

    const renderList = () => {
        const matches = getAutocompleteMatches(inputEl.value);
        if (!matches.length) {
            dropdownEl.hidden = true;
            dropdownEl.innerHTML = "";
            return;
        }
        dropdownEl.innerHTML = matches
            .map((m) => `
                <div class="autocomplete-item" data-value="${escapeHtml(m.brand || m.generic)}">
                    <span>${escapeHtml(m.brand || m.generic)}</span>
                    ${m.generic && m.generic.toLowerCase() !== (m.brand || "").toLowerCase()
                        ? `<span class="autocomplete-generic">${escapeHtml(m.generic)}</span>`
                        : ""}
                </div>
            `)
            .join("");
        dropdownEl.hidden = false;
    };

    inputEl.addEventListener("input", renderList);
    inputEl.addEventListener("focus", renderList);

    dropdownEl.addEventListener("click", (e) => {
        const item = e.target.closest(".autocomplete-item");
        if (!item) return;
        const val = item.dataset.value || "";
        inputEl.value = val;
        dropdownEl.hidden = true;
        if (onSelect) onSelect(val);
    });

    document.addEventListener("click", (e) => {
        if (!e.target.closest(".autocomplete-host")) {
            dropdownEl.hidden = true;
        }
    });
}

function applyLanguage(lang) {
    state.language = uiText[lang] ? lang : "en";
    const isRtl = state.language === "ar";
    document.documentElement.lang = state.language;
    document.documentElement.dir = isRtl ? "rtl" : "ltr";

    const dict = t();
    document.title = dict.pageTitle;
    if (els.badgeDemo) els.badgeDemo.textContent = dict.badgeDemo;
    if (els.backToPatientText) els.backToPatientText.textContent = dict.backToPatient;
    if (els.internBtnText) els.internBtnText.textContent = dict.internBtn;
    if (els.heroInternText) els.heroInternText.textContent = dict.internBtn;
    if (els.heroKicker) els.heroKicker.textContent = dict.heroKicker;
    if (els.heroTitle) els.heroTitle.textContent = dict.heroTitle;
    if (els.appTagline) els.appTagline.textContent = dict.appTagline;
    if (els.disclaimerText) els.disclaimerText.textContent = dict.disclaimer;
    if (els.startPatientCheckText) els.startPatientCheckText.textContent = dict.startPatientCheck;

    if (els.previewEyebrow) els.previewEyebrow.textContent = dict.previewEyebrow;
    if (els.previewRedTitle) els.previewRedTitle.textContent = dict.previewRedTitle;
    if (els.previewRedDesc) els.previewRedDesc.textContent = dict.previewRedDesc;
    if (els.previewOrangeTitle) els.previewOrangeTitle.textContent = dict.previewOrangeTitle;
    if (els.previewOrangeDesc) els.previewOrangeDesc.textContent = dict.previewOrangeDesc;
    if (els.previewWhiteTitle) els.previewWhiteTitle.textContent = dict.previewWhiteTitle;
    if (els.previewWhiteDesc) els.previewWhiteDesc.textContent = dict.previewWhiteDesc;
    if (els.previewFoodTitle) els.previewFoodTitle.textContent = dict.previewFoodTitle;
    if (els.previewFoodDesc) els.previewFoodDesc.textContent = dict.previewFoodDesc;

    if (els.statMedicines) els.statMedicines.textContent = dict.statMedicines;
    if (els.statPowered) els.statPowered.textContent = dict.statPowered;
    if (els.statLangs) els.statLangs.textContent = dict.statLangs;
    if (els.statDeterministic) els.statDeterministic.textContent = dict.statDeterministic;

    if (els.prevBtn) els.prevBtn.textContent = dict.back;
    if (els.dontKnowBtn) els.dontKnowBtn.textContent = dict.dontKnow;

    if (els.summaryTitle) els.summaryTitle.textContent = dict.summaryTitle;
    if (els.summarySub) els.summarySub.textContent = dict.summarySub;
    if (els.editAnswersBtn) els.editAnswersBtn.textContent = dict.editAnswers;
    if (els.confirmMedicineBtn) els.confirmMedicineBtn.textContent = dict.findIngredient;

    if (els.ingredientTitle) els.ingredientTitle.textContent = dict.ingredientTitle;
    if (els.ingredientSubtitle) els.ingredientSubtitle.textContent = dict.ingredientSubtitle;
    if (els.backToSummaryBtn) els.backToSummaryBtn.textContent = dict.back;
    if (els.runWarningsBtn) els.runWarningsBtn.textContent = dict.checkWarnings;

    if (els.emergencyTitle) els.emergencyTitle.textContent = dict.emergencyAlertTitle;
    if (els.emergencyBody) els.emergencyBody.textContent = dict.emergencyAlertBody;
    if (els.emergencyRestartBtn) els.emergencyRestartBtn.textContent = dict.startOver;

    if (els.reasonsHeader) els.reasonsHeader.textContent = dict.reasonsHeader;
    if (els.foodDrinkHeader) els.foodDrinkHeader.textContent = dict.foodDrinkHeader;
    if (els.guideHeader) els.guideHeader.textContent = dict.guideHeader;
    if (els.printSummaryText) els.printSummaryText.textContent = dict.printSummary;
    if (els.anotherMedicineBtn) els.anotherMedicineBtn.textContent = dict.anotherMedicine;
    if (els.restartBtn) els.restartBtn.textContent = dict.resetAll;
    if (els.whiteDisclaimer) els.whiteDisclaimer.textContent = dict.whiteDisclaimer;

    if (els.internTitle) els.internTitle.textContent = dict.internTitle;
    if (els.portalTag) els.portalTag.textContent = dict.portalTag;
    if (els.internCodeLabel) els.internCodeLabel.textContent = dict.internCodeLabel;
    if (els.internCode) els.internCode.placeholder = dict.internCodePlaceholder;
    if (els.internLoginBtn) els.internLoginBtn.textContent = dict.internLoginBtn;
    if (els.interactionHeading) els.interactionHeading.textContent = dict.interactionHeading;
    if (els.proMedLabel) els.proMedLabel.textContent = dict.proMedLabel;
    if (els.proMedInput) els.proMedInput.placeholder = dict.proMedPlaceholder;
    if (els.addProMedBtn) els.addProMedBtn.textContent = dict.addBtn;
    if (els.checkInteractionsBtn) els.checkInteractionsBtn.textContent = dict.compareBtn;
    if (els.clearProMedsBtn) els.clearProMedsBtn.textContent = dict.clearListBtn;
    if (els.footerText) els.footerText.textContent = dict.footerText;

    document.querySelectorAll(".step-label").forEach((el) => {
        const val = el.dataset[state.language];
        if (val) el.textContent = val;
    });

    updateStepper();
    if (!els.wizardSection.hidden) renderStep();
    if (!els.summarySection.hidden) renderSummary();
    if (!els.ingredientConfirmSection.hidden && state.resolvedMedicine) renderIngredientConfirm(state.resolvedMedicine);
    if (!els.resultSection.hidden && state.lastResult) renderResult(state.lastResult);
    if (!els.internSection.hidden && state.lastProResponse) renderProResponse(state.lastProResponse);
}

function updateStepper() {
    document.querySelectorAll(".step-node").forEach((node) => {
        const idx = Number(node.dataset.step);
        node.classList.remove("active", "completed");
        node.removeAttribute("aria-current");
        if (idx < state.step) node.classList.add("completed");
        else if (idx === state.step) {
            node.classList.add("active");
            node.setAttribute("aria-current", "step");
        }
    });
}

function showSection(sectionId) {
    [
        "landingSection",
        "wizardSection",
        "summarySection",
        "ingredientConfirmSection",
        "emergencySection",
        "resultSection",
        "internSection"
    ].forEach((id) => {
        const el = document.getElementById(id);
        if (el) el.hidden = id !== sectionId;
    });

    if (els.progressStepper) {
        els.progressStepper.hidden = sectionId !== "wizardSection";
    }
    if (els.backToPatientBtn) {
        els.backToPatientBtn.hidden = sectionId !== "internSection";
    }
}

function renderStep() {
    const dict = t();
    updateStepper();
    if (els.wizardValidationMsg) {
        els.wizardValidationMsg.hidden = true;
        els.wizardValidationMsg.textContent = "";
    }

    let html = "";

    if (state.step === 0) {
        html += `
            <h2 class="section-title">${escapeHtml(dict.emergencyTitle)}</h2>
            <p class="section-subtitle">${escapeHtml(dict.emergencySub)}</p>
            <div class="emergency-grid">
        `;
        EMERGENCY_OPTIONS.forEach((opt) => {
            const active = state.answers.emergency.includes(opt.key) ? "selected" : "";
            html += `
                <button type="button" class="emergency-card ${active}" data-emergency-key="${escapeHtml(opt.key)}">
                    <span class="emergency-warn-icon" aria-hidden="true">${opt.icon}</span>
                    <span>${escapeHtml(opt[state.language] || opt.en)}</span>
                </button>
            `;
        });
        html += `</div>`;
    } else if (state.step === 1) {
        const isFemale = state.answers.sex === "female";
        html += `
            <h2 class="section-title">${escapeHtml(dict.aboutTitle)}</h2>
            <div class="form-row-2">
                <div class="form-group">
                    <label for="ageInput">${escapeHtml(dict.ageLabel)}</label>
                    <input type="number" id="ageInput" min="0" max="125" value="${escapeHtml(state.answers.age)}">
                </div>
                <div class="form-group">
                    <label for="weightInput">${escapeHtml(dict.weightLabel)}</label>
                    <input type="number" id="weightInput" min="1" max="350" step="0.1" value="${escapeHtml(state.answers.weight_kg)}">
                </div>
            </div>
            <div class="form-group">
                <label>${escapeHtml(dict.sexLabel)}</label>
                <div class="segmented-group">
                    <button type="button" class="seg-btn ${state.answers.sex === "male" ? "active" : ""}" data-sex="male">${escapeHtml(dict.male)}</button>
                    <button type="button" class="seg-btn ${state.answers.sex === "female" ? "active" : ""}" data-sex="female">${escapeHtml(dict.female)}</button>
                </div>
            </div>
            <div id="pregnancyBox" class="conditional-box" ${isFemale ? "" : "hidden"}>
                <label>${escapeHtml(dict.pregnantLabel)}</label>
                <div class="segmented-group">
                    <button type="button" class="seg-btn ${state.answers.pregnant === "yes" ? "active" : ""}" data-preg="yes">${escapeHtml(dict.pregYes)}</button>
                    <button type="button" class="seg-btn ${state.answers.pregnant === "no" ? "active" : ""}" data-preg="no">${escapeHtml(dict.pregNo)}</button>
                    <button type="button" class="seg-btn ${state.answers.pregnant === "unknown" ? "active" : ""}" data-preg="unknown">${escapeHtml(dict.pregUnknown)}</button>
                </div>
            </div>
        `;
    } else if (state.step === 2) {
        const showAllergyDetails = hasAnyAllergySelection();
        html += `
            <h2 class="section-title">${escapeHtml(dict.bgTitle)}</h2>
            <div class="form-group">
                <label>${escapeHtml(dict.conditionsLabel)}</label>
                <div class="chip-grid">
                    ${CHRONIC_CHIPS.map((c) => {
                        const sel = state.answers.conditionChips.includes(c.key) ? "selected" : "";
                        return `<button type="button" class="chip-btn ${sel}" data-cond-chip="${escapeHtml(c.key)}">${escapeHtml(c[state.language] || c.en)}</button>`;
                    }).join("")}
                </div>
                <label for="otherConditionsInput">${escapeHtml(dict.otherConditionsLabel)}</label>
                <input type="text" id="otherConditionsInput" value="${escapeHtml(state.answers.otherConditions)}">
            </div>

            <div class="form-group">
                <label for="pastHistoryInput">${escapeHtml(dict.pastHistoryLabel)}</label>
                <input type="text" id="pastHistoryInput" value="${escapeHtml(state.answers.past_history)}">
            </div>

            <div class="form-group">
                <label>${escapeHtml(dict.allergiesLabel)}</label>
                <div class="chip-grid">
                    ${ALLERGY_CHIPS.map((a) => {
                        const sel = state.answers.allergyChips.includes(a.key) ? "selected" : "";
                        return `<button type="button" class="chip-btn ${sel}" data-allergy-chip="${escapeHtml(a.key)}">${escapeHtml(a[state.language] || a.en)}</button>`;
                    }).join("")}
                </div>
                <label for="otherAllergiesInput">${escapeHtml(dict.otherAllergiesLabel)}</label>
                <input type="text" id="otherAllergiesInput" value="${escapeHtml(state.answers.otherAllergies)}">
            </div>

            <div id="allergyReactionBox" class="conditional-box" ${showAllergyDetails ? "" : "hidden"}>
                <label for="allergyReactionsInput">${escapeHtml(dict.allergyReactionsLabel)}</label>
                <input type="text" id="allergyReactionsInput" value="${escapeHtml(state.answers.allergy_reactions)}">
            </div>

            <div class="form-row-2">
                <div class="form-group autocomplete-host">
                    <label for="currentMedsInput">${escapeHtml(dict.currentMedsLabel)}</label>
                    <input type="text" id="currentMedsInput" autocomplete="off" value="${escapeHtml(state.answers.current_medicines_text)}">
                    <div id="currentMedsDropdown" class="autocomplete-dropdown" hidden></div>
                </div>
                <div class="form-group autocomplete-host">
                    <label for="herbsInput">${escapeHtml(dict.herbsLabel)}</label>
                    <input type="text" id="herbsInput" autocomplete="off" value="${escapeHtml(state.answers.herbs_vitamins_text)}">
                    <div id="herbsDropdown" class="autocomplete-dropdown" hidden></div>
                </div>
            </div>

            <div class="profile-toggle-row">
                <label for="saveProfileToggle">
                    <input type="checkbox" id="saveProfileToggle" ${state.saveProfile ? "checked" : ""}>
                    <span>${escapeHtml(dict.saveProfileLabel)}</span>
                </label>
            </div>
        `;
    } else if (state.step === 3) {
        const showDoctorConfirmed = !isNoneOrEmpty(state.answers.illness_name);
        html += `
            <h2 class="section-title">${escapeHtml(dict.todayTitle)}</h2>
            <div class="form-group">
                <label for="symptomsInput">${escapeHtml(dict.symptomsLabel)}</label>
                <input type="text" id="symptomsInput" value="${escapeHtml(state.answers.symptoms)}">
            </div>

            <div class="form-group">
                <label>${escapeHtml(dict.durationLabel)}</label>
                <div class="segmented-group">
                    ${DURATION_OPTIONS.map((d) => {
                        const active = state.answers.symptom_duration === d.value ? "active" : "";
                        return `<button type="button" class="seg-btn ${active}" data-duration="${escapeHtml(d.value)}">${escapeHtml(d[state.language] || d.en)}</button>`;
                    }).join("")}
                </div>
            </div>

            <div class="form-group">
                <label>${escapeHtml(dict.severityLabel)}</label>
                <div class="segmented-group">
                    ${SEVERITY_OPTIONS.map((s) => {
                        const active = state.answers.symptom_severity === s.value ? "active" : "";
                        return `<button type="button" class="seg-btn ${active}" data-severity="${escapeHtml(s.value)}">${escapeHtml(s[state.language] || s.en)}</button>`;
                    }).join("")}
                </div>
            </div>

            <div class="form-group">
                <label for="illnessNameInput">${escapeHtml(dict.illnessLabel)}</label>
                <input type="text" id="illnessNameInput" value="${escapeHtml(state.answers.illness_name)}">
            </div>

            <div id="doctorConfirmedBox" class="conditional-box" ${showDoctorConfirmed ? "" : "hidden"}>
                <label>${escapeHtml(dict.doctorLabel)}</label>
                <div class="segmented-group">
                    ${DOCTOR_CONFIRMED_OPTIONS.map((dc) => {
                        const active = state.answers.doctor_confirmed === dc.value ? "active" : "";
                        return `<button type="button" class="seg-btn ${active}" data-doc="${escapeHtml(dc.value)}">${escapeHtml(dc[state.language] || dc.en)}</button>`;
                    }).join("")}
                </div>
            </div>
        `;
    } else if (state.step === 4) {
        html += `
            <h2 class="section-title">${escapeHtml(dict.medTitle)}</h2>
            <div class="form-group autocomplete-host">
                <label for="medicineInput">${escapeHtml(dict.medicineLabel)}</label>
                <input type="text" id="medicineInput" autocomplete="off" placeholder="${escapeHtml(dict.medicinePlaceholder)}" value="${escapeHtml(state.answers.medicine)}">
                <div id="medicineDropdown" class="autocomplete-dropdown" hidden></div>
            </div>
            <div class="form-row-2">
                <div class="form-group">
                    <label for="doseInput">${escapeHtml(dict.doseLabel)}</label>
                    <input type="text" id="doseInput" value="${escapeHtml(state.answers.dose)}">
                </div>
                <div class="form-group">
                    <label for="recommendedInput">${escapeHtml(dict.recommendedLabel)}</label>
                    <input type="text" id="recommendedInput" value="${escapeHtml(state.answers.recommended_by)}">
                </div>
            </div>
        `;
    }

    els.stepContainer.innerHTML = html;
    wireStepInteractions();

    els.prevBtn.disabled = state.step === 0;
    els.dontKnowBtn.hidden = state.step === 0 || state.step === 4;

    // Fix 5: Clear emergency continue label across EN / FR / AR
    const label = state.step === 0
        ? dict.noneOfTheseContinue
        : (state.step === 4 ? dict.reviewAnswers : dict.next);

    els.nextBtn.innerHTML = `
        <span>${escapeHtml(label)}</span>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="arrow-icon" aria-hidden="true">
            <line x1="5" y1="12" x2="19" y2="12" />
            <polyline points="12 5 19 12 12 19" />
        </svg>
    `;
}

function wireStepInteractions() {
    els.stepContainer.querySelectorAll("[data-emergency-key]").forEach((btn) => {
        btn.addEventListener("click", () => {
            const key = btn.dataset.emergencyKey;
            if (state.answers.emergency.includes(key)) {
                state.answers.emergency = state.answers.emergency.filter((k) => k !== key);
                btn.classList.remove("selected");
            } else {
                state.answers.emergency.push(key);
                btn.classList.add("selected");
                showEmergencyScreen();
            }
        });
    });

    els.stepContainer.querySelectorAll("[data-sex]").forEach((btn) => {
        btn.addEventListener("click", () => {
            state.answers.sex = btn.dataset.sex;
            if (state.answers.sex !== "female") state.answers.pregnant = "unknown";
            els.stepContainer.querySelectorAll("[data-sex]").forEach((b) => b.classList.toggle("active", b === btn));
            const pregBox = document.getElementById("pregnancyBox");
            if (pregBox) pregBox.hidden = state.answers.sex !== "female";
            saveProfileIfEnabled();
        });
    });

    els.stepContainer.querySelectorAll("[data-preg]").forEach((btn) => {
        btn.addEventListener("click", () => {
            state.answers.pregnant = btn.dataset.preg;
            els.stepContainer.querySelectorAll("[data-preg]").forEach((b) => b.classList.toggle("active", b === btn));
            saveProfileIfEnabled();
        });
    });

    document.getElementById("ageInput")?.addEventListener("input", (e) => {
        state.answers.age = e.target.value.trim();
        saveProfileIfEnabled();
    });
    document.getElementById("weightInput")?.addEventListener("input", (e) => {
        state.answers.weight_kg = e.target.value.trim();
        saveProfileIfEnabled();
    });

    els.stepContainer.querySelectorAll("[data-cond-chip]").forEach((btn) => {
        btn.addEventListener("click", () => {
            const key = btn.dataset.condChip;
            if (key === "None") {
                state.answers.conditionChips = ["None"];
            } else {
                state.answers.conditionChips = state.answers.conditionChips.filter((c) => c !== "None");
                if (state.answers.conditionChips.includes(key)) {
                    state.answers.conditionChips = state.answers.conditionChips.filter((c) => c !== key);
                } else {
                    state.answers.conditionChips.push(key);
                }
            }
            renderStep();
            saveProfileIfEnabled();
        });
    });

    els.stepContainer.querySelectorAll("[data-allergy-chip]").forEach((btn) => {
        btn.addEventListener("click", () => {
            const key = btn.dataset.allergyChip;
            if (key === "None") {
                state.answers.allergyChips = ["None"];
                state.answers.allergy_reactions = "";
            } else {
                state.answers.allergyChips = state.answers.allergyChips.filter((a) => a !== "None");
                if (state.answers.allergyChips.includes(key)) {
                    state.answers.allergyChips = state.answers.allergyChips.filter((a) => a !== key);
                } else {
                    state.answers.allergyChips.push(key);
                }
            }
            renderStep();
            saveProfileIfEnabled();
        });
    });

    const syncAllergyBox = () => {
        const box = document.getElementById("allergyReactionBox");
        const active = hasAnyAllergySelection();
        if (box) box.hidden = !active;
        if (!active) state.answers.allergy_reactions = "";
        saveProfileIfEnabled();
    };

    document.getElementById("otherConditionsInput")?.addEventListener("input", (e) => {
        state.answers.otherConditions = e.target.value;
        saveProfileIfEnabled();
    });
    document.getElementById("pastHistoryInput")?.addEventListener("input", (e) => {
        state.answers.past_history = e.target.value;
        saveProfileIfEnabled();
    });
    document.getElementById("otherAllergiesInput")?.addEventListener("input", (e) => {
        state.answers.otherAllergies = e.target.value;
        syncAllergyBox();
    });
    document.getElementById("allergyReactionsInput")?.addEventListener("input", (e) => {
        state.answers.allergy_reactions = e.target.value;
        saveProfileIfEnabled();
    });
    document.getElementById("currentMedsInput")?.addEventListener("input", (e) => {
        state.answers.current_medicines_text = e.target.value;
        saveProfileIfEnabled();
    });
    document.getElementById("herbsInput")?.addEventListener("input", (e) => {
        state.answers.herbs_vitamins_text = e.target.value;
        saveProfileIfEnabled();
    });
    document.getElementById("saveProfileToggle")?.addEventListener("change", (e) => {
        state.saveProfile = e.target.checked;
        if (state.saveProfile) saveProfileIfEnabled();
        else localStorage.removeItem(API_CONFIG.profileStorageKey);
    });

    bindAutocomplete(
        document.getElementById("currentMedsInput"),
        document.getElementById("currentMedsDropdown"),
        (val) => {
            const cur = parseListArray(state.answers.current_medicines_text);
            if (!cur.includes(val)) cur.push(val);
            state.answers.current_medicines_text = cur.join(", ");
            document.getElementById("currentMedsInput").value = state.answers.current_medicines_text;
            saveProfileIfEnabled();
        }
    );

    bindAutocomplete(
        document.getElementById("herbsInput"),
        document.getElementById("herbsDropdown"),
        (val) => {
            const cur = parseListArray(state.answers.herbs_vitamins_text);
            if (!cur.includes(val)) cur.push(val);
            state.answers.herbs_vitamins_text = cur.join(", ");
            document.getElementById("herbsInput").value = state.answers.herbs_vitamins_text;
            saveProfileIfEnabled();
        }
    );

    document.getElementById("symptomsInput")?.addEventListener("input", (e) => {
        state.answers.symptoms = e.target.value;
    });
    els.stepContainer.querySelectorAll("[data-duration]").forEach((btn) => {
        btn.addEventListener("click", () => {
            state.answers.symptom_duration = btn.dataset.duration;
            els.stepContainer.querySelectorAll("[data-duration]").forEach((b) => b.classList.toggle("active", b === btn));
        });
    });
    els.stepContainer.querySelectorAll("[data-severity]").forEach((btn) => {
        btn.addEventListener("click", () => {
            state.answers.symptom_severity = btn.dataset.severity;
            els.stepContainer.querySelectorAll("[data-severity]").forEach((b) => b.classList.toggle("active", b === btn));
        });
    });
    document.getElementById("illnessNameInput")?.addEventListener("input", (e) => {
        state.answers.illness_name = e.target.value;
        const hideDoc = isNoneOrEmpty(state.answers.illness_name);
        const docBox = document.getElementById("doctorConfirmedBox");
        if (docBox) docBox.hidden = hideDoc;
        if (hideDoc) state.answers.doctor_confirmed = "unknown";
    });
    els.stepContainer.querySelectorAll("[data-doc]").forEach((btn) => {
        btn.addEventListener("click", () => {
            state.answers.doctor_confirmed = btn.dataset.doc;
            els.stepContainer.querySelectorAll("[data-doc]").forEach((b) => b.classList.toggle("active", b === btn));
        });
    });

    const medInput = document.getElementById("medicineInput");
    medInput?.addEventListener("input", (e) => {
        state.answers.medicine = e.target.value;
        if (els.wizardValidationMsg) els.wizardValidationMsg.hidden = true;
    });
    bindAutocomplete(medInput, document.getElementById("medicineDropdown"), (val) => {
        state.answers.medicine = val;
        if (els.wizardValidationMsg) els.wizardValidationMsg.hidden = true;
    });
    document.getElementById("doseInput")?.addEventListener("input", (e) => {
        state.answers.dose = e.target.value;
    });
    document.getElementById("recommendedInput")?.addEventListener("input", (e) => {
        state.answers.recommended_by = e.target.value;
    });
}

function showEmergencyScreen() {
    if (els.emergencySelectedList) {
        els.emergencySelectedList.innerHTML = state.answers.emergency
            .map((k) => {
                const opt = EMERGENCY_OPTIONS.find((o) => o.key === k);
                return `<span class="emergency-tag">${escapeHtml(opt?.[state.language] || opt?.en || k)}</span>`;
            })
            .join("");
    }
    showSection("emergencySection");
}

function renderSummary() {
    const dict = t();
    const conds = getCombinedConditions();
    const allergies = getCombinedAllergies();
    const meds = parseListArray(state.answers.current_medicines_text);
    const herbs = parseListArray(state.answers.herbs_vitamins_text);

    const rows = [
        [dict.ageLabel, state.answers.age || "-"],
        [dict.sexLabel, state.answers.sex || "unknown"],
        [dict.weightLabel, state.answers.weight_kg || "-"],
        ...(state.answers.sex === "female" ? [[dict.pregnantLabel, state.answers.pregnant || "unknown"]] : []),
        [dict.conditionsLabel, conds.length ? conds.join(", ") : "-"],
        [dict.allergiesLabel, allergies.length ? allergies.join(", ") : "-"],
        ...(allergies.length ? [[dict.allergyReactionsLabel, state.answers.allergy_reactions || "-"]] : []),
        [dict.currentMedsLabel, meds.length ? meds.join(", ") : "-"],
        [dict.herbsLabel, herbs.length ? herbs.join(", ") : "-"],
        [dict.symptomsLabel, state.answers.symptoms || "-"],
        [dict.durationLabel, state.answers.symptom_duration || "-"],
        [dict.severityLabel, state.answers.symptom_severity || "-"],
        [dict.illnessLabel, state.answers.illness_name || "-"],
        ...(!isNoneOrEmpty(state.answers.illness_name) ? [[dict.doctorLabel, state.answers.doctor_confirmed || "unknown"]] : []),
        [dict.medicineLabel, state.answers.medicine || "-"],
        [dict.doseLabel, state.answers.dose || "-"],
        [dict.recommendedLabel, state.answers.recommended_by || "-"]
    ];

    els.summaryList.innerHTML = rows
        .map(([k, v]) => `<div class="summary-row"><span class="summary-key">${escapeHtml(k)}</span><span class="summary-val">${escapeHtml(v)}</span></div>`)
        .join("");
}

async function apiPost(endpoint, payload, extraHeaders = {}) {
    const res = await fetch(`${API_CONFIG.baseUrl}${endpoint}`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            ...extraHeaders
        },
        body: JSON.stringify(payload)
    });
    if (!res.ok) {
        const err = new Error(`HTTP ${res.status}`);
        err.status = res.status;
        throw err;
    }
    return res.json();
}

function renderIngredientConfirm(data) {
    const dict = t();
    const ingredient = data?.active_ingredient ? String(data.active_ingredient).trim() : "";
    const recognized = ingredient.length > 0 && ingredient.toLowerCase() !== "unknown";

    els.ingredientDetails.innerHTML = `
        <div><strong>${escapeHtml(dict.activeIngredient)}:</strong> ${escapeHtml(recognized ? ingredient : dict.notRecognised)}</div>
        <div><strong>${escapeHtml(dict.source)}:</strong> ${escapeHtml(data?.source || "-")}</div>
        <div><strong>${escapeHtml(dict.matchedFrom)}:</strong> ${escapeHtml(data?.matched_from || state.answers.medicine || "-")}</div>
    `;
}

// Fix 4: Default sex to "unknown" when unselected
function buildCheckPayload() {
    const ageNum = state.answers.age !== "" ? Number(state.answers.age) : null;
    const weightNum = state.answers.weight_kg !== "" ? Number(state.answers.weight_kg) : null;
    const allergies = getCombinedAllergies();

    return {
        medicine: state.answers.medicine.trim(),
        active_ingredient: state.resolvedMedicine?.active_ingredient || null,
        emergency: state.answers.emergency,
        age: Number.isFinite(ageNum) ? ageNum : null,
        sex: state.answers.sex || "unknown",
        weight_kg: Number.isFinite(weightNum) ? weightNum : null,
        pregnant: state.answers.sex === "female" ? (state.answers.pregnant || "unknown") : "unknown",
        conditions: getCombinedConditions(),
        past_history: state.answers.past_history.trim(),
        allergies,
        allergy_reactions: allergies.length ? state.answers.allergy_reactions.trim() : "",
        current_medicines: parseListArray(state.answers.current_medicines_text),
        herbs_vitamins: parseListArray(state.answers.herbs_vitamins_text),
        symptoms: state.answers.symptoms.trim(),
        symptom_duration: state.answers.symptom_duration || "",
        symptom_severity: state.answers.symptom_severity || "",
        illness_name: state.answers.illness_name.trim(),
        doctor_confirmed: !isNoneOrEmpty(state.answers.illness_name) ? (state.answers.doctor_confirmed || "unknown") : "unknown",
        dose: state.answers.dose.trim() || null,
        recommended_by: state.answers.recommended_by.trim() || null,
        language: state.language
    };
}

// Fix 4: Escape full raw string first before replacing markers or line breaks
function formatGuideHtml(explanation) {
    if (!explanation) return "";
    let safe = escapeHtml(String(explanation));
    const sections = [
        "WHAT CAN HAPPEN",
        "WHAT TO DO",
        "CALL A DOCTOR IF YOU HAVE"
    ];
    const hasMarkers = sections.some((s) => safe.toUpperCase().includes(s));
    if (!hasMarkers) {
        return `<p>${safe.replace(/\n/g, "<br>")}</p>`;
    }
    sections.forEach((marker) => {
        const re = new RegExp(`(${marker}:?)`, "gi");
        safe = safe.replace(re, `</div><div class="guide-section"><strong>$1</strong>`);
    });
    safe = safe.replace(/^<\/div>/, "") + "</div>";
    return safe.replace(/\n/g, "<br>");
}

function renderResult(result) {
    const dict = t();
    const rawLevel = String(result?.level || "").toLowerCase();
    const level = ["red", "orange", "white"].includes(rawLevel) ? rawLevel : "orange";
    const cfg = dict.levels[level];

    state.lastResult = { ...result, level };

    els.resultCard.className = `result-card level-${level}`;
    els.resultBadge.textContent = cfg.badge;
    els.resultTitle.textContent = result.title || cfg.title;
    els.resultAction.textContent = result.action || cfg.action;

    if (els.resultDurationBadge) {
        const dur = result.symptom_duration || state.answers.symptom_duration;
        if (dur) {
            els.resultDurationBadge.textContent = dur;
            els.resultDurationBadge.hidden = false;
        } else {
            els.resultDurationBadge.hidden = true;
        }
    }

    const reasons = Array.isArray(result.reasons) && result.reasons.length ? result.reasons : [cfg.action];
    els.resultReasons.innerHTML = reasons.map((r) => `<li>${escapeHtml(r)}</li>`).join("");

    const foodDrink = Array.isArray(result.food_drink)
        ? result.food_drink
        : (result.food_drink ? [String(result.food_drink)] : []);

    if (els.foodDrinkCard && els.resultFoodDrink) {
        if (foodDrink.length > 0) {
            els.resultFoodDrink.innerHTML = foodDrink.map((item) => `<li>${escapeHtml(item)}</li>`).join("");
            els.foodDrinkCard.hidden = false;
        } else {
            els.foodDrinkCard.hidden = true;
        }
    }

    els.resultExplanation.innerHTML = formatGuideHtml(result.explanation || "");
    if (els.whiteDisclaimer) {
        els.whiteDisclaimer.hidden = level !== "white";
    }

    showSection("resultSection");
}

// Pro / Intern Portal
function renderProChips() {
    if (!els.proSelectedChips) return;
    els.proSelectedChips.innerHTML = state.proMeds
        .map((med, idx) => `
            <span class="selected-chip">
                ${escapeHtml(med)}
                <button type="button" data-remove-pro="${idx}" aria-label="Remove ${escapeHtml(med)}">&times;</button>
            </span>
        `)
        .join("");

    els.proSelectedChips.querySelectorAll("[data-remove-pro]").forEach((btn) => {
        btn.addEventListener("click", () => {
            const idx = Number(btn.dataset.removePro);
            state.proMeds.splice(idx, 1);
            renderProChips();
        });
    });
}

function addProMedicinesFromInput() {
    const parts = splitMultiDrugInput(els.proMedInput?.value || "");
    if (!parts.length) return;
    parts.forEach((p) => {
        if (!state.proMeds.some((m) => m.toLowerCase() === p.toLowerCase())) {
            state.proMeds.push(p);
        }
    });
    els.proMedInput.value = "";
    renderProChips();
}

function getPairSeverityClass(severity) {
    const s = String(severity || "").toLowerCase();
    if (s.includes("avoid") || s.includes("major") || s.includes("high") || s.includes("red")) {
        return "pair-red";
    }
    if (s.includes("careful") || s.includes("moderate") || s.includes("orange")) {
        return "pair-orange";
    }
    return "pair-slate";
}

// Fix 2: Match /pro/compare contract (ddinter, pairs, food_drink object/array, summary, fallbacks)
function renderProResponse(data) {
    const dict = t();
    state.lastProResponse = data;

    const missing = Array.isArray(data?.not_in_medicines_json) ? data.not_in_medicines_json : [];
    if (els.proRestrictionBanner) {
        if (missing.length > 0) {
            els.proRestrictionBanner.textContent = `${dict.limitedRestrictionBanner} (${missing.join(", ")})`;
            els.proRestrictionBanner.hidden = false;
        } else {
            els.proRestrictionBanner.hidden = true;
        }
    }

    if (els.proSummarySection) {
        if (data?.summary) {
            els.proSummarySection.innerHTML = `<strong>${escapeHtml(dict.summarySectionTitle)}</strong><div style="margin-top:4px;">${formatGuideHtml(data.summary)}</div>`;
            els.proSummarySection.hidden = false;
        } else {
            els.proSummarySection.hidden = true;
        }
    }

    const cardsHtml = [];

    if (Array.isArray(data?.pairs) && data.pairs.length) {
        data.pairs.forEach((p) => {
            const pairLabel = Array.isArray(p.pair) ? p.pair.join(" + ") : String(p.pair || "");
            const sev = p.level || p.severity || "";
            const cls = getPairSeverityClass(sev);
            const why = p.why || p.description || "";
            const srcs = Array.isArray(p.sources) && p.sources.length ? p.sources.join(", ") : "";
            cardsHtml.push(`
                <div class="pair-card ${cls}">
                    <div><strong>${escapeHtml(pairLabel)}</strong>${sev ? ` — <span>${escapeHtml(sev)}</span>` : ""}</div>
                    ${why ? `<div style="margin-top:4px;">${escapeHtml(why)}</div>` : ""}
                    ${srcs ? `<div style="margin-top:4px;"><small>${escapeHtml(srcs)}</small></div>` : ""}
                </div>
            `);
        });
    }

    if (Array.isArray(data?.ddinter) && data.ddinter.length) {
        data.ddinter.forEach((d) => {
            const pairLabel = String(d.pair || "");
            const sev = d.level || "";
            const cls = getPairSeverityClass(sev);
            const guidance = d.guidance || "";
            cardsHtml.push(`
                <div class="pair-card ${cls}">
                    <div><strong>DDInter: ${escapeHtml(pairLabel)}</strong>${sev ? ` — <span>${escapeHtml(sev)}</span>` : ""}</div>
                    ${guidance ? `<div style="margin-top:4px;">${escapeHtml(guidance)}</div>` : ""}
                </div>
            `);
        });
    }

    if (!cardsHtml.length) {
        const legacy = Array.isArray(data?.interactions)
            ? data.interactions
            : (Array.isArray(data?.clashes) ? data.clashes : []);
        legacy.forEach((p) => {
            const label = Array.isArray(p.pair) ? p.pair.join(" + ") : `${p.a ?? p.drug_a ?? ""} + ${p.b ?? p.drug_b ?? ""}`;
            const sev = p.severity || p.level || "";
            const cls = getPairSeverityClass(sev);
            const desc = p.description || p.why || p.guidance || "";
            cardsHtml.push(`
                <div class="pair-card ${cls}">
                    <div><strong>${escapeHtml(label)}</strong>${sev ? ` — <span>${escapeHtml(sev)}</span>` : ""}</div>
                    ${desc ? `<div style="margin-top:4px;">${escapeHtml(desc)}</div>` : ""}
                </div>
            `);
        });
    }

    els.interactionResults.innerHTML = cardsHtml.length
        ? cardsHtml.join("")
        : `<div class="pair-card pair-slate">${escapeHtml(dict.noClashes)}</div>`;

    const foodDrink = data?.food_drink;
    if (els.proCounselingSection) {
        if (foodDrink && typeof foodDrink === "object" && !Array.isArray(foodDrink)) {
            const entries = Object.entries(foodDrink).filter(([, list]) => Array.isArray(list) && list.length > 0);
            if (entries.length > 0) {
                els.proCounselingSection.innerHTML = `
                    <strong>${escapeHtml(dict.counselingTitle)}</strong>
                    ${entries.map(([med, items]) => `
                        <div class="pro-counseling-group">
                            <strong>${escapeHtml(med)}</strong>
                            <ul class="reasons-list" style="margin-top:4px;">
                                ${items.map((it) => `<li>${escapeHtml(it)}</li>`).join("")}
                            </ul>
                        </div>
                    `).join("")}
                `;
                els.proCounselingSection.hidden = false;
            } else {
                els.proCounselingSection.hidden = true;
            }
        } else if (Array.isArray(foodDrink) && foodDrink.length > 0) {
            els.proCounselingSection.innerHTML = `
                <strong>${escapeHtml(dict.counselingTitle)}</strong>
                <ul class="reasons-list" style="margin-top:6px;">
                    ${foodDrink.map((c) => `<li>${escapeHtml(c)}</li>`).join("")}
                </ul>
            `;
            els.proCounselingSection.hidden = false;
        } else {
            els.proCounselingSection.hidden = true;
        }
    }

    const sources = Array.isArray(data?.sources) ? data.sources : [];
    if (els.proSourcesSection) {
        if (sources.length > 0) {
            const links = sources
                .map((src) => {
                    if (typeof src === "string") {
                        return `<a href="${escapeHtml(src)}" target="_blank" rel="noopener noreferrer">${escapeHtml(src)}</a>`;
                    }
                    const url = src.url || "#";
                    const label = src.name || src.title || url;
                    return `<a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(label)}</a>`;
                })
                .join("");
            els.proSourcesSection.innerHTML = `<strong>${escapeHtml(dict.sourcesTitle)}:</strong> ${links}`;
            els.proSourcesSection.hidden = false;
        } else {
            els.proSourcesSection.hidden = true;
        }
    }
}

// Navigation & Event Listeners
els.languageSelect?.addEventListener("change", (e) => applyLanguage(e.target.value));

els.startPatientCheckBtn?.addEventListener("click", () => {
    state.step = 0;
    state.returnToMedicineAfterEmergency = false;
    showSection("wizardSection");
    renderStep();
});

const openProPortal = () => {
    showSection("internSection");
    els.internWorkspace.hidden = !state.proAuthenticated;
};

els.openInternModeBtn?.addEventListener("click", openProPortal);
els.heroInternBtn?.addEventListener("click", openProPortal);

els.backToPatientBtn?.addEventListener("click", () => {
    if (state.lastResult) {
        showSection("resultSection");
    } else {
        showSection("landingSection");
    }
});

els.prevBtn?.addEventListener("click", () => {
    if (state.step > 0) {
        state.step -= 1;
        renderStep();
    }
});

els.dontKnowBtn?.addEventListener("click", () => {
    if (state.step === 1) {
        if (!state.answers.sex) state.answers.sex = "unknown";
        if (state.answers.sex === "female") state.answers.pregnant = "unknown";
    } else if (state.step === 2) {
        if (!state.answers.past_history) state.answers.past_history = "unknown";
        if (hasAnyAllergySelection() && !state.answers.allergy_reactions) {
            state.answers.allergy_reactions = "unknown";
        }
    } else if (state.step === 3) {
        if (!state.answers.symptoms) state.answers.symptoms = "unknown";
        if (!state.answers.symptom_duration) state.answers.symptom_duration = "unknown";
        if (!state.answers.symptom_severity) state.answers.symptom_severity = "unknown";
        if (!isNoneOrEmpty(state.answers.illness_name)) state.answers.doctor_confirmed = "unknown";
    }
    renderStep();
});

els.nextBtn?.addEventListener("click", () => {
    const dict = t();
    if (state.step === 0 && state.answers.emergency.length > 0) {
        showEmergencyScreen();
        return;
    }

    if (state.step === 4) {
        const medVal = (document.getElementById("medicineInput")?.value || state.answers.medicine || "").trim();
        state.answers.medicine = medVal;
        if (!medVal) {
            if (els.wizardValidationMsg) {
                els.wizardValidationMsg.textContent = dict.medicineRequiredMsg;
                els.wizardValidationMsg.hidden = false;
            }
            return;
        }
        if (els.summaryErrorMsg) els.summaryErrorMsg.hidden = true;
        renderSummary();
        showSection("summarySection");
        return;
    }

    if (state.step === 0 && state.returnToMedicineAfterEmergency) {
        state.returnToMedicineAfterEmergency = false;
        state.step = 4;
        renderStep();
        return;
    }

    state.step = Math.min(4, state.step + 1);
    renderStep();
});

els.editAnswersBtn?.addEventListener("click", () => {
    state.returnToMedicineAfterEmergency = false;
    state.step = 0;
    showSection("wizardSection");
    renderStep();
});

els.confirmMedicineBtn?.addEventListener("click", async () => {
    if (state.isSubmitting) return;
    if (els.summaryErrorMsg) els.summaryErrorMsg.hidden = true;
    setLoading(true);
    try {
        state.resolvedMedicine = await apiPost(API_CONFIG.endpoints.findMedicine, {
            medicine: state.answers.medicine.trim(),
            language: state.language
        });
    } catch {
        state.resolvedMedicine = {
            medicine: state.answers.medicine.trim(),
            active_ingredient: null,
            source: "lookup-unavailable",
            matched_from: state.answers.medicine.trim()
        };
    } finally {
        setLoading(false);
    }
    if (els.checkErrorMsg) els.checkErrorMsg.hidden = true;
    renderIngredientConfirm(state.resolvedMedicine);
    showSection("ingredientConfirmSection");
});

els.backToSummaryBtn?.addEventListener("click", () => {
    renderSummary();
    showSection("summarySection");
});

els.runWarningsBtn?.addEventListener("click", async () => {
    if (state.isSubmitting) return;
    const dict = t();
    if (els.checkErrorMsg) els.checkErrorMsg.hidden = true;

    const payload = buildCheckPayload();
    setLoading(true);
    try {
        const result = await apiPost(API_CONFIG.endpoints.check, payload);
        renderResult(result);
    } catch {
        renderResult({
            level: "orange",
            title: dict.backendCheckFailedTitle,
            action: dict.backendCheckFailedAction,
            reasons: [dict.backendCheckFailedReason],
            explanation: dict.backendCheckFailedAction
        });
    } finally {
        setLoading(false);
    }
});

els.emergencyRestartBtn?.addEventListener("click", () => {
    state.answers.emergency = [];
    state.returnToMedicineAfterEmergency = false;
    state.step = 0;
    showSection("wizardSection");
    renderStep();
});

els.anotherMedicineBtn?.addEventListener("click", () => {
    state.answers.medicine = "";
    state.answers.dose = "";
    state.answers.recommended_by = "";
    state.resolvedMedicine = null;
    state.returnToMedicineAfterEmergency = true;
    state.step = 0;
    showSection("wizardSection");
    renderStep();
});

els.restartBtn?.addEventListener("click", () => {
    const keepProfile = state.saveProfile;
    state.step = 0;
    state.returnToMedicineAfterEmergency = false;
    state.resolvedMedicine = null;
    state.lastResult = null;
    state.answers = {
        emergency: [],
        age: "", sex: "", weight_kg: "", pregnant: "unknown",
        conditionChips: [], otherConditions: "", past_history: "",
        allergyChips: [], otherAllergies: "", allergy_reactions: "",
        current_medicines_text: "", herbs_vitamins_text: "",
        symptoms: "", symptom_duration: "", symptom_severity: "",
        illness_name: "", doctor_confirmed: "unknown",
        medicine: "", dose: "", recommended_by: ""
    };
    if (keepProfile) loadSavedProfile();
    showSection("landingSection");
});

els.printSummaryBtn?.addEventListener("click", () => {
    window.print();
});

els.internLoginForm?.addEventListener("submit", (e) => {
    e.preventDefault();
    const dict = t();
    const key = (els.internCode?.value || "").trim();
    if (!key) {
        els.internLoginMessage.textContent = dict.keyRequired;
        els.internLoginMessage.className = "status-msg";
        return;
    }
    state.proKey = key;
    state.proAuthenticated = true;
    els.internLoginMessage.textContent = dict.workspaceUnlocked;
    els.internLoginMessage.className = "status-msg success-msg";
    els.internWorkspace.hidden = false;
});

els.addProMedBtn?.addEventListener("click", addProMedicinesFromInput);
els.proMedInput?.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
        e.preventDefault();
        addProMedicinesFromInput();
    }
});

bindAutocomplete(els.proMedInput, els.proAutocompleteList, (val) => {
    if (val && !state.proMeds.some((m) => m.toLowerCase() === val.toLowerCase())) {
        state.proMeds.push(val);
        els.proMedInput.value = "";
        renderProChips();
    }
});

els.clearProMedsBtn?.addEventListener("click", () => {
    state.proMeds = [];
    state.lastProResponse = null;
    renderProChips();
    if (els.interactionResults) els.interactionResults.innerHTML = "";
    if (els.proRestrictionBanner) els.proRestrictionBanner.hidden = true;
    if (els.proSummarySection) els.proSummarySection.hidden = true;
    if (els.proCounselingSection) els.proCounselingSection.hidden = true;
    if (els.proSourcesSection) els.proSourcesSection.hidden = true;
});

els.checkInteractionsBtn?.addEventListener("click", async () => {
    if (state.isSubmitting) return;
    const dict = t();
    addProMedicinesFromInput();

    if (state.proMeds.length < 2) {
        els.interactionResults.innerHTML = `<div class="pair-card pair-slate">${escapeHtml(dict.needTwoMeds)}</div>`;
        return;
    }

    const key = (els.internCode?.value || state.proKey || "").trim();
    if (!key) {
        els.internLoginMessage.textContent = dict.keyRequired;
        els.internLoginMessage.className = "status-msg";
        return;
    }
    state.proKey = key;

    setLoading(true);
    try {
        const data = await apiPost(
            API_CONFIG.endpoints.proCompare,
            { medicines: state.proMeds, language: state.language },
            { "X-Pro-Key": state.proKey }
        );
        els.internLoginMessage.textContent = "";
        renderProResponse(data);
    } catch (err) {
        if (err?.status === 401) {
            state.proAuthenticated = false;
            els.internWorkspace.hidden = true;
            els.internLoginMessage.textContent = dict.authFailed;
            els.internLoginMessage.className = "status-msg";
        } else {
            els.interactionResults.innerHTML = `<div class="pair-card pair-orange">${escapeHtml(dict.compareFailed)}</div>`;
        }
    } finally {
        setLoading(false);
    }
});

// Init
loadSavedProfile();
applyLanguage(els.languageSelect?.value || "en");
showSection("landingSection");
fetchMedicinesCatalog();