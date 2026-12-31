// ========================================================
// DDI Checker - Production-Grade Client Script
// EN / FR / AR + RTL/LTR + Conditional Logic + Safety Rules
// ========================================================

const API_CONFIG = {
    baseUrl: "http://127.0.0.1:8000",
    endpoints: {
        check: "/check",
        findMedicine: "/find-medicine",
        interactions: "/interactions"
    },
    internDemoCode: "INTERN2026"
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

const state = {
    step: 0,
    language: "en",
    resolvedMedicine: null,
    internSignedIn: false,
    lastClashesResponse: null,
    lastResult: null,
    isSubmitting: false,
    returnToMedicineAfterEmergency: false,
    answers: {
        emergency: [],
        age: "",
        sex: "",
        weight: "",
        pregnant: "",
        conditions: "",
        pastIllnesses: "",
        allergies: "",
        allergySeverity: "",
        current_medicines: "",
        herbsVitamins: "",
        symptoms: "",
        symptomStart: "",
        severity: "",
        illnessName: "",
        doctorConfirmed: "",
        medicine: "",
        dose: "",
        recommendedBy: ""
    }
};

function parseListField(raw) {
    if (raw == null) return null;
    const text = String(raw).trim();
    if (!text) return null;
    const lower = text.toLowerCase();
    if (UNKNOWN_TOKENS.has(lower)) return null;
    if (NONE_TOKENS.has(lower)) return [];
    const items = text
        .split(/[,،;\n]+/)
        .map((s) => s.trim())
        .filter((s) => s.length > 0 && !NONE_TOKENS.has(s.toLowerCase()) && !UNKNOWN_TOKENS.has(s.toLowerCase()));
    return items.length ? items : [];
}

function hasActiveAllergies(raw) {
    const parsed = parseListField(raw);
    return Array.isArray(parsed) && parsed.length > 0;
}

function parseScalarField(raw) {
    if (raw == null) return null;
    const text = String(raw).trim();
    if (!text) return null;
    if (UNKNOWN_TOKENS.has(text.toLowerCase())) return null;
    return text;
}

function parsePregnancyPayload(val) {
    if (state.answers.sex !== "female") return null;
    if (val === "yes") return true;
    if (val === "no") return false;
    if (val === "not_applicable") return "not_applicable";
    return null;
}

function buildCurrentMedicinesPayload() {
    const meds = parseListField(state.answers.current_medicines);
    const herbs = parseListField(state.answers.herbsVitamins);

    if (meds === null && herbs === null) return null;
    return [
        ...(Array.isArray(meds) ? meds : []),
        ...(Array.isArray(herbs) ? herbs : [])
    ];
}

const emergencyOptions = [
    { key: "chest_pain", en: "Chest pain", fr: "Douleur thoracique", ar: "ألم في الصدر" },
    { key: "breathing", en: "Trouble breathing", fr: "Difficulté à respirer", ar: "صعوبة في التنفس" },
    { key: "swelling", en: "Swollen face or throat", fr: "Visage ou gorge gonflés", ar: "تورم الوجه أو الحلق" },
    { key: "fainting", en: "Fainting or confusion", fr: "Évanouissement ou confusion", ar: "إغماء أو ارتباك" },
    { key: "weakness", en: "Sudden weakness or trouble speaking", fr: "Faiblesse soudaine ou trouble de la parole", ar: "ضعف مفاجئ أو صعوبة في الكلام" },
    { key: "bleeding", en: "Heavy bleeding", fr: "Saignement abondant", ar: "نزيف حاد" },
    { key: "headache", en: "Sudden severe headache", fr: "Maux de tête soudains et intenses", ar: "صداع مفاجئ شديد" }
];

const optionLabels = {
    male: { en: "Male", fr: "Homme", ar: "ذكر" },
    female: { en: "Female", fr: "Femme", ar: "أنثى" },
    no: { en: "No", fr: "Non", ar: "لا" },
    yes: { en: "Yes", fr: "Oui", ar: "نعم" },
    not_applicable: { en: "Not applicable", fr: "Non applicable", ar: "غير منطبق" },
    unknown: { en: "I don't know", fr: "Je ne sais pas", ar: "لا أعرف" }
};

const stepsConfig = [
    {
        id: "emergency",
        isEmergency: true,
        title: {
            en: "1. Emergency Check: Do you have any of these warning signs right now?",
            fr: "1. Urgence : Avez-vous l'un de ces signes maintenant ?",
            ar: "1. فحص الطوارئ: هل تعاني من أيٍّ من هذه العلامات الآن؟"
        }
    },
    {
        id: "about",
        fields: [
            { name: "age", type: "number", label: { en: "Age", fr: "Âge", ar: "العمر" } },
            {
                name: "sex",
                type: "select",
                options: ["male", "female"],
                label: { en: "Sex", fr: "Sexe", ar: "الجنس" }
            },
            { name: "weight", type: "text", label: { en: "Weight (kg)", fr: "Poids (kg)", ar: "الوزن (كغ)" } },
            {
                name: "pregnant",
                type: "select",
                options: ["no", "yes", "not_applicable", "unknown"],
                conditionalOnFemale: true,
                label: { en: "Pregnancy or breastfeeding", fr: "Grossesse ou allaitement", ar: "هل يوجد حمل أو رضاعة؟" }
            }
        ],
        title: { en: "2. About You", fr: "2. À propos de vous", ar: "2. معلومات عنك" }
    },
    {
        id: "background",
        fields: [
            { name: "conditions", type: "text", label: { en: "Chronic diseases (type 'none' if none)", fr: "Maladies chroniques ('aucune' si aucune)", ar: "الأمراض المزمنة (اكتب 'لا يوجد' إن لم تكن)" } },
            { name: "pastIllnesses", type: "text", label: { en: "Past illnesses and surgeries", fr: "Maladies et opérations passées", ar: "الأمراض والعمليات السابقة" } },
            { name: "allergies", type: "text", label: { en: "Allergies and reactions (type 'none' if none)", fr: "Allergies et réactions ('aucune' si aucune)", ar: "الحساسيات والتفاعلات (اكتب 'لا يوجد' إن لم تكن)" } },
            {
                name: "allergySeverity",
                type: "text",
                conditionalOnAllergy: true,
                placeholder: {
                    en: "e.g., mild rash, moderate hives, severe anaphylaxis",
                    fr: "ex. : éruption légère, urticaire modérée, anaphylaxie sévère",
                    ar: "مثال: طفح خفيف، شرى متوسط، تحسس شديد"
                },
                label: {
                    en: "Allergy severity",
                    fr: "Sévérité de l'allergie",
                    ar: "شدة الحساسية"
                }
            },
            { name: "current_medicines", type: "text", label: { en: "Current medicines (type 'none' if none)", fr: "Médicaments actuels ('aucun' si aucun)", ar: "الأدوية الحالية (اكتب 'لا يوجد' إن لم تكن)" } },
            { name: "herbsVitamins", type: "text", label: { en: "Herbs and vitamins (sent with current medicines)", fr: "Plantes et vitamines (envoyées avec médicaments)", ar: "الأعشاب والفيتامينات (تُرسل مع الأدوية الحالية)" } }
        ],
        title: { en: "3. What You Have / Background", fr: "3. Antécédents", ar: "3. مما تعاني / الخلفية" }
    },
    {
        id: "today",
        fields: [
            { name: "symptoms", type: "text", label: { en: "Today's symptoms", fr: "Symptômes du jour", ar: "أعراض اليوم" } },
            { name: "symptomStart", type: "text", label: { en: "When they started", fr: "Quand ont-ils commencé", ar: "متى بدأت" } },
            { name: "severity", type: "text", label: { en: "How bad they are", fr: "Gravité", ar: "شدتها" } },
            { name: "illnessName", type: "text", label: { en: "Illness name if known", fr: "Nom de la maladie si connu", ar: "اسم المرض إن كان معروفاً" } },
            { name: "doctorConfirmed", type: "text", label: { en: "Whether a doctor said so", fr: "Un médecin l'a-t-il confirmé", ar: "هل قال طبيب ذلك" } }
        ],
        title: { en: "4. Today's Symptoms", fr: "4. Symptômes d'aujourd'hui", ar: "4. أعراض اليوم" }
    },
    {
        id: "medicine",
        fields: [
            { name: "medicine", type: "text", label: { en: "Medicine name to take", fr: "Nom du médicament à prendre", ar: "اسم الدواء المراد تعاطيه" } },
            { name: "dose", type: "text", label: { en: "Dose on the box", fr: "Dose sur la boîte", ar: "الجرعة على العلبة" } },
            { name: "recommendedBy", type: "text", label: { en: "Who suggested or recommended it", fr: "Qui l'a suggéré ou recommandé", ar: "من اقترحه أو أوصى به" } }
        ],
        title: { en: "5. The Medicine", fr: "5. Le médicament", ar: "5. الدواء" }
    }
];

const fieldLabels = {
    age: { en: "Age", fr: "Âge", ar: "العمر" },
    sex: { en: "Sex", fr: "Sexe", ar: "الجنس" },
    weight: { en: "Weight (kg)", fr: "Poids (kg)", ar: "الوزن (كغ)" },
    pregnant: { en: "Pregnancy or breastfeeding", fr: "Grossesse ou allaitement", ar: "الحمل أو الرضاعة" },
    conditions: { en: "Chronic diseases", fr: "Maladies chroniques", ar: "الأمراض المزمنة" },
    pastIllnesses: { en: "Past illnesses and surgeries", fr: "Maladies et opérations passées", ar: "الأمراض والعمليات السابقة" },
    allergies: { en: "Allergies and reactions", fr: "Allergies et réactions", ar: "الحساسيات والتفاعلات" },
    allergySeverity: { en: "Allergy severity", fr: "Sévérité de l'allergie", ar: "شدة الحساسية" },
    current_medicines: { en: "Current medicines", fr: "Médicaments actuels", ar: "الأدوية الحالية" },
    herbsVitamins: { en: "Herbs and vitamins", fr: "Plantes et vitamines", ar: "الأعشاب والفيتامينات" },
    symptoms: { en: "Today's symptoms", fr: "Symptômes du jour", ar: "أعراض اليوم" },
    symptomStart: { en: "When they started", fr: "Quand ont-ils commencé", ar: "متى بدأت" },
    severity: { en: "How bad they are", fr: "Gravité", ar: "شدتها" },
    illnessName: { en: "Illness name", fr: "Nom de la maladie", ar: "اسم المرض" },
    doctorConfirmed: { en: "Doctor confirmed", fr: "Confirmé par un médecin", ar: "تأكيد الطبيب" },
    medicine: { en: "Medicine name", fr: "Nom du médicament", ar: "اسم الدواء" },
    dose: { en: "Dose on the box", fr: "Dose sur la boîte", ar: "الجرعة على العلبة" },
    recommendedBy: { en: "Suggested by", fr: "Suggéré par", ar: "من اقترحه" }
};

const uiText = {
    en: {
        pageTitle: "DDI Checker | Medication Safety Assistant",
        badgeDemo: "University Club Demo",
        heroKicker: "Clinical Safety Assistant",
        heroTitle: "Check medication safety before taking the next dose",
        heroPill1: "5-step triage & emergency check",
        heroPill2: "Medicines, herbs & allergy severity",
        heroPill3: "EN / FR / AR with RTL support",
        startQuestions: "Start Questions",
        tagline: "Your intelligent medication safety companion",
        disclaimer: "⚠️ University club demo only — not a medical diagnosis, prescription, or clinical safety guarantee.",
        internBtn: "Intern Login",
        back: "Back",
        next: "Next",
        reviewBtn: "Review Answers",
        dontKnow: "I don't know",
        unknownValue: "I don't know",
        notApplicableValue: "Not applicable",
        loadingText: "Checking...",
        summaryTitle: "Review Your Answers",
        summarySub: "Please verify your information before looking up the ingredient.",
        editAnswers: "Edit Answers",
        findIngredient: "Find Active Ingredient",
        ingredientTitle: "Confirm Medicine Ingredient",
        ingredientSubtitle: "Verifying chemical entity mapping from clinical databases",
        notRecognised: "not recognised",
        checkWarnings: "Check Warnings",
        emergencyTitle: "Get Emergency Help Now",
        emergencyBody: "Please call emergency services or go to the nearest emergency room immediately. Do not take any unprescribed medications.",
        startOver: "Start Over",
        anotherMedicine: "Check Another Medicine",
        resetAll: "Reset All",
        reasonsHeader: "Detected Risk Factors:",
        whiteDisclaimer: "⚠️ Note: A white result indicates no specific warnings were detected in our current ruleset, but it does NOT guarantee medicine is safe for you.",
        internTitle: "Medical Intern & Specialist Portal",
        internTag: "Restricted professional tools for clinical testing & validation",
        internCodeLabel: "Access Code",
        internCodePlaceholder: "Enter INTERN2026",
        internLoginBtn: "Sign In",
        internInvalidCode: "Invalid access code. Use INTERN2026 for the demo.",
        internSignedIn: "Signed in to Intern & Specialist Portal.",
        interactionHeading: "Interaction Checker (2+ Medicines)",
        interactionDesc: "Analyzes contraindications and clashes between multiple therapeutics.",
        interactionLabel: "Medicines (comma separated)",
        interactionPlaceholder: "e.g., warfarin, ibuprofen, aspirin",
        checkInteractionsBtn: "Check Interactions",
        enterTwoMeds: "Please enter at least 2 medicines separated by commas.",
        noClashes: "No clashes found.",
        notRecognisedLabel: "Not recognised",
        notFullyCheckedLabel: "Not fully checked",
        noteLabel: "Note",
        activeIngredient: "Active ingredient",
        source: "Source",
        matchedFrom: "Matched from",
        noneSelected: "None selected",
        levels: {
            red: { badge: "HIGH RISK", title: "RED — Do Not Take / Urgent Warning", action: "Do not take this medicine until a doctor or pharmacist checks it." },
            orange: { badge: "CAUTION", title: "ORANGE — Caution / Ask a Pharmacist or Doctor", action: "Ask a pharmacist or doctor before taking this medicine." },
            white: { badge: "NO WARNINGS IN RULESET", title: "WHITE — No Specific Warning Found", action: "No specific warning was found in the current ruleset, but double-check with a pharmacist." }
        }
    },
    fr: {
        pageTitle: "DDI Checker | Assistant de sécurité médicamenteuse",
        badgeDemo: "Démo club universitaire",
        heroKicker: "Assistant de sécurité clinique",
        heroTitle: "Vérifiez la sécurité d'un médicament avant la prochaine prise",
        heroPill1: "Triage en 5 étapes et urgence",
        heroPill2: "Médicaments, plantes et sévérité allergie",
        heroPill3: "EN / FR / AR avec prise en charge RTL",
        startQuestions: "Commencer les questions",
        tagline: "Votre compagnon intelligent de sécurité médicamenteuse",
        disclaimer: "⚠️ Démo de club universitaire uniquement — ceci n'est ni un diagnostic, ni une ordonnance, ni une garantie de sécurité.",
        internBtn: "Connexion interne",
        back: "Retour",
        next: "Suivant",
        reviewBtn: "Vérifier les réponses",
        dontKnow: "Je ne sais pas",
        unknownValue: "Je ne sais pas",
        notApplicableValue: "Non applicable",
        loadingText: "Vérification...",
        summaryTitle: "Vérifiez vos réponses",
        summarySub: "Veuillez vérifier vos informations avant de rechercher la substance active.",
        editAnswers: "Modifier",
        findIngredient: "Trouver la substance active",
        ingredientTitle: "Confirmer la substance active",
        ingredientSubtitle: "Vérification de la correspondance dans les bases cliniques",
        notRecognised: "not recognised",
        checkWarnings: "Vérifier les alertes",
        emergencyTitle: "Consultez les urgences immédiatement",
        emergencyBody: "Appelez les services d'urgence ou rendez-vous aux urgences les plus proches. Ne prenez aucun médicament sans avis.",
        startOver: "Recommencer",
        anotherMedicine: "Vérifier un autre médicament",
        resetAll: "Tout réinitialiser",
        reasonsHeader: "Facteurs de risque détectés :",
        whiteDisclaimer: "⚠️ Remarque : un résultat blanc signifie qu'aucune alerte spécifique n'a été détectée dans nos règles actuelles, sans garantir l'innocuité.",
        internTitle: "Portail internes et spécialistes",
        internTag: "Outils réservés aux tests et validations cliniques",
        internCodeLabel: "Code d'accès",
        internCodePlaceholder: "Entrez INTERN2026",
        internLoginBtn: "Connexion",
        internInvalidCode: "Code invalide. Utilisez INTERN2026 pour la démo.",
        internSignedIn: "Connecté au portail internes et spécialistes.",
        interactionHeading: "Vérificateur d'interactions (2+ médicaments)",
        interactionDesc: "Analyse les contre-indications et conflits entre plusieurs médicaments.",
        interactionLabel: "Médicaments (séparés par des virgules)",
        interactionPlaceholder: "ex. : warfarine, ibuprofène, aspirine",
        checkInteractionsBtn: "Vérifier les interactions",
        enterTwoMeds: "Veuillez saisir au moins 2 médicaments séparés par des virgules.",
        noClashes: "Aucun conflit trouvé.",
        notRecognisedLabel: "Non reconnu",
        notFullyCheckedLabel: "Vérification incomplète",
        noteLabel: "Note",
        activeIngredient: "Substance active",
        source: "Source",
        matchedFrom: "Correspondance",
        noneSelected: "Aucun sélectionné",
        levels: {
            red: { badge: "RISQUE ÉLEVÉ", title: "ROUGE — Ne pas prendre / Alerte urgente", action: "Ne prenez pas ce médicament avant l'avis d'un médecin ou pharmacien." },
            orange: { badge: "PRUDENCE", title: "ORANGE — Prudence / Demandez conseil", action: "Demandez l'avis d'un pharmacien ou d'un médecin avant la prise." },
            white: { badge: "AUCUNE ALERTE", title: "BLANC — Aucune alerte spécifique trouvée", action: "Aucune alerte spécifique dans les règles actuelles ; vérifiez avec un pharmacien." }
        }
    },
    ar: {
        pageTitle: "DDI Checker | مساعد سلامة الأدوية",
        badgeDemo: "عرض تجريبي للنادي الجامعي",
        heroKicker: "مساعد السلامة السريرية",
        heroTitle: "تحقق من سلامة الدواء قبل تناول الجرعة التالية",
        heroPill1: "فرز من 5 خطوات وفحص الطوارئ",
        heroPill2: "أدوية وأعشاب وشدة الحساسية",
        heroPill3: "EN / FR / AR مع دعم RTL",
        startQuestions: "ابدأ الأسئلة",
        tagline: "رفيقك الذكي لسلامة الأدوية والتداخلات الدوائية",
        disclaimer: "⚠️ عرض تجريبي لنادٍ جامعي فقط — ليس تشخيصاً طبياً ولا وصفة علاجية ولا ضماناً للسلامة.",
        internBtn: "دخول المتدربين",
        back: "السابق",
        next: "التالي",
        reviewBtn: "مراجعة الإجابات",
        dontKnow: "لا أعرف",
        unknownValue: "لا أعرف",
        notApplicableValue: "غير منطبق",
        loadingText: "جارٍ التحقق...",
        summaryTitle: "مراجعة إجاباتك",
        summarySub: "يرجى التأكد من بياناتك قبل البحث عن المادة الفعالة.",
        editAnswers: "تعديل الإجابات",
        findIngredient: "البحث عن المادة الفعالة",
        ingredientTitle: "تأكيد المادة الفعالة للدواء",
        ingredientSubtitle: "التحقق من ربط الاسم التجاري بالمادة الفعالة من قواعد البيانات",
        notRecognised: "not recognised",
        checkWarnings: "فحص التحذيرات",
        emergencyTitle: "اطلب الإسعاف فوراً",
        emergencyBody: "يرجى الاتصال بالطوارئ أو التوجه إلى أقرب قسم إسعاف فوراً. لا تتناول أي دواء دون إشراف طبي.",
        startOver: "البدء من جديد",
        anotherMedicine: "فحص دواء آخر",
        resetAll: "إعادة ضبط الكل",
        reasonsHeader: "عوامل الخطر المرصودة:",
        whiteDisclaimer: "⚠️ تنبيه: النتيجة البيضاء تعني عدم رصد تحذير محدد ضمن القواعد الحالية، ولكنها لا تعني ضمان أمان الدواء.",
        internTitle: "بوابة المتدربين والمختصين الطبيين",
        internTag: "أدوات مهنية مقيدة للاختبار والتحقق السريري",
        internCodeLabel: "رمز الدخول",
        internCodePlaceholder: "أدخل INTERN2026",
        internLoginBtn: "تسجيل الدخول",
        internInvalidCode: "رمز الدخول غير صحيح. استخدم INTERN2026 للعرض التجريبي.",
        internSignedIn: "تم تسجيل الدخول إلى بوابة المتدربين والمختصين.",
        interactionHeading: "فاحص التداخلات (دواءان أو أكثر)",
        interactionDesc: "يحلل موانع الاستعمال والتداخلات بين عدة أدوية.",
        interactionLabel: "الأدوية (مفصولة بفاصلة)",
        interactionPlaceholder: "مثال: warfarin, ibuprofen, aspirin",
        checkInteractionsBtn: "فحص التداخلات",
        enterTwoMeds: "يرجى إدخال دواءين على الأقل مفصولين بفاصلة.",
        noClashes: "لا توجد تداخلات مسجلة.",
        notRecognisedLabel: "غير متعرّف عليه",
        notFullyCheckedLabel: "لم يُفحص بالكامل",
        noteLabel: "ملاحظة",
        activeIngredient: "المادة الفعالة",
        source: "المصدر",
        matchedFrom: "مطابقة من",
        noneSelected: "لم يتم اختيار شيء",
        levels: {
            red: { badge: "خطر مرتفع", title: "أحمر — لا تتناوله / تحذير عاجل", action: "لا تتناول هذا الدواء حتى يتحقق منه طبيب أو صيدلي." },
            orange: { badge: "تنبيه", title: "برتقالي — حذر / استشر صيدلياً أو طبيباً", action: "استشر طبيباً أو صيدلياً قبل تناول هذا الدواء." },
            white: { badge: "لا يوجد تحذير", title: "أبيض — لم يُرصد تحذير محدد", action: "لم يُرصد تحذير محدد في القواعد الحالية، تأكد مع الصيدلي." }
        }
    }
};

const els = {
    languageSelect: document.getElementById("languageSelect"),
    badgeDemo: document.querySelector(".badge-demo"),
    heroKicker: document.getElementById("heroKicker"),
    heroTitle: document.getElementById("heroTitle"),
    heroPill1: document.getElementById("heroPill1"),
    heroPill2: document.getElementById("heroPill2"),
    heroPill3: document.getElementById("heroPill3"),
    startQuestionsBtn: document.getElementById("startQuestionsBtn"),
    startQuestionsText: document.getElementById("startQuestionsText"),
    appTagline: document.getElementById("appTagline"),
    disclaimerText: document.getElementById("disclaimerText"),
    internBtnText: document.getElementById("internBtnText"),
    openInternModeBtn: document.getElementById("openInternModeBtn"),
    progressStepper: document.getElementById("progressStepper"),

    landingSection: document.getElementById("landingSection"),
    wizardSection: document.getElementById("wizardSection"),
    stepContainer: document.getElementById("stepContainer"),
    prevBtn: document.getElementById("prevBtn"),
    dontKnowBtn: document.getElementById("dontKnowBtn"),
    nextBtn: document.getElementById("nextBtn"),

    summarySection: document.getElementById("summarySection"),
    summaryTitle: document.getElementById("summaryTitle"),
    summarySub: document.getElementById("summarySub"),
    summaryList: document.getElementById("summaryList"),
    editAnswersBtn: document.getElementById("editAnswersBtn"),
    confirmMedicineBtn: document.getElementById("confirmMedicineBtn"),

    ingredientConfirmSection: document.getElementById("ingredientConfirmSection"),
    ingredientTitle: document.getElementById("ingredientTitle"),
    ingredientSubtitle: document.getElementById("ingredientSubtitle"),
    ingredientDetails: document.getElementById("ingredientDetails"),
    backToSummaryBtn: document.getElementById("backToSummaryBtn"),
    runWarningsBtn: document.getElementById("runWarningsBtn"),

    emergencySection: document.getElementById("emergencySection"),
    emergencyTitle: document.getElementById("emergencyTitle"),
    emergencyBody: document.getElementById("emergencyBody"),
    emergencyRestartBtn: document.getElementById("emergencyRestartBtn"),

    resultSection: document.getElementById("resultSection"),
    resultCard: document.getElementById("resultCard"),
    resultBadge: document.getElementById("resultBadge"),
    resultTitle: document.getElementById("resultTitle"),
    resultAction: document.getElementById("resultAction"),
    reasonsHeader: document.getElementById("reasonsHeader"),
    resultReasons: document.getElementById("resultReasons"),
    resultExplanation: document.getElementById("resultExplanation"),
    whiteDisclaimer: document.getElementById("whiteDisclaimer"),
    anotherMedicineBtn: document.getElementById("anotherMedicineBtn"),
    restartBtn: document.getElementById("restartBtn"),

    internSection: document.getElementById("internSection"),
    internTitle: document.getElementById("internTitle"),
    portalTag: document.querySelector(".portal-tag"),
    internCodeLabel: document.getElementById("internCodeLabel"),
    internCode: document.getElementById("internCode"),
    internLoginForm: document.getElementById("internLoginForm"),
    internLoginBtn: document.getElementById("internLoginBtn"),
    internLoginMessage: document.getElementById("internLoginMessage"),
    internWorkspace: document.getElementById("internWorkspace"),

    interactionHeading: document.getElementById("interactionHeading"),
    interactionDesc: document.querySelector("#internWorkspace .intern-box:not(.optional-box) .box-desc"),
    interactionLabel: document.getElementById("interactionLabel"),
    interactionMeds: document.getElementById("interactionMeds"),
    checkInteractionsBtn: document.getElementById("checkInteractionsBtn"),
    interactionResults: document.getElementById("interactionResults"),

    leafletBox: document.querySelector(".optional-box")
};

function hideUnimplementedLeafletReview() {
    if (els.leafletBox) {
        els.leafletBox.hidden = true;
    }
}

function t() {
    return uiText[state.language] || uiText.en;
}

function escapeHtml(value) {
    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

function setSubmitting(active, buttonEl) {
    state.isSubmitting = active;
    if (buttonEl) {
        buttonEl.disabled = active;
        if (active) {
            buttonEl.dataset.prevText = buttonEl.textContent;
            buttonEl.textContent = t().loadingText;
        } else if (buttonEl.dataset.prevText) {
            buttonEl.textContent = buttonEl.dataset.prevText;
            delete buttonEl.dataset.prevText;
        }
    }
}

function applyLanguage(lang) {
    state.language = uiText[lang] ? lang : "en";
    const isRtl = state.language === "ar";
    document.documentElement.lang = state.language;
    document.documentElement.dir = isRtl ? "rtl" : "ltr";

    const dict = t();
    document.title = dict.pageTitle;
    if (els.badgeDemo) els.badgeDemo.textContent = dict.badgeDemo;
    if (els.heroKicker) els.heroKicker.textContent = dict.heroKicker;
    if (els.heroTitle) els.heroTitle.textContent = dict.heroTitle;
    if (els.heroPill1) els.heroPill1.textContent = dict.heroPill1;
    if (els.heroPill2) els.heroPill2.textContent = dict.heroPill2;
    if (els.heroPill3) els.heroPill3.textContent = dict.heroPill3;
    if (els.startQuestionsText) els.startQuestionsText.textContent = dict.startQuestions;
    if (els.appTagline) els.appTagline.textContent = dict.tagline;
    if (els.disclaimerText) els.disclaimerText.textContent = dict.disclaimer;
    if (els.internBtnText) els.internBtnText.textContent = dict.internBtn;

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

    if (els.emergencyTitle) els.emergencyTitle.textContent = dict.emergencyTitle;
    if (els.emergencyBody) els.emergencyBody.textContent = dict.emergencyBody;
    if (els.emergencyRestartBtn) els.emergencyRestartBtn.textContent = dict.startOver;

    if (els.reasonsHeader) els.reasonsHeader.textContent = dict.reasonsHeader;
    if (els.whiteDisclaimer) els.whiteDisclaimer.textContent = dict.whiteDisclaimer;
    if (els.anotherMedicineBtn) els.anotherMedicineBtn.textContent = dict.anotherMedicine;
    if (els.restartBtn) els.restartBtn.textContent = dict.resetAll;

    if (els.internTitle) els.internTitle.textContent = dict.internTitle;
    if (els.portalTag) els.portalTag.textContent = dict.internTag;
    if (els.internCodeLabel) els.internCodeLabel.textContent = dict.internCodeLabel;
    if (els.internCode) els.internCode.placeholder = dict.internCodePlaceholder;
    if (els.internLoginBtn) els.internLoginBtn.textContent = dict.internLoginBtn;

    if (els.interactionHeading) els.interactionHeading.textContent = dict.interactionHeading;
    if (els.interactionDesc) els.interactionDesc.textContent = dict.interactionDesc;
    if (els.interactionLabel) els.interactionLabel.textContent = dict.interactionLabel;
    if (els.interactionMeds) els.interactionMeds.placeholder = dict.interactionPlaceholder;
    if (els.checkInteractionsBtn) els.checkInteractionsBtn.textContent = dict.checkInteractionsBtn;

    document.querySelectorAll(".step-label").forEach((el) => {
        const label = el.dataset[state.language];
        if (label) el.textContent = label;
    });

    updateStepper();

    if (!els.wizardSection.hidden) renderStep();
    if (!els.summarySection.hidden) renderSummary();
    if (!els.ingredientConfirmSection.hidden && state.resolvedMedicine) renderIngredientConfirm(state.resolvedMedicine);
    if (!els.resultSection.hidden && state.lastResult) renderResult(state.lastResult);
    if (!els.internSection.hidden && state.lastClashesResponse) renderClashesResult(state.lastClashesResponse);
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
        const sec = document.getElementById(id);
        if (sec) sec.hidden = id !== sectionId;
    });

    if (els.progressStepper) {
        els.progressStepper.hidden = sectionId !== "wizardSection";
    }
}

