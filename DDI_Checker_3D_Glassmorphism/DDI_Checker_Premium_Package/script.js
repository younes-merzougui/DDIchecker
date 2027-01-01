/* =====================================================================
   DDI checker - Frontend Controller (EN / FR / AR + RTL + Dark Mode)
   Strictly Red / Orange / White Verdict Palette (Zero-AI Emergency Stop)
===================================================================== */

"use strict";

(() => {
    const STORAGE_KEYS = {
        lang: "ddi_lang",
        theme: "ddi_theme",
        proKey: "ddi_pro_key",
        profile: "ddi_saved_profile"
    };

    const API_CONFIG = {
        baseUrl: "", // Example: "[https://your-backend.example.com](https://your-backend.example.com)" (empty = smart local demo mode)
        endpoints: {
            resolveIngredient: "/api/resolve-ingredient",
            checkWarnings: "/api/check-warnings",
            proVerifyKey: "/api/pro/verify",
            proAutocomplete: "/api/pro/autocomplete",
            proCompare: "/api/pro/compare"
        }
    };

    const EMERGENCY_FLAGS = [
        {
            id: "chest_pain",
            icon: "🫀",
            label: {
                en: "Chest pain, pressure, or tightness",
                fr: "Douleur, pression ou oppression thoracique",
                ar: "ألم أو ضغط أو ضيق في الصدر"
            }
        },
        {
            id: "breathing",
            icon: "😮‍💨",
            label: {
                en: "Trouble breathing or severe shortness of breath",
                fr: "Difficulté à respirer ou essoufflement sévère",
                ar: "صعوبة في التنفس أو ضيق تنفس شديد"
            }
        },
        {
            id: "anaphylaxis",
            icon: "🚨",
            label: {
                en: "Swelling of lips, tongue, face, or throat",
                fr: "Gonflement des lèvres, de la langue, du visage ou de la gorge",
                ar: "تورم الشفتين أو اللسان أو الوجه أو الحلق"
            }
        },
        {
            id: "fainting",
            icon: "💫",
            label: {
                en: "Fainting, confusion, or sudden weakness",
                fr: "Évanouissement, confusion ou faiblesse soudaine",
                ar: "إغماء أو تشوش ذهني أو ضعف مفاجئ"
            }
        },
        {
            id: "bleeding",
            icon: "🩸",
            label: {
                en: "Uncontrolled bleeding or vomiting blood",
                fr: "Saignement incontrôlé ou vomissements de sang",
                ar: "نزيف غير متوقف أو تقيؤ دم"
            }
        },
        {
            id: "stroke",
            icon: "🧠",
            label: {
                en: "Slurred speech, facial droop, or one-sided numbness",
                fr: "Troubles de l'élocution, paralysie faciale ou engourdissement",
                ar: "تلعثم الكلام أو ميل الوجه أو تنميل في جهة واحدة"
            }
        }
    ];

    const CONDITION_CHIPS = [
        { id: "hypertension", label: { en: "High blood pressure", fr: "Hypertension", ar: "ارتفاع ضغط الدم" } },
        { id: "diabetes", label: { en: "Diabetes", fr: "Diabète", ar: "السكري" } },
        { id: "kidney", label: { en: "Kidney disease", fr: "Maladie rénale", ar: "أمراض الكلى" } },
        { id: "liver", label: { en: "Liver disease", fr: "Maladie hépatique", ar: "أمراض الكبد" } },
        { id: "heart", label: { en: "Heart rhythm / failure", fr: "Troubles cardiaques", ar: "أمراض القلب" } },
        { id: "ulcer", label: { en: "Stomach ulcer / GERD", fr: "Ulcère / reflux", ar: "قرحة المعدة / الارتجاع" } },
        { id: "asthma", label: { en: "Asthma", fr: "Asthme", ar: "الربو" } }
    ];

    const HERB_CHIPS = [
        { id: "st_johns_wort", label: { en: "St. John's Wort", fr: "Millepertuis", ar: "عشبة القديس يوحنا" } },
        { id: "ginseng", label: { en: "Ginseng", fr: "Ginseng", ar: "الجينسنغ" } },
        { id: "ginkgo", label: { en: "Ginkgo biloba", fr: "Ginkgo biloba", ar: "الجنكو بيلوبا" } },
        { id: "garlic_supp", label: { en: "Garlic supplement", fr: "Supplément d'ail", ar: "مكمل الثوم" } },
        { id: "turmeric", label: { en: "Turmeric / Curcumin", fr: "Curcuma", ar: "الكركم" } }
    ];

    const MEDICINES_CATALOG = [
        { brand: "Panadol / Tylenol", generic: "acetaminophen", class: "Analgesic", foodWarnings: ["alcohol"] },
        { brand: "Advil / Brufen", generic: "ibuprofen", class: "NSAID", foodWarnings: ["alcohol", "empty_stomach"] },
        { brand: "Aspirin / Kardegic", generic: "aspirin", class: "Antiplatelet / NSAID", foodWarnings: ["alcohol"] },
        { brand: "Coumadin / Sintrom", generic: "warfarin", class: "Anticoagulant", foodWarnings: ["alcohol", "leafy_greens", "cranberry"] },
        { brand: "Lipitor / Tahor", generic: "atorvastatin", class: "Statin", foodWarnings: ["grapefruit"] },
        { brand: "Plavix", generic: "clopidogrel", class: "Antiplatelet", foodWarnings: ["grapefruit"] },
        { brand: "Augmentin", generic: "amoxicillin-clavulanate", class: "Antibiotic", foodWarnings: ["alcohol"] },
        { brand: "Flagyl", generic: "metronidazole", class: "Antibiotic", foodWarnings: ["alcohol"] },
        { brand: "Nexium / Mopral", generic: "esomeprazole", class: "PPI", foodWarnings: ["caffeine"] },
        { brand: "Glucophage", generic: "metformin", class: "Antidiabetic", foodWarnings: ["alcohol"] },
        { brand: "Lasix", generic: "furosemide", class: "Diuretic", foodWarnings: ["licorice"] },
        { brand: "Cordarone", generic: "amiodarone", class: "Antiarrhythmic", foodWarnings: ["grapefruit"] },
        { brand: "Cipro", generic: "ciprofloxacin", class: "Fluoroquinolone", foodWarnings: ["dairy", "caffeine"] },
        { brand: "Zoloft", generic: "sertraline", class: "SSRI", foodWarnings: ["alcohol", "grapefruit"] },
        { brand: "Synthroid / Levothyrox", generic: "levothyroxine", class: "Thyroid", foodWarnings: ["dairy", "soy", "coffee_morning"] }
    ];

    const LOCAL_DDI_PAIRS = [
        {
            pair: ["warfarin", "ibuprofen"],
            severity: "RED",
            summary: {
                en: "Major bleeding risk: NSAIDs impair platelet function and irritate gastric mucosa alongside anticoagulants.",
                fr: "Risque hémorragique majeur : les AINS augmentent le risque de saignement avec la warfarine.",
                ar: "خطر نزيف مرتفع جدًا: الجمع بين مضادات الالتهاب والوارفارين يضاعف احتمال النزيف المعدي."
            },
            counseling: {
                en: "Avoid co-administration unless explicitly directed by a specialist; monitor for melena or bruising.",
                fr: "Éviter l'association sauf avis spécialisé ; surveiller tout signe de saignement.",
                ar: "تجنب الجمع إلا بتوجيه مباشر من الطبيب، وراقب أي علامات نزيف أو براز داكن."
            }
        },
        {
            pair: ["warfarin", "aspirin"],
            severity: "RED",
            summary: {
                en: "High bleeding risk due to additive anticoagulant and antiplatelet effects.",
                fr: "Risque élevé de saignement par addition des effets anticoagulant et antiagrégant.",
                ar: "خطر نزيف مرتفع نتيجة تراكب تأثير مميع الدم مع الأسبرين."
            },
            counseling: {
                en: "Confirm dual therapy indication with the prescribing clinician.",
                fr: "Confirmer l'indication de la bithérapie avec le médecin prescripteur.",
                ar: "راجع الطبيب المعالج لتأكيد الحاجة إلى الجمع بين الدوائين."
            }
        },
        {
            pair: ["clopidogrel", "esomeprazole"],
            severity: "ORANGE",
            summary: {
                en: "Potential reduction in clopidogrel activation via CYP2C19 inhibition.",
                fr: "Réduction possible de l'activation du clopidogrel via l'inhibition du CYP2C19.",
                ar: "احتمال انخفاض فعالية كلوبيدوغريل بسبب تثبيط إنزيم CYP2C19."
            },
            counseling: {
                en: "Consider pantoprazole or spacing guidance per clinical protocol.",
                fr: "Envisager le pantoprazole selon le protocole clinique.",
                ar: "يمكن مناقشة بديل مناسب مثل بانتوبرازول مع الصيدلي أو الطبيب."
            }
        },
        {
            pair: ["ibuprofen", "aspirin"],
            severity: "ORANGE",
            summary: {
                en: "Ibuprofen may blunt the cardioprotective antiplatelet effect of low-dose aspirin.",
                fr: "L'ibuprofène peut réduire l'effet antiagrégant cardioprotecteur de l'aspirine.",
                ar: "قد يضعف الإيبوبروفين التأثير الوقائي للأسبرين منخفض الجرعة على القلب."
            },
            counseling: {
                en: "Take immediate-release aspirin well before ibuprofen if clinically approved.",
                fr: "Respecter un intervalle adapté si l'association est validée.",
                ar: "اسأل الصيدلي عن توقيت الفصل بين الجرعتين إذا لزم الأمر."
            }
        }
    ];

    const I18N = {
        en: {
            badgeDemo: "Demo",
            backToPatient: "← Back to Patient Mode",
            darkMode: "Dark mode",
            lightMode: "Light mode",
            internBtn: "Clinician / Intern Portal",
            heroKicker: "Deterministic Medication Safety",
            heroTitle: "Know if a medicine is safe to take—before the next dose.",
            appTagline: "DDI checker checks emergency red flags, allergies, chronic conditions, herbs, and drug-drug interactions in plain language designed for patients and older adults.",
            disclaimerText: "⚠️ Educational & club demo only — not a medical diagnosis, prescription, or clinical safety guarantee.",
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
            prevBtn: "Back",
            nextBtn: "Next",
            dontKnowBtn: "I don't know",
            summaryTitle: "Review Your Answers",
            summarySub: "Please verify your details before looking up the active ingredient.",
            editAnswersBtn: "Edit Answers",
            confirmMedicineBtn: "Find Active Ingredient",
            ingredientTitle: "Confirm Medicine Ingredient",
            ingredientSubtitle: "Mapping brand or generic name to active ingredient",
            backToSummaryBtn: "Back",
            runWarningsBtn: "Check Warnings",
            emergencyTitle: "Get Emergency Help Now",
            emergencyBody: "Please call emergency services or go to the nearest emergency room immediately. Do not take any unprescribed medications.",
            emergencyRestartBtn: "Start Over",
            reasonsHeader: "Why This Result",
            foodDrinkHeader: "Food & Drink to Avoid",
            guideHeader: "Plain-Language Guide",
            whiteDisclaimer: "⚠️ Note: A white result indicates no specific warnings were detected in our current ruleset, but it does NOT guarantee the medicine is safe for you.",
            printSummaryText: "Print / Save Summary",
            anotherMedicineBtn: "Check Another Medicine",
            restartBtn: "Reset All",
            internTitle: "Clinician & Intern Portal",
            portalTag: "Multi-drug interaction comparison via X-Pro-Key authentication",
            internCodeLabel: "Professional Access Key (X-Pro-Key)",
            internCodePlaceholder: "Enter your pro access key",
            internLoginBtn: "Unlock Workspace",
            changeProKeyBtn: "Change Access Key",
            internActiveKeyBadge: "X-Pro-Key Active",
            interactionHeading: "Multi-Drug Comparison (2+ Medicines)",
            interactionDesc: "Separate medicines with commas, +, or and, or pick from autocomplete suggestions.",
            proMedLabel: "Add Medicine",
            proMedPlaceholder: "e.g., warfarin, ibuprofen + aspirin",
            addProMedBtn: "Add",
            checkInteractionsBtn: "Compare Interactions",
            clearProMedsBtn: "Clear List",
            loadingText: "Checking 100-medicine rules & DDInter database...",
            footerText: "© 2027 DDI checker | Medication Safety Assistant",
            step1Title: "1. Any emergency warning signs right now?",
            step1Sub: "Select any symptom you are experiencing. If none apply, tap Next.",
            step2Title: "2. About You",
            step2Sub: "Basic profile details help adjust safety checks.",
            ageLabel: "Age (years)",
            sexLabel: "Biological sex",
            pregnantLabel: "Pregnant or breastfeeding?",
            saveProfileLabel: "Remember my basic profile on this device",
            step3Title: "3. Medical Background",
            step3Sub: "Select conditions, allergies, herbs, and past medical history.",
            conditionsLabel: "Chronic conditions",
            allergiesLabel: "Do you have any allergies?",
            allergyDetailsPlaceholder: "Describe what you are allergic to (e.g., penicillin, NSAIDs, sulfa)...",
            herbsLabel: "Herbs or supplements",
            pastHistoryLabel: "Any significant past medical history or surgeries?",
            pastHistoryPlaceholder: "e.g., past GI bleed, kidney stones, stent placement...",
            step4Title: "4. Today's Context",
            step4Sub: "Tell us about current medications and how long you plan to take this medicine.",
            currentMedsLabel: "Current medicines you already take",
            currentMedsPlaceholder: "e.g., warfarin, metformin, aspirin",
            durationLabel: "Intended duration",
            step5Title: "5. Medicine to Check",
            step5Sub: "Enter the brand or generic name of the medicine you want to check.",
            medInputLabel: "Medicine name",
            medInputPlaceholder: "e.g., Panadol, Brufen, Lipitor",
            errEnterMed: "Please enter a medicine name or tap 'I don't know'.",
            errInvalidAge: "Please enter a valid age between 0 and 120.",
            errAllergyDetails: "Please write what allergy you have.",
            errProKey: "Please enter a valid X-Pro-Key.",
            proUnlocked: "Workspace unlocked. Entering medicines screen...",
            proNeedTwo: "Add at least 2 medicines to compare interactions.",
            noPairsFound: "No known pair interactions found in the local ruleset for this combination.",
            verdictRedTitle: "Do Not Take Yet — High-Risk Conflict Detected",
            verdictRedAction: "Skip this dose and contact a doctor or emergency clinician immediately.",
            verdictOrangeTitle: "Caution — Ask a Pharmacist Before Dosing",
            verdictOrangeAction: "Verify dose, timing, and organ safety with a pharmacist or prescriber.",
            verdictWhiteTitle: "No Specific Rule Alert Found",
            verdictWhiteAction: "No rule clash was triggered, but still confirm with your pharmacist."
        },
        fr: {
            badgeDemo: "Démo",
            backToPatient: "← Retour au mode patient",
            darkMode: "Mode sombre",
            lightMode: "Mode clair",
            internBtn: "Portail clinicien / interne",
            heroKicker: "Sécurité médicamenteuse déterministe",
            heroTitle: "Sachez si un médicament est sûr avant la prochaine prise.",
            appTagline: "DDI checker vérifie les urgences, allergies, maladies chroniques, plantes et interactions médicamenteuses dans un langage clair.",
            disclaimerText: "⚠️ Démo éducative uniquement — ne remplace pas un diagnostic, une ordonnance ou un avis médical.",
            startPatientCheck: "Démarrer la vérification",
            previewEyebrow: "Aperçu du verdict",
            previewRedTitle: "ROUGE — Ne pas prendre",
            previewRedDesc: "Conflit urgent ou allergie sévère",
            previewOrangeTitle: "ORANGE — Demander au pharmacien",
            previewOrangeDesc: "Prudence sur la dose, les reins ou l'interaction",
            previewWhiteTitle: "BLANC — Aucune alerte détectée",
            previewWhiteDesc: "À confirmer avec un pharmacien",
            previewFoodTitle: "Aliments et boissons à éviter",
            previewFoodDesc: "Signale l'alcool, le pamplemousse, la caféine ou les laitages.",
            statMedicines: "Médicaments vérifiés",
            statPowered: "Propulsé",
            statLangs: "RTL prêt",
            statDeterministic: "Déterministe",
            prevBtn: "Retour",
            nextBtn: "Suivant",
            dontKnowBtn: "Je ne sais pas",
            summaryTitle: "Vérifiez vos réponses",
            summarySub: "Confirmez vos informations avant de rechercher le principe actif.",
            editAnswersBtn: "Modifier",
            confirmMedicineBtn: "Identifier le principe actif",
            ingredientTitle: "Confirmer le principe actif",
            ingredientSubtitle: "Correspondance nom commercial / DCI",
            backToSummaryBtn: "Retour",
            runWarningsBtn: "Vérifier les alertes",
            emergencyTitle: "Consultez les urgences immédiatement",
            emergencyBody: "Appelez les secours ou rendez-vous aux urgences les plus proches. Ne prenez aucun médicament non prescrit.",
            emergencyRestartBtn: "Recommencer",
            reasonsHeader: "Pourquoi ce résultat",
            foodDrinkHeader: "Aliments et boissons à éviter",
            guideHeader: "Guide en langage clair",
            whiteDisclaimer: "⚠️ Remarque : un résultat blanc signifie qu'aucune règle n'a déclenché d'alerte, sans garantir l'absence de risque.",
            printSummaryText: "Imprimer / Enregistrer",
            anotherMedicineBtn: "Vérifier un autre médicament",
            restartBtn: "Tout réinitialiser",
            internTitle: "Portail clinicien & interne",
            portalTag: "Comparaison multi-médicaments via authentification X-Pro-Key",
            internCodeLabel: "Clé d'accès professionnelle (X-Pro-Key)",
            internCodePlaceholder: "Entrez votre clé d'accès pro",
            internLoginBtn: "Déverrouiller",
            changeProKeyBtn: "Changer de clé",
            internActiveKeyBadge: "X-Pro-Key actif",
            interactionHeading: "Comparaison multi-médicaments (2+ médicaments)",
            interactionDesc: "Séparez par virgules, + ou and, ou choisissez dans l'autocomplétion.",
            proMedLabel: "Ajouter un médicament",
            proMedPlaceholder: "ex. warfarine, ibuprofène + aspirine",
            addProMedBtn: "Ajouter",
            checkInteractionsBtn: "Comparer les interactions",
            clearProMedsBtn: "Effacer",
            loadingText: "Vérification des règles et de la base DDInter...",
            footerText: "© 2027 DDI checker | Assistant de sécurité médicamenteuse",
            step1Title: "1. Signes d'alerte d'urgence maintenant ?",
            step1Sub: "Sélectionnez tout symptôme présent. Sinon, cliquez sur Suivant.",
            step2Title: "2. À propos de vous",
            step2Sub: "Ces informations aident à adapter la vérification.",
            ageLabel: "Âge (années)",
            sexLabel: "Sexe biologique",
            pregnantLabel: "Grossesse ou allaitement ?",
            saveProfileLabel: "Mémoriser mon profil de base sur cet appareil",
            step3Title: "3. Antécédents médicaux",
            step3Sub: "Maladies, allergies, plantes et antécédents.",
            conditionsLabel: "Maladies chroniques",
            allergiesLabel: "Avez-vous des allergies ?",
            allergyDetailsPlaceholder: "Décrivez vos allergies (ex. pénicilline, AINS, sulfamides)...",
            herbsLabel: "Plantes ou compléments",
            pastHistoryLabel: "Antécédents médicaux ou chirurgicaux notables ?",
            pastHistoryPlaceholder: "ex. saignement digestif, calculs rénaux, stent...",
            step4Title: "4. Contexte du jour",
            step4Sub: "Traitements en cours et durée prévue.",
            currentMedsLabel: "Médicaments déjà pris",
            currentMedsPlaceholder: "ex. warfarine, metformine, aspirine",
            durationLabel: "Durée prévue",
            step5Title: "5. Médicament à vérifier",
            step5Sub: "Saisissez le nom commercial ou la DCI.",
            medInputLabel: "Nom du médicament",
            medInputPlaceholder: "ex. Doliprane, Advil, Lipitor",
            errEnterMed: "Veuillez saisir un médicament ou cliquer sur « Je ne sais pas ».",
            errInvalidAge: "Veuillez saisir un âge valide entre 0 et 120.",
            errAllergyDetails: "Veuillez préciser votre allergie.",
            errProKey: "Veuillez saisir une clé X-Pro-Key valide.",
            proUnlocked: "Espace déverrouillé. Passage à la saisie des médicaments...",
            proNeedTwo: "Ajoutez au moins 2 médicaments pour comparer.",
            noPairsFound: "Aucune interaction connue dans les règles locales pour cette combinaison.",
            verdictRedTitle: "Ne pas prendre pour l'instant — Conflit à haut risque",
            verdictRedAction: "Évitez cette prise et contactez un médecin ou les urgences immédiatement.",
            verdictOrangeTitle: "Prudence — Demandez conseil au pharmacien",
            verdictOrangeAction: "Vérifiez la dose, l'horaire et la tolérance avec un professionnel.",
            verdictWhiteTitle: "Aucune alerte spécifique détectée",
            verdictWhiteAction: "Aucune règle déclenchée, mais confirmez auprès de votre pharmacien."
        },
        ar: {
            badgeDemo: "تجريبي",
            backToPatient: "→ العودة إلى وضع المريض",
            darkMode: "الوضع الليلي",
            lightMode: "الوضع النهاري",
            internBtn: "بوابة الأطباء / المتدربين",
            heroKicker: "سلامة دوائية بقواعد واضحة",
            heroTitle: "اعرف هل الدواء آمن للاستخدام — قبل الجرعة القادمة.",
            appTagline: "يفحص DDI checker علامات الطوارئ والحساسية والأمراض المزمنة والأعشاب والتداخلات الدوائية بلغة بسيطة للمرضى وكبار السن.",
            disclaimerText: "⚠️ نسخة تعليمية وتجريبية فقط — لا تُعد تشخيصًا طبيًا أو وصفة علاجية أو ضمانًا سريريًا.",
            startPatientCheck: "ابدأ فحص المريض",
            previewEyebrow: "معاينة فورية للنتيجة",
            previewRedTitle: "أحمر — لا تتناول الدواء",
            previewRedDesc: "تعارض عاجل أو تحفيز حساسية شديدة",
            previewOrangeTitle: "برتقالي — اسأل الصيدلي",
            previewOrangeDesc: "تنبيه بشأن الجرعة أو الكلى أو التداخل",
            previewWhiteTitle: "أبيض — لا يوجد تنبيه قاعدي",
            previewWhiteDesc: "تحقق مع الصيدلي قبل أخذ الجرعة",
            previewFoodTitle: "تحذيرات الطعام والشراب",
            previewFoodDesc: "ينبه تلقائيًا لتعارض الكحول أو الغريب فروت أو الكافيين أو الألبان.",
            statMedicines: "أدوية محققة",
            statPowered: "مدعوم بـ",
            statLangs: "دعم RTL",
            statDeterministic: "قواعد محددة",
            prevBtn: "السابق",
            nextBtn: "التالي",
            dontKnowBtn: "لا أعرف",
            summaryTitle: "مراجعة إجاباتك",
            summarySub: "يرجى التحقق من بياناتك قبل البحث عن المادة الفعالة.",
            editAnswersBtn: "تعديل الإجابات",
            confirmMedicineBtn: "إيجاد المادة الفعالة",
            ingredientTitle: "تأكيد المادة الفعالة للدواء",
            ingredientSubtitle: "مطابقة الاسم التجاري أو العلمي مع المادة الفعالة",
            backToSummaryBtn: "رجوع",
            runWarningsBtn: "فحص التحذيرات",
            emergencyTitle: "اطلب المساعدة الطارئة الآن",
            emergencyBody: "يرجى الاتصال بالإسعاف أو التوجه إلى أقرب قسم طوارئ فورًا. لا تتناول أي أدوية دون إشراف طبي.",
            emergencyRestartBtn: "البدء من جديد",
            reasonsHeader: "سبب هذه النتيجة",
            foodDrinkHeader: "أطعمة ومشروبات يُنصح بتجنبها",
            guideHeader: "دليل مبسّط للمريض",
            whiteDisclaimer: "⚠️ ملاحظة: النتيجة البيضاء تعني عدم رصد تنبيه ضمن القواعد الحالية، ولا تُعد ضمانًا مطلقًا للأمان.",
            printSummaryText: "طباعة / حفظ الملخص",
            anotherMedicineBtn: "فحص دواء آخر",
            restartBtn: "إعادة ضبط الكل",
            internTitle: "بوابة الأطباء والمتدربين",
            portalTag: "مقارنة التداخلات متعددة الأدوية عبر مفتاح X-Pro-Key",
            internCodeLabel: "مفتاح الوصول المهني (X-Pro-Key)",
            internCodePlaceholder: "أدخل مفتاح الوصول المهني",
            internLoginBtn: "فتح مساحة العمل",
            changeProKeyBtn: "تغيير مفتاح الوصول",
            internActiveKeyBadge: "مفتاح X-Pro-Key مفعّل",
            interactionHeading: "مقارنة متعددة الأدوية (دواءان فأكثر)",
            interactionDesc: "افصل الأدوية بفاصلة أو + أو and، أو اختر من قائمة الاقتراحات.",
            proMedLabel: "إضافة دواء",
            proMedPlaceholder: "مثال: warfarin, ibuprofen + aspirin",
            addProMedBtn: "إضافة",
            checkInteractionsBtn: "مقارنة التداخلات",
            clearProMedsBtn: "مسح القائمة",
            loadingText: "جارٍ فحص القواعد وقاعدة بيانات DDInter...",
            footerText: "© 2027 DDI checker | مساعد السلامة الدوائية",
            step1Title: "1. هل توجد أي علامات طوارئ الآن؟",
            step1Sub: "اختر أي عرض تعاني منه. إذا لم ينطبق شيء، اضغط التالي.",
            step2Title: "2. معلومات عنك",
            step2Sub: "تساعد البيانات الأساسية في ضبط فحوصات الأمان.",
            ageLabel: "العمر (بالسنوات)",
            sexLabel: "الجنس البيولوجي",
            pregnantLabel: "هل يوجد حمل أو رضاعة؟",
            saveProfileLabel: "حفظ ملفي الأساسي على هذا الجهاز",
            step3Title: "3. الخلفية الطبية",
            step3Sub: "اختر الحالات المزمنة والحساسية والأعشاب والتاريخ الطبي السابق.",
            conditionsLabel: "الأمراض المزمنة",
            allergiesLabel: "هل تعاني من أي حساسية؟",
            allergyDetailsPlaceholder: "اكتب ما تعاني منه من حساسية (مثال: البنسلين، الأسبرين، السلفا)...",
            herbsLabel: "أعشاب أو مكملات غذائية",
            pastHistoryLabel: "هل يوجد تاريخ مرضي أو جراحي سابق مهم؟",
            pastHistoryPlaceholder: "مثال: نزيف هضمي سابق، حصى الكلى، دعامة قلب...",
            step4Title: "4. سياق اليوم",
            step4Sub: "أخبرنا بالأدوية الحالية والمدة المتوقعة لاستخدام هذا الدواء.",
            currentMedsLabel: "الأدوية التي تتناولها حاليًا",
            currentMedsPlaceholder: "مثال: warfarin, metformin, aspirin",
            durationLabel: "المدة المتوقعة",
            step5Title: "5. الدواء المراد فحصه",
            step5Sub: "أدخل الاسم التجاري أو العلمي للدواء.",
            medInputLabel: "اسم الدواء",
            medInputPlaceholder: "مثال: Panadol, Brufen, Lipitor",
            errEnterMed: "يرجى إدخال اسم الدواء أو الضغط على «لا أعرف».",
            errInvalidAge: "يرجى إدخال عمر صحيح بين 0 و 120.",
            errAllergyDetails: "يرجى كتابة نوع الحساسية التي تعاني منها.",
            errProKey: "يرجى إدخال مفتاح X-Pro-Key صحيح.",
            proUnlocked: "تم التحقق من الكود. جارٍ الانتقال إلى صفحة إدخال الأدوية...",
            proNeedTwo: "أضف دواءين على الأقل لمقارنة التداخلات.",
            noPairsFound: "لا توجد تداخلات ثنائية معروفة في القواعد المحلية لهذه المجموعة.",
            verdictRedTitle: "لا تتناول الدواء الآن — تعارض مرتفع الخطورة",
            verdictRedAction: "تجاوز هذه الجرعة وتواصل مع الطبيب أو الطوارئ فورًا.",
            verdictOrangeTitle: "تنبيه — استشر الصيدلي قبل الجرعة",
            verdictOrangeAction: "تحقق من الجرعة والتوقيت وسلامة الأعضاء مع الصيدلي أو الطبيب.",
            verdictWhiteTitle: "لا يوجد تنبيه قاعدي محدد",
            verdictWhiteAction: "لم يتم تفعيل قاعدة تحذير، لكن يُستحسن التأكيد مع الصيدلي."
        }
    };

    const state = {
        lang: localStorage.getItem(STORAGE_KEYS.lang) || "en",
        theme: localStorage.getItem(STORAGE_KEYS.theme) || "light",
        mode: "landing", // landing | wizard | summary | ingredient | emergency | result | intern
        step: 0,
        proUnlocked: false,
        proKey: sessionStorage.getItem(STORAGE_KEYS.proKey) || "",
        proMeds: [],
        resolvedIngredient: null,
        answers: {
            emergencies: [],
            age: "",
            sex: "unspecified",
            pregnant: "no",
            saveProfile: false,
            conditions: [],
            hasAllergies: null, // null | "yes" | "no"
            allergyDetails: "",
            herbs: [],
            hasPastHistory: null, // null | "yes" | "no"
            pastHistoryDetails: "",
            currentMeds: "",
            duration: "short_term",
            medicineName: "",
            dontKnowMedicine: false
        }
    };

    const els = {
        badgeDemo: document.getElementById("badgeDemo"),
        backToPatientBtn: document.getElementById("backToPatientBtn"),
        backToPatientText: document.getElementById("backToPatientText"),
        languageSelect: document.getElementById("languageSelect"),
        themeToggleBtn: document.getElementById("themeToggleBtn"),
        themeToggleText: document.getElementById("themeToggleText"),
        openInternModeBtn: document.getElementById("openInternModeBtn"),
        internBtnText: document.getElementById("internBtnText"),

        landingSection: document.getElementById("landingSection"),
        heroKicker: document.getElementById("heroKicker"),
        heroTitle: document.getElementById("heroTitle"),
        appTagline: document.getElementById("appTagline"),
        disclaimerText: document.getElementById("disclaimerText"),
        startPatientCheckBtn: document.getElementById("startPatientCheckBtn"),
        startPatientCheckText: document.getElementById("startPatientCheckText"),
        heroInternBtn: document.getElementById("heroInternBtn"),
        heroInternText: document.getElementById("heroInternText"),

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
        internLoginForm: document.getElementById("internLoginForm"),
        internCodeLabel: document.getElementById("internCodeLabel"),
        internCode: document.getElementById("internCode"),
        internLoginBtn: document.getElementById("internLoginBtn"),
        internLoginMessage: document.getElementById("internLoginMessage"),
        internWorkspace: document.getElementById("internWorkspace"),
        internActiveKeyBadge: document.getElementById("internActiveKeyBadge"),
        changeProKeyBtn: document.getElementById("changeProKeyBtn"),
        interactionHeading: document.getElementById("interactionHeading"),
        interactionDesc: document.getElementById("interactionDesc"),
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

    const t = (key) => (I18N[state.lang] && I18N[state.lang][key]) || I18N.en[key] || key;
    const loc = (obj) => (obj && (obj[state.lang] || obj.en)) || "";

    function escapeHtml(str = "") {
        return String(str)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;");
    }

    function setLoading(show, customText) {
        if (!els.loadingOverlay) return;
        if (customText && els.loadingText) els.loadingText.textContent = customText;
        els.loadingOverlay.hidden = !show;
    }

    function syncInternSubView() {
        if (!els.internLoginForm || !els.internWorkspace) return;
        const showWorkspace = Boolean(state.proUnlocked);
        els.internLoginForm.hidden = showWorkspace;
        els.internWorkspace.hidden = !showWorkspace;

        els.internLoginForm.classList.remove("view-entering");
        els.internWorkspace.classList.remove("view-entering");
        const activePanel = showWorkspace ? els.internWorkspace : els.internLoginForm;
        void activePanel.offsetWidth;
        activePanel.classList.add("view-entering");

        if (showWorkspace && els.proMedInput) {
            setTimeout(() => els.proMedInput.focus(), 60);
        }
    }

    function applyLanguage(lang) {
        state.lang = ["en", "fr", "ar"].includes(lang) ? lang : "en";
        localStorage.setItem(STORAGE_KEYS.lang, state.lang);

        const isRtl = state.lang === "ar";
        document.documentElement.lang = state.lang;
        document.documentElement.dir = isRtl ? "rtl" : "ltr";
        if (els.languageSelect) els.languageSelect.value = state.lang;

        document.querySelectorAll(".step-label").forEach((el) => {
            const val = el.getAttribute(`data-${state.lang}`);
            if (val) el.textContent = val;
        });

        const textMap = [
            ["badgeDemo", "badgeDemo"],
            ["backToPatientText", "backToPatient"],
            ["internBtnText", "internBtn"],
            ["heroInternText", "internBtn"],
            ["heroKicker", "heroKicker"],
            ["heroTitle", "heroTitle"],
            ["appTagline", "appTagline"],
            ["disclaimerText", "disclaimerText"],
            ["startPatientCheckText", "startPatientCheck"],
            ["previewEyebrow", "previewEyebrow"],
            ["previewRedTitle", "previewRedTitle"],
            ["previewRedDesc", "previewRedDesc"],
            ["previewOrangeTitle", "previewOrangeTitle"],
            ["previewOrangeDesc", "previewOrangeDesc"],
            ["previewWhiteTitle", "previewWhiteTitle"],
            ["previewWhiteDesc", "previewWhiteDesc"],
            ["previewFoodTitle", "previewFoodTitle"],
            ["previewFoodDesc", "previewFoodDesc"],
            ["statMedicines", "statMedicines"],
            ["statPowered", "statPowered"],
            ["statLangs", "statLangs"],
            ["statDeterministic", "statDeterministic"],
            ["prevBtn", "prevBtn"],
            ["dontKnowBtn", "dontKnowBtn"],
            ["summaryTitle", "summaryTitle"],
            ["summarySub", "summarySub"],
            ["editAnswersBtn", "editAnswersBtn"],
            ["confirmMedicineBtn", "confirmMedicineBtn"],
            ["ingredientTitle", "ingredientTitle"],
            ["ingredientSubtitle", "ingredientSubtitle"],
            ["backToSummaryBtn", "backToSummaryBtn"],
            ["runWarningsBtn", "runWarningsBtn"],
            ["emergencyTitle", "emergencyTitle"],
            ["emergencyBody", "emergencyBody"],
            ["emergencyRestartBtn", "emergencyRestartBtn"],
            ["reasonsHeader", "reasonsHeader"],
            ["foodDrinkHeader", "foodDrinkHeader"],
            ["guideHeader", "guideHeader"],
            ["whiteDisclaimer", "whiteDisclaimer"],
            ["printSummaryText", "printSummaryText"],
            ["anotherMedicineBtn", "anotherMedicineBtn"],
            ["restartBtn", "restartBtn"],
            ["internTitle", "internTitle"],
            ["portalTag", "portalTag"],
            ["internCodeLabel", "internCodeLabel"],
            ["internLoginBtn", "internLoginBtn"],
            ["changeProKeyBtn", "changeProKeyBtn"],
            ["internActiveKeyBadge", "internActiveKeyBadge"],
            ["interactionHeading", "interactionHeading"],
            ["interactionDesc", "interactionDesc"],
            ["proMedLabel", "proMedLabel"],
            ["addProMedBtn", "addProMedBtn"],
            ["checkInteractionsBtn", "checkInteractionsBtn"],
            ["clearProMedsBtn", "clearProMedsBtn"],
            ["loadingText", "loadingText"],
            ["footerText", "footerText"]
        ];

        textMap.forEach(([elKey, i18nKey]) => {
            if (els[elKey]) els[elKey].textContent = t(i18nKey);
        });

        if (els.nextBtn) {
            const span = els.nextBtn.querySelector("span");
            if (span) span.textContent = t("nextBtn");
        }
        if (els.internCode) els.internCode.placeholder = t("internCodePlaceholder");
        if (els.proMedInput) els.proMedInput.placeholder = t("proMedPlaceholder");

        applyTheme(state.theme);
        renderCurrentView();
    }

    function applyTheme(theme) {
        state.theme = theme === "dark" ? "dark" : "light";
        localStorage.setItem(STORAGE_KEYS.theme, state.theme);
        document.documentElement.setAttribute("data-theme", state.theme);

        if (els.themeToggleBtn) {
            const isDark = state.theme === "dark";
            els.themeToggleBtn.setAttribute("aria-pressed", String(isDark));
            const label = isDark ? t("lightMode") : t("darkMode");
            els.themeToggleBtn.setAttribute("aria-label", label);
            els.themeToggleBtn.title = label;
            if (els.themeToggleText) els.themeToggleText.textContent = label;
        }
    }

    function loadSavedProfile() {
        try {
            const raw = localStorage.getItem(STORAGE_KEYS.profile);
            if (!raw) return;
            const saved = JSON.parse(raw);
            state.answers.age = saved.age ?? "";
            state.answers.sex = saved.sex ?? "unspecified";
            state.answers.pregnant = saved.pregnant ?? "no";
            state.answers.conditions = Array.isArray(saved.conditions) ? saved.conditions : [];
            state.answers.hasAllergies = saved.hasAllergies ?? null;
            state.answers.allergyDetails = saved.allergyDetails ?? "";
            state.answers.saveProfile = true;
        } catch {
            // Ignore malformed storage
        }
    }

    function persistProfileIfEnabled() {
        if (!state.answers.saveProfile) {
            localStorage.removeItem(STORAGE_KEYS.profile);
            return;
        }
        localStorage.setItem(STORAGE_KEYS.profile, JSON.stringify({
            age: state.answers.age,
            sex: state.answers.sex,
            pregnant: state.answers.pregnant,
            conditions: state.answers.conditions,
            hasAllergies: state.answers.hasAllergies,
            allergyDetails: state.answers.allergyDetails
        }));
    }

    let modeTransitionTimer = null;

    function getActiveViewElement(mode) {
        switch (mode) {
            case "landing": return els.landingSection;
            case "wizard": return els.wizardSection;
            case "summary": return els.summarySection;
            case "ingredient": return els.ingredientConfirmSection;
            case "emergency": return els.emergencySection;
            case "result": return els.resultSection;
            case "intern": return els.internSection;
            default: return els.landingSection;
        }
    }

    function applyModeVisibility(mode, options = {}) {
        const { shouldScrollTop = true } = options;
        const isIntern = mode === "intern";
        document.body.classList.toggle("intern-view", isIntern);
        document.body.setAttribute("data-active-mode", mode);

        if (els.backToPatientBtn) els.backToPatientBtn.hidden = !isIntern;
        if (els.openInternModeBtn) els.openInternModeBtn.hidden = isIntern;

        const sections = [
            ["landing", els.landingSection],
            ["wizard", els.wizardSection],
            ["summary", els.summarySection],
            ["ingredient", els.ingredientConfirmSection],
            ["emergency", els.emergencySection],
            ["result", els.resultSection],
            ["intern", els.internSection]
        ];

        sections.forEach(([key, el]) => {
            if (!el) return;
            el.classList.remove("view-leaving", "view-entering");
            const shouldShow = key === mode;
            el.hidden = !shouldShow;
            el.style.display = shouldShow ? "" : "none";
            if (shouldShow) {
                void el.offsetWidth;
                el.classList.add("view-entering");
            }
        });

        if (els.progressStepper) {
            const showStepper = mode === "wizard";
            els.progressStepper.hidden = !showStepper;
            els.progressStepper.style.display = showStepper ? "" : "none";
            if (showStepper) {
                els.progressStepper.classList.remove("view-entering");
                void els.progressStepper.offsetWidth;
                els.progressStepper.classList.add("view-entering");
            }
        }

        if (isIntern) syncInternSubView();

        renderCurrentView();

        if (shouldScrollTop) {
            window.scrollTo({ top: 0, behavior: "auto" });
        }
    }

    function setMode(mode, immediate = false, shouldScrollTop = true) {
        clearTimeout(modeTransitionTimer);
        const prevMode = state.mode;
        state.mode = mode;

        if (immediate || prevMode === mode) {
            applyModeVisibility(mode, { shouldScrollTop });
            return;
        }

        const prevEl = getActiveViewElement(prevMode);
        if (prevEl && !prevEl.hidden) {
            prevEl.classList.remove("view-entering");
            prevEl.classList.add("view-leaving");
            prevEl.style.display = "none";
        }
        applyModeVisibility(mode, { shouldScrollTop });
    }

    function renderCurrentView() {
        if (state.mode === "wizard") renderWizardStep({ keepScrollPosition: true });
        if (state.mode === "summary") renderSummary();
        if (state.mode === "intern") renderProChips();
    }

    function updateStepper() {
        const nodes = document.querySelectorAll("#progressStepper .step-node");
        nodes.forEach((node, idx) => {
            node.classList.toggle("active", idx === state.step);
            node.classList.toggle("completed", idx < state.step);
            if (idx === state.step) node.setAttribute("aria-current", "step");
            else node.removeAttribute("aria-current");
        });
    }

    function renderWizardStep(options = {}) {
        const { keepScrollPosition = false } = options;
        updateStepper();
        if (els.wizardValidationMsg) {
            els.wizardValidationMsg.hidden = true;
            els.wizardValidationMsg.textContent = "";
        }
        if (els.prevBtn) els.prevBtn.disabled = state.step === 0;
        if (els.dontKnowBtn) els.dontKnowBtn.hidden = state.step !== 4;

        const a = state.answers;
        let html = "";

        if (state.step === 0) {
            html = `
                <h2 class="section-title">${escapeHtml(t("step1Title"))}</h2>
                <p class="section-subtitle">${escapeHtml(t("step1Sub"))}</p>
                <div class="emergency-grid">
                    ${EMERGENCY_FLAGS.map((flag) => {
                        const active = a.emergencies.includes(flag.id);
                        return `
                            <button type="button" class="emergency-card ${active ? "selected" : ""}" data-emergency="${flag.id}" aria-pressed="${active}">
                                <span class="emergency-warn-icon" aria-hidden="true">${flag.icon}</span>
                                <span>${escapeHtml(loc(flag.label))}</span>
                            </button>
                        `;
                    }).join("")}
                </div>
            `;
        } else if (state.step === 1) {
            html = `
                <h2 class="section-title">${escapeHtml(t("step2Title"))}</h2>
                <p class="section-subtitle">${escapeHtml(t("step2Sub"))}</p>
                <div class="form-row-2">
                    <div class="form-group">
                        <label for="ageInput">${escapeHtml(t("ageLabel"))}</label>
                        <input type="number" id="ageInput" min="0" max="120" value="${escapeHtml(a.age)}" placeholder="e.g., 45">
                    </div>
                    <div class="form-group">
                        <label>${escapeHtml(t("sexLabel"))}</label>
                        <div class="segmented-group" role="group">
                            ${[
                                ["female", state.lang === "ar" ? "أنثى" : state.lang === "fr" ? "Femme" : "Female"],
                                ["male", state.lang === "ar" ? "ذكر" : state.lang === "fr" ? "Homme" : "Male"],
                                ["unspecified", state.lang === "ar" ? "أفضل عدم القول" : state.lang === "fr" ? "Non précisé" : "Prefer not to say"]
                            ].map(([val, label]) => `
                                <button type="button" class="seg-btn ${a.sex === val ? "active" : ""}" aria-pressed="${a.sex === val}" data-sex="${val}">${label}</button>
                            `).join("")}
                        </div>
                    </div>
                </div>
                <div class="form-group">
                    <label>${escapeHtml(t("pregnantLabel"))}</label>
                    <div class="segmented-group">
                        ${[
                            ["no", state.lang === "ar" ? "لا" : state.lang === "fr" ? "Non" : "No"],
                            ["pregnant", state.lang === "ar" ? "حامل" : state.lang === "fr" ? "Enceinte" : "Pregnant"],
                            ["breastfeeding", state.lang === "ar" ? "مرضع" : state.lang === "fr" ? "Allaitement" : "Breastfeeding"]
                        ].map(([val, label]) => `
                            <button type="button" class="seg-btn ${a.pregnant === val ? "active" : ""}" aria-pressed="${a.pregnant === val}" data-pregnant="${val}">${label}</button>
                        `).join("")}
                    </div>
                </div>
                <div class="profile-toggle-row">
                    <label for="saveProfileCheckbox">
                        <input type="checkbox" id="saveProfileCheckbox" ${a.saveProfile ? "checked" : ""}>
                        <span>${escapeHtml(t("saveProfileLabel"))}</span>
                    </label>
                </div>
            `;
        } else if (state.step === 2) {
            html = `
                <h2 class="section-title">${escapeHtml(t("step3Title"))}</h2>
                <p class="section-subtitle">${escapeHtml(t("step3Sub"))}</p>
                <div class="form-group">
                    <label>${escapeHtml(t("conditionsLabel"))}</label>
                    <div class="chip-grid">${renderChips(CONDITION_CHIPS, a.conditions, "cond")}</div>
                </div>
                <div class="form-group allergy-group">
                    <label>${escapeHtml(t("allergiesLabel"))}</label>
                    <div class="segmented-group">
                        <button type="button" class="seg-btn ${a.hasAllergies === "yes" ? "active" : ""}" aria-pressed="${a.hasAllergies === "yes"}" data-allergy-choice="yes">
                            ${state.lang === "ar" ? "نعم" : state.lang === "fr" ? "Oui" : "Yes"}
                        </button>
                        <button type="button" class="seg-btn ${a.hasAllergies === "no" ? "active" : ""}" aria-pressed="${a.hasAllergies === "no"}" data-allergy-choice="no">
                            ${state.lang === "ar" ? "لا" : state.lang === "fr" ? "Non" : "No"}
                        </button>
                    </div>
                    <div id="allergyDetailsBox" ${a.hasAllergies === "yes" ? "" : "hidden"}>
                        <textarea id="allergyDetailsInput" placeholder="${escapeHtml(t("allergyDetailsPlaceholder"))}">${escapeHtml(a.allergyDetails)}</textarea>
                    </div>
                </div>
                <div class="form-group">
                    <label>${escapeHtml(t("herbsLabel"))}</label>
                    <div class="chip-grid">${renderChips(HERB_CHIPS, a.herbs, "herb")}</div>
                </div>
                <div class="form-group past-history-group">
                    <label>${escapeHtml(t("pastHistoryLabel"))}</label>
                    <div class="segmented-group">
                        <button type="button" class="seg-btn ${a.hasPastHistory === "yes" ? "active" : ""}" aria-pressed="${a.hasPastHistory === "yes"}" data-history="yes">
                            ${state.lang === "ar" ? "نعم" : state.lang === "fr" ? "Oui" : "Yes"}
                        </button>
                        <button type="button" class="seg-btn ${a.hasPastHistory === "no" ? "active" : ""}" aria-pressed="${a.hasPastHistory === "no"}" data-history="no">
                            ${state.lang === "ar" ? "لا" : state.lang === "fr" ? "Non" : "No"}
                        </button>
                    </div>
                    <div id="pastHistoryDetailsBox" ${a.hasPastHistory === "yes" ? "" : "hidden"}>
                        <textarea id="pastHistoryInput" placeholder="${escapeHtml(t("pastHistoryPlaceholder"))}">${escapeHtml(a.pastHistoryDetails)}</textarea>
                    </div>
                </div>
            `;
        } else if (state.step === 3) {
            html = `
                <h2 class="section-title">${escapeHtml(t("step4Title"))}</h2>
                <p class="section-subtitle">${escapeHtml(t("step4Sub"))}</p>
                <div class="form-group">
                    <label for="currentMedsInput">${escapeHtml(t("currentMedsLabel"))}</label>
                    <input type="text" id="currentMedsInput" value="${escapeHtml(a.currentMeds)}" placeholder="${escapeHtml(t("currentMedsPlaceholder"))}">
                </div>
                <div class="form-group">
                    <label>${escapeHtml(t("durationLabel"))}</label>
                    <div class="segmented-group">
                        ${[
                            ["single_dose", state.lang === "ar" ? "جرعة واحدة" : state.lang === "fr" ? "Dose unique" : "Single dose"],
                            ["short_term", state.lang === "ar" ? "أيام قليلة" : state.lang === "fr" ? "Quelques jours" : "Few days"],
                            ["long_term", state.lang === "ar" ? "مزمن / طويل الأمد" : state.lang === "fr" ? "Long terme" : "Long-term"]
                        ].map(([val, label]) => `
                            <button type="button" class="seg-btn ${a.duration === val ? "active" : ""}" aria-pressed="${a.duration === val}" data-duration="${val}">${label}</button>
                        `).join("")}
                    </div>
                </div>
            `;
        } else {
            html = `
                <h2 class="section-title">${escapeHtml(t("step5Title"))}</h2>
                <p class="section-subtitle">${escapeHtml(t("step5Sub"))}</p>
                <div class="form-group autocomplete-host">
                    <label for="medInput">${escapeHtml(t("medInputLabel"))}</label>
                    <input type="text" id="medInput" autocomplete="off" value="${escapeHtml(a.medicineName)}" placeholder="${escapeHtml(t("medInputPlaceholder"))}">
                    <div id="patientAutocompleteList" class="autocomplete-dropdown" hidden></div>
                </div>
            `;
        }

        els.stepContainer.innerHTML = html;
        bindStepEvents();

        if (!keepScrollPosition && state.step > 0 && els.progressStepper) {
            const rect = els.progressStepper.getBoundingClientRect();
            if (rect.top < -80) {
                els.progressStepper.scrollIntoView({ block: "nearest", behavior: "smooth" });
            }
        }
    }

    function renderChips(items, selectedList, attrName) {
        return items.map((item) => {
            const active = selectedList.includes(item.id);
            return `<button type="button" class="chip-btn ${active ? "selected" : ""}" aria-pressed="${active}" data-${attrName}="${item.id}">${escapeHtml(loc(item.label))}</button>`;
        }).join("");
    }

    function toggleInArray(arr, value) {
        const idx = arr.indexOf(value);
        if (idx >= 0) arr.splice(idx, 1);
        else arr.push(value);
    }

    function bindStepEvents() {
        const a = state.answers;

        els.stepContainer.querySelectorAll("[data-emergency]").forEach((btn) => {
            btn.addEventListener("click", () => {
                toggleInArray(a.emergencies, btn.dataset.emergency);
                renderWizardStep({ keepScrollPosition: true });
            });
        });

        const ageInput = document.getElementById("ageInput");
        if (ageInput) ageInput.addEventListener("input", (e) => { a.age = e.target.value; });

        els.stepContainer.querySelectorAll("[data-sex]").forEach((btn) => {
            btn.addEventListener("click", () => { a.sex = btn.dataset.sex; renderWizardStep({ keepScrollPosition: true }); });
        });

        els.stepContainer.querySelectorAll("[data-pregnant]").forEach((btn) => {
            btn.addEventListener("click", () => { a.pregnant = btn.dataset.pregnant; renderWizardStep({ keepScrollPosition: true }); });
        });

        const saveCb = document.getElementById("saveProfileCheckbox");
        if (saveCb) {
            saveCb.addEventListener("change", (e) => {
                a.saveProfile = e.target.checked;
                persistProfileIfEnabled();
            });
        }

        els.stepContainer.querySelectorAll("[data-cond]").forEach((btn) => {
            btn.addEventListener("click", () => { toggleInArray(a.conditions, btn.dataset.cond); renderWizardStep({ keepScrollPosition: true }); });
        });

        els.stepContainer.querySelectorAll("[data-allergy-choice]").forEach((btn) => {
            btn.addEventListener("click", () => {
                a.hasAllergies = btn.dataset.allergyChoice;
                if (a.hasAllergies !== "yes") a.allergyDetails = "";
                renderWizardStep({ keepScrollPosition: true });
                if (a.hasAllergies === "yes") {
                    setTimeout(() => document.getElementById("allergyDetailsInput")?.focus(), 40);
                }
            });
        });

        const allergyDetailsInput = document.getElementById("allergyDetailsInput");
        if (allergyDetailsInput) {
            allergyDetailsInput.addEventListener("input", (e) => { a.allergyDetails = e.target.value; });
        }

        els.stepContainer.querySelectorAll("[data-herb]").forEach((btn) => {
            btn.addEventListener("click", () => { toggleInArray(a.herbs, btn.dataset.herb); renderWizardStep({ keepScrollPosition: true }); });
        });

        els.stepContainer.querySelectorAll("[data-history]").forEach((btn) => {
            btn.addEventListener("click", () => {
                a.hasPastHistory = btn.dataset.history;
                if (a.hasPastHistory !== "yes") a.pastHistoryDetails = "";
                renderWizardStep({ keepScrollPosition: true });
                if (a.hasPastHistory === "yes") {
                    setTimeout(() => document.getElementById("pastHistoryInput")?.focus(), 40);
                }
            });
        });

        const histInput = document.getElementById("pastHistoryInput");
        if (histInput) histInput.addEventListener("input", (e) => { a.pastHistoryDetails = e.target.value; });

        const currentMeds = document.getElementById("currentMedsInput");
        if (currentMeds) currentMeds.addEventListener("input", (e) => { a.currentMeds = e.target.value; });

        els.stepContainer.querySelectorAll("[data-duration]").forEach((btn) => {
            btn.addEventListener("click", () => { a.duration = btn.dataset.duration; renderWizardStep({ keepScrollPosition: true }); });
        });

        const medInput = document.getElementById("medInput");
        const dd = document.getElementById("patientAutocompleteList");
        if (medInput && dd) {
            medInput.addEventListener("input", (e) => {
                a.medicineName = e.target.value;
                a.dontKnowMedicine = false;
                renderAutocomplete(e.target.value, dd, (item) => {
                    a.medicineName = item.generic;
                    medInput.value = item.generic;
                    dd.hidden = true;
                });
            });
        }
    }

    function renderAutocomplete(query, dropdownEl, onPick) {
        const q = String(query || "").trim().toLowerCase();
        if (!q) {
            dropdownEl.hidden = true;
            dropdownEl.innerHTML = "";
            return;
        }
        const matches = MEDICINES_CATALOG.filter((m) =>
            m.brand.toLowerCase().includes(q) || m.generic.toLowerCase().includes(q)
        ).slice(0, 6);

        if (!matches.length) {
            dropdownEl.hidden = true;
            return;
        }
        dropdownEl.innerHTML = matches.map((m, i) => `
            <div class="autocomplete-item" data-idx="${i}">
                <span>${escapeHtml(m.brand)}</span>
                <span class="autocomplete-generic">${escapeHtml(m.generic)}</span>
            </div>
        `).join("");
        dropdownEl.hidden = false;

        dropdownEl.querySelectorAll(".autocomplete-item").forEach((row) => {
            row.addEventListener("click", () => onPick(matches[Number(row.dataset.idx)]));
        });
    }

    function showWizardError(msg) {
        if (!els.wizardValidationMsg) return;
        els.wizardValidationMsg.textContent = msg;
        els.wizardValidationMsg.hidden = false;
    }

    function handleNextStep() {
        const a = state.answers;

        if (state.step === 0 && a.emergencies.length > 0) {
            showEmergencyScreen(a.emergencies);
            return;
        }

        if (state.step === 1 && a.age !== "") {
            const ageNum = Number(a.age);
            if (Number.isNaN(ageNum) || ageNum < 0 || ageNum > 120) {
                showWizardError(t("errInvalidAge"));
                return;
            }
        }

        if (state.step === 2 && a.hasAllergies === "yes" && !String(a.allergyDetails || "").trim()) {
            showWizardError(t("errAllergyDetails"));
            document.getElementById("allergyDetailsInput")?.focus();
            return;
        }

        if (state.step === 4) {
            const hasMed = String(a.medicineName || "").trim().length > 0;
            if (!hasMed && !a.dontKnowMedicine) {
                showWizardError(t("errEnterMed"));
                return;
            }
            persistProfileIfEnabled();
            setMode("summary");
            return;
        }

        state.step += 1;
        renderWizardStep({ keepScrollPosition: true });
    }

    function showEmergencyScreen(selectedIds) {
        if (els.emergencySelectedList) {
            els.emergencySelectedList.innerHTML = selectedIds.map((id) => {
                const flag = EMERGENCY_FLAGS.find((f) => f.id === id);
                return `<span class="emergency-tag">${escapeHtml(flag ? loc(flag.label) : id)}</span>`;
            }).join("");
        }
        setMode("emergency");
    }

    function renderSummary() {
        const a = state.answers;
        const allergyText = a.hasAllergies === "yes"
            ? (state.lang === "ar" ? `نعم: ${a.allergyDetails || "—"}` : state.lang === "fr" ? `Oui : ${a.allergyDetails || "—"}` : `Yes: ${a.allergyDetails || "—"}`)
            : (a.hasAllergies === "no" ? (state.lang === "ar" ? "لا" : state.lang === "fr" ? "Non" : "No") : "—");

        const rows = [
            [t("ageLabel"), a.age || "—"],
            [t("sexLabel"), a.sex],
            [t("pregnantLabel"), a.pregnant],
            [t("conditionsLabel"), a.conditions.length ? a.conditions.join(", ") : "—"],
            [t("allergiesLabel"), allergyText],
            [t("herbsLabel"), a.herbs.length ? a.herbs.join(", ") : "—"],
            [t("pastHistoryLabel"), a.hasPastHistory === "yes" ? (a.pastHistoryDetails || "Yes") : (a.hasPastHistory || "—")],
            [t("currentMedsLabel"), a.currentMeds || "—"],
            [t("medInputLabel"), a.dontKnowMedicine ? t("dontKnowBtn") : a.medicineName]
        ];
        els.summaryList.innerHTML = rows.map(([k, v]) => `
            <div class="summary-row">
                <span class="summary-key">${escapeHtml(k)}</span>
                <span class="summary-val">${escapeHtml(String(v))}</span>
            </div>
        `).join("");
    }

    async function apiFetch(path, options = {}) {
        if (!API_CONFIG.baseUrl) return null;
        const res = await fetch(`${API_CONFIG.baseUrl}${path}`, {
            ...options,
            headers: {
                "Content-Type": "application/json",
                ...(options.headers || {})
            }
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
    }

    async function resolveMedicineIngredient() {
        setLoading(true);
        if (els.summaryErrorMsg) els.summaryErrorMsg.hidden = true;

        try {
            const payload = {
                medicine_name: state.answers.dontKnowMedicine ? "" : state.answers.medicineName.trim(),
                dont_know: state.answers.dontKnowMedicine,
                language: state.lang
            };

            let data = await apiFetch(API_CONFIG.endpoints.resolveIngredient, {
                method: "POST",
                body: JSON.stringify(payload)
            });

            if (!data) {
                if (state.answers.dontKnowMedicine) {
                    data = {
                        input: t("dontKnowBtn"),
                        generic: "Unknown / Unspecified",
                        drug_class: "Needs pharmacist lookup",
                        food_warnings: []
                    };
                } else {
                    const q = payload.medicine_name.toLowerCase();
                    const found = MEDICINES_CATALOG.find((m) =>
                        m.generic.toLowerCase() === q || m.brand.toLowerCase().includes(q)
                    );
                    data = found
                        ? { input: payload.medicine_name, generic: found.generic, drug_class: found.class, food_warnings: found.foodWarnings }
                        : { input: payload.medicine_name, generic: q, drug_class: "General / Unverified", food_warnings: ["alcohol"] };
                }
            }

            state.resolvedIngredient = data;
            els.ingredientDetails.innerHTML = `
                <div><strong>${escapeHtml(t("medInputLabel"))}:</strong> ${escapeHtml(data.input)}</div>
                <div><strong>Active Ingredient (INN):</strong> ${escapeHtml(data.generic)}</div>
                <div><strong>Class:</strong> ${escapeHtml(data.drug_class || "—")}</div>
            `;
            setMode("ingredient");
        } catch (err) {
            if (els.summaryErrorMsg) {
                els.summaryErrorMsg.textContent = String(err.message || err);
                els.summaryErrorMsg.hidden = false;
            }
        } finally {
            setLoading(false);
        }
    }

    function evaluateLocalRules() {
        const a = state.answers;
        const ing = state.resolvedIngredient || {};
        const generic = String(ing.generic || "").toLowerCase();
        const currentMeds = String(a.currentMeds || "").toLowerCase();
        const allergyText = String(a.allergyDetails || "").toLowerCase();

        const reasons = [];
        const foods = [];
        let level = "WHITE";

        const promote = (next) => {
            if (next === "RED") level = "RED";
            else if (next === "ORANGE" && level !== "RED") level = "ORANGE";
        };

        if (a.dontKnowMedicine) {
            promote("ORANGE");
            reasons.push(t("verdictOrangeAction"));
        }

        if (a.hasAllergies === "yes" && allergyText) {
            const mentionsNsaid = allergyText.includes("nsaid") || allergyText.includes("aspirin") || allergyText.includes("ibuprofen") || allergyText.includes("أسبرين") || allergyText.includes("إيبوبروفين");
            if (mentionsNsaid && (generic.includes("ibuprofen") || generic.includes("aspirin"))) {
                promote("RED");
                reasons.push(`Matches reported allergy: ${a.allergyDetails}.`);
            } else {
                promote("ORANGE");
                reasons.push(`Reported allergy noted (${a.allergyDetails}) — confirm cross-reactivity with pharmacist.`);
            }
        }

        if (generic.includes("warfarin") && (currentMeds.includes("ibuprofen") || currentMeds.includes("aspirin"))) {
            promote("RED");
            reasons.push("High bleeding interaction between warfarin and NSAID/aspirin.");
        }

        if (a.conditions.includes("kidney") && generic.includes("ibuprofen")) {
            promote("ORANGE");
            reasons.push("NSAIDs require caution in kidney disease.");
        }

        if (a.pregnant !== "no" && (generic.includes("ibuprofen") || generic.includes("warfarin"))) {
            promote("RED");
            reasons.push("Avoid during pregnancy or breastfeeding unless instructed by a specialist.");
        }

        const foodMap = {
            alcohol: "Alcohol",
            grapefruit: "Grapefruit / grapefruit juice",
            caffeine: "Excessive caffeine",
            dairy: "Milk / calcium-rich dairy products",
            leafy_greens: "Sudden changes in leafy green vegetables (Vitamin K)",
            licorice: "Black licorice"
        };

        (ing.food_warnings || []).forEach((f) => {
            if (foodMap[f]) foods.push(foodMap[f]);
        });

        if (!reasons.length) {
            reasons.push(t("whiteDisclaimer"));
        }

        return {
            level,
            duration: a.duration,
            reasons,
            food_drink: foods,
            guide: {
                what_it_means: level === "RED" ? t("verdictRedTitle") : level === "ORANGE" ? t("verdictOrangeTitle") : t("verdictWhiteTitle"),
                next_step: level === "RED" ? t("verdictRedAction") : level === "ORANGE" ? t("verdictOrangeAction") : t("verdictWhiteAction")
            }
        };
    }

    async function runWarningsCheck() {
        setLoading(true);
        if (els.checkErrorMsg) els.checkErrorMsg.hidden = true;

        try {
            let result = await apiFetch(API_CONFIG.endpoints.checkWarnings, {
                method: "POST",
                body: JSON.stringify({
                    answers: state.answers,
                    ingredient: state.resolvedIngredient,
                    language: state.lang
                })
            });

            if (!result) result = evaluateLocalRules();
            renderResultDashboard(result);
            setMode("result");
        } catch (err) {
            if (els.checkErrorMsg) {
                els.checkErrorMsg.textContent = String(err.message || err);
                els.checkErrorMsg.hidden = false;
            }
        } finally {
            setLoading(false);
        }
    }

    function renderResultDashboard(res) {
        const level = ["RED", "ORANGE", "WHITE"].includes(String(res.level || "").toUpperCase())
            ? String(res.level).toUpperCase()
            : "WHITE";

        els.resultCard.className = `result-card level-${level.toLowerCase()}`;
        els.resultBadge.textContent = level;

        if (els.resultDurationBadge) {
            if (res.duration) {
                els.resultDurationBadge.textContent = res.duration.replace("_", " ");
                els.resultDurationBadge.hidden = false;
            } else {
                els.resultDurationBadge.hidden = true;
            }
        }

        const titleKey = level === "RED" ? "verdictRedTitle" : level === "ORANGE" ? "verdictOrangeTitle" : "verdictWhiteTitle";
        const actionKey = level === "RED" ? "verdictRedAction" : level === "ORANGE" ? "verdictOrangeAction" : "verdictWhiteAction";

        els.resultTitle.textContent = res.title || t(titleKey);
        els.resultAction.textContent = res.action || t(actionKey);

        els.resultReasons.innerHTML = (res.reasons || []).map((r) => `<li>${escapeHtml(r)}</li>`).join("");

        const foods = res.food_drink || [];
        els.foodDrinkCard.hidden = foods.length === 0;
        els.resultFoodDrink.innerHTML = foods.map((f) => `<li>${escapeHtml(f)}</li>`).join("");

        const g = res.guide || {};
        els.resultExplanation.innerHTML = `
            <div class="guide-section"><strong>Summary</strong>${escapeHtml(g.what_it_means || "")}</div>
            <div class="guide-section"><strong>Next Step</strong>${escapeHtml(g.next_step || "")}</div>
        `;

        els.whiteDisclaimer.hidden = level !== "WHITE";
    }

    // =====================================================================
    // Clinician / Intern Portal (X-Pro-Key -> Dedicated Medicines Screen)
    // =====================================================================
    async function handleProUnlock(e) {
        e.preventDefault();
        const key = String(els.internCode.value || "").trim();
        if (!key) {
            els.internLoginMessage.textContent = t("errProKey");
            els.internLoginMessage.className = "status-msg";
            return;
        }

        setLoading(true);
        try {
            if (API_CONFIG.baseUrl) {
                await apiFetch(API_CONFIG.endpoints.proVerifyKey, {
                    method: "POST",
                    headers: { "X-Pro-Key": key }
                });
            }
            state.proKey = key;
            state.proUnlocked = true;
            sessionStorage.setItem(STORAGE_KEYS.proKey, key);
            els.internLoginMessage.textContent = t("proUnlocked");
            els.internLoginMessage.className = "status-msg success-msg";
            syncInternSubView();
            window.scrollTo({ top: 0, behavior: "auto" });
        } catch {
            state.proUnlocked = false;
            els.internLoginMessage.textContent = t("errProKey");
            els.internLoginMessage.className = "status-msg";
            syncInternSubView();
        } finally {
            setLoading(false);
        }
    }

    function parseProMedInput(raw) {
        return String(raw || "")
            .split(/[,+\n]|\band\b|\bet\b|\bو\b/gi)
            .map((s) => s.trim().toLowerCase())
            .filter(Boolean);
    }

    function addProMedicinesFromInput() {
        const items = parseProMedInput(els.proMedInput.value);
        items.forEach((item) => {
            if (!state.proMeds.includes(item)) state.proMeds.push(item);
        });
        els.proMedInput.value = "";
        els.proAutocompleteList.hidden = true;
        renderProChips();
    }

    function renderProChips() {
        if (!els.proSelectedChips) return;
        els.proSelectedChips.innerHTML = state.proMeds.map((med, idx) => `
            <span class="selected-chip">
                ${escapeHtml(med)}
                <button type="button" data-remove-idx="${idx}" aria-label="Remove ${escapeHtml(med)}">&times;</button>
            </span>
        `).join("");

        els.proSelectedChips.querySelectorAll("[data-remove-idx]").forEach((btn) => {
            btn.addEventListener("click", () => {
                state.proMeds.splice(Number(btn.dataset.removeIdx), 1);
                renderProChips();
            });
        });
    }

    async function compareProInteractions() {
        if (state.proMeds.length < 2) {
            els.proRestrictionBanner.textContent = t("proNeedTwo");
            els.proRestrictionBanner.hidden = false;
            return;
        }
        els.proRestrictionBanner.hidden = true;
        setLoading(true);

        try {
            let data = await apiFetch(API_CONFIG.endpoints.proCompare, {
                method: "POST",
                headers: { "X-Pro-Key": state.proKey },
                body: JSON.stringify({ medicines: state.proMeds, language: state.lang })
            });

            if (!data) {
                const pairs = [];
                for (let i = 0; i < state.proMeds.length; i++) {
                    for (let j = i + 1; j < state.proMeds.length; j++) {
                        const a = state.proMeds[i];
                        const b = state.proMeds[j];
                        const rule = LOCAL_DDI_PAIRS.find((r) =>
                            (r.pair[0] === a && r.pair[1] === b) || (r.pair[0] === b && r.pair[1] === a)
                        );
                        if (rule) {
                            pairs.push({
                                pair: `${a} + ${b}`,
                                severity: rule.severity,
                                summary: loc(rule.summary),
                                counseling: loc(rule.counseling)
                            });
                        }
                    }
                }
                data = {
                    summary: `${state.proMeds.length} medicines analyzed (${pairs.length} rule match(es)).`,
                    pairs,
                    counseling: pairs.map((p) => p.counseling),
                    sources: ["DDInter Reference", "Deterministic Ruleset"]
                };
            }

            els.proSummarySection.textContent = data.summary || "";
            els.proSummarySection.hidden = !data.summary;

            if (!data.pairs || !data.pairs.length) {
                els.interactionResults.innerHTML = `<div class="pair-card pair-slate">${escapeHtml(t("noPairsFound"))}</div>`;
            } else {
                els.interactionResults.innerHTML = data.pairs.map((p) => {
                    const sev = String(p.severity || "SLATE").toUpperCase();
                    const cls = sev === "RED" ? "pair-red" : sev === "ORANGE" ? "pair-orange" : "pair-slate";
                    return `
                        <div class="pair-card ${cls}">
                            <strong>${escapeHtml(p.pair)} — ${escapeHtml(sev)}</strong>
                            <p>${escapeHtml(p.summary)}</p>
                        </div>
                    `;
                }).join("");
            }

            const counseling = data.counseling || [];
            els.proCounselingSection.hidden = !counseling.length;
            els.proCounselingSection.innerHTML = `<strong>Counseling</strong>` + counseling.map((c) => `<div class="pro-counseling-group">${escapeHtml(c)}</div>`).join("");

            const sources = data.sources || [];
            els.proSourcesSection.hidden = !sources.length;
            els.proSourcesSection.innerHTML = `<strong>Sources:</strong> ${sources.map((s) => `<a href="javascript:void(0)">${escapeHtml(s)}</a>`).join("")}`;
        } finally {
            setLoading(false);
        }
    }

    function resetPatientFlow(keepProfile = true) {
        const savedProfile = state.answers.saveProfile;
        state.step = 0;
        state.resolvedIngredient = null;
        state.answers = {
            emergencies: [],
            age: keepProfile && savedProfile ? state.answers.age : "",
            sex: keepProfile && savedProfile ? state.answers.sex : "unspecified",
            pregnant: keepProfile && savedProfile ? state.answers.pregnant : "no",
            saveProfile: savedProfile,
            conditions: keepProfile && savedProfile ? [...state.answers.conditions] : [],
            hasAllergies: keepProfile && savedProfile ? state.answers.hasAllergies : null,
            allergyDetails: keepProfile && savedProfile ? state.answers.allergyDetails : "",
            herbs: [],
            hasPastHistory: null,
            pastHistoryDetails: "",
            currentMeds: "",
            duration: "short_term",
            medicineName: "",
            dontKnowMedicine: false
        };
    }

    function bindGlobalEvents() {
        els.languageSelect?.addEventListener("change", (e) => applyLanguage(e.target.value));
        els.themeToggleBtn?.addEventListener("click", () => applyTheme(state.theme === "dark" ? "light" : "dark"));

        els.startPatientCheckBtn?.addEventListener("click", () => {
            state.step = 0;
            setMode("wizard");
        });

        const openIntern = () => setMode("intern");
        els.openInternModeBtn?.addEventListener("click", openIntern);
        els.heroInternBtn?.addEventListener("click", openIntern);

        els.backToPatientBtn?.addEventListener("click", () => {
            setMode(state.resolvedIngredient ? "result" : "landing");
        });

        els.changeProKeyBtn?.addEventListener("click", () => {
            state.proUnlocked = false;
            els.internLoginMessage.textContent = "";
            syncInternSubView();
            els.internCode?.focus();
        });

        els.prevBtn?.addEventListener("click", () => {
            if (state.step > 0) {
                state.step -= 1;
                renderWizardStep({ keepScrollPosition: true });
            }
        });

        els.dontKnowBtn?.addEventListener("click", () => {
            state.answers.dontKnowMedicine = true;
            state.answers.medicineName = "";
            persistProfileIfEnabled();
            setMode("summary");
        });

        els.nextBtn?.addEventListener("click", handleNextStep);

        els.editAnswersBtn?.addEventListener("click", () => {
            state.step = 4;
            setMode("wizard");
        });

        els.confirmMedicineBtn?.addEventListener("click", resolveMedicineIngredient);
        els.backToSummaryBtn?.addEventListener("click", () => setMode("summary"));
        els.runWarningsBtn?.addEventListener("click", runWarningsCheck);

        els.emergencyRestartBtn?.addEventListener("click", () => {
            resetPatientFlow(false);
            setMode("landing");
        });

        els.printSummaryBtn?.addEventListener("click", () => window.print());

        els.anotherMedicineBtn?.addEventListener("click", () => {
            state.answers.medicineName = "";
            state.answers.dontKnowMedicine = false;
            state.resolvedIngredient = null;
            state.step = 4;
            setMode("wizard");
        });

        els.restartBtn?.addEventListener("click", () => {
            resetPatientFlow(false);
            setMode("landing");
        });

        els.internLoginForm?.addEventListener("submit", handleProUnlock);
        els.addProMedBtn?.addEventListener("click", addProMedicinesFromInput);
        els.proMedInput?.addEventListener("keydown", (e) => {
            if (e.key === "Enter") {
                e.preventDefault();
                addProMedicinesFromInput();
            }
        });
        els.proMedInput?.addEventListener("input", (e) => {
            renderAutocomplete(e.target.value, els.proAutocompleteList, (item) => {
                if (!state.proMeds.includes(item.generic)) state.proMeds.push(item.generic);
                els.proMedInput.value = "";
                els.proAutocompleteList.hidden = true;
                renderProChips();
            });
        });

        els.checkInteractionsBtn?.addEventListener("click", compareProInteractions);
        els.clearProMedsBtn?.addEventListener("click", () => {
            state.proMeds = [];
            renderProChips();
            els.interactionResults.innerHTML = "";
            els.proSummarySection.hidden = true;
            els.proCounselingSection.hidden = true;
            els.proSourcesSection.hidden = true;
            els.proRestrictionBanner.hidden = true;
        });

        document.addEventListener("click", (e) => {
            if (!e.target.closest(".autocomplete-host")) {
                document.querySelectorAll(".autocomplete-dropdown").forEach((d) => { d.hidden = true; });
            }
        });
    }

    // Init
    loadSavedProfile();
    bindGlobalEvents();
    applyTheme(state.theme);
    applyLanguage(state.lang);
    setMode("landing", true);
})();