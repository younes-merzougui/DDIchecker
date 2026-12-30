// ==================================
// DDI checker - SCRIPT
// ==================================

// Ready to edit once FastAPI endpoints are finalized
const API_CONFIG = {
    baseUrl: "http://127.0.0.1:8000",
    endpoints: {
        check: "/check",
        findMedicine: "/find-medicine",
        interactions: "/interactions",
        leafletReview: "/leaflet-review"
    },
    internDemoCode: "INTERN2026"
};

const state = {
    step: 0,
    language: "en",
    resolvedMedicine: null,
    internSignedIn: false,
    lastInteractions: null,
    lastLeafletDraft: null,
    answers: {
        emergency: [],
        age: "",
        sex: "",
        weight: "",
        pregnant: "",
        conditions: "",
        pastIllnesses: "",
        allergies: "",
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
            { name: "sex", type: "text", label: { en: "Sex", fr: "Sexe", ar: "الجنس" } },
            { name: "weight", type: "text", label: { en: "Weight (kg)", fr: "Poids (kg)", ar: "الوزن (كغ)" } },
            {
                name: "pregnant",
                type: "select",
                options: ["no", "yes", "not_applicable", "unknown"],
                label: { en: "Pregnancy or breastfeeding", fr: "Grossesse ou allaitement", ar: "هل يوجد حمل أو رضاعة؟" }
            }
        ],
        title: { en: "2. About You", fr: "2. À propos de vous", ar: "2. معلومات عنك" }
    },
    {
        id: "background",
        fields: [
            { name: "conditions", type: "text", label: { en: "Chronic diseases", fr: "Maladies chroniques", ar: "الأمراض المزمنة" } },
            { name: "pastIllnesses", type: "text", label: { en: "Past illnesses and surgeries", fr: "Maladies et opérations passées", ar: "الأمراض والعمليات السابقة" } },
            { name: "allergies", type: "text", label: { en: "Allergies and reactions", fr: "Allergies et réactions", ar: "الحساسيات والتفاعلات" } },
            { name: "current_medicines", type: "text", label: { en: "Current medicines", fr: "Médicaments actuels", ar: "الأدوية الحالية" } },
            { name: "herbsVitamins", type: "text", label: { en: "Herbs and vitamins", fr: "Plantes et vitamines", ar: "الأعشاب والفيتامينات" } }
        ],
        title: { en: "3. What You Have / Background", fr: "3. Antécédents", ar: "3. مما تعاني / الخلفية" }
    },
    {
        id: "today",
        fields: [
            { name: "symptoms", type: "text", label: { en: "Today's symptoms", fr: "Symptômes du jour", ar: "أعراض اليوم" } },
            { name: "symptomStart", type: "text", label: { en: "When they started", fr: "Quand ont-ils commencé", ar: "متى بدأت" } },
            { name: "severity", type: "text", label: { en: "How bad they are", fr: "Gravité / كيف تبدو", ar: "شدتها / كيف تبدو" } },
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
        pageTitle: "DDI checker | Medication Safety Assistant",
        title: "DDI checker",
        tagline: "Your medication safety companion",
        disclaimer: "University club demo only — not a medical diagnosis, prescription, or safety guarantee.",
        langLabel: "Information language:",
        internBtn: "Intern Login",
        stepOf: (c, t) => `Step ${c} of ${t}`,
        back: "Back",
        next: "Next",
        dontKnow: "I don't know",
        unknownValue: "I don't know",
        summaryTitle: "Review Your Answers",
        editAnswers: "Edit Answers",
        findIngredient: "Find Ingredient",
        ingredientTitle: "Confirm Medicine Ingredient",
        ingredientFormat: (entered, ingredient, level) =>
            `Entered: ${entered} → Ingredient: ${ingredient} (Data level: ${level})`,
        runWarnings: "Check Warnings",
        emergencyTitle: "Get Emergency Help Now",
        emergencyBody: "Please call emergency services or go to the nearest emergency room immediately.",
        startOver: "Start Over",
        anotherMedicine: "Check Another Medicine",
        restart: "Reset All",
        whiteNote: "This does not promise the medicine is safe.",
        redTitle: "Red: do not take it yet",
        orangeTitle: "Orange: ask first",
        whiteTitle: "White: no warning found",
        failAction: "Check with a pharmacist or doctor.",
        failReason: "The check could not finish.",
        lookupFailed: "Could not confirm the active ingredient. Continuing will mark this as Orange: ask first.",
        internTitle: "Medical Intern & Specialist Portal",
        internCodeLabel: "Access Code",
        internLoginBtn: "Sign In",
        signedIn: "Signed in.",
        invalidCode: "Invalid access code.",
        interactionHeading: "Interaction Checker (2+ Medicines)",
        interactionLabel: "Medicines (comma separated)",
        interactionPlaceholder: "warfarin, ibuprofen, aspirin",
        checkInteractionsBtn: "Check Interactions",
        needTwoMeds: "Select at least two medicines.",
        noClash: "No recorded clash in current sources (does not guarantee safety).",
        interactionFail: "Orange: ask first — interaction check could not finish.",
        unknownSource: "no source",
        leafletHeading: "New Medicine Leaflet Review",
        leafletFileLabel: "Upload official leaflet (PDF/TXT)",
        leafletNotesLabel: "Optional notes / medicine name",
        leafletPlaceholder: "Foreign medicine name",
        extractLeafletBtn: "Extract Warnings & Verify Quotes",
        doctorApproveText: "Pharmacist or doctor approves this draft",
        saveApprovedLeafletBtn: "Save Approved Draft",
        leafletNeedFile: "Please choose a leaflet file first.",
        leafletFail: "Orange: ask first — could not extract or verify leaflet quotes.",
        leafletApproved: "Draft marked as approved by clinician (pending backend persistence)."
    },
    fr: {
        pageTitle: "DDI checker | Assistant de sécurité médicamenteuse",
        title: "DDI checker",
        tagline: "Votre assistant pour la sécurité des médicaments",
        disclaimer: "Démo de club universitaire uniquement — ni diagnostic, ni ordonnance, ni garantie de sécurité.",
        langLabel: "Langue des informations :",
        internBtn: "Connexion interne",
        stepOf: (c, t) => `Étape ${c} sur ${t}`,
        back: "Retour",
        next: "Suivant",
        dontKnow: "Je ne sais pas",
        unknownValue: "Je ne sais pas",
        summaryTitle: "Vérifiez vos réponses",
        editAnswers: "Modifier",
        findIngredient: "Trouver la substance active",
        ingredientTitle: "Confirmer la substance active",
        ingredientFormat: (entered, ingredient, level) =>
            `Saisi : ${entered} → Substance : ${ingredient} (Niveau de données : ${level})`,
        runWarnings: "Vérifier les alertes",
        emergencyTitle: "Consultez les urgences immédiatement",
        emergencyBody: "Appelez les secours ou rendez-vous aux urgences les plus proches.",
        startOver: "Recommencer",
        anotherMedicine: "Vérifier un autre médicament",
        restart: "Tout réinitialiser",
        whiteNote: "Cela ne garantit pas que le médicament est sûr.",
        redTitle: "Rouge : ne le prenez pas encore",
        orangeTitle: "Orange : demandez d'abord",
        whiteTitle: "Blanc : aucun avertissement trouvé",
        failAction: "Vérifiez auprès d'un pharmacien ou d'un médecin.",
        failReason: "La vérification n'a pas pu se terminer.",
        lookupFailed: "Impossible de confirmer la substance active. La suite sera marquée Orange : demandez d'abord.",
        internTitle: "Portail des internes et spécialistes",
        internCodeLabel: "Code d'accès",
        internLoginBtn: "Connexion",
        signedIn: "Connecté.",
        invalidCode: "Code d'accès invalide.",
        interactionHeading: "Vérificateur d'interactions (2 médicaments ou plus)",
        interactionLabel: "Médicaments (séparés par des virgules)",
        interactionPlaceholder: "warfarine, ibuprofène, aspirine",
        checkInteractionsBtn: "Vérifier les interactions",
        needTwoMeds: "Sélectionnez au moins deux médicaments.",
        noClash: "Aucune interaction enregistrée dans les sources actuelles (ne garantit pas la sécurité).",
        interactionFail: "Orange : demandez d'abord — la vérification d'interactions n'a pas pu se terminer.",
        unknownSource: "source non indiquée",
        leafletHeading: "Révision de notice d'un nouveau médicament",
        leafletFileLabel: "Importer la notice officielle (PDF/TXT)",
        leafletNotesLabel: "Notes / nom du médicament",
        leafletPlaceholder: "Nom du médicament étranger",
        extractLeafletBtn: "Extraire les alertes et vérifier les citations",
        doctorApproveText: "Un pharmacien ou médecin approuve ce brouillon",
        saveApprovedLeafletBtn: "Enregistrer le brouillon approuvé",
        leafletNeedFile: "Veuillez d'abord choisir un fichier de notice.",
        leafletFail: "Orange : demandez d'abord — impossible de vérifier les citations.",
        leafletApproved: "Brouillon marqué comme approuvé."
    },
    ar: {
        pageTitle: "DDI checker | مساعد سلامة الأدوية",
        title: "DDI checker",
        tagline: "مساعدك للتحقق من سلامة الأدوية",
        disclaimer: "نسخة تجريبية لنادٍ جامعي فقط — ليست تشخيصاً طبياً ولا ضماناً للأمان.",
        langLabel: "لغة المعلومات:",
        internBtn: "دخول المتدربين",
        stepOf: (c, t) => `الخطوة ${c} من ${t}`,
        back: "السابق",
        next: "التالي",
        dontKnow: "لا أعرف",
        unknownValue: "لا أعرف",
        summaryTitle: "مراجعة الإجابات",
        editAnswers: "تعديل الإجابات",
        findIngredient: "تحديد المادة الفعالة",
        ingredientTitle: "تأكيد المادة الفعالة للدواء",
        ingredientFormat: (entered, ingredient, level) =>
            `المُدخل: ${entered} ← المادة الفعالة: ${ingredient} (مستوى البيانات: ${level})`,
        runWarnings: "فحص التحذيرات",
        emergencyTitle: "اطلب المساعدة الطارئة الآن",
        emergencyBody: "اتصل بالطوارئ أو توجه إلى أقرب قسم إسعاف فوراً.",
        startOver: "بدء من جديد",
        anotherMedicine: "فحص دواء آخر بنفس المعلومات",
        restart: "إعادة ضبط الكل",
        whiteNote: "هذا لا يعني أن الدواء مضمون الأمان.",
        redTitle: "أحمر: لا تأخذه بعد",
        orangeTitle: "برتقالي: اسأل أولاً",
        whiteTitle: "أبيض: لم يُعثر على تحذير",
        failAction: "راجع الصيدلي أو الطبيب أولاً.",
        failReason: "تعذر إتمام الفحص بالكامل.",
        lookupFailed: "تعذر تأكيد المادة الفعالة؛ بالمتابعة سيتم تصنيف النتيجة كـ برتقالي: اسأل أولاً.",
        internTitle: "بوابة المتدربين والخبراء الطبيين",
        internCodeLabel: "رمز الدخول",
        internLoginBtn: "تسجيل الدخول",
        signedIn: "تم تسجيل الدخول.",
        invalidCode: "رمز الدخول غير صحيح.",
        interactionHeading: "فاحص التداخلات (دواءان أو أكثر)",
        interactionLabel: "الأدوية (مفصولة بفاصلة)",
        interactionPlaceholder: "warfarin, ibuprofen, aspirin",
        checkInteractionsBtn: "فحص التداخلات",
        needTwoMeds: "يرجى إدخال دواءين على الأقل.",
        noClash: "لا يوجد تعارض مسجل في المصادر الحالية (لا يضمن الأمان).",
        interactionFail: "برتقالي: اسأل أولاً — تعذر إتمام فحص التداخلات.",
        unknownSource: "بدون مصدر",
        leafletHeading: "مراجعة نشرة دواء جديد",
        leafletFileLabel: "رفع النشرة الرسمية (PDF/TXT)",
        leafletNotesLabel: "ملاحظات / اسم الدواء",
        leafletPlaceholder: "اسم الدواء الخارجي",
        extractLeafletBtn: "استخراج التحذيرات والتحقق من الاقتباسات",
        doctorApproveText: "يعتمد طبيب أو صيدلي هذه المسودة",
        saveApprovedLeafletBtn: "حفظ المسودة المعتمدة",
        leafletNeedFile: "يرجى اختيار ملف النشرة أولاً.",
        leafletFail: "برتقالي: اسأل أولاً — تعذر استخراج أو التحقق من الاقتباسات.",
        leafletApproved: "تم اعتماد المسودة من المختص."
    }
};