function syncConditionalFieldsInDom() {
    const sexEl = document.getElementById("field_sex");
    const pregnancyWrap = document.getElementById("wrap_pregnant");
    if (sexEl && pregnancyWrap) {
        const isFemale = sexEl.value === "female";
        pregnancyWrap.hidden = !isFemale;
        if (!isFemale) {
            state.answers.pregnant = "";
            const pregEl = document.getElementById("field_pregnant");
            if (pregEl) pregEl.value = "";
        }
    }

    const allergiesEl = document.getElementById("field_allergies");
    const allergySeverityWrap = document.getElementById("wrap_allergySeverity");
    if (allergiesEl && allergySeverityWrap) {
        const active = hasActiveAllergies(allergiesEl.value);
        allergySeverityWrap.hidden = !active;
        if (!active) {
            state.answers.allergySeverity = "";
            const sevEl = document.getElementById("field_allergySeverity");
            if (sevEl) sevEl.value = "";
        }
    }
}

function renderStep() {
    const stepCfg = stepsConfig[state.step];
    const dict = t();
    updateStepper();

    let html = `<h2 class="section-title">${escapeHtml(stepCfg.title[state.language] || stepCfg.title.en)}</h2>`;

    if (stepCfg.isEmergency) {
        html += `<div class="form-group">`;
        emergencyOptions.forEach((opt) => {
            const checked = state.answers.emergency.includes(opt.key) ? "checked" : "";
            const label = opt[state.language] || opt.en;
            html += `
                <label class="checkbox-label">
                    <input type="checkbox" name="emergency" value="${escapeHtml(opt.key)}" ${checked}>
                    <span>${escapeHtml(label)}</span>
                </label>
            `;
        });
        html += `</div>`;
    } else {
        stepCfg.fields.forEach((field) => {
            const label = field.label[state.language] || field.label.en;
            const val = state.answers[field.name] || "";
            const isConditional = Boolean(field.conditionalOnFemale || field.conditionalOnAllergy);
            const wrapClass = isConditional ? "form-group conditional-box" : "form-group";

            let shouldHide = false;
            if (field.conditionalOnFemale) {
                shouldHide = state.answers.sex !== "female";
            }
            if (field.conditionalOnAllergy) {
                shouldHide = !hasActiveAllergies(state.answers.allergies);
            }

            html += `<div id="wrap_${field.name}" class="${wrapClass}" ${shouldHide ? "hidden" : ""}>`;
            html += `<label for="field_${field.name}">${escapeHtml(label)}</label>`;

            if (field.type === "select") {
                html += `<select id="field_${field.name}" name="${field.name}">`;
                html += `<option value="">--</option>`;
                field.options.forEach((optKey) => {
                    const optText = optionLabels[optKey]?.[state.language] || optKey;
                    const selected = val === optKey ? "selected" : "";
                    html += `<option value="${escapeHtml(optKey)}" ${selected}>${escapeHtml(optText)}</option>`;
                });
                html += `</select>`;
            } else {
                const inputType = field.type === "number" ? "number" : "text";
                const placeholder = field.placeholder?.[state.language] || field.placeholder?.en || "";
                html += `<input id="field_${field.name}" name="${field.name}" type="${inputType}" value="${escapeHtml(val)}" placeholder="${escapeHtml(placeholder)}">`;
            }
            html += `</div>`;
        });
    }

    els.stepContainer.innerHTML = html;

    const sexEl = document.getElementById("field_sex");
    if (sexEl) {
        sexEl.addEventListener("change", () => {
            state.answers.sex = sexEl.value;
            syncConditionalFieldsInDom();
        });
    }

    const allergiesEl = document.getElementById("field_allergies");
    if (allergiesEl) {
        allergiesEl.addEventListener("input", () => {
            state.answers.allergies = allergiesEl.value;
            syncConditionalFieldsInDom();
        });
    }

    els.prevBtn.disabled = state.step === 0;
    els.dontKnowBtn.hidden = Boolean(stepCfg.isEmergency);

    const isLastStep = state.step === stepsConfig.length - 1;
    const nextLabel = isLastStep ? dict.reviewBtn : dict.next;
    els.nextBtn.innerHTML = `
        <span>${escapeHtml(nextLabel)}</span>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="arrow-icon" aria-hidden="true">
            <line x1="5" y1="12" x2="19" y2="12" />
            <polyline points="12 5 19 12 12 19" />
        </svg>
    `;
}

