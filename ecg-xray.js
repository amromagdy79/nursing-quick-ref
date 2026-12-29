/* ============================================================
   Ideal Nurse — قراءة رسم القلب (ECG) وقراءة الأشعة (X-ray)
   ملف مستقل: بيضيف شاشتين جوه التطبيق من غير ما يلمس بياناته.
   مرجع تعليمي للتمريض — مش تشخيص. كل شاشة عليها سطر مصدرها.
   ============================================================ */
(function () {
  'use strict';

  function arNum(n){var s=String(n).replace(/[\u061C\u200E\u200F\u202A-\u202E\u2066-\u2069]/g,'').replace(/[0-9]/g,function(d){return '٠١٢٣٤٥٦٧٨٩'[+d];});return s.replace('.','٫');}
  function arForm(n, f) { var m = n % 100; if (m === 1) return f[0]; if (m === 2) return f[1]; if (m >= 3 && m <= 10) return f[2]; return f[3]; }
  function arWords(n) { var w = ['صفر','واحد','اثنان','ثلاثة','أربعة','خمسة','ستة','سبعة','ثمانية','تسعة','عشرة']; return (n >= 1 && n <= 10) ? w[n] : null; }
  function arPhrase(n, f) { var w = arWords(n); return w ? (w + ' ' + arForm(n, f)) : (arNum(n) + ' ' + arForm(n, f)); }
  function arWordsF(n) { var w = ['صفر','واحدة','اثنتان','ثلاث','أربع','خمس','ست','سبع','ثمان','تسع','عشر']; return (n >= 1 && n <= 10) ? w[n] : null; }
  function arPhraseF(n, f) { var w = arWordsF(n); return w ? (w + ' ' + arForm(n, f)) : (arNum(n) + ' ' + arForm(n, f)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  /* الأرقام اللاتينية معزولة LTR — الأرقام العربية العشرية بتتقلب في RTL */
  var ARD = '٠١٢٣٤٥٦٧٨٩';
  function toLatin(s) {
    return String(s == null ? '' : s)
      .replace(/[٠-٩]/g, function (d) { return String(ARD.indexOf(d)); })
      .replace(/\u066B/g, '.').replace(/\u066C/g, ',');
  }
  function rich(s) {
    var t = esc(toLatin(s));
    t = t.replace(/([0-9][0-9.,\/:%-]*)/g, '<bdi dir="ltr">$1</bdi>');
    return t;
  }
  var BACK = function (to, label) {
    return '<div class="top"><div class="mono">IN</div><div class="back" onclick="go(\'' + to + '\')"><svg viewBox="0 0 24 24"><path d="M10 6l6 6-6 6"/></svg> ' + label + '</div></div>';
  };

  /* ---------- ١) بيانات ECG ---------- */
  var ECG_G = [
    { k: 'basic',  t: 'الأساسيات',   full: 'الورق والمعدل والموجات' },
    { k: 'rhythm', t: 'الإيقاعات',   full: 'الأنظمة اللي بتشوفها في الوردية' },
    { k: 'isch',   t: 'نقص التروية', full: 'ST و T و Q' },
    { k: 'cause',  t: 'أسباب قابلة للعلاج', full: 'أملاح وأدوية وأكسجين' },
    { k: 'steps',  t: 'الخطوات',     full: 'إزاي تقرا وإمتى تبلغ' }
  ];

  var ECG = [
    { g: 'basic', t: 'سرعة الورق والمربعات', en: 'Paper speed and boxes',
      keys: [['٢٥ مم/ث', 'سرعة الورق القياسية'], ['٠٫٠٤ ث', 'المربع الصغير'], ['٠٫٢ ث', 'المربع الكبير']],
      rows: [['المربع الصغير', '١ مم = ٠٫٠٤ ثانية (٤٠ مللي ثانية)'], ['المربع الكبير', '٥ مم = ٠٫٢ ثانية'], ['٥ مربعات كبيرة', '= ثانية كاملة'], ['لو الورق ٥٠ مم/ث', 'كل الأرقام بتتغير — راجع إعداد الجهاز'], ['القاعدة', 'اتأكد من السرعة المكتوبة على الشريط قبل أي حساب']],
      note: 'أي حساب معدل أو مسافة بيتحسب على سرعة الورق، فابدأ بيها.' },

    { g: 'basic', t: 'حساب المعدل', en: 'Rate',
      keys: [['٣٠٠ ÷ مربعات', 'للمعدل المنتظم'], ['× ١٠', 'عدد QRS في ٣٠ مربع'], ['٦٠-١٠٠', 'المعدل المعتاد للبالغ']],
      rows: [['نبض منتظم', '٣٠٠ ÷ عدد المربعات الكبيرة بين R و R'], ['نبض غير منتظم', 'عدد QRS في ٣٠ مربع كبير × ١٠'], ['طريقة تانية', 'عدد QRS في ١٠ ثوان × ٦'], ['أقل من ٦٠', 'بطء — بص على الضغط والوعي'], ['أكثر من ١٠٠', 'تسرع — حدد نوعه من الموجة P وعرض QRS']],
      note: 'المعدل لوحده مش تشخيص: نفس المعدل ممكن يكون طبيعي لواحد وخطر على واحد تاني.' },

    { g: 'basic', t: 'مسافة PR', en: 'PR interval',
      keys: [['٠٫١٢-٠٫٢٠ ث', 'المدى المعتاد'], ['٣-٥ مربعات صغيرة', 'نفس المدى'], ['أطول من ٠٫٢٠', 'تأخر توصيل']],
      rows: [['من فين لفين', 'من بداية الموجة P لبداية QRS'], ['طويل', 'بلوك من الدرجة الأولى'], ['قصير جداً', 'ممكن يكون مسار توصيل زائد'], ['بيتغير؟', 'لو بيطول مع كل ضربة لحد ما تسقط ضربة = بلوك متقدم — بلّغ'], ['سجّل الرقم', 'اكتب المسافة بالثانية في الملاحظات']],
      note: 'PR بيتقاس في رصاصة II عادة، وبيتسجل كرقم مش كلمة «طبيعي».' },

    { g: 'basic', t: 'عرض QRS', en: 'QRS width',
      keys: [['أقل من ٠٫١٢', 'ضيق'], ['٠٫١٢ أو أكتر', 'عريض'], ['٣ مربعات صغيرة', 'الحد الفاصل']],
      rows: [['ضيق', 'النظم مصدره فوق البطين وبيوصل طبيعي'], ['عريض', 'مصدره البطين أو التوصيل غير طبيعي'], ['قيسه', 'من أول انحراف لآخر انحراف في المجموعة'], ['QRS عريض + معدل سريع', 'اشك في تسرع بطيني لحد ما يتأكد'], ['تغيّر جديد في العرض', 'قارن برسم قديم وبلّغ']],
      note: 'العرض هو اللي بيفرق بين التسرع فوق البطيني والبطيني في أغلب الحالات.' },

    { g: 'basic', t: 'الموجة P', en: 'P wave',
      keys: [['موجودة', 'في II و V1'], ['موجبة في II', 'النظم جاي من العقدة الجيبية'], ['قبل كل QRS', 'كل مجموعة وراها P']],
      rows: [['بص عليها', 'موجودة ولا مفيش؟ موجبة ولا سالبة؟'], ['قبل كل QRS', 'لازم كل QRS وراها P بنفس الشكل'], ['P متغيرة الشكل', 'مصادر نظم مختلفة — سجّل وبلّغ'], ['مفيش P مع نبض غير منتظم', 'اشك في رجفان أذيني'], ['P مسننة', 'ممكن رفة أذينية']],
      note: 'الموجة P هي أول حاجة تفصل بيها النظم الجيبي عن باقي الأنظمة.' },

    { g: 'basic', t: 'المحور والرصاصات', en: 'Axis and leads',
      keys: [['II ⁠· III ⁠· aVF', 'السفلي'], ['V1-V4', 'الأمامي'], ['I ⁠· aVL ⁠· V5-V6', 'الجانبي']],
      rows: [['محور طبيعي', 'I و aVF موجبين'], ['انحراف يمين', 'I سالب و aVF موجب'], ['انحراف يسار', 'I موجب و aVF سالب'], ['aVR', 'موجبة غالباً معناها رصاصة في مكان غلط'], ['التغيرات', 'بتتقرأ في رصاصات متجاورة، مش رصاصة واحدة'], ['كل رصاصة', 'بتبص على حتة من القلب من زاوية']],
      note: 'لو الرصاصات مش متظبطة، القراءة كلها غلط — راجع مكانها قبل أي تفسير.' },

    { g: 'rhythm', t: 'الرجفان الأذيني (AF)', en: 'Atrial fibrillation',
      keys: [['مفيش P', 'خط قاعدي متموج'], ['غير منتظم', 'R-R متغير'], ['خطر الجلطة', 'بيحتاج تقييم للسيولة']],
      rows: [['الشكل', 'مفيش موجة P واضحة، خط قاعدي متموج، ومعدل البطين غير منتظم'], ['النبض', 'غير منتظم وممكن يكون ناقص عن المعدل المسموع'], ['الخطر', 'تكوّن جلطات في الأذين — جلطة مخ أو رئوية'], ['العلامة اللي تقلق', 'معدل سريع جداً أو هبوط ضغط أو ألم صدر'], ['التسجيل', 'المعدل + هل منتظم + أي أعراض'], ['إمتى تبلغ', 'معدل سريع مع أعراض، أو هبوط ضغط، أو ألم صدر']],
      note: 'AF ممكن يكون مزمن عند المريض ومش طارئ — المهم هو المعدل والأعراض.' },

    { g: 'rhythm', t: 'تسرع فوق البطيني (SVT)', en: 'Supraventricular tachycardia',
      keys: [['سريع', 'منتظم في الغالب'], ['QRS ضيق', 'مصدره فوق البطين'], ['بيبدأ فجأة', 'ويقف فجأة']],
      rows: [['الشكل', 'معدل سريع منتظم، QRS ضيق، الموجة P غالباً مخفية'], ['الأعراض', 'خفقان، دوخة، ضيق نفس، ألم صدر'], ['الفرق عن VT', 'العرض الضيق هو الفاصل الأساسي'], ['التسجيل', 'المعدل + الضغط + الوعي'], ['إمتى تبلغ', 'هبوط ضغط أو إغماء أو ألم صدر — فوراً']],
      note: 'البداية المفاجئة والوقفة المفاجئة من أوضح علامات SVT.' },

    { g: 'rhythm', t: 'تسرع بطيني (VT)', en: 'Ventricular tachycardia',
      keys: [['QRS عريض', 'أكتر من ٠٫١٢'], ['سريع', 'منتظم غالباً'], ['خطر', 'ممكن يتحول لرجفان']],
      rows: [['الشكل', 'مجموعات عريضة سريعة منتظمة، P غالباً مش متشافة'], ['بالمريض', 'ممكن يكون واعي أو غايب عن الوعي'], ['مفيش نبض', 'دي حالة توقف قلب — ابدأ الإنعاش فوراً'], ['فيها نبض', 'بلّغ فوراً وجهّز الفريق'], ['التسجيل', 'المعدل + هل فيه نبض + الضغط + الوعي']],
      note: 'VT مع مريض مش مستقر = طارئة. الوقت هنا بيفرق.' },

    { g: 'rhythm', t: 'رجفان بطيني (VF)', en: 'Ventricular fibrillation',
      keys: [['خط متموج', 'مفيش مجموعات منظمة'], ['مفيش نتاج قلبي', 'مفيش نبض'], ['التصرف', 'إنعاش فوري']],
      rows: [['الشكل', 'موجات غير منظمة سريعة بدون QRS واضح'], ['المريض', 'غايب عن الوعي، مفيش تنفس طبيعي، مفيش نبض'], ['التصرف', 'ابدأ الإنعاش ونادي الفريق — الصدمة في وقتها'], ['التسجيل', 'وقت البداية ووقت كل تدخل'], ['بعد الرجوع', 'رسم جديد وتقييم عصبي']],
      note: 'VF من الحالات اللي بتتغير فيها النتيجة بالثواني.' },

    { g: 'rhythm', t: 'خط مسطح (Asystole)', en: 'Asystole',
      keys: [['خط مسطح', 'مفيش نشاط كهربائي'], ['اتأكد', 'الرصاصات والجهاز مش مفصولين'], ['التصرف', 'إنعاش فوري']],
      rows: [['الشكل', 'خط شبه مستقيم بدون موجات'], ['قبل ما تحكم', 'اتأكد من الرصاصات والكابل والحساسية'], ['المريض', 'مفيش نبض ولا تنفس طبيعي'], ['التصرف', 'إنعاش حسب البروتوكول وبلّغ فوراً'], ['التسجيل', 'وقت الاكتشاف ووقت بداية الإنعاش']],
      note: 'أشهر سبب لخط مسطح كاذب هو رصاصة مفصولة — بس متضيعش وقت طويل في التأكد.' },

    { g: 'rhythm', t: 'اضطراب التوصيل (البلوك)', en: 'Heart block',
      keys: [['PR طويل', 'بلوك درجة أولى'], ['ضربات ساقطة', 'بلوك متقدم'], ['مفيش علاقة', 'بلوك كامل']],
      rows: [['الدرجة الأولى', 'PR طويل ثابت وكل P وراها QRS'], ['الدرجة التانية', 'PR بيطول لحد ما ضربة QRS بتسقط'], ['الدرجة التالتة', 'P و QRS مفيش بينهم علاقة، والمعدل بطيء'], ['الأعراض', 'دوخة، إجهاد، إغماء، هبوط ضغط'], ['إمتى تبلغ', 'بطء شديد أو إغماء أو هبوط ضغط — فوراً']],
      note: 'البلوك الكامل مع أعراض بيحتاج تجهيز للمنظم — بلّغ بدري.' },

    { g: 'rhythm', t: 'ضربات بطينية مبكرة (PVC)', en: 'Premature ventricular complexes',
      keys: [['عريضة', 'ومبكرة عن موعدها'], ['معزولة', 'غالباً مش خطيرة'], ['متكررة', 'محتاجة تقييم']],
      rows: [['الشكل', 'مجموعة عريضة مبكرة بدون P قبلها، وبعدها سكتة'], ['معزولة أو قليلة', 'بتتسجل وتتتابع'], ['كثيرة أو في نمط', 'ثنائيات أو ثلاثيات — بلّغ'], ['مع أعراض', 'ألم صدر أو دوخة أو هبوط ضغط'], ['قارن', 'بص على رسم قديم لو متاح']],
      note: 'عددها في الدقيقة ونمطها أهم من وجودها لوحدها.' },

    { g: 'isch', t: 'ارتفاع ST', en: 'ST elevation',
      keys: [['مش تشخيص', 'قرار الطبيب'], ['رصاصتان متجاورتان', 'أدق من رصاصة واحدة'], ['الوقت مهم', 'كل دقيقة بتفرق']],
      rows: [['الشكل', 'ارتفاع الجزء ST فوق الخط القاعدي'], ['مكانه', 'II III aVF سفلي ⁠· V1-V4 أمامي ⁠· I aVL جانبي'], ['الأعراض', 'ألم صدر، عرق، غثيان، ضيق نفس'], ['التصرف', 'بلّغ فوراً وجهّز الفريق — الوقت عامل حاسم'], ['التسجيل', 'وقت الرسم + وقت بداية الألم'], ['مش تشخيص', 'التمريض بيلاحظ ويبلّغ، مش بيقرر']],
      note: 'ارتفاع ST في مريض بألم صدر = بلاغ فوري، مش «هستنى الرسم الجاي».' },

    { g: 'isch', t: 'نقص ST وقلب T', en: 'ST depression and T inversion',
      keys: [['ST واطي', 'نقص تروية'], ['T مقلوبة', 'إقفار أو أسباب تانية'], ['قارن', 'برسم قديم']],
      rows: [['الشكل', 'ST تحت الخط القاعدي أو T مقلوبة'], ['الأسباب', 'نقص تروية، نقص بوتاسيوم، آثار أدوية، انسداد رئوي'], ['الأعراض', 'ألم صدر أو ضيق نفس مع المجهود'], ['التسجيل', 'الرصاصات اللي فيها التغير + الأعراض'], ['إمتى تبلغ', 'مع ألم صدر أو ضيق نفس جديد']],
      note: 'التغيرات دي مش دايماً قلبية — الأعراض والمريض هما اللي بيوجهوا.' },

    { g: 'isch', t: 'موجة Q القديمة', en: 'Pathological Q waves',
      keys: [['Q عميقة', 'أو عريضة'], ['قديمة', 'مش طارئة لوحدها'], ['قارن', 'بالرسم القديم']],
      rows: [['الشكل', 'Q عريضة أو عميقة في رصاصات متجاورة'], ['المعنى', 'غالباً جلطة قديمة — مش حدث جديد'], ['المهم', 'هل فيه تغير جديد معاها؟'], ['التسجيل', 'وجودها + أي تغير جديد'], ['مش داعي للقلق', 'لو قديمة ومفيش أعراض جديدة']],
      note: 'Q قديمة لوحدها مش سبب بلاغ — التغير الجديد هو اللي يهم.' },

    { g: 'cause', t: 'البوتاسيوم في الرسم', en: 'Potassium changes',
      keys: [['T مدببة', 'بوتاسيوم عالي'], ['QRS عريض', 'ارتفاع شديد'], ['U واضحة', 'بوتاسيوم واطي']],
      rows: [['بوتاسيوم عالي', 'T مدببة عالية، PR طويل، QRS عريض، وبعدها خطورة نظم'], ['بوتاسيوم واطي', 'T مسطحة، موجة U، وضربات مبكرة'], ['الأعراض', 'ضعف، شد عضلي، خبطات قلب'], ['التصرف', 'بلّغ فوراً — وتأكد من نتيجة المعمل'], ['التسجيل', 'النتيجة + وقت السحب + الرسم']],
      note: 'ارتفاع البوتاسيوم من أخطر أسباب توقف القلب — الرسم بيسابق النتيجة أحياناً.' },

    { g: 'cause', t: 'الكالسيوم والماغنيسيوم', en: 'Calcium and magnesium',
      keys: [['QT طويل', 'كالسيوم واطي أو ماغنيسيوم واطي'], ['QT قصير', 'كالسيوم عالي'], ['خطر', 'نظم بطيني']],
      rows: [['كالسيوم واطي', 'QT طويل وممكن تشنجات'], ['كالسيوم عالي', 'QT قصير وتغيرات T'], ['ماغنيسيوم واطي', 'QT طويل وضربات بطينية'], ['الأعراض', 'تنميل، شد عضلي، تشنج'], ['إمتى تبلغ', 'QT طويل مع دوخة أو إغماء']],
      note: 'QT الطويل مع أدوية أو نقص أملاح = خطر نظم بطيني.' },

    { g: 'cause', t: 'أدوية بتغيّر الرسم', en: 'Drug effects',
      keys: [['ديجوكسين', 'ST بشكل مغرفة'], ['مضادات نظم', 'QT طويل'], ['أفيونيات', 'بطء وتنفس ضعيف']],
      rows: [['ديجوكسين', 'ST منخفض بشكل مغرفة، بطء، وضربات مبكرة — راقب النبض قبل الجرعة'], ['مضادات النظم', 'بتطوّل QT وممكن تعمل نظم خطير'], ['مدرات', 'بتنقص البوتاسيوم والماغنيسيوم'], ['التسجيل', 'الدواء + الجرعة المقررة + وقت الرسم'], ['إمتى تبلغ', 'تغير جديد في الرسم مع دواء جديد']],
      note: 'الرسم بيتغير مع الدوا — سجّل الدوا الجديد قبل ما تفسر.' },

    { g: 'steps', t: 'خطوات قراءة الرسم', en: 'Six-step reading',
      keys: [['٦ خطوات', 'ترتيب ثابت'], ['اتأكد', 'الاسم والتاريخ والسرعة'], ['سجّل', 'النتيجة في الملف']],
      rows: [['١', 'اتأكد من اسم المريض والتاريخ والسرعة والرصاصات'], ['٢', 'المعدل: منتظم ولا لأ'], ['٣', 'الموجة P: موجودة؟ قبل كل QRS؟'], ['٤', 'PR و QRS و QT: أرقام مش أوصاف'], ['٥', 'ST و T: تغير جديد؟ قارن برسم قديم'], ['٦', 'اكتب الخلاصة وبلّغ لو فيه علامة خطر']],
      note: 'الترتيب الثابت بيمنعك من تفويت حاجة لما تكون مستعجل.' },

    { g: 'steps', t: 'إمتى تبلّغ فوراً', en: 'Escalation',
      keys: [['مش مستقر', 'ضغط أو وعي أو تنفس'], ['نظم خطير', 'VT ⁠· VF ⁠· خط مسطح'], ['تغير جديد', 'مقارنة بالرسم القديم']],
      rows: [['نبض سريع جداً أو بطيء جداً مع أعراض', 'بلّغ فوراً'], ['ألم صدر مع تغير في ST', 'بلّغ فوراً'], ['هبوط ضغط أو إغماء', 'بلّغ فوراً'], ['نظم بطيني عريض', 'بلّغ وجهّز الفريق'], ['بلاغك لازم يوصّل', 'المريض + الرقم + التغير + اللي عملته']],
      note: 'البلاغ الصح فيه: مين المريض، الرقم اللي قلقت منه، والتغير اللي شفته.' }
  ];

  /* ---------- ٢) بيانات الأشعة ---------- */
  var XR_G = [
    { k: 'basic', t: 'الأساسيات', full: 'الكثافة والوضع والجودة' },
    { k: 'chest', t: 'الصدر', full: 'ABCDE على فيلم الصدر' },
    { k: 'abdo',  t: 'البطن',   full: 'هواء حر وغازات ومستويات' },
    { k: 'bone',  t: 'العظام',  full: 'الكسر والإزاحة والمقارنة' },
    { k: 'lines', t: 'الأنابيب والخطوط', full: 'مواضع لازم تتأكد منها' }
  ];

  var XR = [
    { g: 'basic', t: 'الكثافة على الفيلم', en: 'Densities',
      keys: [['أسود', 'هواء'], ['رمادي', 'ماء ونسج'], ['أبيض', 'عظم ومعدن']],
      rows: [['الهواء', 'أسود — رئة أو غاز في الأمعاء'], ['الدهن', 'رمادي غامق'], ['الماء والنسج', 'رمادي'], ['العظم', 'أبيض'], ['المعدن', 'أبيض ساطع — أنابيب وأسلاك'], ['القاعدة', 'الشيء الأبيض بيحجب اللي وراه']],
      note: 'الفيلم مش صورة ملونة: هو خريطة كثافة، والقراءة بتبدأ من الأبيض للأسود.' },

    { g: 'basic', t: 'الوضع والجودة', en: 'Views and quality',
      keys: [['٢ وضع', 'الحد الأدنى'], ['PA', 'الأدق للصدر'], ['Portable', 'أقل جودة']],
      rows: [['PA واقف', 'الأفضل للصدر — القلب بحجمه الحقيقي'], ['AP', 'بيكبّر حجم القلب — خد بالك من تفسير الحجم'], ['Portable', 'مريض على السرير — الجودة والوضع أقل'], ['الشهيق', 'لازم يكون شهيق كامل عشان الرئة تتقري'], ['اتأكد', 'الاسم والتاريخ والوضع على الفيلم']],
      note: 'قبل ما تقرا: هل الفيلم شهيق كامل؟ الوضع إيه؟ الجودة كفاية؟' },

    { g: 'basic', t: 'القراءة المنظمة (ABCDE)', en: 'Systematic reading',
      keys: [['A', 'المجرى الهوائي'], ['B', 'الرئة'], ['C', 'القلب والدورة']],
      rows: [['A', 'القصبة الهوائية في النص؟ فيه انحراف؟'], ['B', 'الرئتين: كل الجوانب، القواعد، الحواف'], ['C', 'حجم القلب والأوعية'], ['D', 'الحجاب الحاجز والزوايا'], ['E', 'العظام والأنسجة والأنابيب'], ['القاعدة', 'نفس الترتيب كل مرة — عشان متفوّتش حاجة']],
      note: 'الترتيب الثابت أهم من سرعة القراءة.' },

    { g: 'basic', t: 'قبل ما تقرا الفيلم', en: 'Before you read',
      keys: [['مين المريض', 'الاسم والتاريخ'], ['الشكوى', 'ليه اتعمل الفيلم'], ['قارن', 'بأشعة قديمة']],
      rows: [['الهوية', 'اتأكد من الاسم والتاريخ على الفيلم نفسه'], ['الشكوى', 'اعرف ليه الفيلم اتعمل — بتركز على حتة معينة'], ['المقارنة', 'الفيلم القديم بيوضح الجديد'], ['التاريخ والوقت', 'سجّل وقت التصوير — بيفرق في المتابعة'], ['حدودك', 'انت بتبلّغ ملاحظة، والتقرير لطبيب الأشعة']],
      note: 'الملاحظة بتبدأ من سؤال: الفيلم ده اتعمل ليه؟' },

    { g: 'basic', t: 'ملاحظة ولا تقرير', en: 'Observation, not a report',
      keys: [['بلّغ', 'الملاحظة اللي قلقتك'], ['متشخصش', 'التشخيص للطبيب'], ['سجّل', 'الوقت والوصف']],
      rows: [['اللي تعمله', 'تصف اللي شايفه وتقول مكانه'], ['اللي متعملهوش', 'متحكمش إن ده التهاب أو كسر نهائي'], ['البلاغ', 'المريض + الوصف + اللي عملته'], ['التسجيل', 'اكتب ملاحظتك في الملف بالوقت'], ['القرار', 'الطبيب والأشعة هما اللي بيقرروا']],
      note: 'التمريض بيلاحظ ويبلّغ — والتشخيص مش دوره.' },

    { g: 'chest', t: 'المجرى الهوائي والقصبة', en: 'Airway',
      keys: [['في النص', 'القصبة الطبيعية'], ['انحراف', 'محتاج تفسير'], ['كارينا', 'نقطة تفرع القصبة']],
      rows: [['القصبة الهوائية', 'لازم تكون في النص فوق'], ['انحراف لجنب', 'ممكن انسداد أو انكماش رئة أو ضغط'], ['الفرع الرئيسي', 'بينقسم عند الكارينا'], ['الأنبوبة الحنجرية', 'موضعها بيتأكد على الفيلم'], ['إمتى تبلغ', 'انحراف جديد مع ضيق نفس']],
      note: 'أي انحراف جديد في القصبة مع تدهور تنفسي = بلاغ.' },

    { g: 'chest', t: 'الرئة: العتمة والشفافية', en: 'Lung fields',
      keys: [['شفاف', 'هواء طبيعي'], ['عتمة', 'سائل أو التهابات'], ['مفيش خطوط', 'استرواح']],
      rows: [['الرئة الطبيعية', 'شفافة مع خطوط أوعية رقيقة'], ['عتمة في جانب', 'انصباب أو التهاب رئوي أو كتلة'], ['مفيش خطوط وعائية', 'اشك في استرواح هوائي'], ['عتمة في القاعدة', 'انصباب — الزاوية بتتأثر الأول'], ['قارن', 'الجانبين مع بعض']],
      note: 'العتمة لوحدها مش معناها التهاب — لازم المريض والأعراض.' },

    { g: 'chest', t: 'القلب والحجاب', en: 'Heart and diaphragm',
      keys: [['أقل من ٥٠٪', 'حجم القلب على PA'], ['الحجاب الأيمن', 'أعلى من الأيسر'], ['زوايا حادة', 'مفيش سائل']],
      rows: [['حجم القلب', 'بيتقاس على فيلم PA واقف، أقل من نصف عرض الصدر'], ['حجم أكبر', 'ممكن تضخم أو وضع AP'], ['الحجاب', 'الأيمن أعلى عادة بفارق بسيط'], ['الزوايا', 'حادة طبيعياً — اختفاؤها يعني سائل'], ['تحت الحجاب', 'هواء حر = علامة خطيرة']],
      note: 'اختفاء الزاوية الحادة من أوائل علامات الانصباب.' },

    { g: 'chest', t: 'الاسترواح الهوائي', en: 'Pneumothorax signs',
      keys: [['مفيش خطوط', 'في الجانب المصاب'], ['خط الحافة', 'حافة الرئة المنكمشة'], ['انحراف', 'في الحالات الشديدة']],
      rows: [['العلامة الأولى', 'منطقة بدون خطوط وعائية في جانب'], ['حافة الرئة', 'خط رفيع بيبان مع الانكماش'], ['الضغط', 'انحراف القصبة والقلب للجانب التاني = حالة طارئة'], ['الأعراض', 'ضيق نفس مفاجئ وألم صدر'], ['إمتى تبلغ', 'أي شك في استرواح ضاغط — فوراً']],
      note: 'استرواح ضاغط = طارئة جراحية، والفيلم مش هو اللي يستنى.' },

    { g: 'chest', t: 'الانصباب والتصلب', en: 'Effusion and consolidation',
      keys: [['زاوية مختفية', 'انصباب'], ['عتمة متجانسة', 'سائل'], ['عتمة بخطوط', 'التهاب']],
      rows: [['الانصباب', 'عتمة في القاعدة مع اختفاء الزاوية'], ['الالتهاب الرئوي', 'عتمة فيها خطوط هوائية'], ['الفرق', 'السائل بياخد شكل الجاذبية، الالتهاب ملتصق بالنسيج'], ['الأعراض', 'ضيق نفس، حرارة، كحة'], ['التسجيل', 'الجانب + الوصف + الأعراض']],
      note: 'الوصف على الفيلم بيتكتب كوصف، والتفسير للطبيب.' },

    { g: 'chest', t: 'ورم المنصف الأمامي', en: 'درنة الغدة الزعترية ⁠· Thymoma',
      al: 'توتة ⁠· الورم التوتي ⁠· درنة الصدر ⁠· درنة الغدة الزعترية ⁠· thymoma ⁠· thymoma chest radiograph',
      keys: [['كتلة أمامية', 'في المنصف'], ['حد ناعم', 'بيبان واضح'], ['قارن بالقديم', 'بتكبر ولا ثابتة']],
      rows: [['الشكل', 'كتلة مدورة بحد ناعم في المنصف الأمامي، قدام القلب وقصبة الهواء'], ['مكانها', 'وسط الصدر العلوي — ممكن تتشال مع القلب أو تتغطى عليه'], ['لو كبرت', 'بتضغط على القصبة أو الأوعية، فتشوف ضيق نفس أو تورم في الوش والرقبة'], ['الفرق', 'مش زي الالتهاب — الكتلة حدها محدد ومش بتاخد شكل الجاذبية'], ['التسجيل', 'الجانب + الوصف + أي أعراض ضغط جديدة']],
      note: 'غالباً بتتشاف بالصدفة في فيلم صدر عادي — الوصف والإحالة للطبيب.' },

    { g: 'abdo', t: 'الهواء الحر', en: 'Free air',
      keys: [['تحت الحجاب', 'هواء حر'], ['فيلم واقف', 'أفضل للكشف'], ['طارئة', 'ثقب في الأمعاء']],
      rows: [['الشكل', 'هلال أسود تحت الحجاب'], ['الوضع', 'لازم فيلم واقف أو جانبي على السرير'], ['المعنى', 'غالباً ثقب في الجهاز الهضمي — حالة جراحية'], ['الأعراض', 'ألم شديد، بطن متيبس، تدهور سريع'], ['إمتى تبلغ', 'فوراً — ومتخليش المريض ياكل أو يشرب']],
      note: 'هواء حر تحت الحجاب = بلاغ فوري، مش انتظار أشعة تانية.' },

    { g: 'abdo', t: 'الغازات والمستويات', en: 'Gas pattern and levels',
      keys: [['توزيع', 'مركزي ولا محيطي'], ['مستويات', 'سائل وهواء'], ['انتفاخ', 'أمعاء متسعة']],
      rows: [['التوزيع', 'غاز في الأمعاء الدقيقة مركزي، والغليظة محيطية'], ['مستويات سائل وهواء', 'بتزيد في الانسداد'], ['أمعاء متسعة', 'علامة انسداد محتمل'], ['الفيلم المستلقي', 'بيبان فيه التوزيع مش المستويات'], ['حدود الفيلم', 'مش بينفي انسداد — القرار سريري']],
      note: 'فيلم البطن العادي مش كفاية لنفي انسداد — الأعراض والفحص أهم.' },

    { g: 'abdo', t: 'الكتل والحصوات والأجسام الغريبة', en: 'Masses, stones, foreign bodies',
      keys: [['حجر', 'عتمة بيضاء صغيرة'], ['جسم غريب', 'حسب نوعه'], ['كتلة', 'ظل نسيجي']],
      rows: [['حصوات', 'عتمة بيضاء على مسار الكلى أو المرارة'], ['جسم غريب', 'معادن بتظهر بوضوح، الخشب والزجاج أحياناً مش بيبانوا'], ['كتلة', 'ظل نسيجي — محتاج أشعة تانية'], ['التسجيل', 'المكان + الحجم + الوصف'], ['ممنوع', 'مفيش تفسير نهائي بدون تقرير الأشعة']],
      note: 'الأجسام الغريبة مش كلها بتظهر — لو الشك قوي بلّغ.' },

    { g: 'bone', t: 'علامات الكسر', en: 'Fracture signs',
      keys: [['خط أسود', 'كسر'], ['إزاحة', 'تغير في المحاذاة'], ['مقارنة', 'بالجانب التاني']],
      rows: [['الشكل', 'خط غير طبيعي في العظم'], ['الإزاحة', 'طرف العظم مش في محاذاته'], ['التفتت', 'أكتر من قطعة'], ['الغضروف', 'كسر بيصعب شوفه — محتاج وضع تاني'], ['التسجيل', 'المكان + نوع الكسر + الإزاحة + أي جرح فوقه'], ['إمتى تبلغ', 'كسر مفتوح أو ضعف إحساس أو نبض']],
      note: 'قبل وبعد أي تثبيت: نبض وإحساس وحركة الطرف.' },

    { g: 'bone', t: 'الوضعيات والمقارنة', en: 'Views and comparison',
      keys: [['وضعين', 'الحد الأدنى'], ['الجانب التاني', 'للمقارنة'], ['وضع مائل', 'لكشف أكتر']],
      rows: [['وضع واحد', 'مش كفاية لنفي كسر'], ['AP و lateral', 'الوضعين الأساسيين'], ['المقارنة', 'بينفع في الأطفال والكسور الصغيرة'], ['بعد التثبيت', 'فيلم جديد للتأكد من المحاذاة'], ['التسجيل', 'كل وضع بتاريخه']],
      note: 'كسر مش باين في وضع واحد ممكن يبان في التاني.' },

    { g: 'lines', t: 'الأنبوبة الحنجرية (ETT)', en: 'Endotracheal tube',
      keys: [['فوق الكارينا', 'الموضع الصح'], ['مسافة', 'حسب بروتوكول القسم'], ['اتأكد', 'قبل التثبيت']],
      rows: [['الموضع', 'الطرف لازم يكون فوق الكارينا في القصبة'], ['بعيد جداً', 'ممكن يدخل فرع رئيسي وينفخ رئة واحدة'], ['قريب جداً', 'ممكن يطلع مع الحركة'], ['التأكيد', 'فيلم صدر + فحص تنفسي'], ['إمتى تبلغ', 'تغير في الأصوات أو تشبع ناقص']],
      note: 'علامات التثبيت بتتسجل في الملف، وأي تغير فيها بيتبلغ.' },

    { g: 'lines', t: 'أنبوبة المعدة (NG)', en: 'Nasogastric tube',
      keys: [['تحت الحجاب', 'لازم تعدّي'], ['قبل التغذية', 'تأكيد إلزامي'], ['مسار', 'نازلة في النص']],
      rows: [['الموضع', 'لازم تكون تحت الحجاب ونازلة في مسار المعدة'], ['قبل أي تغذية', 'لازم تأكيد الموضع حسب سياسة القسم'], ['في الرئة', 'لو دخلت المجرى الهوائي بتبان في مسار القصبة — خطر'], ['الالتفاف', 'ممكن تلف وترجع لأعلى'], ['إمتى تبلغ', 'أي شك في الموضع — وقّف التغذية']],
      note: 'مفيش تغذية قبل تأكيد الموضع. ده خط أحمر.' },

    { g: 'lines', t: 'الخط المركزي (CVC)', en: 'Central venous catheter',
      keys: [['طرفه', 'الوريد الأجوف العلوي'], ['فوق الأذين', 'مش جوه القلب'], ['اتأكد', 'بعد التركيب']],
      rows: [['الطرف', 'لازم يكون في الوريد الأجوف العلوي'], ['جوه القلب', 'خطر نظم أو تلف'], ['الالتفاف', 'ممكن يلف ويرجع لأعلى'], ['التأكيد', 'فيلم صدر بعد التركيب'], ['إمتى تبلغ', 'ألم صدر أو نظم جديد أو تورم في الرقبة']],
      note: 'أي خط مركزي جديد لازم يتأكد موضعه قبل الاستخدام.' },

    { g: 'lines', t: 'المنظم', en: 'Pacemaker',
      keys: [['سلك المنظم', 'في البطين الأيمن'], ['الطرف', 'جوه القلب'], ['التسجيل', 'الموضع والتاريخ']],
      rows: [['المنظم', 'السلك بيبان نازل في القلب — موضعه بيتأكد'], ['عدد الأسلاك', 'سلك واحد أو أكتر حسب الجهاز'], ['بعد التثبيت', 'فيلم جديد لو فيه تغير في الحالة'], ['التسجيل', 'نوع الجهاز + الموضع + التاريخ'], ['إمتى تبلغ', 'تغير في موضع المنظم أو ألم صدر أو نظم جديد']],
      note: 'أي جهاز مدخل لازم يتسجل موضعه وتاريخه في الملف.' }
  ];

  /* ---------- ٣) العرض ---------- */
  var CSS = [
    '#ecg .abcats,#xray .abcats{display:grid;grid-template-columns:repeat(5,1fr);gap:5px;margin:2px 18px 8px}',
    '#ecg .abcats button,#xray .abcats button{font-family:inherit;font-size:calc(9.8px * var(--k,1));font-weight:600;padding:7px 1px;border-radius:10px;border:1px solid var(--line);background:var(--card);box-shadow:var(--sh);color:var(--mut);cursor:pointer;line-height:1.1}',
    '#ecg .abcats button.on,#xray .abcats button.on{background:var(--acc);border-color:var(--acc);color:#fff;font-weight:700}',
    '#ecg .etiles,#xray .etiles{display:grid;grid-template-columns:1fr 1fr 1fr 1fr;gap:6px;padding:0 18px;margin-bottom:8px}',
    '#ecg .etile,#xray .etile{background:var(--card);border:1px solid var(--line);border-radius:12px;box-shadow:var(--sh);padding:7px 4px;text-align:center}',
    '#ecg .etile b,#xray .etile b{display:block;unicode-bidi:plaintext;font-size:calc(11px * var(--k,1));font-weight:700;color:var(--acc);line-height:1.25}',
    '#ecg .etile span,#xray .etile span{display:block;font-size:calc(8.8px * var(--k,1));color:var(--mut);margin-top:2px;line-height:1.2}',
    '#ecg .ecard,#xray .ecard{flex:0 1 auto;min-height:0;margin:0 18px;background:var(--card);border:1px solid var(--line);border-radius:14px;box-shadow:var(--sh);padding:0 14px;display:flex;flex-direction:column;justify-content:flex-start;overflow:hidden}',
    '#ecg .erow,#xray .erow{flex:0 0 auto;display:flex;align-items:baseline;gap:8px;padding:9px 0;border-bottom:1px solid var(--line);cursor:pointer}',
    '#ecg .erow:last-child,#xray .erow:last-child{border-bottom:0}',
    '#ecg .erow svg.ar,#xray .erow svg.ar{width:13px;height:13px;flex:0 0 13px;fill:none;stroke:var(--mut2);stroke-width:2;align-self:center}',
    '#ecg .erow .et,#xray .erow .et{flex:1;min-width:0;line-height:1.32}',
    '#ecg .erow .et b,#xray .erow .et b{font-size:calc(12.2px * var(--k,1));font-weight:700;color:var(--ink)}',
    '#ecg .erow .et small,#xray .erow .et small{display:block;font-size:calc(9.4px * var(--k,1));color:var(--mut);line-height:1.3}',
    '#ecg .epage,#xray .epage{display:flex;align-items:center;justify-content:center;gap:12px;padding:8px 18px 9px}',
    '#ecg .epage button,#xray .epage button{font-family:inherit;width:34px;height:28px;border-radius:10px;border:1px solid var(--line);background:var(--card);box-shadow:var(--sh);color:var(--acc);font-size:calc(13px * var(--k,1));font-weight:700;cursor:pointer;line-height:1}',
    '#ecg .epage button:disabled,#xray .epage button:disabled{opacity:.3;box-shadow:none}',
    '#ecg .epage span,#xray .epage span{font-size:calc(10.4px * var(--k,1));color:var(--mut);font-weight:600;min-width:52px;text-align:center}',
    '#ecg .emeta,#xray .emeta{display:flex;align-items:center;justify-content:space-between;margin:0 20px 6px;font-size:calc(9.6px * var(--k,1));color:var(--mut2)}',
    '#ecgt .ekeys,#xrayt .ekeys{display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px;padding:8px 18px 0}',
    '#ecgt .ekey,#xrayt .ekey{background:var(--card);border:1px solid var(--line);border-radius:12px;box-shadow:var(--sh);padding:7px 6px;text-align:center}',
    '#ecgt .ekey b,#xrayt .ekey b{display:block;unicode-bidi:plaintext;font-size:calc(11.4px * var(--k,1));font-weight:700;color:var(--acc);line-height:1.25}',
    '#ecgt .ekey span,#xrayt .ekey span{display:block;font-size:calc(9px * var(--k,1));color:var(--mut);margin-top:2px;line-height:1.2}',
    '#ecgt .ewrap,#xrayt .ewrap{flex:1;min-height:0;padding:9px 18px 0;display:flex;flex-direction:column}',
    '#ecgt .ebody,#xrayt .ebody{flex:0 1 auto;min-height:0;background:var(--card);border:1px solid var(--line);border-radius:14px;box-shadow:var(--sh);padding:2px 14px;overflow:hidden}',
    '#ecgt .er2,#xrayt .er2{display:flex;align-items:baseline;justify-content:space-between;gap:10px;padding:9px 0;border-bottom:1px solid var(--line)}',
    '#ecgt .er2:last-child,#xrayt .er2:last-child{border-bottom:0}',
    '#ecgt .er2 .n,#xrayt .er2 .n{font-size:calc(11.6px * var(--k,1));color:var(--ink);font-weight:700;line-height:1.3;flex:0 0 auto;max-width:34%}',
    '#ecgt .er2 .v,#xrayt .er2 .v{font-size:calc(11.2px * var(--k,1));color:var(--ink2);text-align:left;flex:1;line-height:1.4}',
    '#ecgt .enote,#xrayt .enote{font-size:calc(10px * var(--k,1));color:var(--mut);line-height:1.35;padding:7px 0 0}'
  ].join('\n');

  function BACKBTN(to, label) {
    return '<div class="top"><div class="mono">IN</div><div class="back" onclick="go(\'' + to + '\')"><svg viewBox="0 0 24 24"><path d="M10 6l6 6-6 6"/></svg> ' + label + '</div></div>';
  }

  var SEC_ECG = BACKBTN('home', 'الرئيسية') +
    '<h1>قراءة رسم القلب</h1>' +
    '<div class="en">ECG reading ⁠· <span id="ecgcnt"></span></div>' +
    '<div class="abcats" id="ecgcats"></div>' +
    '<div class="etiles" id="ecgtiles"></div>' +
    '<div class="emeta"><span id="ecggrp"></span></div>' +
    '<div class="ecard" id="ecglist"></div>' +
    '<div class="epage" id="ecgpage"></div>';

  var SEC_ECGT = BACKBTN('ecg', 'رسم القلب') +
    '<h1 id="ecgttl">-</h1>' +
    '<div class="en" id="ecgten">-</div>' +
    '<div class="ekeys" id="ecgkeys"></div>' +
    '<div class="ewrap"><div class="ebody" id="ecgbody"></div>' +
    '<div class="enote" id="ecgnote"></div>' +
    '<div class="src" id="ecgsrc"></div></div>';

  var SEC_XR = BACKBTN('home', 'الرئيسية') +
    '<h1>قراءة الأشعة</h1>' +
    '<div class="en">X-ray basics ⁠· <span id="xrcnt"></span></div>' +
    '<div class="abcats" id="xrcats"></div>' +
    '<div class="etiles" id="xrtiles"></div>' +
    '<div class="emeta"><span id="xrgrp"></span></div>' +
    '<div class="ecard" id="xrlist"></div>' +
    '<div class="epage" id="xrpage"></div>';

  var SEC_XRT = BACKBTN('xray', 'الأشعة') +
    '<h1 id="xrttl">-</h1>' +
    '<div class="en" id="xrten">-</div>' +
    '<div class="ekeys" id="xrkeys"></div>' +
    '<div class="ewrap"><div class="ebody" id="xrbody"></div>' +
    '<div class="enote" id="xrnote"></div>' +
    '<div class="src" id="xrsrc"></div></div>';

  var SRC_ECG = 'محتوى تعليمي لقراءة رسم القلب مبني على مراجع التمريض والإرشادات المعتمدة (AHA / ACLS) — مش معتمد من لجنة، ومش تشخيص. التصرف النهائي بأمر الطبيب وبروتوكول القسم.';
  var SRC_XR = 'محتوى تعليمي لقراءة الأشعة (ABCDE) مبني على مراجع التمريض التعليمية — مش تقرير أشعة ومش تشخيص. التقرير الرسمي من طبيب الأشعة، والقرار السريري للطبيب.';

  /* ---------- ٤) مربعات الأرقام ---------- */
  var ET = {
    basic:  [['٢٥ مم/ث', 'سرعة الورق'], ['٠٫٠٤ ث', 'مربع صغير'], ['٠٫٢ ث', 'مربع كبير'], ['٦٠-١٠٠', 'المعدل المعتاد']],
    rhythm: [['٠٫١٢ ث', 'حد QRS العريض'], ['١٠٠+', 'تسرع'], ['٦٠-', 'بطء'], ['غير منتظم', 'اشك في AF']],
    isch:   [['ST', 'ارتفاع أو نقص'], ['T', 'مقلوبة أو مسطحة'], ['Q', 'قديمة غالباً'], ['رصاصتين', 'متجاورتين']],
    cause:  [['K عالي', 'T مدببة'], ['K واطي', 'موجة U'], ['Ca', 'QT متغير'], ['QT طويل', 'خطر نظم']],
    steps:  [['٦', 'خطوات ثابتة'], ['اتأكد', 'اسم وسرعة'], ['أرقام', 'مش أوصاف'], ['بلّغ', 'لو فيه خطر']]
  };
  var XT = {
    basic: [['أسود', 'هواء'], ['أبيض', 'عظم'], ['٢ وضع', 'الحد الأدنى'], ['ABCDE', 'ترتيب ثابت']],
    chest: [['A', 'المجرى الهوائي'], ['B', 'الرئة'], ['C', 'القلب'], ['E', 'العظام والأنابيب']],
    abdo:  [['تحت الحجاب', 'هواء حر'], ['مستويات', 'سائل وهواء'], ['مركزي', 'أمعاء دقيقة'], ['مش ينفي', 'الانسداد']],
    bone:  [['خط', 'كسر'], ['إزاحة', 'محاذاة'], ['مقارنة', 'الجانب التاني'], ['وضعين', 'AP و lateral']],
    lines: [['ETT', 'فوق الكارينا'], ['NG', 'تحت الحجاب'], ['CVC', 'أجوف علوي'], ['درنة', 'جوه التجويف']]
  };

  /* ---------- ٤ب) حالة وعرض ---------- */
  var PAGE = 6;
  var eG = 0, eP = 0, xG = 0, xP = 0, curE = null, curX = null;

  function groupItems(list, key) { return list.filter(function (x) { return x.g === key; }); }
  function pagesOf(arr) { var out = []; for (var i = 0; i < arr.length; i += PAGE) out.push(arr.slice(i, i + PAGE)); return out; }

  function renderECG() {
    var cats = document.getElementById('ecgcats'); if (!cats) return;
    cats.innerHTML = ECG_G.map(function (g, i) {
      return '<button class="' + (i === eG ? 'on' : '') + '" onclick="IN.ecgPick(' + i + ')">' + esc(g.t) + '</button>';
    }).join('');
    var items = groupItems(ECG, ECG_G[eG].k);
    var pg = pagesOf(items);
    if (eP >= pg.length) eP = 0;
    var tl = document.getElementById('ecgtiles');
    if (tl) tl.innerHTML = (ET[ECG_G[eG].k] || []).map(function (t) {
      return '<div class="etile"><b>' + rich(t[0]) + '</b><span>' + esc(t[1]) + '</span></div>';
    }).join('');
    var rows = (pg[eP] || []).map(function (x) {
      var i = ECG.indexOf(x);
      return '<div class="erow" onclick="IN.ecgOpen(' + i + ')"><div class="et"><b>' + esc(x.t) + '</b><small>' + rich(x.note) + '</small></div><svg class="ar" viewBox="0 0 24 24"><path d="M14 6l-6 6 6 6"/></svg></div>';
    }).join('');
    var list = document.getElementById('ecglist'); if (list) list.innerHTML = rows;
    var gp = document.getElementById('ecggrp'); if (gp) gp.textContent = ECG_G[eG].full + ' ⁠· ' + arNum(items.length) + ' ' + arForm(items.length, ['موضوع','موضوعان','موضوعات','موضوعًا']);
    var pgEl = document.getElementById('ecgpage');
    if (pgEl) pgEl.innerHTML = pg.length > 1
      ? '<button ' + (eP === 0 ? 'disabled' : '') + ' onclick="IN.ecgPg(-1)">‹</button><span>' + arNum(eP + 1) + ' / ' + arNum(pg.length) + '</span><button ' + (eP >= pg.length - 1 ? 'disabled' : '') + ' onclick="IN.ecgPg(1)">›</button>'
      : '';
    var c = document.getElementById('ecgcnt'); if (c) c.textContent = arNum(ECG.length) + ' ' + arForm(ECG.length, ['موضوع','موضوعان','موضوعات','موضوعًا']) + ' في ' + arPhrase(ECG_G.length, ['قسم','قسمان','أقسام','قسمًا']);
  }

  function openECG(i) {
    var x = ECG[i]; if (!x) return; curE = i;
    document.getElementById('ecgttl').textContent = x.t;
    document.getElementById('ecgten').textContent = x.en;
    document.getElementById('ecgkeys').innerHTML = x.keys.map(function (k) {
      return '<div class="ekey"><b>' + rich(k[0]) + '</b><span>' + esc(k[1]) + '</span></div>';
    }).join('');
    document.getElementById('ecgbody').innerHTML = x.rows.map(function (r) {
      return '<div class="er2"><div class="n">' + rich(r[0]) + '</div><div class="v">' + rich(r[1]) + '</div></div>';
    }).join('');
    document.getElementById('ecgnote').textContent = x.note || '';
    document.getElementById('ecgsrc').textContent = SRC_ECG;
    go('ecgt');
  }

  function renderXR() {
    var cats = document.getElementById('xrcats'); if (!cats) return;
    cats.innerHTML = XR_G.map(function (g, i) {
      return '<button class="' + (i === xG ? 'on' : '') + '" onclick="IN.xrPick(' + i + ')">' + esc(g.t) + '</button>';
    }).join('');
    var items = groupItems(XR, XR_G[xG].k);
    var pg = pagesOf(items);
    if (xP >= pg.length) xP = 0;
    var tl = document.getElementById('xrtiles');
    if (tl) tl.innerHTML = (XT[XR_G[xG].k] || []).map(function (t) {
      return '<div class="etile"><b>' + rich(t[0]) + '</b><span>' + esc(t[1]) + '</span></div>';
    }).join('');
    var rows = (pg[xP] || []).map(function (x) {
      var i = XR.indexOf(x);
      return '<div class="erow" onclick="IN.xrOpen(' + i + ')"><div class="et"><b>' + esc(x.t) + '</b><small>' + rich(x.note) + '</small></div><svg class="ar" viewBox="0 0 24 24"><path d="M14 6l-6 6 6 6"/></svg></div>';
    }).join('');
    var list = document.getElementById('xrlist'); if (list) list.innerHTML = rows;
    var gp = document.getElementById('xrgrp'); if (gp) gp.textContent = XR_G[xG].full + ' ⁠· ' + arNum(items.length) + ' ' + arForm(items.length, ['موضوع','موضوعان','موضوعات','موضوعًا']);
    var pgEl = document.getElementById('xrpage');
    if (pgEl) pgEl.innerHTML = pg.length > 1
      ? '<button ' + (xP === 0 ? 'disabled' : '') + ' onclick="IN.xrPg(-1)">‹</button><span>' + arNum(xP + 1) + ' / ' + arNum(pg.length) + '</span><button ' + (xP >= pg.length - 1 ? 'disabled' : '') + ' onclick="IN.xrPg(1)">›</button>'
      : '';
    var c = document.getElementById('xrcnt'); if (c) c.textContent = arNum(XR.length) + ' ' + arForm(XR.length, ['موضوع','موضوعان','موضوعات','موضوعًا']) + ' في ' + arPhrase(XR_G.length, ['قسم','قسمان','أقسام','قسمًا']);
  }

  function openXR(i) {
    var x = XR[i]; if (!x) return; curX = i;
    document.getElementById('xrttl').textContent = x.t;
    document.getElementById('xrten').textContent = x.en;
    document.getElementById('xrkeys').innerHTML = x.keys.map(function (k) {
      return '<div class="ekey"><b>' + rich(k[0]) + '</b><span>' + esc(k[1]) + '</span></div>';
    }).join('');
    document.getElementById('xrbody').innerHTML = x.rows.map(function (r) {
      return '<div class="er2"><div class="n">' + rich(r[0]) + '</div><div class="v">' + rich(r[1]) + '</div></div>';
    }).join('');
    document.getElementById('xrnote').textContent = x.note || '';
    document.getElementById('xrsrc').textContent = SRC_XR;
    go('xrayt');
  }

  /* ---------- ٥) البحث ---------- */
  function searchHook() {
    var orig = window.renderSearch;
    if (typeof orig !== 'function' || orig.__inWrapped2) return;
    var wrapped = function (q) {
      orig.apply(this, arguments);
      try {
        var qq = (q || '').trim().toLowerCase();
        if (!qq) return;
        var box = document.getElementById('sres');
        if (!box) return;
        var h = '', n = 0;
        var icE = '<svg viewBox="0 0 24 24"><path d="M3 12h3l2-5 3 10 2-6 2 3h6"/></svg>';
        var icX = '<svg viewBox="0 0 24 24"><path d="M4 5h16v14H4z"/><path d="M8 9h8M8 13h5"/></svg>';
        ECG.forEach(function (x, i) {
          if (n >= 6) return;
          var hay = x.t + ' ' + x.en + ' ' + (x.al || '') + ' ' + x.note + ' ' + x.rows.map(function (r) { return r[0] + ' ' + r[1]; }).join(' ');
          if (!(window.nhit ? window.nhit(hay, qq) : hay.toLowerCase().indexOf(qq) >= 0)) return;
          h += '<div class="rowi" onclick="IN.ecgOpen(' + i + ')"><div class="ic">' + icE + '</div><div class="tt"><b>' + esc(x.t) + '</b><span>رسم القلب ⁠· ' + esc(x.en) + '</span></div><svg class="ar" viewBox="0 0 24 24"><path d="M14 6l-6 6 6 6"/></svg></div>';
          n++;
        });
        XR.forEach(function (x, i) {
          if (n >= 12) return;
          var hay = x.t + ' ' + x.en + ' ' + (x.al || '') + ' ' + x.note + ' ' + x.rows.map(function (r) { return r[0] + ' ' + r[1]; }).join(' ');
          if (!(window.nhit ? window.nhit(hay, qq) : hay.toLowerCase().indexOf(qq) >= 0)) return;
          h += '<div class="rowi" onclick="IN.xrOpen(' + i + ')"><div class="ic">' + icX + '</div><div class="tt"><b>' + esc(x.t) + '</b><span>الأشعة ⁠· ' + esc(x.en) + '</span></div><svg class="ar" viewBox="0 0 24 24"><path d="M14 6l-6 6 6 6"/></svg></div>';
          n++;
        });
        if (!h) return;
        var emp = box.querySelector('.lg');
        if (emp && emp.textContent && emp.textContent.indexOf('لا نتائج') >= 0 && emp.parentNode) emp.parentNode.removeChild(emp);
        var add = '<div class="grp">رسم القلب والأشعة</div>' + h;
        box.insertAdjacentHTML('beforeend', add);
      } catch (e) {}
    };
    wrapped.__inWrapped2 = true;
    window.renderSearch = wrapped;
  }

  try{window.IN_ECG=ECG;window.IN_XR=XR;window.IN_ECG_G=ECG_G;window.IN_XR_G=XR_G;}catch(e){}
  /* ---------- ٦) التركيب ---------- */
  function mount() {
    try {
      if (document.getElementById('ecg')) return;
      var app = document.getElementById('app');
      if (!app) return;
      var st = document.createElement('style');
      st.id = 'inx-style';
      st.textContent = CSS;
      document.head.appendChild(st);
      var wrap = document.createElement('div');
      wrap.innerHTML = '<section class="sc" id="ecg">' + SEC_ECG + '</section>' +
        '<section class="sc" id="ecgt">' + SEC_ECGT + '</section>' +
        '<section class="sc" id="xray">' + SEC_XR + '</section>' +
        '<section class="sc" id="xrayt">' + SEC_XRT + '</section>';
      while (wrap.firstChild) app.appendChild(wrap.firstChild);

      var c1 = document.getElementById('homeecgcnt');
      if (c1) c1.textContent = arNum(ECG.length) + ' ' + arForm(ECG.length, ['موضوع','موضوعان','موضوعات','موضوعًا']) + ' في ' + arPhrase(ECG_G.length, ['قسم','قسمان','أقسام','قسمًا']);
      var c2 = document.getElementById('homexrcnt');
      if (c2) c2.textContent = arNum(XR.length) + ' ' + arForm(XR.length, ['موضوع','موضوعان','موضوعات','موضوعًا']) + ' في ' + arPhrase(XR_G.length, ['قسم','قسمان','أقسام','قسمًا']);

      renderECG();
      renderXR();
      searchHook();
    } catch (e) {}
  }

  var IN2 = {
    openECG: function () { renderECG(); go('ecg'); },
    openXR: function () { renderXR(); go('xray'); },
    ecgPick: function (i) { eG = i; eP = 0; renderECG(); },
    ecgPg: function (d) { eP += d; renderECG(); },
    ecgOpen: openECG,
    xrPick: function (i) { xG = i; xP = 0; renderXR(); },
    xrPg: function (d) { xP += d; renderXR(); },
    xrOpen: openXR
  };
  window.__ECGDATA = ECG; window.__XRDATA = XR;
  window.IN = window.IN || {};
  Object.keys(IN2).forEach(function (k) { window.IN[k] = IN2[k]; });

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();
})();

/* ============================================================
   عارض فيلم الأشعة — الشاشة كلها، تكبير جوّاه بس.
   المواصفات من مراجعة كلود: شريط علوي ٦٤px، أزرار كبّر/صغّر/رجّع/اقفل،
   درجات ١× ← ٢× ← ٤× ← ٦×، خريطة صغيرة عند التكبير، وحالات تحميل وفشل.
   ============================================================ */
(function () {
  'use strict';
  if (window.__XRVIEW) return;
  window.__XRVIEW = 1;

  var STEPS = [1, 2, 4, 6];
  var MAX = 6;
  var ov, img, stage, btnZ, btnO, btnR, ttl, mini, badge, hint, load, fail, failT, s = 1, tx = 0, ty = 0;
  var ptr = {}, drag = null, pinch = null, lastTap = 0, hintDone = false, loadTimer = null, curSrc = '', curName = '', userZoomed = false;

  var CSS = [
    '#xrv{position:fixed;inset:0;z-index:9999;display:none;background:#000;touch-action:none;overscroll-behavior:contain;font-family:inherit}',
    '#xrv.on{display:block}',
    '#xrv .xbar{position:absolute;top:0;left:0;right:0;height:64px;background:#121417;border-bottom:1px solid #2A2F36;display:flex;align-items:center;gap:8px;padding:0 8px;direction:rtl}',
    '#xrv .xbtn{height:48px;min-width:48px;background:#23272E;border:0;border-radius:10px;color:#fff;font-family:inherit;font-size:12px;font-weight:700;display:flex;align-items:center;justify-content:center;gap:5px;cursor:pointer;padding:0 8px}',
    '#xrv .xbtn i{font-style:normal;font-size:18px;line-height:1}',
    '#xrv .b:disabled{opacity:.35}',
    '#xrv .xttl{position:absolute;top:64px;left:0;right:0;height:48px;display:flex;align-items:center;justify-content:center;padding:0 18px;background:#121417;border-bottom:1px solid #2A2F36;font-size:15px;font-weight:700;color:#fff;text-align:center;line-height:1.35;overflow:hidden}',
    '#xrv .xstage{position:absolute;top:112px;bottom:0;left:0;right:0;overflow:hidden;display:flex;align-items:center;justify-content:center}',
    '#xrv .xstage img{max-width:100%;max-height:100%;transform-origin:center center;will-change:transform;-webkit-user-drag:none;user-select:none;-webkit-touch-callout:none;opacity:1;transition:opacity .15s}',
    '#xrv .xstage img.pend{opacity:.35}',
    '#xrv .xhint{position:absolute;left:50%;transform:translateX(-50%);bottom:150px;width:260px;height:40px;border-radius:20px;background:rgba(18,20,23,.92);border:1px solid #2A2F36;color:#fff;font-size:14px;display:flex;align-items:center;justify-content:center;gap:6px;pointer-events:none;opacity:0;transition:opacity .2s}',
    '#xrv .xhint.on{opacity:1}',
    '#xrv .xmini{position:absolute;left:12px;bottom:34px;width:85px;height:96px;border:1px solid #9AA3AF;background:rgba(0,0,0,.5);display:none;overflow:hidden}'
    ,'#xrv .xmini b{position:absolute;border:2px solid #FFC533;display:block}',
    '#xrv .xmini.on{display:block}',
    '#xrv .xmini img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;opacity:.85}',
    '#xrv .xzb{position:absolute;left:50%;transform:translateX(-50%);bottom:34px;min-width:56px;height:32px;border-radius:8px;background:rgba(18,20,23,.85);color:#fff;font-size:14px;font-weight:700;display:none;align-items:center;justify-content:center;padding:0 8px}',
    '#xrv .xzb.on{display:flex}',
    '#xrv .xspin{position:absolute;left:50%;top:50%;margin:-20px 0 0 -20px;width:40px;height:40px;border-radius:50%;border:4px solid #2A2F36;border-top-color:#4DA3FF;animation:xrvspin .9s linear infinite;display:none}',
    '#xrv.loading .xspin{display:block}',
    '@keyframes xrvspin{to{transform:rotate(360deg)}}',
    '#xrv .xltxt{position:absolute;left:0;right:0;top:calc(50% + 34px);text-align:center;font-size:15px;color:#C8CED6;display:none}',
    '#xrv.loading .xltxt{display:block}',
    '#xrv .xfail{position:absolute;left:0;right:0;top:50%;transform:translateY(-50%);text-align:center;display:none;padding:0 32px;direction:rtl}',
    '#xrv.failed .xfail{display:block}',
    '#xrv .xfail .bang{width:48px;height:48px;margin:0 auto 22px;border-radius:50%;border:3px solid #FFC533;color:#FFC533;font-size:24px;font-weight:700;display:flex;align-items:center;justify-content:center}',
    '#xrv .xfail h3{font-size:18px;font-weight:700;color:#fff;margin-bottom:12px}',
    '#xrv .xfail p{font-size:14px;line-height:1.6;color:#C8CED6;margin-bottom:26px}',
    '#xrv .xfail button{width:160px;height:48px;border:0;border-radius:10px;background:#4DA3FF;color:#000;font-family:inherit;font-size:16px;font-weight:700;cursor:pointer}'
  ].join('\n');

  var TXT = {
    ar: { close: 'اقفل', zin: 'كبّر', zout: 'صغّر', zrst: 'رجّع الحجم', load: 'بنحمّل الفيلم…',
          hint: 'اسحب بصباعك عشان تتحرك ✋', failOn: 'الفيلم مفتحش',
          failOff: 'الفيلم ده لسه متحمّلش على موبايلك',
          failOffP: 'افتح النت وافتح الفيلم مرة،<br>وبعدها هتلاقيه من غير نت.',
          retry: 'جرّب تاني', alt: 'فيلم أشعة' },
    en: { close: 'Close', zin: 'Zoom in', zout: 'Zoom out', zrst: 'Reset', load: 'Loading the film…',
          hint: 'Drag with your finger to move ✋', failOn: 'The film did not open',
          failOff: 'This film is not on your phone yet',
          failOffP: 'Open the internet and open the film once,<br>then you will find it offline.',
          retry: 'Try again', alt: 'X-ray film' }
  };

  function curLang() {
    try { if (typeof window.__xrLang === 'function') return window.__xrLang() === 'en' ? 'en' : 'ar'; } catch (e) {}
    try { if (localStorage.getItem('in.lang') === 'en') return 'en'; } catch (e) {}
    return 'ar';
  }

  /* كل نصوص العارض بتتكتب صراحةً في الاتجاهين — العربي ما بيتغيّرش */
  function setViewerLang() {
    if (!ov) return;
    var t = TXT[curLang()];
    var c = ov.querySelector('#xrvclose');
    if (c) { c.setAttribute('aria-label', t.close); var cs = c.querySelector('span'); if (cs) cs.textContent = t.close; }
    if (btnZ) btnZ.setAttribute('aria-label', t.zin);
    if (btnO) btnO.setAttribute('aria-label', t.zout);
    if (btnR) btnR.setAttribute('aria-label', t.zrst);
    if (hint) hint.textContent = t.hint;
    var lt = ov.querySelector('.xltxt'); if (lt) lt.textContent = t.load;
    var rt = ov.querySelector('#xrvretry'); if (rt) rt.textContent = t.retry;
    if (img) img.setAttribute('alt', t.alt);
    var fh = ov.querySelector('#xrvfh'), fp = ov.querySelector('#xrvfp');
    if (fh) fh.textContent = navigator.onLine ? t.failOn : t.failOff;
    if (fp) fp.innerHTML = navigator.onLine ? '' : t.failOffP;
  }
  window.__XRVIEW_LANG = setViewerLang;

  function build() {
    var st = document.createElement('style');
    st.id = 'xrvcss';
    st.textContent = CSS;
    document.head.appendChild(st);

    ov = document.createElement('div');
    ov.id = 'xrv';
    ov.setAttribute('role', 'dialog');
    ov.setAttribute('aria-modal', 'true');
    ov.innerHTML =
      '<div class="xbar">' +
        '<button class="xbtn" id="xrvclose" aria-label="اقفل"><i>✕</i><span>اقفل</span></button>' +
        '<button class="xbtn" id="xrvz" aria-label="كبّر"><i>+</i></button>' +
        '<button class="xbtn" id="xrvo" aria-label="صغّر"><i>−</i></button>' +
        '<button class="xbtn" id="xrvr" aria-label="رجّع الحجم"><i>↺</i></button>' +
      '</div>' +
      '<div class="xttl" id="xrvttl"></div>' +
      '<div class="xstage"><img alt="فيلم أشعة"></div>' +
      '<div class="xmini"><img alt=""><b></b></div>' +
      '<div class="xhint">اسحب بصباعك عشان تتحرك ✋</div>' +
      '<div class="xzb"></div>' +
      '<div class="spin"></div>' +
      '<div class="xltxt">بنحمّل الفيلم…</div>' +
      '<div class="xfail"><div class="bang">!</div><h3 id="xrvfh">الفيلم ده لسه متحمّلش على موبايلك</h3>' +
        '<p id="xrvfp">افتح النت وافتح الفيلم مرة،<br>وبعدها هتلاقيه من غير نت.</p>' +
        '<button id="xrvretry">جرّب تاني</button></div>';
    document.body.appendChild(ov);

    img = ov.querySelector('img');
    stage = ov.querySelector('.xstage');
    btnZ = ov.querySelector('#xrvz');
    btnO = ov.querySelector('#xrvo');
    btnR = ov.querySelector('#xrvr');
    ttl = ov.querySelector('#xrvttl');
    mini = ov.querySelector('.xmini');
    badge = ov.querySelector('.xzb');
    hint = ov.querySelector('.xhint');
    failT = ov.querySelector('#xrvfh');

    ov.querySelector('#xrvclose').addEventListener('click', close);
    btnZ.addEventListener('click', function () { step(1); });
    btnO.addEventListener('click', function () { step(-1); });
    btnR.addEventListener('click', function () { setScale(1, true); });
    ov.querySelector('#xrvretry').addEventListener('click', function () { load(curSrc); });

    ov.addEventListener('pointerdown', down);
    ov.addEventListener('pointermove', move);
    ov.addEventListener('pointerup', up);
    ov.addEventListener('pointercancel', up);
    window.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
    img.addEventListener('load', function () {
      clearTimeout(loadTimer);
      ov.classList.remove('loading');
      img.classList.remove('pend');
      img.style.transition = 'none';
      if (!userZoomed) setScale(1, false);
      ov.classList.remove('failed');
      img.style.visibility = '';
    });
    img.addEventListener('error', function () {
      clearTimeout(loadTimer);
      ov.classList.remove('loading');
      showFail();
    });
  }

  function showFail() {
    var online = navigator.onLine, t = TXT[curLang()];
    failT.textContent = online ? t.failOn : t.failOff;
    ov.querySelector('#xrvfp').innerHTML = online ? '' : t.failOffP;
    img.style.visibility = 'hidden';
    ov.classList.add('failed');
    sync();
  }

  function load(src) {
    if (!ov) build();
    ov.classList.remove('failed');
    ov.classList.add('loading');
    img.classList.add('pend');
    img.style.visibility = '';
    clearTimeout(loadTimer);
    loadTimer = setTimeout(function () {
      if (ov.classList.contains('loading')) ov.classList.add('loading');
    }, 200);
    img.removeAttribute('src');
    img.src = src;
    curSrc = src;
    userZoomed = false;
    var th = mini.querySelector('img');
    if (th) { th.src = src; }
    setScale(1, false);
    sync();
  }

  function open(src, name) {
    if (!ov) build();
    setViewerLang();
    curName = name || '';
    ttl.textContent = curName;
    hintDone = false;
    hint.classList.remove('on');
    ov.classList.add('on');
    document.documentElement.style.overflow = 'hidden';
    load(src);
  }

  function close() {
    if (!ov) return;
    ov.classList.remove('on', 'loading', 'failed');
    document.documentElement.style.overflow = '';
    img.removeAttribute('src');
    img.style.transform = '';
    s = 1; tx = 0; ty = 0;
  }

  function clamp() {
    var r = stage.getBoundingClientRect();
    var iw = img.clientWidth * s, ih = img.clientHeight * s;
    var mx = Math.max(0, (iw - r.width) / 2), my = Math.max(0, (ih - r.height) / 2);
    tx = Math.min(mx, Math.max(-mx, tx));
    ty = Math.min(my, Math.max(-my, ty));
  }

  function setScale(n, animate) {
    s = Math.min(MAX, Math.max(1, n));
    if (s === 1) { tx = 0; ty = 0; }
    clamp();
    img.style.transition = animate ? 'transform .18s ease' : 'none';
    img.style.transform = 'translate(' + tx + 'px,' + ty + 'px) scale(' + s + ')';
    sync();
  }

  function step(dir) {
    userZoomed = true;
    var i = STEPS.indexOf(s);
    if (i < 0) i = STEPS.findIndex(function (v) { return v >= s; });
    var n = STEPS[Math.min(STEPS.length - 1, Math.max(0, i + dir))];
    setScale(n, true);
  }

  function sync() {
    if (!ov) return;
    var failed = ov.classList.contains('failed'), loading = ov.classList.contains('loading');
    btnZ.disabled = failed || loading || s >= MAX;
    btnO.disabled = failed || loading || s <= 1;
    btnR.disabled = failed || loading || s <= 1;
    badge.textContent = ar(s);
    badge.classList.toggle('on', !failed && !loading && s > 1);
    mini.classList.toggle('on', !failed && !loading && s >= 2);
    if (mini.classList.contains('on')) {
      var r = stage.getBoundingClientRect();
      var iw = img.clientWidth * s, ih = img.clientHeight * s;
      var vw = Math.min(1, r.width / iw), vh = Math.min(1, r.height / ih);
      var cx = Math.min(1 - vw, Math.max(0, (0.5 * iw - tx - r.width / 2) / iw));
      var cy = Math.min(1 - vh, Math.max(0, (0.5 * ih - ty - r.height / 2) / ih));
      var b = mini.querySelector('b');
      b.style.width = Math.max(10, vw * 85) + 'px';
      b.style.height = Math.max(10, vh * 96) + 'px';
      b.style.left = (cx * 85) + 'px';
      b.style.top = (cy * 96) + 'px';
    }
  }

  function ar(n) {
    return String(n).replace(/\d/g, function (d) { return '\u0660\u0661\u0662\u0663\u0664\u0665\u0666\u0667\u0668\u0669'[+d]; }) + '\u00d7';
  }

  function dist(a, b) { return Math.sqrt(Math.pow(a.x - b.x, 2) + Math.pow(a.y - b.y, 2)); }

  function down(e) {
    ptr[e.pointerId] = { x: e.clientX, y: e.clientY };
    var ids = Object.keys(ptr);
    if (ids.length === 1) drag = { x: e.clientX, y: e.clientY, tx: tx, ty: ty, id: e.pointerId, moved: false };
    if (ids.length === 2) { pinch = { d: dist(ptr[ids[0]], ptr[ids[1]]), s: s }; drag = null; }
  }

  function move(e) {
    if (!ptr[e.pointerId]) return;
    ptr[e.pointerId] = { x: e.clientX, y: e.clientY };
    var ids = Object.keys(ptr);
    if (ids.length === 2 && pinch) {
      var d = dist(ptr[ids[0]], ptr[ids[1]]);
      if (pinch.d > 0) { userZoomed = true; setScale(pinch.s * (d / pinch.d), false); }
      hideHint();
      return;
    }
    if (ids.length === 1 && drag && drag.id === e.pointerId) {
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (Math.abs(dx) + Math.abs(dy) > 6) drag.moved = true;
      if (s > 1) { setScale(s, false); tx = drag.tx + dx; ty = drag.ty + dy; clamp(); img.style.transform = 'translate(' + tx + 'px,' + ty + 'px) scale(' + s + ')'; hideHint(); }
    }
  }

  function hideHint() {
    if (!hintDone) { hintDone = true; hint.classList.remove('on'); }
  }

  function up(e) {
    delete ptr[e.pointerId];
    var ids = Object.keys(ptr);
    if (ids.length === 0) {
      if (drag && drag.id === e.pointerId && !drag.moved) {
        var now = Date.now();
        if (now - lastTap < 320) {
          var r = stage.getBoundingClientRect();
          var cx = e.clientX - r.left - r.width / 2, cy = e.clientY - r.top - r.height / 2;
          userZoomed = true;
          setScale(2.5, true);
          tx = -cx * (s - 1); ty = -cy * (s - 1); clamp();
          img.style.transform = 'translate(' + tx + 'px,' + ty + 'px) scale(' + s + ')';
          lastTap = 0;
        } else { lastTap = now; }
      }
      drag = null; pinch = null;
    } else if (ids.length === 1) {
      var k = ids[0];
      drag = { x: ptr[k].x, y: ptr[k].y, tx: tx, ty: ty, id: +k, moved: true };
      pinch = null;
    }
  }

  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || t.tagName !== 'IMG') return;
    if (ov && ov.contains(t)) return;
    var box = t.closest && t.closest('.xrim');
    if (!box) return;
    e.preventDefault();
    var card = box.closest('.attile') || box.parentElement;
    var nm = card ? (card.querySelector('b') || {}).textContent : '';
    open(t.currentSrc || t.src, (nm || '').trim());
  }, true);

  window.__XRVIEW_OPEN = open;
})();