// DOM references
const languageSelect = document.getElementById("languageSelect");
const stepIndicator = document.getElementById("stepIndicator");
const stepContainer = document.getElementById("stepContainer");
const prevBtn = document.getElementById("prevBtn");
const nextBtn = document.getElementById("nextBtn");
const dontKnowBtn = document.getElementById("dontKnowBtn");

const wizardSection = document.getElementById("wizardSection");
const summarySection = document.getElementById("summarySection");
const summaryList = document.getElementById("summaryList");
const ingredientConfirmSection = document.getElementById("ingredientConfirmSection");
const ingredientDetails = document.getElementById("ingredientDetails");
const emergencySection = document.getElementById("emergencySection");
const resultSection = document.getElementById("resultSection");
const resultCard = document.getElementById("resultCard");
const resultTitle = document.getElementById("resultTitle");
const resultAction = document.getElementById("resultAction");
const resultReasons = document.getElementById("resultReasons");
const resultExplanation = document.getElementById("resultExplanation");
const whiteDisclaimer = document.getElementById("whiteDisclaimer");
const internSection = document.getElementById("internSection");
const doctorApproveCheckbox = document.getElementById("doctorApproveCheckbox");
const saveApprovedLeafletBtn = document.getElementById("saveApprovedLeafletBtn");