function collectCurrentStep() {
    const stepCfg = stepsConfig[state.step];
    if (stepCfg.isEmergency) {
        const checked = Array.from(document.querySelectorAll('input[name="emergency"]:checked')).map((el) => el.value);
        state.answers.emergency = checked;
        return checked.length > 0;
    }

    stepCfg.fields.forEach((field) => {
        const el = document.getElementById(`field_${field.name}`);
        if (el) state.answers[field.name] = el.value.trim();
    });

    if (state.answers.sex !== "female") {
        state.answers.pregnant = "";
    }
    if (!hasActiveAllergies(state.answers.allergies)) {
        state.answers.allergySeverity = "";
    }

    return false;
}

function fillUnknownInCurrentStep() {
    const stepCfg = stepsConfig[state.step];
    if (stepCfg.isEmergency) return;
    const dict = t();

    stepCfg.fields.forEach((field) => {
        const wrap = document.getElementById(`wrap_${field.name}`);
        if (wrap && wrap.hidden) return;
        const el = document.getElementById(`field_${field.name}`);
        if (!el) return;

        if (field.name === "sex") return;

        if (field.type === "select") {
            if (!el.value) {
                el.value = "unknown";
                state.answers[field.name] = "unknown";
            }
        } else if (!el.value.trim()) {
            el.value = dict.unknownValue;
            state.answers[field.name] = dict.unknownValue;
        }
    });

    syncConditionalFieldsInDom();
}

