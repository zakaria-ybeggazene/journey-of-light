/* رحلة النور 2 — languages: interface strings, scene labels, and merging the translated station texts into window.SEERAH.
   Loaded after data.js and i18n/en.js, i18n/fr.js, before the game module. The choice is kept in localStorage (nur2.lang);
   changing it reloads the page so that every sign in the 3D world is redrawn in the new language. */
(function () {
  const KEY = 'nur2.lang';
  let lang = 'ar';
  try { lang = JSON.parse(localStorage.getItem(KEY)) || 'ar'; } catch (e) { lang = 'ar'; }
  const q = new URLSearchParams(location.search).get('lang'); if (q) lang = q;
  if (!['ar', 'en', 'fr'].includes(lang)) lang = 'ar';

  const UI = {
    ar: {
      title: 'رحلة النور', sub: 'السيرة النبوية في خمس وثلاثين محطة: حكاية، وعِبَر، واختبار', choose: 'اختر طريقة الحكاية:',
      mKid: 'للصغار — حكاية قصيرة', mAdult: 'للكبار — تفاصيل وعِبَر موثّقة', go: 'ابدأ الرحلة', loading: 'يجري تحميل العالم…',
      note1: 'احترامًا لما جرى عليه العمل في المحتوى الإسلامي، لا يُصوَّر النبي ﷺ ولا زوجاته ولا أبناؤه ولا الخلفاء الأربعة ولا الملائكة. يُرمز إلى النبي ﷺ بنور ذهبي، وإلى آل بيته والخلفاء وكبار الصحابة بأنوار أصغر، وإلى الملائكة بأعمدة الضوء، ويظهر سائر الناس في هيئات مبسّطة.',
      note2: 'التحكم: الأسهم أو W A S D (أو Z Q S D في لوحة AZERTY) للمشي، والسحب لتدوير الكاميرا، والنقر على الأرض للذهاب إليها، أو زر «التالي» للسير تلقائيًّا. Shift للإسراع. وحين تكون المحطة مفتوحة: اسحب المشهد لتدور حوله، واستعمل عجلة الفأرة أو قرص الإصبعين للتقريب.',
      resetView: 'إعادة المنظر', orbitTip: 'اسحب المشهد لتدور حوله، واستعمل العجلة للتقريب',
      stars: 'نجوم', motes: 'أنوار', hint: 'اقترب من القوس المضيء لتدخل المحطة', enterSt: 'ادخل المحطة', enter: 'ادخل: ',
      prev: '→ السابق', next: 'التالي ←', idx: 'الفهرس', snd: 'الصوت: ', on: 'يعمل', off: 'مطفأ', kid: 'للصغار', adult: 'للكبار',
      qual: 'الجودة: ', high: 'عالية', low: 'خفيفة', src: 'المصادر', close: 'إغلاق', closeX: 'إغلاق ×',
      tStory: 'الحكاية', tFacts: 'حقائق', tLessons: 'العِبَر', tQuiz: 'اختبار',
      station: 'المحطة', of: 'من', nLessons: 'عِبَر', nQs: 'أسئلة', toQuiz: 'إلى الاختبار',
      moreAdult: n => `في وضع «للكبار» ${n} عِبَر أخرى.`, answerAll: 'أجب عن الأسئلة كلّها لتُنير المحطة.',
      lit: 'أنرتَ هذه المحطة ★', nextSt: 'المحطة التالية', tryAgain: 'حاول مرة أخرى — تذكّر ما جاء في الحكاية والعِبَر.',
      answered: (a, b) => `أجبتَ ${a} من ${b}`, litToast: '★ أنرتَ محطة: ', allDone: 'أتممتَ الرحلة كلها! جرّب تحدّي الترتيب',
      idxTitle: 'محطات الرحلة', challenges: 'تحدّيات ومراجع', orderBtn: 'تحدّي ترتيب الأحداث', srcBtn: 'المصادر والشكر',
      orderTitle: 'تحدّي الترتيب', orderHelp: 'رتّب هذه الأحداث من الأقدم إلى الأحدث.', check: 'تحقّق', newSet: 'أحداث أخرى',
      up: 'أعلى', down: 'أسفل', orderOk: 'أحسنت! الترتيب صحيح.', orderNo: 'بعض الأحداث في غير موضعها — جرّب تحريكها.',
      resume: (a, b) => `تابِع رحلتك: أنرتَ ${a} من ${b} محطة`, ready: 'العالم جاهز',
      srcTitle: 'المصادر', srcIntro: 'اعتمدت الحكايات والحقائق والعِبَر على كتب السيرة وفقهها الآتية، وتُذكر الصفحة مع كل عبرة:',
      models: 'النماذج والخامات', credits: 'صخور ونباتات وأدوات وخامات وسماوات: Poly Haven (CC0). الجمل والفيل والحمام والنخل: Poly by Google (CC-BY). الحصان: Quaternius (CC0). المكتبة: three.js.',
      lightNote: 'في المشهد: النور الذهبي رمزٌ للنبي ﷺ، والأنوار الصغيرة الشاحبة رمزٌ لأزواجه وآل بيته والخلفاء الراشدين وكبار الصحابة المبشَّرين بالجنة، وأعمدة الضوء رمزٌ للملائكة؛ فهؤلاء لا يُصوَّرون. أمّا سائر الناس فيظهرون في هيئات مبسّطة.',
      langLbl: 'اللغة', canvas: 'عالم رحلة النور ثلاثي الأبعاد', modesLbl: 'طريقة الحكاية', translated: ''
    },
    en: {
      title: 'Journey of Light', sub: 'The life of the Prophet ﷺ in thirty-five stations: story, lessons and quiz', choose: 'Choose how the story is told:',
      mKid: 'For children — short story', mAdult: 'For adults — details and referenced lessons', go: 'Start the journey', loading: 'Loading the world…',
      note1: 'Following the practice of Islamic content, the Prophet ﷺ, his wives, his children, the four caliphs and the angels are never depicted. The Prophet ﷺ is shown as a golden light; his household, the caliphs and the senior Companions as smaller lights; the angels as columns of light. Everyone else appears as simple figures.',
      note2: 'Controls: arrow keys or W A S D (Z Q S D on an AZERTY keyboard) to walk, drag to turn the camera, click the ground to go there, or press “Next” to walk on automatically. Shift to run. With a station open, drag the scene to look around it and use the mouse wheel or a two-finger pinch to zoom.',
      resetView: 'Reset view', orbitTip: 'Drag the scene to look around it; use the wheel to zoom',
      stars: 'Stars', motes: 'Lights', hint: 'Walk up to the glowing arch to enter the station', enterSt: 'Enter the station', enter: 'Enter: ',
      prev: '← Previous', next: 'Next →', idx: 'Stations', snd: 'Sound: ', on: 'on', off: 'off', kid: 'Children', adult: 'Adults',
      qual: 'Quality: ', high: 'high', low: 'light', src: 'Sources', close: 'Close', closeX: 'Close ×',
      tStory: 'Story', tFacts: 'Facts', tLessons: 'Lessons', tQuiz: 'Quiz',
      station: 'Station', of: 'of', nLessons: 'lessons', nQs: 'questions', toQuiz: 'Go to the quiz',
      moreAdult: n => `${n} more lessons in “Adults” mode.`, answerAll: 'Answer every question to light up the station.',
      lit: 'You lit up this station ★', nextSt: 'Next station', tryAgain: 'Try again — remember the story and the lessons.',
      answered: (a, b) => `${a} of ${b} answered`, litToast: '★ Station lit: ', allDone: 'You completed the whole journey! Try the order challenge',
      idxTitle: 'Stations of the journey', challenges: 'Challenges and references', orderBtn: 'Put the events in order', srcBtn: 'Sources and credits',
      orderTitle: 'Order challenge', orderHelp: 'Arrange these events from the earliest to the latest.', check: 'Check', newSet: 'Other events',
      up: 'Up', down: 'Down', orderOk: 'Well done! The order is right.', orderNo: 'Some events are out of place — try moving them.',
      resume: (a, b) => `Continue your journey: ${a} of ${b} stations lit`, ready: 'The world is ready',
      srcTitle: 'Sources', srcIntro: 'The stories, facts and lessons are drawn from the following books on the Sira and its lessons (in Arabic); the page is given with each lesson:',
      models: 'Models and textures', credits: 'Rocks, plants, objects, textures and skies: Poly Haven (CC0). Camel, elephant, doves and palms: Poly by Google (CC-BY). Horse: Quaternius (CC0). Library: three.js.',
      lightNote: 'In the scene: the golden light stands for the Prophet ﷺ; the small pale lights for his wives, his household, the Rightly Guided Caliphs and the Companions promised Paradise; the columns of light for the angels. None of them is depicted. Everyone else appears as simple figures.',
      langLbl: 'Language', canvas: 'The 3D world of the Journey of Light', modesLbl: 'Way of telling', translated: 'Translated from the Arabic. Qur’anic verses are given in translation of their meaning.'
    },
    fr: {
      title: 'Le Voyage de la Lumière', sub: 'La vie du Prophète ﷺ en trente-cinq étapes : récit, leçons et quiz', choose: 'Choisissez la manière de raconter :',
      mKid: 'Pour les enfants — récit court', mAdult: 'Pour les adultes — détails et leçons référencées', go: 'Commencer le voyage', loading: 'Chargement du monde…',
      note1: 'Selon l’usage des contenus islamiques, le Prophète ﷺ, ses épouses, ses enfants, les quatre califes et les anges ne sont jamais représentés. Le Prophète ﷺ est figuré par une lumière dorée ; sa famille, les califes et les grands Compagnons par des lumières plus petites ; les anges par des colonnes de lumière. Les autres personnes apparaissent sous forme de personnages simples.',
      note2: 'Commandes : flèches ou Z Q S D (W A S D sur un clavier QWERTY) pour marcher, glisser pour tourner la caméra, cliquer sur le sol pour s’y rendre, ou le bouton « Suivant » pour avancer automatiquement. Maj pour courir. Quand une étape est ouverte, faites glisser la scène pour en faire le tour et utilisez la molette ou le pincement à deux doigts pour zoomer.',
      resetView: 'Réinitialiser la vue', orbitTip: 'Faites glisser la scène pour en faire le tour ; molette pour zoomer',
      stars: 'Étoiles', motes: 'Lumières', hint: 'Approchez-vous de l’arche lumineuse pour entrer dans l’étape', enterSt: 'Entrer dans l’étape', enter: 'Entrer : ',
      prev: '← Précédent', next: 'Suivant →', idx: 'Étapes', snd: 'Son : ', on: 'activé', off: 'coupé', kid: 'Enfants', adult: 'Adultes',
      qual: 'Qualité : ', high: 'haute', low: 'légère', src: 'Sources', close: 'Fermer', closeX: 'Fermer ×',
      tStory: 'Récit', tFacts: 'Faits', tLessons: 'Leçons', tQuiz: 'Quiz',
      station: 'Étape', of: 'sur', nLessons: 'leçons', nQs: 'questions', toQuiz: 'Aller au quiz',
      moreAdult: n => `${n} autres leçons en mode « Adultes ».`, answerAll: 'Répondez à toutes les questions pour illuminer l’étape.',
      lit: 'Vous avez illuminé cette étape ★', nextSt: 'Étape suivante', tryAgain: 'Essayez encore — souvenez-vous du récit et des leçons.',
      answered: (a, b) => `${a} sur ${b} répondues`, litToast: '★ Étape illuminée : ', allDone: 'Vous avez terminé tout le voyage ! Essayez le défi de l’ordre',
      idxTitle: 'Les étapes du voyage', challenges: 'Défis et références', orderBtn: 'Remettre les événements dans l’ordre', srcBtn: 'Sources et remerciements',
      orderTitle: 'Défi de l’ordre', orderHelp: 'Classez ces événements du plus ancien au plus récent.', check: 'Vérifier', newSet: 'Autres événements',
      up: 'Monter', down: 'Descendre', orderOk: 'Bravo ! L’ordre est correct.', orderNo: 'Certains événements ne sont pas à leur place — essayez de les déplacer.',
      resume: (a, b) => `Reprenez votre voyage : ${a} étapes illuminées sur ${b}`, ready: 'Le monde est prêt',
      srcTitle: 'Sources', srcIntro: 'Les récits, les faits et les leçons s’appuient sur les ouvrages suivants consacrés à la Sîra et à ses enseignements (en arabe) ; la page est indiquée avec chaque leçon :',
      models: 'Modèles et textures', credits: 'Rochers, plantes, objets, textures et ciels : Poly Haven (CC0). Chameau, éléphant, colombes et palmiers : Poly by Google (CC-BY). Cheval : Quaternius (CC0). Bibliothèque : three.js.',
      lightNote: 'Dans la scène : la lumière dorée représente le Prophète ﷺ ; les petites lumières pâles, ses épouses, sa famille, les califes bien guidés et les Compagnons promis au Paradis ; les colonnes de lumière, les anges. Aucun d’eux n’est représenté. Les autres personnes apparaissent sous forme de personnages simples.',
      langLbl: 'Langue', canvas: 'Le monde en 3D du Voyage de la Lumière', modesLbl: 'Manière de raconter', translated: 'Traduit de l’arabe. Les versets coraniques sont donnés en traduction de leur sens.'
    }
  };

  /* signs in the 3D scenes */
  const LBL = {
    'مكة: البيت العتيق تحيط به الأصنام': ['Mecca: the Ancient House surrounded by idols', 'La Mecque : la Maison antique entourée d’idoles'],
    'عام الفيل: بَرَك الفيل ولم يتقدّم': ['Year of the Elephant: the elephant knelt and would not advance', 'L’année de l’Éléphant : l’éléphant s’agenouilla et refusa d’avancer'],
    'في بادية بني سعد': ['In the desert of Banu Sa‘d', 'Dans le désert des Banû Sa‘d'],
    'تجارة إلى الشام بمال خديجة': ['Trading to Syria with Khadija’s goods', 'Commerce vers le Shâm avec les biens de Khadîja'],
    'وضع الحجر الأسود: حكمٌ أرضى الجميع': ['Placing the Black Stone: a judgement that satisfied all', 'La Pierre noire : un arbitrage qui satisfit tous'],
    'اقْرَأْ بِاسْمِ رَبِّكَ': ['“Read in the name of your Lord”', '« Lis, au nom de ton Seigneur »'],
    'دار الأرقم: الدعوة سرًّا': ['House of al-Arqam: the call in secret', 'La maison d’al-Arqam : l’appel en secret'],
    'على الصفا: «إني نذيرٌ لكم»': ['On as-Safa: “I am a warner to you”', 'Sur as-Safâ : « Je suis pour vous un avertisseur »'],
    'أحدٌ أحد': ['“One! One!”', '« Un ! Un ! »'],
    'الهجرة إلى الحبشة': ['Emigration to Abyssinia', 'L’émigration en Abyssinie'],
    'صفّان إلى الكعبة: حمزة في أحدهما وعمر في الآخر': ['Two rows to the Kaaba: Hamza leading one, Umar the other', 'Deux rangs vers la Kaaba : Hamza en tête de l’un, ‘Umar de l’autre'],
    'ثلاث سنين في شِعب أبي طالب': ['Three years in the valley of Abu Talib', 'Trois ans dans la vallée d’Abû Tâlib'],
    'صحيفة المقاطعة': ['The boycott document', 'Le document du boycott'],
    'عام الحزن: وفاة خديجة وأبي طالب': ['Year of Sorrow: Khadija and Abu Talib pass away', 'L’année de la tristesse : décès de Khadîja et d’Abû Tâlib'],
    'الطائف: قطفُ عنبٍ من عدّاس': ['Ta’if: a bunch of grapes from ‘Addas', 'Taëf : une grappe de raisin offerte par ‘Addâs'],
    'في الأسواق والمواسم: «من يؤويني؟»': ['At the fairs and seasons: “Who will shelter me?”', 'Aux foires et saisons : « Qui m’accordera refuge ? »'],
    'المسجد الحرام': ['The Sacred Mosque', 'La Mosquée sacrée'],
    'المسجد الأقصى': ['Al-Aqsa Mosque', 'La Mosquée al-Aqsâ'],
    '1 الإسراء: من المسجد الحرام إلى المسجد الأقصى': ['1 Al-Isra’: from the Sacred Mosque to al-Aqsa', '1 L’Isrâ’ : de la Mosquée sacrée à al-Aqsâ'],
    '2 المعراج: من الأقصى إلى السماوات العُلا': ['2 Al-Mi‘raj: from al-Aqsa up through the heavens', '2 Le Mi‘râj : d’al-Aqsâ jusqu’aux cieux'],
    'بيعة العقبة: ثلاثة وسبعون رجلًا وامرأتان': ['Pledge of al-‘Aqaba: seventy-three men and two women', 'Le serment d’al-‘Aqaba : soixante-treize hommes et deux femmes'],
    'لا تحزن إنّ الله معنا': ['“Do not grieve; Allah is with us”', '« Ne t’afflige pas, Allah est avec nous »'],
    'بناء المسجد النبوي': ['Building the Prophet’s Mosque', 'La construction de la Mosquée du Prophète'],
    'بدر: ثلاثمئة أمام ألف': ['Badr: three hundred against a thousand', 'Badr : trois cents face à mille'],
    'جبل أحد': ['Mount Uhud', 'Le mont Uhud'],
    'جبل الرماة: «لا تبرحوا مكانكم»': ['Archers’ Hill: “Do not leave your places”', 'La colline des archers : « Ne quittez pas vos places »'],
    'المسلمون': ['The Muslims', 'Les musulmans'],
    'جيش قريش': ['The army of Quraysh', 'L’armée de Quraysh'],
    'خيّالة قريش تلتفّ من خلف الجبل': ['Quraysh’s horsemen ride round behind the hill', 'Les cavaliers de Quraysh contournent la colline'],
    'بئر معونة: سبعون من القرّاء': ['Bi’r Ma‘una: seventy reciters of the Qur’an', 'Bi’r Ma‘ûna : soixante-dix récitateurs du Coran'],
    'المدينة المنورة': ['Medina', 'Médine'],
    'الخندق': ['The trench', 'La tranchée'],
    'المسلمون يحفرون ويحرسون': ['The Muslims dig and stand guard', 'Les musulmans creusent et montent la garde'],
    'الأحزاب: عشرة آلاف يقفون عند الخندق': ['The Confederates: ten thousand halted at the trench', 'Les Coalisés : dix mille arrêtés par la tranchée'],
    '1 رحل الجيش ليلًا وحُمل هودجها فارغًا': ['1 The army left by night, carrying her howdah empty', '1 L’armée partit de nuit, emportant son palanquin vide'],
    '2 تأخرت تبحث عن عقدها': ['2 She stayed behind looking for her necklace', '2 Elle était restée chercher son collier'],
    '3 وجدها صفوان فأعادها إلى الجيش': ['3 Safwan found her and brought her back to the army', '3 Safwân la trouva et la ramena à l’armée'],
    'حديث الإفك: البراءة من السماء، والتثبت من الأخبار': ['The slander: innocence declared from heaven — verify what you hear', 'La calomnie : l’innocence proclamée du ciel — vérifiez ce que vous entendez'],
    'بيعة الرضوان تحت الشجرة': ['The Pledge of Ridwan under the tree', 'Le serment de Ridwân sous l’arbre'],
    'رسائل إلى الملوك': ['Letters to the kings', 'Les lettres aux rois'],
    'النجاشي': ['The Negus', 'Le Négus'], 'المقوقس': ['Al-Muqawqis', 'Al-Muqawqis'], 'كسرى': ['Chosroes', 'Chosroès'], 'قيصر': ['Caesar', 'César'],
    'المنذر': ['Al-Mundhir', 'Al-Mundhir'], 'هوذة': ['Hawdha', 'Hawdha'], 'الحارث': ['Al-Harith', 'Al-Hârith'], 'جيفر وعبد': ['Jayfar and ‘Abd', 'Jayfar et ‘Abd'],
    'خيبر: الراية لعليّ': ['Khaybar: the banner given to ‘Ali', 'Khaybar : l’étendard confié à ‘Alî'],
    'مؤتة: ثلاثة آلاف أمام جيش الروم': ['Mu’ta: three thousand against the Byzantine army', 'Mu’ta : trois mille face à l’armée byzantine'],
    'جاء الحقّ وزهق الباطل': ['“Truth has come and falsehood has vanished”', '« La vérité est venue et le faux a disparu »'],
    'أنا النبيّ لا كذب': ['“I am the Prophet, no lie”', '« Je suis le Prophète, ce n’est pas un mensonge »'],
    'تبوك: جيش العُسرة': ['Tabuk: the army of hardship', 'Tabûk : l’armée de la difficulté'],
    'عام الوفود': ['The Year of Delegations', 'L’année des délégations'],
    'ألا هل بلّغت؟ اللهمّ فاشهد': ['“Have I not conveyed? O Allah, be witness”', '« N’ai-je pas transmis ? Ô Allah, sois témoin »'],
    'اللهمّ الرفيق الأعلى': ['“O Allah, the Highest Companion”', '« Ô Allah, le Compagnon suprême »'],
    'الصدق': ['Truthfulness', 'Véracité'], 'الأمانة': ['Trustworthiness', 'Loyauté'], 'الرحمة': ['Mercy', 'Miséricorde'], 'الحِلم': ['Forbearance', 'Indulgence'],
    'الكرم': ['Generosity', 'Générosité'], 'التواضع': ['Humility', 'Humilité'], 'الحياء': ['Modesty', 'Pudeur'], 'الشجاعة': ['Courage', 'Courage'],
    'العدل': ['Justice', 'Justice'], 'الصبر': ['Patience', 'Patience']
  };

  /* lesson citations: book names, «ص» → p. */
  const BOOK = {
    'البوطي، فقه السيرة النبوية': ['Al-Bouti, Fiqh al-Sira al-Nabawiyya', 'Al-Boûtî, Fiqh as-Sîra an-Nabawiyya'],
    'صحيح الأثر وجميل العبر': ['Sahih al-Athar wa Jamil al-‘Ibar', 'Sahîh al-Athar wa Jamîl al-‘Ibar'],
    'الغزالي، فقه السيرة': ['Al-Ghazali, Fiqh al-Sira', 'Al-Ghazâlî, Fiqh as-Sîra'],
    'السباعي، السيرة النبوية: دروس وعبر': ['Al-Siba‘i, Al-Sira al-Nabawiyya: Durus wa ‘Ibar', 'As-Sibâ‘î, As-Sîra an-Nabawiyya : Durûs wa ‘Ibar'],
    'ابن القيم، زاد المعاد': ['Ibn al-Qayyim, Zad al-Ma‘ad', 'Ibn al-Qayyim, Zâd al-Ma‘âd']
  };
  const SOURCES = {
    en: [['Fiqh al-Sira al-Nabawiyya, with a summary of the history of the Rightly Guided Caliphate', 'Muhammad Sa‘id Ramadan al-Bouti'], ['Fiqh al-Sira', 'Muhammad al-Ghazali'],
      ['Al-Sira al-Nabawiyya: Durus wa ‘Ibar (The Prophet’s Biography: Lessons and Reflections)', 'Mustafa al-Siba‘i'],
      ['Sahih al-Athar wa Jamil al-‘Ibar min Sirat Khayr al-Bashar', 'Muhammad ibn Samil al-Sulami et al. (Umm al-Qura University)'],
      ['Zad al-Ma‘ad fi Hady Khayr al-‘Ibad', 'Ibn Qayyim al-Jawziyya'], ['Al-Rahiq al-Makhtum (The Sealed Nectar)', 'Safiur-Rahman al-Mubarakpuri']],
    fr: [['Fiqh as-Sîra an-Nabawiyya, avec un abrégé de l’histoire du califat bien guidé', 'Muhammad Sa‘îd Ramadân al-Boûtî'], ['Fiqh as-Sîra', 'Muhammad al-Ghazâlî'],
      ['As-Sîra an-Nabawiyya : Durûs wa ‘Ibar (La biographie du Prophète : leçons et méditations)', 'Mustafâ as-Sibâ‘î'],
      ['Sahîh al-Athar wa Jamîl al-‘Ibar min Sîrat Khayr al-Bashar', 'Muhammad ibn Sâmil as-Sulamî et al. (Université Umm al-Qurâ)'],
      ['Zâd al-Ma‘âd fî Hady Khayr al-‘Ibâd', 'Ibn Qayyim al-Jawziyya'], ['Ar-Rahîq al-Makhtûm (Le Nectar cacheté)', 'Safiyyu-r-Rahmân al-Mubârakfûrî']]
  };
  const li = lang === 'en' ? 0 : 1;
  function cite(s) {
    if (lang === 'ar') return s;
    for (const [a, t] of Object.entries(BOOK)) if (s.startsWith(a)) {
      let rest = s.slice(a.length).replace(/^،\s*/, '');
      rest = rest.replace(/ج\s*(\d+)/, (m, n) => (lang === 'en' ? 'vol. ' : 't. ') + n).replace(/ص\s*([\d–-]+)/, (m, n) => 'p. ' + n).replace(/،\s*/g, ', ');
      rest = rest.replace(/p\. (\d+)((?:[,–-] ?\d+)+)/, 'pp. $1$2');
      return t[li] + (rest ? ', ' + rest : '');
    }
    return s;
  }

  /* merge the translated station texts */
  const L = (window.SEERAH_L10N || {})[lang];
  if (lang !== 'ar' && L && window.SEERAH) {
    const S = window.SEERAH;
    S.eras.forEach(e => { if (L.eras[e.id]) e.name = L.eras[e.id]; });
    S.stations.forEach(s => {
      const t = L.st[s.id]; if (!t) return;
      s.title = t.ti; s.when = t.wh; s.kid = t.k; s.adult = t.a; s.facts = t.f.slice();
      s.quote = { t: t.q[0], s: t.q[1] };
      s.lessons = s.lessons.map((l, k) => ({ t: t.l[k] || l.t, s: cite(l.s) }));
      s.quiz = s.quiz.map((z, k) => t.z[k] ? [t.z[k][0], t.z[k][1].slice(), z[2]] : z);
    });
    S.sources = SOURCES[lang].map(([t, a]) => ({ t, a }));
  }

  const ui = UI[lang];
  window.I18N = {
    lang, ui, rtl: lang === 'ar',
    t: k => ui[k] !== undefined ? ui[k] : UI.ar[k],
    lbl: s => { if (lang === 'ar') return s; const v = LBL[s]; return v ? v[li] : s; },
    set(l) { try { localStorage.setItem(KEY, JSON.stringify(l)); } catch (e) { } const u = new URL(location.href); u.searchParams.delete('lang'); location.href = u.toString(); }
  };

  /* static page text */
  const H = document.documentElement; H.lang = lang; H.dir = lang === 'ar' ? 'rtl' : 'ltr';
  document.title = ui.title + ' 2';
  const set = (sel, k, attr) => { const e = document.querySelector(sel); if (!e) return; if (attr) e.setAttribute(attr, ui[k]); else e.textContent = ui[k]; };
  set('#start h1', 'title'); set('#start .sub', 'sub'); set('#chooseTxt', 'choose'); set('#mKid', 'mKid'); set('#mAdult', 'mAdult'); set('#go', 'go'); set('#load', 'loading');
  set('#note1', 'note1'); set('#note2', 'note2'); set('#hint', 'hint'); set('#enter', 'enterSt'); set('#prev', 'prev'); set('#next', 'next'); set('#idx', 'idx');
  set('#srcBtn', 'src'); set('#close', 'close', 'aria-label'); set('#idxClose', 'closeX'); set('#index h2', 'idxTitle'); set('#order h2', 'orderTitle'); set('#orderHelp', 'orderHelp');
  set('#oCheck', 'check'); set('#oNew', 'newSet'); set('#oClose', 'close'); set('#sources h2', 'srcTitle'); set('#srcIntro', 'srcIntro'); set('#modelsH', 'models'); set('#creditsP', 'credits');
  set('#srcClose', 'close'); set('#resetView', 'resetView', 'aria-label'); set('#resetView', 'resetView', 'title'); set('#c', 'canvas', 'aria-label'); set('#start .modes', 'modesLbl', 'aria-label');
  set('#lblStars', 'stars'); set('#lblMotes', 'motes'); set('#transNote', 'translated');
  document.querySelectorAll('#tabs button').forEach(b => { b.textContent = ui[{ story: 'tStory', facts: 'tFacts', lessons: 'tLessons', quiz: 'tQuiz' }[b.dataset.t]]; });
  /* language switchers */
  document.querySelectorAll('.langs').forEach(box => {
    box.innerHTML = [['ar', 'العربية'], ['en', 'English'], ['fr', 'Français']].map(([k, n]) => `<button data-lang="${k}" aria-pressed="${k === lang}" lang="${k}">${n}</button>`).join('');
    box.setAttribute('aria-label', ui.langLbl);
    box.querySelectorAll('button').forEach(b => b.onclick = () => { if (b.dataset.lang !== lang) window.I18N.set(b.dataset.lang); });
  });
})();