let lastResultData = null;
let lastLookupError = false;

function endpointUrl(key) {
    return `${API_CONFIG.baseUrl}${API_CONFIG.endpoints[key]}`;
}

function applyStaticTranslations() {
    const lang = state.language;
    const t = uiText[lang];

    document.title = t.pageTitle;
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";

    document.getElementById("appTitle").textContent = t.title;
    document.getElementById("appTagline").textContent = t.tagline;
    document.getElementById("disclaimerText").textContent = t.disclaimer;
    document.querySelector(".language-selector label").textContent = t.langLabel;
    document.getElementById("openInternModeBtn").textContent = t.internBtn;

    document.getElementById("summaryTitle").textContent = t.summaryTitle;
    document.getElementById("editAnswersBtn").textContent = t.editAnswers;
    document.getElementById("confirmMedicineBtn").textContent = t.findIngredient;

    document.getElementById("ingredientTitle").textContent = t.ingredientTitle;
    document.getElementById("backToSummaryBtn").textContent = t.back;
    document.getElementById("runWarningsBtn").textContent = t.runWarnings;

    document.getElementById("emergencyTitle").textContent = t.emergencyTitle;
    document.getElementById("emergencyBody").textContent = t.emergencyBody;
    document.getElementById("emergencyRestartBtn").textContent = t.startOver;

    document.getElementById("anotherMedicineBtn").textContent = t.anotherMedicine;
    document.getElementById("restartBtn").textContent = t.restart;
    whiteDisclaimer.textContent = t.whiteNote;

    document.getElementById("internTitle").textContent = t.internTitle;
    document.getElementById("internCodeLabel").textContent = t.internCodeLabel;
    document.getElementById("internLoginBtn").textContent = t.internLoginBtn;
    document.getElementById("interactionHeading").textContent = t.interactionHeading;
    document.getElementById("interactionLabel").textContent = t.interactionLabel;
    document.getElementById("interactionMeds").placeholder = t.interactionPlaceholder;
    document.getElementById("checkInteractionsBtn").textContent = t.checkInteractionsBtn;

    document.getElementById("leafletHeading").textContent = t.leafletHeading;
    document.getElementById("leafletFileLabel").textContent = t.leafletFileLabel;
    document.getElementById("leafletNotesLabel").textContent = t.leafletNotesLabel;
    document.getElementById("leafletNotes").placeholder = t.leafletPlaceholder;
    document.getElementById("extractLeafletBtn").textContent = t.extractLeafletBtn;
    document.getElementById("doctorApproveText").textContent = t.doctorApproveText;
    saveApprovedLeafletBtn.textContent = t.saveApprovedLeafletBtn;

    if (!summarySection.hidden) renderSummaryItems();
    if (!ingredientConfirmSection.hidden && state.resolvedMedicine) renderIngredientDetails();
    if (!resultSection.hidden && lastResultData) renderResultCard(lastResultData);
    if (state.lastInteractions !== null) renderInteractions(state.lastInteractions);
    if (state.lastLeafletDraft !== null) renderLeafletDraft(state.lastLeafletDraft);
}