function renderSummary() {
    const dict = t();
    const emergencyText = state.answers.emergency.length
        ? state.answers.emergency
            .map((k) => emergencyOptions.find((o) => o.key === k)?.[state.language] || k)
            .join(", ")
        : dict.noneSelected;

    let html = `
        <div class="summary-row">
            <span class="summary-key">${escapeHtml(stepsConfig[0].title[state.language] || "Emergency")}</span>
            <span class="summary-val">${escapeHtml(emergencyText)}</span>
        </div>
    `;

    Object.keys(fieldLabels).forEach((key) => {
        if (key === "pregnant" && state.answers.sex !== "female") return;
        if (key === "allergySeverity" && !hasActiveAllergies(state.answers.allergies)) return;

        const label = fieldLabels[key][state.language] || key;
        const rawVal = state.answers[key];
        const val = optionLabels[rawVal]?.[state.language] || rawVal || dict.unknownValue;
        html += `
            <div class="summary-row">
                <span class="summary-key">${escapeHtml(label)}</span>
                <span class="summary-val">${escapeHtml(val)}</span>
            </div>
        `;
    });

    els.summaryList.innerHTML = html;
}

async function apiPost(endpoint, payload) {
    const url = `${API_CONFIG.baseUrl}${endpoint}`;
    const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
}

