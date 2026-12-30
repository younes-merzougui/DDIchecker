/* ========================================================
   DDI checker - script.js
   Full interactive logic: i18n (EN/FR/AR + RTL), 5-step wizard,
   emergency stop, ingredient lookup, Red/Orange/White triage,
   and Intern & Specialist Portal.
   ======================================================== */

(() => {
    "use strict";

    // -------------------------
    // Configuration (Demo only)
    // -------------------------
    const DEMO_ACCESS_CODE = "INTERN2026";

    // Demo brand -> active ingredient dictionary
    const MEDICINE_DB = {
        panadol: { ingredient: "Paracetamol (Acetaminophen)", class: "Analgesic / Antipyretic" },
        doliprane: { ingredient: "Paracetamol (Acetaminophen)", class: "Analgesic / Antipyretic" },
        tylenol: { ingredient: "Paracetamol (Acetaminophen)", class: "Analgesic / Antipyretic" },
        paracetamol: { ingredient: "Paracetamol (Acetaminophen)", class: "Analgesic / Antipyretic" },
        advil: { ingredient: "Ibuprofen", class: "NSAID" },
        brufen: { ingredient: "Ibuprofen", class: "NSAID" },
        ibuprofen: { ingredient: "Ibuprofen", class: "NSAID" },
        voltaren: { ingredient: "Diclofenac", class: "NSAID" },
        diclofenac: { ingredient: "Diclofenac", class: "NSAID" },
        aspirin: { ingredient: "Acetylsalicylic Acid (Aspirin)", class: "Antiplatelet / NSAID" },
        aspegic: { ingredient: "Acetylsalicylic Acid (Aspirin)", class: "Antiplatelet / NSAID" },
        warfarin: { ingredient: "Warfarin", class: "Anticoagulant" },
        coumadin: { ingredient: "Warfarin", class: "Anticoagulant" },
        amoxicillin: { ingredient: "Amoxicillin", class: "Penicillin Antibiotic" },
        augmentin: { ingredient: "Amoxicillin / Clavulanic Acid", class: "Penicillin Antibiotic" },
        metformin: { ingredient: "Metformin", class: "Antidiabetic (Biguanide)" },
        glucophage: { ingredient: "Metformin", class: "Antidiabetic (Biguanide)" }
    };

    // Demo DDI pairs for the Intern Interaction Checker
    const INTERACTION_RULES = [
        {
            pair: ["warfarin", "ibuprofen"],
            level: "red",
            title: {
                en: "Major Interaction: Warfarin + Ibuprofen",
                fr: "Interaction majeure : Warfarine + Ibuprofène",
                ar: "تداخل خطير: وارفارين + إيبوبروفين"
            },
            note: {
                en: "Significantly increases risk of gastrointestinal and systemic bleeding. Avoid NSAIDs unless directed by a specialist.",
                fr: "Augmente fortement le risque de saignement gastro-intestinal. Éviter les AINS sans avis médical.",
                ar: "يزيد بشكل كبير من خطر النزيف الهضمي والعام. تجنب مضادات الالتهاب غير الستيرويدية إلا بتوجيه مختص."
            }
        },
        {
            pair: ["warfarin", "aspirin"],
            level: "red",
            title: {
                en: "Major Interaction: Warfarin + Aspirin",
                fr: "Interaction majeure : Warfarine + Aspirine",
                ar: "تداخل خطير: وارفارين + أسبرين"
            },
            note: {
                en: "Additive anticoagulant/antiplatelet effect increases major bleeding risk.",
                fr: "Effet cumulatif augmentant le risque d'hémorragie majeure.",
                ar: "تأثير مضاعف لمميعات الدم يرفع خطر النزيف الشديد."
            }
        },
        {
            pair: ["ibuprofen", "aspirin"],
            level: "orange",
            title: {
                en: "Moderate Interaction: Ibuprofen + Aspirin",
                fr: "Interaction modérée : Ibuprofène + Aspirine",
                ar: "تداخل متوسط: إيبوبروفين + أسبرين"
            },
            note: {
                en: "May increase stomach irritation/bleeding risk and reduce aspirin's cardioprotective effect.",
                fr: "Peut irriter l'estomac et réduire l'effet cardioprotecteur de l'aspirine.",
                ar: "قد يزيد تهيج المعدة وخطر النزيف ويقلل من فائدة الأسبرين الوقائية للقلب."
            }
        },
        {
            pair: ["diclofenac", "warfarin"],
            level: "red",
            title: {
                en: "Major Interaction: Diclofenac + Warfarin",
                fr: "Interaction majeure : Diclofénac + Warfarine",
                ar: "تداخل خطير: ديكلوفيناك + وارفارين"
            },
            note: {
                en: "High risk of severe bleeding. Consult a pharmacist or doctor immediately.",
                fr: "Risque élevé de saignement grave. Consultez un médecin ou pharmacien.",
                ar: "خطر مرتفع لحدوث نزيف حاد. يجب استشارة طبيب أو صيدلي فوراً."
            }
        },
        {
            pair: ["diclofenac", "ibuprofen"],
            level: "orange",
            title: {
                en: "Moderate Interaction: Duplicate NSAID Therapy",
                fr: "Interaction modérée : Double AINS",
                ar: "تداخل متوسط: تكرار مضادات الالتهاب غير الستيرويدية"
            },
            note: {
                en: "Combining two NSAIDs increases risk of stomach ulcers and kidney strain without added benefit.",
                fr: "Associer deux AINS augmente le risque d'ulcère et de fatigue rénale.",
                ar: "الجمع بين نوعين من مضادات الالتهاب يزيد خطر قرحة المعدة وإجهاد الكلى."
            }
        }
    ];

    // -------------------------
    // Translations (EN / FR / AR)
    // -------------------------
    const I18N = {
        en: {
            appTitle: "DDI checker",
            appTagline: "Medication Safety Assistant",
            internBtnText: "Intern Login",
            internBtnClose: "Back to Patient View",
            disclaimerText: "University club demo only — not a medical diagnosis, prescription, or safety guarantee.",
            stepLabels: ["Emergency", "About You", "Background", "Symptoms", "Medicine"],
            back: "Back",
            next: "Next",
            dontKnow: "I don't know",
            summaryTitle: "Review Your Answers",
            editAnswers: "Edit Answers",
            findIngredient: "Find Ingredient",
            ingredientTitle: "Confirm Medicine Ingredient",
            checkWarnings: "Check Warnings",
            emergencyTitle: "Get Emergency Help Now",
            emergencyBody: "Critical warning signs detected. Please call emergency services or go to the nearest emergency room immediately.",
            startOver: "Start Over",
            anotherMedicine: "Check Another Medicine",
            resetAll: "Reset All",
            whiteNote: "This does not promise the medicine is safe.",
            internTitle: "Medical Intern & Specialist Portal",
            internCodeLabel: "Access Code",
            signIn: "Sign In",
            interactionHeading: "Interaction Checker (2+ Medicines)",
            interactionLabel: "Medicines (comma separated)",
            checkInteractions: "Check Interactions",
            leafletHeading: "New Medicine Leaflet Review",
            badgeOptional: "Optional",
            takePhotoText: "Take Photo / Scan Camera",
            uploadDocText: "Upload Document (PDF/TXT/IMG)",
            leafletNotesLabel: "Optional Notes / Medicine Name",
            extractLeaflet: "Extract Warnings & Verify Quotes",
            doctorApproveText: "Pharmacist or doctor approves this draft",
            saveApproved: "Save Approved Draft",
            steps: [
                {
                    title: "Emergency Red-Flag Check",
                    subtitle: "Select any urgent symptoms happening right now. If yes, we stop immediately and advise emergency care.",
                    options: [
                        { key: "breathing", label: "Trouble breathing or shortness of breath" },
                        { key: "swelling", label: "Swelling of face, lips, tongue, or throat" },
                        { key: "chestPain", label: "Severe chest pain or fainting" },
                        { key: "severeBleeding", label: "Uncontrolled or severe bleeding" }
                    ]
                },
                {
                    title: "About You",
                    subtitle: "Basic details help screen age and pregnancy-related cautions.",
                    ageLabel: "Age (years)",
                    agePlaceholder: "e.g., 28",
                    pregnantLabel: "Currently pregnant or breastfeeding?"
                },
                {
                    title: "Medical Background",
                    subtitle: "Check any known conditions, allergies, or current medications.",
                    options: [
                        { key: "allergy", label: "Known drug allergies (e.g., penicillin, NSAIDs)" },
                        { key: "kidney", label: "Kidney disease or reduced kidney function" },
                        { key: "liver", label: "Liver disease" },
                        { key: "ulcer", label: "Stomach ulcer or history of GI bleeding" },
                        { key: "bloodThinner", label: "Currently taking blood thinners (e.g., warfarin)" }
                    ]
                },
                {
                    title: "Current Symptoms",
                    subtitle: "Briefly describe why you want to take this medicine (optional).",
                    symptomPlaceholder: "e.g., headache, mild fever, muscle pain..."
                },
                {
                    title: "Medicine Name",
                    subtitle: "Type the brand or generic name printed on the box.",
                    medicinePlaceholder: "e.g., Doliprane, Ibuprofen, Aspirin, Warfarin...",
                    requiredMsg: "Please enter a medicine name or click 'I don't know'."
                }
            ]
        },
        fr: {
            appTitle: "DDI checker",
            appTagline: "Assistant de Sécurité Médicamenteuse",
            internBtnText: "Espace Interne",
            internBtnClose: "Retour Vue Patient",
            disclaimerText: "Démo de club universitaire uniquement — ne constitue ni un diagnostic, ni une ordonnance, ni une garantie de sécurité.",
            stepLabels: ["Urgence", "Profil", "Antécédents", "Symptômes", "Médicament"],
            back: "Retour",
            next: "Suivant",
            dontKnow: "Je ne sais pas",
            summaryTitle: "Vérifiez Vos Réponses",
            editAnswers: "Modifier",
            findIngredient: "Trouver la Molécule",
            ingredientTitle: "Confirmer le Principe Actif",
            checkWarnings: "Vérifier les Alertes",
            emergencyTitle: "Appelez les Urgences Maintenant",
            emergencyBody: "Signes critiques détectés. Veuillez appeler les services d'urgence ou vous rendre à l'hôpital le plus proche immédiatement.",
            startOver: "Recommencer",
            anotherMedicine: "Vérifier un Autre Médicament",
            resetAll: "Tout Réinitialiser",
            whiteNote: "Cela ne garantit pas que le médicament est sans danger.",
            internTitle: "Portail Interne & Spécialiste",
            internCodeLabel: "Code d'accès",
            signIn: "Connexion",
            interactionHeading: "Vérificateur d'Interactions (2+ Médicaments)",
            interactionLabel: "Médicaments (séparés par des virgules)",
            checkInteractions: "Vérifier les Interactions",
            leafletHeading: "Revue de Notice Médicamenteuse",
            badgeOptional: "Optionnel",
            takePhotoText: "Prendre Photo / Caméra",
            uploadDocText: "Importer Document (PDF/TXT/IMG)",
            leafletNotesLabel: "Notes Optionnelles / Nom du Médicament",
            extractLeaflet: "Extraire les Alertes & Citations",
            doctorApproveText: "Le pharmacien ou médecin approuve ce brouillon",
            saveApproved: "Enregistrer le Brouillon Approuvé",
            steps: [
                {
                    title: "Vérification d'Urgence",
                    subtitle: "Cochez tout symptôme urgent présent maintenant.",
                    options: [
                        { key: "breathing", label: "Difficulté à respirer ou essoufflement" },
                        { key: "swelling", label: "Gonflement du visage, lèvres, langue ou gorge" },
                        { key: "chestPain", label: "Douleur thoracique sévère ou évanouissement" },
                        { key: "severeBleeding", label: "Saignement sévère ou incontrôlé" }
                    ]
                },
                {
                    title: "À Propos de Vous",
                    subtitle: "Ces informations aident à repérer les précautions liées à l'âge ou la grossesse.",
                    ageLabel: "Âge (ans)",
                    agePlaceholder: "ex. 28",
                    pregnantLabel: "Actuellement enceinte ou allaitante ?"
                },
                {
                    title: "Antécédents Médicaux",
                    subtitle: "Cochez toute pathologie, allergie ou traitement actuel.",
                    options: [
                        { key: "allergy", label: "Allergies médicamenteuses connues" },
                        { key: "kidney", label: "Maladie rénale ou insuffisance rénale" },
                        { key: "liver", label: "Maladie du foie" },
                        { key: "ulcer", label: "Ulcère gastrique ou antécédent de saignement" },
                        { key: "bloodThinner", label: "Prise actuelle d'anticoagulants (ex. warfarine)" }
                    ]
                },
                {
                    title: "Symptômes Actuels",
                    subtitle: "Décrivez brièvement pourquoi vous prenez ce médicament (optionnel).",
                    symptomPlaceholder: "ex. maux de tête, fièvre légère..."
                },
                {
                    title: "Nom du Médicament",
                    subtitle: "Saisissez le nom commercial ou générique indiqué sur la boîte.",
                    medicinePlaceholder: "ex. Doliprane, Ibuprofène, Aspirine...",
                    requiredMsg: "Veuillez saisir un nom ou cliquer sur 'Je ne sais pas'."
                }
            ]
        },
        ar: {
            appTitle: "DDI checker",
            appTagline: "مساعد سلامة الأدوية",
            internBtnText: "دخول المتدرب",
            internBtnClose: "العودة لوضع المريض",
            disclaimerText: "نسخة تجريبية لنادٍ جامعي فقط — ليست تشخيصاً طبياً أو وصفة أو ضماناً للسلامة.",
            stepLabels: ["الطوارئ", "معلوماتك", "الخلفية الطبية", "الأعراض", "الدواء"],
            back: "السابق",
            next: "التالي",
            dontKnow: "لا أعرف",
            summaryTitle: "مراجعة إجاباتك",
            editAnswers: "تعديل الإجابات",
            findIngredient: "البحث عن المادة الفعالة",
            ingredientTitle: "تأكيد المادة الفعالة للدواء",
            checkWarnings: "فحص التحذيرات",
            emergencyTitle: "اطلب المساعدة الطارئة فوراً",
            emergencyBody: "تم رصد علامات خطيرة. يرجى الاتصال بخدمات الطوارئ أو التوجه لأقرب مستشفى فوراً.",
            startOver: "البدء من جديد",
            anotherMedicine: "فحص دواء آخر",
            resetAll: "إعادة تعيين الكل",
            whiteNote: "هذا لا يضمن أن الدواء آمن.",
            internTitle: "بوابة المتدربين والمتخصصين",
            internCodeLabel: "رمز الدخول",
            signIn: "تسجيل الدخول",
            interactionHeading: "فاحص التداخلات (دواءان أو أكثر)",
            interactionLabel: "الأدوية (مفصولة بفاصلة)",
            checkInteractions: "فحص التداخلات",
            leafletHeading: "مراجعة نشرة دواء جديد",
            badgeOptional: "اختياري",
            takePhotoText: "التقاط صورة / الكاميرا",
            uploadDocText: "رفع مستند (PDF/TXT/IMG)",
            leafletNotesLabel: "ملاحظات اختيارية / اسم الدواء",
            extractLeaflet: "استخراج التحذيرات وتوثيق الاقتباسات",
            doctorApproveText: "يعتمد الصيدلي أو الطبيب هذه المسودة",
            saveApproved: "حفظ المسودة المعتمدة",
            steps: [
                {
                    title: "فحص علامات الطوارئ",
                    subtitle: "حدد أي أعراض حرجة تحدث الآن. في حال وجودها سنوقف الفحص وننصح بالتوجه للطوارئ فوراً.",
                    options: [
                        { key: "breathing", label: "صعوبة في التنفس أو ضيق نفس شديد" },
                        { key: "swelling", label: "تورم الوجه أو الشفتين أو اللسان أو الحلق" },
                        { key: "chestPain", label: "ألم شديد في الصدر أو إغماء" },
                        { key: "severeBleeding", label: "نزيف حاد أو غير متوقف" }
                    ]
                },
                {
                    title: "معلومات عنك",
                    subtitle: "تساعدنا هذه البيانات في فحص تحذيرات العمر أو الحمل.",
                    ageLabel: "العمر (بالسنوات)",
                    agePlaceholder: "مثال: 28",
                    pregnantLabel: "هل يوجد حمل أو رضاعة طبيعية حالياً؟"
                },
                {
                    title: "الخلفية الطبية",
                    subtitle: "حدد أي أمراض مزمنة أو حساسية أو أدوية مستخدمة حالياً.",
                    options: [
                        { key: "allergy", label: "حساسية معروفة من أدوية (مثل البنسلين أو المسكنات)" },
                        { key: "kidney", label: "أمراض الكلى أو ضعف وظائفها" },
                        { key: "liver", label: "أمراض الكبد" },
                        { key: "ulcer", label: "قرحة معدة أو تاريخ نزيف هضمي" },
                        { key: "bloodThinner", label: "استخدام مميعات الدم حالياً (مثل الوارفارين)" }
                    ]
                },
                {
                    title: "الأعراض الحالية",
                    subtitle: "صف باختصار سبب رغبتك في تناول هذا الدواء (اختياري).",
                    symptomPlaceholder: "مثال: صداع، حرارة خفيفة، ألم عضلات..."
                },
                {
                    title: "اسم الدواء",
                    subtitle: "أدخل الاسم التجاري أو العلمي الموجود على العبوة.",
                    medicinePlaceholder: "مثال: Doliprane، Ibuprofen، Aspirin، Warfarin...",
                    requiredMsg: "يرجى إدخال اسم الدواء أو الضغط على «لا أعرف»."
                }
            ]
        }
    };

    // -------------------------
    // App State
    // -------------------------
    const state = {
        lang: "en",
        step: 0,
        internOpen: false,
        internAuthed: false,
        selectedFile: null,
        answers: {
            emergency: {},
            age: "",
            pregnant: false,
            background: {},
            symptoms: "",
            medicineRaw: "",
            medicineUnknown: false
        },
        resolvedMedicine: null
    };

    // -------------------------
    // DOM References
    // -------------------------
    const $ = (id) => document.getElementById(id);

    const els = {
        langSelect: $("languageSelect"),
        openInternBtn: $("openInternModeBtn"),
        internBtnText: $("internBtnText"),
        wizardSection: $("wizardSection"),
        summarySection: $("summarySection"),
        ingredientSection: $("ingredientConfirmSection"),
        emergencySection: $("emergencySection"),
        resultSection: $("resultSection"),
        internSection: $("internSection"),
        stepContainer: $("stepContainer"),
        progressBar: $("progressBar"),
        prevBtn: $("prevBtn"),
        nextBtn: $("nextBtn"),
        dontKnowBtn: $("dontKnowBtn"),
        summaryList: $("summaryList"),
        editAnswersBtn: $("editAnswersBtn"),
        confirmMedicineBtn: $("confirmMedicineBtn"),
        ingredientDetails: $("ingredientDetails"),
        backToSummaryBtn: $("backToSummaryBtn"),
        runWarningsBtn: $("runWarningsBtn"),
        emergencyRestartBtn: $("emergencyRestartBtn"),
        resultCard: $("resultCard"),
        resultBadge: $("resultBadge"),
        resultTitle: $("resultTitle"),
        resultAction: $("resultAction"),
        resultReasons: $("resultReasons"),
        resultExplanation: $("resultExplanation"),
        whiteDisclaimer: $("whiteDisclaimer"),
        anotherMedicineBtn: $("anotherMedicineBtn"),
        restartBtn: $("restartBtn"),
        internLoginForm: $("internLoginForm"),
        internCode: $("internCode"),
        internLoginMessage: $("internLoginMessage"),
        internWorkspace: $("internWorkspace"),
        interactionMeds: $("interactionMeds"),
        checkInteractionsBtn: $("checkInteractionsBtn"),
        interactionResults: $("interactionResults"),
        cameraTriggerBtn: $("cameraTriggerBtn"),
        fileTriggerBtn: $("fileTriggerBtn"),
        leafletCameraFile: $("leafletCameraFile"),
        leafletFile: $("leafletFile"),
        filePreviewInfo: $("filePreviewInfo"),
        fileNameDisplay: $("fileNameDisplay"),
        clearFileBtn: $("clearFileBtn"),
        leafletNotes: $("leafletNotes"),
        extractLeafletBtn: $("extractLeafletBtn"),
        leafletResults: $("leafletResults"),
        doctorApproveCheckbox: $("doctorApproveCheckbox"),
        saveApprovedLeafletBtn: $("saveApprovedLeafletBtn"),
        leafletStatus: $("leafletStatus")
    };

    // -------------------------
    // Section Visibility Helper
    // -------------------------
    function showOnly(targetSection) {
        const all = [
            els.wizardSection,
            els.summarySection,
            els.ingredientSection,
            els.emergencySection,
            els.resultSection,
            els.internSection
        ];
        all.forEach((sec) => {
            if (sec) sec.hidden = sec !== targetSection;
        });
    }

    // -------------------------
    // Localization & RTL
    // -------------------------
    function applyLanguage(lang) {
        state.lang = I18N[lang] ? lang : "en";
        const t = I18N[state.lang];

        document.documentElement.lang = state.lang;
        document.documentElement.dir = state.lang === "ar" ? "rtl" : "ltr";

        $("appTitle").textContent = t.appTitle;
        $("appTagline").textContent = t.appTagline;
        $("disclaimerText").textContent = t.disclaimerText;
        els.internBtnText.textContent = state.internOpen ? t.internBtnClose : t.internBtnText;

        document.querySelectorAll(".step-node .node-label").forEach((el, idx) => {
            if (t.stepLabels[idx]) el.textContent = t.stepLabels[idx];
        });

        els.prevBtn.textContent = t.back;
        els.nextBtn.textContent = t.next;
        els.dontKnowBtn.textContent = t.dontKnow;

        $("summaryTitle").textContent = t.summaryTitle;
        els.editAnswersBtn.textContent = t.editAnswers;
        els.confirmMedicineBtn.textContent = t.findIngredient;

        $("ingredientTitle").textContent = t.ingredientTitle;
        els.backToSummaryBtn.textContent = t.back;
        els.runWarningsBtn.textContent = t.checkWarnings;

        $("emergencyTitle").textContent = t.emergencyTitle;
        $("emergencyBody").textContent = t.emergencyBody;
        els.emergencyRestartBtn.textContent = t.startOver;

        els.anotherMedicineBtn.textContent = t.anotherMedicine;
        els.restartBtn.textContent = t.resetAll;
        els.whiteDisclaimer.textContent = t.whiteNote;

        $("internTitle").textContent = t.internTitle;
        $("internCodeLabel").textContent = t.internCodeLabel;
        $("internLoginBtn").textContent = t.signIn;
        $("interactionHeading").textContent = t.interactionHeading;
        $("interactionLabel").textContent = t.interactionLabel;
        els.checkInteractionsBtn.textContent = t.checkInteractions;
        $("leafletHeading").textContent = t.leafletHeading;
        $("badgeOptional").textContent = t.badgeOptional;
        $("takePhotoText").textContent = t.takePhotoText;
        $("uploadDocText").textContent = t.uploadDocText;
        $("leafletNotesLabel").textContent = t.leafletNotesLabel;
        els.extractLeafletBtn.textContent = t.extractLeaflet;
        $("doctorApproveText").textContent = t.doctorApproveText;
        els.saveApprovedLeafletBtn.textContent = t.saveApproved;

        if (!els.wizardSection.hidden) renderStep();
        if (!els.summarySection.hidden) renderSummary();
    }

    // -------------------------
    // Stepper & Wizard Rendering
    // -------------------------
    function updateStepperUI() {
        const nodes = document.querySelectorAll(".step-node");
        nodes.forEach((node, idx) => {
            node.classList.toggle("active", idx === state.step);
            node.classList.toggle("completed", idx < state.step);
        });
        const pct = (state.step / (nodes.length - 1)) * 100;
        els.progressBar.style.width = `${pct}%`;

        els.prevBtn.disabled = state.step === 0;
        els.dontKnowBtn.hidden = state.step !== 4;
    }

    function renderStep() {
        const t = I18N[state.lang].steps[state.step];
        updateStepperUI();

        let html = `<h2>${t.title}</h2><p class="section-subtitle">${t.subtitle}</p>`;

        if (state.step === 0) {
            t.options.forEach((opt) => {
                const checked = state.answers.emergency[opt.key] ? "checked" : "";
                html += `
                    <label class="checkbox-label">
                        <input type="checkbox" data-group="emergency" data-key="${opt.key}" ${checked}>
                        <span>${opt.label}</span>
                    </label>`;
            });
        } else if (state.step === 1) {
            html += `
                <div class="form-group">
                    <label for="ageInput">${t.ageLabel}</label>
                    <input type="number" id="ageInput" min="0" max="120" value="${state.answers.age}" placeholder="${t.agePlaceholder}">
                </div>
                <label class="checkbox-label mt-12">
                    <input type="checkbox" id="pregnantInput" ${state.answers.pregnant ? "checked" : ""}>
                    <span>${t.pregnantLabel}</span>
                </label>`;
        } else if (state.step === 2) {
            t.options.forEach((opt) => {
                const checked = state.answers.background[opt.key] ? "checked" : "";
                html += `
                    <label class="checkbox-label">
                        <input type="checkbox" data-group="background" data-key="${opt.key}" ${checked}>
                        <span>${opt.label}</span>
                    </label>`;
            });
        } else if (state.step === 3) {
            html += `
                <textarea id="symptomsInput" rows="4" placeholder="${t.symptomPlaceholder}">${state.answers.symptoms}</textarea>`;
        } else if (state.step === 4) {
            html += `
                <div class="form-group">
                    <input type="text" id="medicineInput" value="${state.answers.medicineRaw}" placeholder="${t.medicinePlaceholder}">
                    <p id="stepInlineMsg" class="status-msg" style="color: var(--red-text);"></p>
                </div>`;
        }

        els.stepContainer.innerHTML = html;

        // Bind live input handlers
        els.stepContainer.querySelectorAll('input[type="checkbox"][data-group]').forEach((cb) => {
            cb.addEventListener("change", (e) => {
                const { group, key } = e.target.dataset;
                state.answers[group][key] = e.target.checked;
            });
        });

        const ageInput = $("ageInput");
        if (ageInput) {
            ageInput.addEventListener("input", (e) => {
                state.answers.age = e.target.value;
            });
        }

        const pregnantInput = $("pregnantInput");
        if (pregnantInput) {
            pregnantInput.addEventListener("change", (e) => {
                state.answers.pregnant = e.target.checked;
            });
        }

        const symptomsInput = $("symptomsInput");
        if (symptomsInput) {
            symptomsInput.addEventListener("input", (e) => {
                state.answers.symptoms = e.target.value;
            });
        }

        const medicineInput = $("medicineInput");
        if (medicineInput) {
            medicineInput.addEventListener("input", (e) => {
                state.answers.medicineRaw = e.target.value;
                state.answers.medicineUnknown = false;
            });
        }
    }

    function hasEmergencyFlags() {
        return Object.values(state.answers.emergency).some(Boolean);
    }

    // -------------------------
    // Summary & Ingredient Lookup
    // -------------------------
    function renderSummary() {
        const t = I18N[state.lang];
        const bgSelected = t.steps[2].options
            .filter((o) => state.answers.background[o.key])
            .map((o) => o.label);

        const items = [
            {
                label: t.stepLabels[1],
                val: `${state.answers.age ? state.answers.age + " yrs" : "Not specified"} • ${state.answers.pregnant ? "Pregnant/Breastfeeding" : "No pregnancy noted"}`
            },
            {
                label: t.stepLabels[2],
                val: bgSelected.length ? bgSelected.join(", ") : "None selected"
            },
            {
                label: t.stepLabels[3],
                val: state.answers.symptoms.trim() || "None entered"
            },
            {
                label: t.stepLabels[4],
                val: state.answers.medicineUnknown ? t.dontKnow : (state.answers.medicineRaw.trim() || "—")
            }
        ];

        els.summaryList.innerHTML = items
            .map(
                (item) => `
                <div class="summary-item">
                    <div class="summary-item-label">${item.label}</div>
                    <div class="summary-item-val">${item.val}</div>
                </div>`
            )
            .join("");
    }

    function resolveMedicine() {
        if (state.answers.medicineUnknown) {
            state.resolvedMedicine = { raw: "Unknown", ingredient: "Unknown / Unspecified", class: "Unverified" };
            return;
        }
        const raw = state.answers.medicineRaw.trim();
        const key = raw.toLowerCase();
        const match = MEDICINE_DB[key];
        if (match) {
            state.resolvedMedicine = { raw, ingredient: match.ingredient, class: match.class };
        } else {
            state.resolvedMedicine = { raw, ingredient: raw, class: "Not in local demo database" };
        }
    }

    // -------------------------
    // Triage Result (Red / Orange / White)
    // -------------------------
    function evaluateWarnings() {
        const med = state.resolvedMedicine;
        const ing = (med.ingredient || "").toLowerCase();
        const bg = state.answers.background;
        const ageNum = parseInt(state.answers.age, 10);
        const reasons = [];
        let level = "white";

        if (state.answers.medicineUnknown) {
            level = "orange";
            reasons.push("Medicine name is unknown — cannot verify active ingredient or interactions.");
        }

        // Red-level demo rules
        if ((ing.includes("ibuprofen") || ing.includes("diclofenac") || ing.includes("aspirin")) && bg.bloodThinner) {
            level = "red";
            reasons.push("High bleeding risk: NSAID/Aspirin combined with blood thinners.");
        }
        if ((ing.includes("ibuprofen") || ing.includes("diclofenac") || ing.includes("aspirin")) && bg.ulcer) {
            level = "red";
            reasons.push("History of stomach ulcer or GI bleeding conflicts with NSAIDs/Aspirin.");
        }
        if (ing.includes("warfarin") && bg.bloodThinner) {
            level = "red";
            reasons.push("Duplicate anticoagulant risk — do not take additional warfarin without clinician instruction.");
        }
        if (ing.includes("amoxicillin") && bg.allergy) {
            level = "red";
            reasons.push("Reported drug allergy — verify penicillin allergy with a doctor or pharmacist before taking.");
        }

        // Orange-level demo rules
        if (level !== "red") {
            if (state.answers.pregnant && (ing.includes("ibuprofen") || ing.includes("diclofenac") || ing.includes("aspirin"))) {
                level = "orange";
                reasons.push("Pregnancy/breastfeeding caution: check with a clinician before using NSAIDs or Aspirin.");
            }
            if ((ing.includes("ibuprofen") || ing.includes("diclofenac")) && bg.kidney) {
                level = "orange";
                reasons.push("Kidney caution: NSAIDs can reduce kidney function.");
            }
            if (ing.includes("paracetamol") && bg.liver) {
                level = "orange";
                reasons.push("Liver caution: Paracetamol dose may need adjustment in liver disease.");
            }
            if (!isNaN(ageNum) && ageNum < 12) {
                level = "orange";
                reasons.push("Pediatric patient (<12 years): confirm weight-based dosing with a pharmacist or doctor.");
            }
            if (med.class === "Not in local demo database" && !state.answers.medicineUnknown) {
                level = "orange";
                reasons.push("This medicine is not in the local demo list — verify with a pharmacist.");
            }
        }

        return { level, reasons };
    }

    function renderResult() {
        const { level, reasons } = evaluateWarnings();
        els.resultCard.className = `result-card level-${level}`;

        const meta = {
            red: {
                title: "Do Not Take — High Risk Detected",
                action: "Stop and consult a doctor or pharmacist before taking this medicine.",
                explanation: "One or more major precautions were triggered based on your background and medicine.",
                icon: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>`
            },
            orange: {
                title: "Use Caution — Pharmacist Check Recommended",
                action: "Ask a pharmacist or doctor to confirm safety and dosing before use.",
                explanation: "Potential cautions or missing information were found for your profile.",
                icon: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`
            },
            white: {
                title: "No Demo Flags Found",
                action: "Always follow the official package leaflet and pharmacist guidance.",
                explanation: "No known conflict was found in this university club demo dataset.",
                icon: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>`
            }
        };

        const m = meta[level];
        els.resultBadge.innerHTML = m.icon;
        els.resultTitle.textContent = m.title;
        els.resultAction.textContent = m.action;
        els.resultExplanation.textContent = m.explanation;
        els.resultReasons.innerHTML = reasons.map((r) => `<li>${r}</li>`).join("");
        els.whiteDisclaimer.hidden = level !== "white";

        showOnly(els.resultSection);
        els.resultSection.scrollIntoView({ behavior: "smooth", block: "start" });
    }

    // -------------------------
    // Reset Functions
    // -------------------------
    function resetAll(keepProfile = false) {
        if (!keepProfile) {
            state.answers = {
                emergency: {},
                age: "",
                pregnant: false,
                background: {},
                symptoms: "",
                medicineRaw: "",
                medicineUnknown: false
            };
            state.step = 0;
        } else {
            state.answers.medicineRaw = "";
            state.answers.medicineUnknown = false;
            state.step = 4;
        }
        state.resolvedMedicine = null;
        state.internOpen = false;
        els.internBtnText.textContent = I18N[state.lang].internBtnText;
        showOnly(els.wizardSection);
        renderStep();
    }

    // -------------------------
    // Intern Portal Logic
    // -------------------------
    function handleFileSelected(file) {
        if (!file) return;
        state.selectedFile = file;
        els.fileNameDisplay.textContent = `${file.name} (${Math.round(file.size / 1024)} KB)`;
        els.filePreviewInfo.hidden = false;
        els.leafletStatus.textContent = "";
    }

    function clearSelectedFile() {
        state.selectedFile = null;
        els.leafletFile.value = "";
        els.leafletCameraFile.value = "";
        els.filePreviewInfo.hidden = true;
        els.fileNameDisplay.textContent = "";
    }

    // -------------------------
    // Event Listeners
    // -------------------------
    els.langSelect.addEventListener("change", (e) => applyLanguage(e.target.value));

    els.openInternBtn.addEventListener("click", () => {
        state.internOpen = !state.internOpen;
        els.internBtnText.textContent = state.internOpen
            ? I18N[state.lang].internBtnClose
            : I18N[state.lang].internBtnText;

        if (state.internOpen) {
            showOnly(els.internSection);
        } else {
            showOnly(els.wizardSection);
            renderStep();
        }
    });

    // Clickable step nodes (only allow jumping back or to completed steps)
    document.querySelectorAll(".step-node").forEach((node) => {
        node.addEventListener("click", () => {
            const target = parseInt(node.dataset.step, 10);
            if (!isNaN(target) && target <= state.step) {
                state.step = target;
                renderStep();
            }
        });
    });

    els.prevBtn.addEventListener("click", () => {
        if (state.step > 0) {
            state.step -= 1;
            renderStep();
        }
    });

    els.dontKnowBtn.addEventListener("click", () => {
        state.answers.medicineUnknown = true;
        state.answers.medicineRaw = "";
        renderSummary();
        showOnly(els.summarySection);
    });

    els.nextBtn.addEventListener("click", () => {
        // Immediate emergency stop on step 0 (No AI called)
        if (state.step === 0 && hasEmergencyFlags()) {
            showOnly(els.emergencySection);
            return;
        }
        // Require medicine name on step 4 unless "I don't know" is used
        if (state.step === 4 && !state.answers.medicineRaw.trim() && !state.answers.medicineUnknown) {
            const msg = $("stepInlineMsg");
            if (msg) msg.textContent = I18N[state.lang].steps[4].requiredMsg;
            return;
        }

        if (state.step < 4) {
            state.step += 1;
            renderStep();
        } else {
            renderSummary();
            showOnly(els.summarySection);
        }
    });

    els.editAnswersBtn.addEventListener("click", () => {
        showOnly(els.wizardSection);
        renderStep();
    });

    els.confirmMedicineBtn.addEventListener("click", () => {
        resolveMedicine();
        const m = state.resolvedMedicine;
        els.ingredientDetails.innerHTML = `
            <strong>${m.raw}</strong> &rarr; <strong>${m.ingredient}</strong><br>
            <span style="color: var(--text-muted); font-size: 13px;">Class: ${m.class}</span>`;
        showOnly(els.ingredientSection);
    });

    els.backToSummaryBtn.addEventListener("click", () => showOnly(els.summarySection));
    els.runWarningsBtn.addEventListener("click", renderResult);
    els.emergencyRestartBtn.addEventListener("click", () => resetAll(false));
    els.anotherMedicineBtn.addEventListener("click", () => resetAll(true));
    els.restartBtn.addEventListener("click", () => resetAll(false));

    // Intern Login
    els.internLoginForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const code = els.internCode.value.trim();
        if (code === DEMO_ACCESS_CODE) {
            state.internAuthed = true;
            els.internLoginForm.hidden = true;
            els.internWorkspace.hidden = false;
            els.internLoginMessage.textContent = "";
        } else {
            els.internLoginMessage.style.color = "var(--red-text)";
            els.internLoginMessage.textContent = `Invalid access code. (Demo code: ${DEMO_ACCESS_CODE})`;
        }
    });

    // Interaction Checker
    els.checkInteractionsBtn.addEventListener("click", () => {
        const meds = els.interactionMeds.value
            .split(",")
            .map((m) => m.trim().toLowerCase())
            .filter(Boolean);

        if (meds.length < 2) {
            els.interactionResults.innerHTML = `<p style="color: var(--orange-text); font-weight: 600;">Please enter at least 2 medicines separated by commas.</p>`;
            return;
        }

        const hits = INTERACTION_RULES.filter(
            (rule) => meds.includes(rule.pair[0]) && meds.includes(rule.pair[1])
        );

        if (!hits.length) {
            els.interactionResults.innerHTML = `<p style="color: var(--text-muted);">No interaction found in the local demo rules for: <strong>${meds.join(", ")}</strong>.</p>`;
            return;
        }

        els.interactionResults.innerHTML = hits
            .map(
                (h) => `
                <div class="quote-item" style="border-inline-start-color: ${h.level === "red" ? "var(--red-border)" : "var(--orange-border)"};">
                    <strong>${h.title[state.lang]}</strong><br>
                    <span>${h.note[state.lang]}</span>
                </div>`
            )
            .join("");
    });

    // Leaflet Camera / File Triggers
    els.cameraTriggerBtn.addEventListener("click", () => els.leafletCameraFile.click());
    els.fileTriggerBtn.addEventListener("click", () => els.leafletFile.click());
    els.leafletCameraFile.addEventListener("change", (e) => handleFileSelected(e.target.files[0]));
    els.leafletFile.addEventListener("change", (e) => handleFileSelected(e.target.files[0]));
    els.clearFileBtn.addEventListener("click", clearSelectedFile);

    // Extract Leaflet (Demo Simulation)
    els.extractLeafletBtn.addEventListener("click", () => {
        const notes = els.leafletNotes.value.trim();
        if (!state.selectedFile && !notes) {
            els.leafletResults.innerHTML = `<p style="color: var(--orange-text); font-weight: 600;">Upload a leaflet/photo or enter medicine notes first.</p>`;
            return;
        }

        const sourceName = state.selectedFile ? state.selectedFile.name : notes;
        els.leafletResults.innerHTML = `
            <div class="quote-item">
                <strong>Source:</strong> ${sourceName}<br>
                <em>"Do not exceed the recommended daily dose. Consult a doctor if pregnant, breastfeeding, or taking blood thinners."</em>
            </div>
            <p style="font-size: 12px; color: var(--text-muted);">Demo extraction only — connect a backend OCR/LLM service for real leaflet parsing.</p>`;
        els.leafletStatus.textContent = "";
    });

    // Doctor/Pharmacist Approval Checkbox
    els.doctorApproveCheckbox.addEventListener("change", (e) => {
        els.saveApprovedLeafletBtn.disabled = !e.target.checked;
    });

    els.saveApprovedLeafletBtn.addEventListener("click", () => {
        els.leafletStatus.style.color = "var(--primary)";
        els.leafletStatus.textContent = "Approved draft saved locally (demo).";
        els.doctorApproveCheckbox.checked = false;
        els.saveApprovedLeafletBtn.disabled = true;
    });

    // -------------------------
    // Init
    // -------------------------
    applyLanguage("en");
    renderStep();
})();