function renderStep() {
    applyStaticTranslations();
    const lang = state.language;
    const t = uiText[lang];
    const current = stepsConfig[state.step];

    stepIndicator.textContent = t.stepOf(state.step + 1, stepsConfig.length);
    prevBtn.textContent = t.back;
    nextBtn.textContent = t.next;
    dontKnowBtn.textContent = t.dontKnow;

    prevBtn.disabled = state.step === 0;
    dontKnowBtn.hidden = Boolean(current.isEmergency);

    stepContainer.innerHTML = "";
    const heading = document.createElement("h2");
    heading.textContent = current.title[lang];
    stepContainer.appendChild(heading);

    if (current.isEmergency) {
        emergencyOptions.forEach(opt => {
            const label = document.createElement("label");
            label.className = "checkbox-label";

            const checkbox = document.createElement("input");
            checkbox.type = "checkbox";
            checkbox.value = opt.key;
            checkbox.checked = state.answers.emergency.includes(opt.key);
            checkbox.addEventListener("change", () => {
                if (checkbox.checked) {
                    if (!state.answers.emergency.includes(opt.key)) state.answers.emergency.push(opt.key);
                } else {
                    state.answers.emergency = state.answers.emergency.filter(k => k !== opt.key);
                }
            });

            label.appendChild(checkbox);
            label.appendChild(document.createTextNode(opt[lang]));
            stepContainer.appendChild(label);
        });
        return;
    }

    current.fields.forEach(field => {
        const label = document.createElement("label");
        label.textContent = field.label[lang];
        stepContainer.appendChild(label);

        const input = field.type === "select"
            ? document.createElement("select")
            : document.createElement("input");

        if (field.type !== "select") {
            input.type = field.type;
            input.value = state.answers[field.name] || "";
        } else {
            field.options.forEach(opt => {
                const optionEl = document.createElement("option");
                optionEl.value = opt;
                optionEl.textContent = optionLabels[opt]?.[lang] || opt;
                if (state.answers[field.name] === opt) optionEl.selected = true;
                input.appendChild(optionEl);
            });
        }

        input.addEventListener("input", () => { state.answers[field.name] = input.value; });
        input.addEventListener("change", () => { state.answers[field.name] = input.value; });
        stepContainer.appendChild(input);
    });
}