function renderIngredientConfirm(data) {
    const dict = t();
    const ingredient = data?.active_ingredient ? String(data.active_ingredient).trim() : "";
    const isRecognised = ingredient.length > 0 && ingredient.toLowerCase() !== "unknown";

    els.ingredientDetails.innerHTML = `
        <div><strong>${escapeHtml(dict.activeIngredient)}:</strong> ${escapeHtml(isRecognised ? ingredient : dict.notRecognised)}</div>
        <div><strong>${escapeHtml(dict.source)}:</strong> ${escapeHtml(data?.source || "-")}</div>
        <div><strong>${escapeHtml(dict.matchedFrom)}:</strong> ${escapeHtml(data?.matched_from || state.answers.medicine || "-")}</div>
    `;
}

function buildCheckPayload() {
    const rawIngredient = state.resolvedMedicine?.active_ingredient || null;
    const symptomSeverity = parseScalarField(state.answers.severity);
    const allergySeverity = hasActiveAllergies(state.answers.allergies)
        ? parseScalarField(state.answers.allergySeverity)
        : null;

    return {
        emergency: state.answers.emergency,
        age: parseScalarField(state.answers.age),
        sex: parseScalarField(state.answers.sex),
        weight: parseScalarField(state.answers.weight),
        pregnant: parsePregnancyPayload(state.answers.pregnant),
        conditions: parseListField(state.answers.conditions),
        past_illnesses: parseListField(state.answers.pastIllnesses),
        allergies: parseListField(state.answers.allergies),
        allergy_severity: allergySeverity,
        current_medicines: buildCurrentMedicinesPayload(),
        symptoms: parseScalarField(state.answers.symptoms),
        symptom_start: parseScalarField(state.answers.symptomStart),
        severity: symptomSeverity ?? allergySeverity,
        illness_name: parseScalarField(state.answers.illnessName),
        doctor_confirmed: parseScalarField(state.answers.doctorConfirmed),
        medicine: parseScalarField(state.answers.medicine),
        active_ingredient: rawIngredient,
        dose: parseScalarField(state.answers.dose),
        recommended_by: parseScalarField(state.answers.recommendedBy),
        language: state.language
    };
}

function renderResult(result) {
    const dict = t();
    const level = ["red", "orange", "white"].includes((result.level || "").toLowerCase())
        ? result.level.toLowerCase()
        : "white";

    const cfg = dict.levels[level];
    state.lastResult = { ...result, level };

    els.resultCard.className = `result-card level-${level}`;
    els.resultBadge.textContent = cfg.badge;
    els.resultTitle.textContent = result.title || cfg.title;
    els.resultAction.textContent = result.action || cfg.action;

    const reasons = Array.isArray(result.reasons) && result.reasons.length
        ? result.reasons
        : [cfg.action];
    els.resultReasons.innerHTML = reasons.map((r) => `<li>${escapeHtml(r)}</li>`).join("");
    els.resultExplanation.textContent = result.explanation || "";
    els.whiteDisclaimer.hidden = level !== "white";

    showSection("resultSection");
}

function renderClashesResult(data) {
    const dict = t();
    const clashes = Array.isArray(data?.clashes) ? data.clashes : [];
    const notRecognised = Array.isArray(data?.not_recognised) ? data.not_recognised : [];
    const notFullyChecked = Boolean(data?.not_fully_checked);
    const note = data?.note || "";

    let html = "";

    if (clashes.length > 0) {
        html += clashes
            .map((c) => {
                const a = escapeHtml(c.a ?? "");
                const b = escapeHtml(c.b ?? "");
                const level = escapeHtml(c.level ?? "");
                const why = escapeHtml(c.why ?? "");
                const source = escapeHtml(c.source ?? "");
                return `
                    <div class="quote-item">
                        <div><strong>${a} + ${b}</strong>${level ? ` — <span>[${level}]</span>` : ""}</div>
                        ${why ? `<div>${why}</div>` : ""}
                        ${source ? `<div><small>${escapeHtml(dict.source)}: ${source}</small></div>` : ""}
                    </div>
                `;
            })
            .join("");
    } else {
        html += `<div class="quote-item">${escapeHtml(dict.noClashes)}</div>`;
    }

    if (notRecognised.length > 0) {
        html += `<div class="quote-item"><strong>${escapeHtml(dict.notRecognisedLabel)}:</strong> ${escapeHtml(notRecognised.join(", "))}</div>`;
    }

    if (notFullyChecked) {
        html += `<div class="quote-item"><strong>⚠️ ${escapeHtml(dict.notFullyCheckedLabel)}</strong></div>`;
    }

    if (note) {
        html += `<div class="quote-item"><strong>${escapeHtml(dict.noteLabel)}:</strong> ${escapeHtml(note)}</div>`;
    }

    els.interactionResults.innerHTML = html;
}