function renderSummaryItems() {
    const lang = state.language;
    const t = uiText[lang];
    summaryList.innerHTML = "";

    Object.entries(state.answers).forEach(([key, val]) => {
        if (key === "emergency") return;
        const label = fieldLabels[key]?.[lang] || key;
        const displayVal = !val || val === "unknown" ? t.unknownValue : val;
        const div = document.createElement("div");
        div.className = "summary-row";
        div.textContent = `${label}: ${displayVal}`;
        summaryList.appendChild(div);
    });
}

function showSummary() {
    wizardSection.hidden = true;
    ingredientConfirmSection.hidden = true;
    summarySection.hidden = false;
    renderSummaryItems();
}

function renderIngredientDetails() {
    const t = uiText[state.language];
    const info = state.resolvedMedicine;
    if (!info) return;

    ingredientDetails.textContent = lastLookupError
        ? `${info.input} — ${t.lookupFailed}`
        : t.ingredientFormat(info.input, info.ingredient, info.level);
}

function splitList(str) {
    return str && str !== "unknown"
        ? str.split(",").map(s => s.trim()).filter(Boolean)
        : [];
}

function buildPayload() {
    return {
        emergency: state.answers.emergency,
        age: state.answers.age === "unknown" ? "unknown" : (Number(state.answers.age) || null),
        pregnant: state.answers.pregnant || "unknown",
        conditions: splitList(state.answers.conditions),
        allergies: splitList(state.answers.allergies),
        current_medicines: splitList(state.answers.current_medicines),
        medicine: state.resolvedMedicine?.ingredient || state.answers.medicine || "unknown"
    };
}