// Event Listeners
els.languageSelect?.addEventListener("change", (e) => applyLanguage(e.target.value));

els.startQuestionsBtn?.addEventListener("click", () => {
    state.step = 0;
    state.returnToMedicineAfterEmergency = false;
    showSection("wizardSection");
    renderStep();
});

els.prevBtn?.addEventListener("click", () => {
    if (state.isSubmitting) return;
    collectCurrentStep();
    if (state.step > 0) {
        state.step -= 1;
        renderStep();
    }
});

els.dontKnowBtn?.addEventListener("click", () => {
    if (state.isSubmitting) return;
    fillUnknownInCurrentStep();
});

els.nextBtn?.addEventListener("click", () => {
    if (state.isSubmitting) return;
    const hasEmergency = collectCurrentStep();
    if (hasEmergency) {
        state.returnToMedicineAfterEmergency = false;
        showSection("emergencySection");
        return;
    }

    if (state.step === 0 && state.returnToMedicineAfterEmergency) {
        state.returnToMedicineAfterEmergency = false;
        state.step = stepsConfig.length - 1;
        renderStep();
        return;
    }

    if (state.step < stepsConfig.length - 1) {
        state.step += 1;
        renderStep();
    } else {
        renderSummary();
        showSection("summarySection");
    }
});