function renderResultCard(data) {
    const t = uiText[state.language];
    const level = ["red", "orange", "white"].includes(data.level) ? data.level : "orange";
    resultCard.className = `result-card level-${level}`;

    resultTitle.textContent = level === "red" ? t.redTitle : level === "white" ? t.whiteTitle : t.orangeTitle;
    resultAction.textContent = data.action || t.failAction;
    resultExplanation.textContent = data.explanation || "";
    whiteDisclaimer.hidden = level !== "white";

    resultReasons.innerHTML = "";
    (data.reasons || [t.failReason]).forEach(reason => {
        const li = document.createElement("li");
        li.textContent = reason;
        resultReasons.appendChild(li);
    });
}

function showResult(data) {
    lastResultData = data;
    wizardSection.hidden = true;
    summarySection.hidden = true;
    ingredientConfirmSection.hidden = true;
    resultSection.hidden = false;
    renderResultCard(data);
}

function renderInteractions(stateObj) {
    const t = uiText[state.language];
    const container = document.getElementById("interactionResults");
    container.innerHTML = "";

    if (stateObj.error === "need_two") {
        container.textContent = t.needTwoMeds;
        return;
    }
    if (stateObj.error === "failed") {
        container.textContent = t.interactionFail;
        return;
    }

    const items = stateObj.items || [];
    if (items.length === 0) {
        container.textContent = t.noClash;
        return;
    }

    items.forEach(item => {
        const p = document.createElement("p");
        p.textContent = `${item.pair || stateObj.meds.join(" + ")} — ${item.severity || "unknown"} (${item.source || t.unknownSource})`;
        container.appendChild(p);
    });
}

function renderLeafletDraft(draft) {
    const t = uiText[state.language];
    const container = document.getElementById("leafletResults");
    container.innerHTML = "";

    if (draft.error === "need_file") {
        container.textContent = t.leafletNeedFile;
        return;
    }
    if (draft.error === "failed") {
        container.textContent = t.leafletFail;
        return;
    }

    (draft.warnings || []).forEach(w => {
        const div = document.createElement("div");
        div.className = "quote-item";
        div.textContent = `${w.warning || ""} — "${w.quote || ""}" [verified: ${Boolean(w.verified)}]`;
        container.appendChild(div);
    });
}

// Wizard navigation
nextBtn.addEventListener("click", () => {
    if (stepsConfig[state.step].isEmergency && state.answers.emergency.length > 0) {
        wizardSection.hidden = true;
        emergencySection.hidden = false;
        return;
    }

    if (state.step < stepsConfig.length - 1) {
        state.step += 1;
        renderStep();
    } else {
        showSummary();
    }
});

prevBtn.addEventListener("click", () => {
    if (state.step > 0) {
        state.step -= 1;
        renderStep();
    }
});

dontKnowBtn.addEventListener("click", () => {
    const current = stepsConfig[state.step];
    if (current.fields) current.fields.forEach(f => { state.answers[f.name] = "unknown"; });
    if (state.step < stepsConfig.length - 1) {
        state.step += 1;
        renderStep();
    } else {
        showSummary();
    }
});

document.getElementById("editAnswersBtn").addEventListener("click", () => {
    summarySection.hidden = true;
    wizardSection.hidden = false;
    state.step = 1;
    renderStep();
});

// find_medicine step
document.getElementById("confirmMedicineBtn").addEventListener("click", async () => {
    const entered = state.answers.medicine || "unknown";
    state.resolvedMedicine = { input: entered, ingredient: entered, level: "unknown" };
    lastLookupError = false;

    try {
        const res = await fetch(endpointUrl("findMedicine"), {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ medicine: entered })
        });
        if (res.ok) {
            const info = await res.json();
            state.resolvedMedicine = {
                input: entered,
                ingredient: info.ingredient || entered,
                level: info.review_level || "unknown"
            };
        } else {
            lastLookupError = true;
        }
    } catch {
        lastLookupError = true;
    }

    renderIngredientDetails();
    summarySection.hidden = true;
    ingredientConfirmSection.hidden = false;
});

document.getElementById("backToSummaryBtn").addEventListener("click", showSummary);

// check_warnings step
document.getElementById("runWarningsBtn").addEventListener("click", async () => {
    const t = uiText[state.language];
    try {
        const response = await fetch(endpointUrl("check"), {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(buildPayload())
        });
        if (!response.ok) throw new Error("Server error");
        const data = await response.json();
        showResult(data);
    } catch {
        showResult({ level: "orange", reasons: [t.failReason], action: t.failAction, explanation: "" });
    }
});

// Keep saved patient info in memory and test another medicine
document.getElementById("anotherMedicineBtn").addEventListener("click", () => {
    state.resolvedMedicine = null;
    lastResultData = null;
    lastLookupError = false;
    state.answers.medicine = "";
    state.answers.dose = "";
    state.answers.recommendedBy = "";
    resultSection.hidden = true;
    wizardSection.hidden = false;
    state.step = 4; // Jump straight to Step 5: Medicine
    renderStep();
});

function resetAll() {
    state.step = 0;
    state.resolvedMedicine = null;
    lastResultData = null;
    lastLookupError = false;
    Object.keys(state.answers).forEach(k => {
        state.answers[k] = k === "emergency" ? [] : "";
    });
    resultSection.hidden = true;
    emergencySection.hidden = true;
    summarySection.hidden = true;
    ingredientConfirmSection.hidden = true;
    wizardSection.hidden = false;
    renderStep();
}

document.getElementById("restartBtn").addEventListener("click", resetAll);
document.getElementById("emergencyRestartBtn").addEventListener("click", resetAll);

languageSelect.addEventListener("change", () => {
    state.language = languageSelect.value;
    renderStep();
});

// Intern portal
document.getElementById("openInternModeBtn").addEventListener("click", () => {
    internSection.hidden = !internSection.hidden;
});

document.getElementById("internLoginForm").addEventListener("submit", event => {
    event.preventDefault();
    const t = uiText[state.language];
    const code = document.getElementById("internCode").value.trim();
    const msg = document.getElementById("internLoginMessage");
    const workspace = document.getElementById("internWorkspace");

    if (code === API_CONFIG.internDemoCode) {
        state.internSignedIn = true;
        workspace.hidden = false;
        msg.textContent = t.signedIn;
    } else {
        state.internSignedIn = false;
        workspace.hidden = true;
        msg.textContent = t.invalidCode;
    }
});

document.getElementById("checkInteractionsBtn").addEventListener("click", async () => {
    const meds = splitList(document.getElementById("interactionMeds").value);
    if (meds.length < 2) {
        state.lastInteractions = { error: "need_two", meds };
        renderInteractions(state.lastInteractions);
        return;
    }

    try {
        const res = await fetch(endpointUrl("interactions"), {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ medicines: meds })
        });
        if (!res.ok) throw new Error("Server error");
        const data = await res.json();
        state.lastInteractions = { error: null, meds, items: data.interactions || [] };
    } catch {
        state.lastInteractions = { error: "failed", meds };
    }
    renderInteractions(state.lastInteractions);
});

// Leaflet review
document.getElementById("extractLeafletBtn").addEventListener("click", async () => {
    const fileInput = document.getElementById("leafletFile");
    const notes = document.getElementById("leafletNotes").value.trim();
    if (!fileInput.files || fileInput.files.length === 0) {
        state.lastLeafletDraft = { error: "need_file" };
        renderLeafletDraft(state.lastLeafletDraft);
        return;
    }

    const formData = new FormData();
    formData.append("file", fileInput.files[0]);
    formData.append("notes", notes);

    try {
        const res = await fetch(endpointUrl("leafletReview"), { method: "POST", body: formData });
        if (!res.ok) throw new Error("Server error");
        const data = await res.json();
        state.lastLeafletDraft = { error: null, warnings: data.warnings || [] };
    } catch {
        state.lastLeafletDraft = { error: "failed" };
    }
    renderLeafletDraft(state.lastLeafletDraft);
});

doctorApproveCheckbox.addEventListener("change", () => {
    saveApprovedLeafletBtn.disabled = !doctorApproveCheckbox.checked;
});

saveApprovedLeafletBtn.addEventListener("click", () => {
    const t = uiText[state.language];
    if (!doctorApproveCheckbox.checked) return;
    document.getElementById("leafletStatus").textContent = t.leafletApproved;
});

// Init
renderStep();