els.editAnswersBtn?.addEventListener("click", () => {
    state.returnToMedicineAfterEmergency = false;
    state.step = 0;
    showSection("wizardSection");
    renderStep();
});

els.confirmMedicineBtn?.addEventListener("click", async () => {
    if (state.isSubmitting) return;
    const medName = state.answers.medicine || "";
    setSubmitting(true, els.confirmMedicineBtn);
    try {
        state.resolvedMedicine = await apiPost(API_CONFIG.endpoints.findMedicine, {
            medicine: medName,
            language: state.language
        });
    } catch {
        state.resolvedMedicine = {
            medicine: medName,
            active_ingredient: null,
            source: "lookup-failed",
            matched_from: medName
        };
    } finally {
        setSubmitting(false, els.confirmMedicineBtn);
    }
    renderIngredientConfirm(state.resolvedMedicine);
    showSection("ingredientConfirmSection");
});

els.backToSummaryBtn?.addEventListener("click", () => {
    renderSummary();
    showSection("summarySection");
});

els.runWarningsBtn?.addEventListener("click", async () => {
    if (state.isSubmitting) return;
    const payload = buildCheckPayload();
    setSubmitting(true, els.runWarningsBtn);
    try {
        const data = await apiPost(API_CONFIG.endpoints.check, payload);
        renderResult(data);
    } catch {
        renderResult({
            level: "white",
            reasons: ["Could not reach the backend API. Please verify the server is running."],
            explanation: "Safety check could not be completed against the backend engine."
        });
    } finally {
        setSubmitting(false, els.runWarningsBtn);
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
    state.answers.recommendedBy = "";
    state.resolvedMedicine = null;
    state.returnToMedicineAfterEmergency = true;
    state.step = 0;
    showSection("wizardSection");
    renderStep();
});

els.restartBtn?.addEventListener("click", () => {
    state.step = 0;
    state.returnToMedicineAfterEmergency = false;
    state.resolvedMedicine = null;
    state.lastResult = null;
    state.answers = {
        emergency: [],
        age: "", sex: "", weight: "", pregnant: "",
        conditions: "", pastIllnesses: "", allergies: "", allergySeverity: "",
        current_medicines: "", herbsVitamins: "",
        symptoms: "", symptomStart: "", severity: "", illnessName: "", doctorConfirmed: "",
        medicine: "", dose: "", recommendedBy: ""
    };
    showSection("landingSection");
});

// Intern Portal
els.openInternModeBtn?.addEventListener("click", () => {
    showSection("internSection");
    els.internWorkspace.hidden = !state.internSignedIn;
    hideUnimplementedLeafletReview();
});

els.internLoginForm?.addEventListener("submit", (e) => {
    e.preventDefault();
    const dict = t();
    const code = (els.internCode?.value || "").trim();
    if (code === API_CONFIG.internDemoCode) {
        state.internSignedIn = true;
        els.internLoginMessage.textContent = dict.internSignedIn;
        els.internLoginMessage.className = "status-msg success-msg";
        els.internWorkspace.hidden = false;
        hideUnimplementedLeafletReview();
    } else {
        state.internSignedIn = false;
        els.internLoginMessage.textContent = dict.internInvalidCode;
        els.internLoginMessage.className = "status-msg";
    }
});

els.checkInteractionsBtn?.addEventListener("click", async () => {
    if (state.isSubmitting) return;
    const dict = t();
    const meds = (els.interactionMeds?.value || "")
        .split(",")
        .map((m) => m.trim())
        .filter(Boolean);

    if (meds.length < 2) {
        els.interactionResults.innerHTML = `<div class="quote-item">${escapeHtml(dict.enterTwoMeds)}</div>`;
        return;
    }

    setSubmitting(true, els.checkInteractionsBtn);
    try {
        state.lastClashesResponse = await apiPost(API_CONFIG.endpoints.interactions, {
            medicines: meds,
            language: state.language
        });
    } catch {
        state.lastClashesResponse = {
            clashes: [],
            not_recognised: meds,
            not_fully_checked: true,
            note: "Could not reach backend /interactions endpoint."
        };
    } finally {
        setSubmitting(false, els.checkInteractionsBtn);
    }

    renderClashesResult(state.lastClashesResponse);
});

// Init
hideUnimplementedLeafletReview();
applyLanguage(els.languageSelect?.value || "en");
showSection("landingSection");