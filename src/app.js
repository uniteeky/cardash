'use strict';
const $ = s => document.querySelector(s);
const api = window.cardash;

const I18N = {
  en: {
    rec_start: '● Record', rec_stop: '■ Stop recording', rec_seg: 'Segment (min)', rec_max: 'Max storage (GB)', rec_folder: 'Open recordings folder', rec_auto: 'Start recording when the app opens',
    rec_hint: 'Dash-cam: records the camera in segments to the Videos\\CarDash folder. When the storage limit is reached the oldest CarDash recordings are deleted automatically. No audio is recorded.',
    t_yt: 'YouTube', yt_go: 'Go', yt_ph: 'Search or paste a YouTube link', yt_lock: 'Pause video while the car is moving', yt_blocked: 'Video is paused while driving. Stop the car to watch.', yt_hint: 'Needs internet (phone hotspot). Sign in once and it stays signed in.', yt_off: 'No internet connection.',
    s_alarm: 'Engine temperature alarm', s_alarmon: 'Loud alarm and full-screen warning', s_alarmt: 'Alarm at (°C)', s_alarmtest: 'Test alarm', al_title: 'ENGINE TEMPERATURE HIGH', al_msg: 'Pull over safely and switch off the engine', al_mute: 'Silence',
    l_decor: 'Decor (frame, LED bars, road + your car)', dc_yt: 'YouTube', dc_cam: 'Camera', dc_diag: 'Diagnostics', dc_set: 'Settings',
    l_analog: 'Analog (dials, clock, temp & fuel)', a_trip: 'TRIP', a_temp: 'TEMP', a_fuel: 'FUEL', a_rpm: 'x1000 RPM',
    l_cockpit: 'Cockpit (two gauges + center panel)', l_center: 'Digital center + LED bar', l_camaro: 'Camaro cluster (two big gauges + car)', s_col: 'Gauge colours (framed themes)', col_reset: 'Reset colours', col_hint: 'Applies to frame themes: change the gauge arcs, red zone, ticks, numbers, car glow, accent and background.', c_arc1: 'Arc start', c_arc2: 'Arc end', c_red: 'Red zone', c_glow: 'Car glow', c_tick: 'Ticks', c_num: 'Gauge numbers', c_val: 'Main value', c_unit: 'Unit text', c_accent: 'Accent / icons', c_bg: 'Background', c_needle: 'Needle', s_car: 'Car image', car_pick: 'Choose a car photo', car_cut: 'Remove the background automatically', car_reset: 'Use the theme car', car_hint: 'Any photo works. A plain background (studio, wall, dark) is cut out automatically; a PNG with a transparent background is used as is.', s_imp: 'Imported themes', th_import: 'Import theme file', th_apply: 'Use', th_remove: 'Delete', th_none: 'No imported themes yet', th_hint: 'File type: .cardashtheme. Import as many themes as you like, then pick one here. Choosing a built-in colour above switches back.', th_active: 'Active', th_ok: 'Theme imported: ', th_upd: 'Theme updated: ', th_err: 'Import failed: ', th_del: 'Delete this theme?', fs_btn: 'Full screen', s_yt: 'YouTube',
    m_scan: 'Scan all modules', m_misfire: 'Ignition health', m_hint: 'Scan all modules lists every control unit that answers (ECM, transmission, ABS, airbag...) with its fault codes; it takes about a minute with the engine off or idling. Ignition health shows misfire counts per cylinder, which points to a bad plug, coil or injector; it cannot measure the parts directly.',
    m_title: 'Control units', m_none: 'No faults', m_nodtc: 'Answers, but does not give codes', m_found: 'units found', m_mod: 'Unit', m_cyl: 'Cylinder', m_misnone: 'This car does not report misfire counters (Mode 06). Check fuel trims and codes P0300-P0308 instead.', m_misok: 'OK', m_misbad: 'High', m_mishint: 'A cylinder with a high count: check its coil and plug first, then its injector. Counts on all cylinders usually mean fuel or air problems.',
    t_data: 'Car data', d_scanall: 'Read everything the car supports', d_scanhint: 'Reads every standard value this car answers (works best with the engine running) and shows the raw bytes too. Save the report to share it.', d_scanning2: 'Reading...',
    ambient: 'OUTSIDE', cons: 'CONSUMPTION', avgcons: 'AVG CONSUMPTION', range: 'RANGE LEFT', trip: 'TRIP',
    s_fuel: 'Fuel and range', s_tank: 'Tank size (L)', s_afr: 'Air/fuel ratio (petrol 14.7)', s_fcorr: 'Consumption correction', s_tripreset: 'Reset trip',
    s_fuelhint: 'Consumption is calculated from the air-flow sensor (or the fuel-rate value if the car gives it) and speed; accuracy is roughly 10-15%. Calibrate at the pump: if the car used 40 L but the trip says 36 L, set the correction to 1.11. Range needs about 0.5 km of driving, and uses the fuel level and your average consumption.',
    t_cam: 'Camera', cam_btn: 'Camera', cam_pick: 'Choose camera', cam_start: 'Start', cam_stop: 'Stop', cam_full: 'Full screen', cam_close: 'Close', cam_mirror: 'Mirror image', cam_guides: 'Parking guide lines',
    cam_none: 'No camera found', cam_err: 'Could not open the camera: ',
    cam_hint: 'The rear camera must show up in Windows as a camera or video-capture device (USB capture dongle or a Wi-Fi/USB camera). Open it full screen with the Camera button or the R key, close it with Esc. Opening it automatically when you shift into reverse is not possible yet: standard OBD-II has no gear-position reading.',
    t_dash: 'Dashboard', t_live: 'Live data', t_diag: 'Diagnostics', t_set: 'Settings', t_log: 'Log',
    connect: 'Connect', disconnect: 'Disconnect', demo: 'Demo', c_name: 'Parameter', c_value: 'Value',
    live_hint: 'Tick what you want to read. Fewer items means faster updates.',
    scan: 'Scan car', clear: 'Clear codes', save: 'Save report',
    s_lang: 'Language', s_theme: 'Theme', s_accent: 'Accent color', s_bg: 'Background image', s_bgclear: 'Remove background',
    s_layout: 'Dashboard', l_classic: 'Big gauges', l_grid: 'Tile grid', s_redline: 'Redline (RPM)',
    s_units: 'Units', s_speed: 'Speed', s_temp: 'Temperature', s_conn: 'Connection', s_baud: 'Baud rate',
    s_conn_hint: 'Pair the ELM327 adapter in Windows Bluetooth settings first (PIN is usually 1234 or 0000). Windows then creates a COM port: pick it above. For USB or Wi-Fi-serial adapters pick their COM port too. Baud rate is ignored by Bluetooth adapters.',
    st_off: 'Disconnected', st_conn: 'Connecting...', st_on: 'Connected', st_demo: 'Demo', st_adapter: 'Adapter OK, car not responding', st_lost: 'Connection lost',
    no_ports: 'No COM ports found', pick_port: 'Pick a COM port first', auto_port: 'Auto (try all Bluetooth ports)',
    err_121: 'Windows could not reach the adapter over Bluetooth (error 121). Check: the adapter is plugged into the car and lit, the ignition is ON, RealDash or any other OBD app is fully closed, and the adapter is paired. If it still fails, remove the pairing in Windows Bluetooth settings and pair it again.',
    err_busy: 'The COM port is in use by another program. Close RealDash and any other OBD app, then try again.',
    err_missing: 'This COM port no longer exists (the adapter was unpaired or the number changed). Press the refresh button and pick the new port, or choose Auto.',
    err_noreply: 'The port opened but the adapter did not answer. It may be the Incoming port: choose Auto or the other COM port of the same adapter, and check the baud rate in Settings.',
    err_noports: 'No COM ports found. Pair the adapter in Windows Bluetooth settings first.',
    err_other: 'Connection failed: ',
    connecting_hint: 'Connecting... this can take up to a minute while Windows searches for the adapter.',
    ign_hint: 'The adapter answered but the car did not. Turn the ignition ON (engine running is not required) and press Connect again.',
    speed: 'SPEED', rpm: 'RPM', coolant: 'COOLANT', throttle: 'THROTTLE', load: 'LOAD', voltage: 'VOLTAGE', iat: 'INTAKE', fuel: 'FUEL', oil: 'OIL', map: 'MAP', maf: 'MAF', timing: 'TIMING',
    d_status: 'Status', d_mil: 'Check-engine lamp', d_on: 'ON', d_off: 'off', d_stored: 'Stored codes', d_pending: 'Pending codes', d_perm: 'Permanent codes',
    d_none: 'None', d_ready: 'Readiness monitors', d_done: 'Ready', d_notdone: 'Not ready', d_vin: 'VIN', d_volt: 'Battery voltage', d_scanning: 'Scanning...', d_scanned: 'Scan complete',
    d_connect_first: 'Connect to the car first.',
    clear_confirm: 'Clear all stored codes and turn off the check-engine lamp?\n\nThis also resets the readiness monitors and erases freeze-frame data. The codes come back if the fault is still present. Write the codes down first (Save report).',
    cleared: 'Codes cleared. Scan again to confirm.', clear_failed: 'Clear failed: ',
  },
  ar: {
    rec_start: '● تسجيل', rec_stop: '■ إيقاف التسجيل', rec_seg: 'طول المقطع (دقيقة)', rec_max: 'أقصى مساحة (جيجا)', rec_folder: 'فتح مجلد التسجيلات', rec_auto: 'ابدأ التسجيل عند فتح البرنامج',
    rec_hint: 'داش كام: يسجّل الكاميرا مقاطع في مجلد Videos\\CarDash. عند بلوغ حد المساحة تُحذف أقدم تسجيلات CarDash تلقائيًا. لا يُسجَّل صوت.',
    t_yt: 'يوتيوب', yt_go: 'اذهب', yt_ph: 'ابحث أو الصق رابط يوتيوب', yt_lock: 'إيقاف الفيديو أثناء حركة السيارة', yt_blocked: 'تم إيقاف الفيديو أثناء القيادة. أوقف السيارة للمشاهدة.', yt_hint: 'يحتاج إنترنت (هوتسبوت الجوال). سجّل الدخول مرة واحدة ويبقى محفوظًا.', yt_off: 'لا يوجد اتصال بالإنترنت.',
    s_alarm: 'تنبيه حرارة المحرك', s_alarmon: 'صوت عالٍ وتحذير على كامل الشاشة', s_alarmt: 'نبّهني عند (°م)', s_alarmtest: 'تجربة التنبيه', al_title: 'حرارة المحرك مرتفعة!', al_msg: 'أوقف السيارة بأمان وأطفئ المحرك', al_mute: 'إسكات',
    l_decor: 'ديكور (إطار، شرائط LED، طريق وسيارتك)', dc_yt: 'يوتيوب', dc_cam: 'الكاميرا', dc_diag: 'الفحص', dc_set: 'الإعدادات',
    l_analog: 'عقارب (عدادات وساعة وحرارة ووقود)', a_trip: 'الرحلة', a_temp: 'الحرارة', a_fuel: 'الوقود', a_rpm: '×1000 دورة',
    l_cockpit: 'كوكبيت (عدادان + لوحة وسطية)', l_center: 'رقمي في الوسط + شريط LED', l_camaro: 'كلستر كامارو (عدادان كبيران + السيارة)', s_col: 'ألوان العدادات (الثيمات ذات الإطار)', col_reset: 'إرجاع الألوان الأصلية', col_hint: 'تنطبق على ثيمات الإطار: غيّر ألوان قوس العداد ومنطقة الخطر والعلامات والأرقام وتوهج السيارة واللون المميز والخلفية.', c_arc1: 'بداية القوس', c_arc2: 'نهاية القوس', c_red: 'منطقة الخطر', c_glow: 'توهج السيارة', c_tick: 'علامات العداد', c_num: 'أرقام العداد', c_val: 'القيمة الرئيسية', c_unit: 'نص الوحدة', c_accent: 'اللون المميز / الأيقونات', c_bg: 'الخلفية', c_needle: 'الإبرة', s_car: 'صورة السيارة', car_pick: 'اختر صورة سيارة', car_cut: 'إزالة الخلفية تلقائيًا', car_reset: 'استخدام سيارة الثيم', car_hint: 'أي صورة تصلح. الخلفية البسيطة (استوديو أو جدار أو داكنة) تُقص تلقائيًا، وصورة PNG الشفافة تُستخدم كما هي.', s_imp: 'الثيمات المستوردة', th_import: 'استيراد ثيم', th_apply: 'استخدام', th_remove: 'حذف', th_none: 'لا توجد ثيمات مستوردة بعد', th_hint: 'نوع الملف: cardashtheme. استورد أي عدد من الثيمات ثم اختر واحدًا من هنا. اختيار لون جاهز من الأعلى يرجعك للثيم العادي.', th_active: 'مفعّل', th_ok: 'تم استيراد الثيم: ', th_upd: 'تم تحديث الثيم: ', th_err: 'فشل الاستيراد: ', th_del: 'حذف هذا الثيم؟', fs_btn: 'ملء الشاشة', s_yt: 'يوتيوب',
    m_scan: 'فحص كل الوحدات', m_misfire: 'صحة الاحتراق', m_hint: 'فحص كل الوحدات يعرض كل وحدة تحكم تردّ (المحرك، القير، ABS، الوسائد...) مع أعطالها، ويأخذ نحو دقيقة والمحرك مطفأ أو على السلانسية. صحة الاحتراق تعرض عدّاد الاحتراق الناقص لكل سلندر، وهذا يدل على شمعة أو كويل أو بخّاخ تالف، لكنه لا يقيس القطع مباشرة.',
    m_title: 'وحدات التحكم', m_none: 'لا أعطال', m_nodtc: 'تردّ لكن لا تعطي أكواد', m_found: 'وحدة', m_mod: 'الوحدة', m_cyl: 'السلندر', m_misnone: 'هذه السيارة لا تعرض عدّاد الاحتراق الناقص (Mode 06). راجع تصحيح الوقود وأكواد P0300-P0308.', m_misok: 'سليم', m_misbad: 'مرتفع', m_mishint: 'السلندر ذو العدّاد المرتفع: افحص الكويل والشمعة أولًا ثم البخّاخ. ارتفاعه في كل السلندرات يدل غالبًا على مشكلة وقود أو هواء.',
    t_data: 'بيانات السيارة', d_scanall: 'اقرأ كل ما تدعمه السيارة', d_scanhint: 'يقرأ كل القيم القياسية التي تردّ عليها السيارة (الأفضل والمحرك شغّال) ويعرض البايتات الخام أيضًا. احفظ التقرير لمشاركته.', d_scanning2: 'جارٍ القراءة...',
    ambient: 'الجو الخارجي', cons: 'الاستهلاك', avgcons: 'متوسط الاستهلاك', range: 'المسافة المتبقية', trip: 'مسافة الرحلة',
    s_fuel: 'الوقود والمسافة', s_tank: 'سعة الخزان (لتر)', s_afr: 'نسبة الهواء/الوقود (بنزين 14.7)', s_fcorr: 'معامل تصحيح الاستهلاك', s_tripreset: 'تصفير الرحلة',
    s_fuelhint: 'الاستهلاك محسوب من حسّاس تدفق الهواء (أو من قيمة صرف الوقود إن أعطتها السيارة) ومن السرعة، ودقته تقريبًا 10-15%. للمعايرة عند المحطة: إن صرفت السيارة 40 لترًا والرحلة تقول 36، اجعل المعامل 1.11. المسافة المتبقية تحتاج نحو نصف كيلومتر من القيادة، وتعتمد على مستوى الوقود ومتوسط استهلاكك.',
    t_cam: 'الكاميرا', cam_btn: 'الكاميرا', cam_pick: 'اختر الكاميرا', cam_start: 'تشغيل', cam_stop: 'إيقاف', cam_full: 'ملء الشاشة', cam_close: 'إغلاق', cam_mirror: 'قلب الصورة (مرآة)', cam_guides: 'خطوط المساعدة للرجوع',
    cam_none: 'لا توجد كاميرا', cam_err: 'تعذر فتح الكاميرا: ',
    cam_hint: 'يجب أن تظهر كاميرا الرجوع في ويندوز ككاميرا أو جهاز التقاط فيديو (محوّل USB أو كاميرا Wi-Fi/USB). افتحها بملء الشاشة من زر «الكاميرا» أو بالضغط على حرف R، وأغلقها بمفتاح Esc. الفتح التلقائي عند وضع الريفرس غير ممكن حاليًا: الـ OBD-II القياسي لا يعطي قراءة لوضع ناقل الحركة.',
    t_dash: 'اللوحة', t_live: 'البيانات الحيّة', t_diag: 'فحص السيارة', t_set: 'الإعدادات', t_log: 'السجل',
    connect: 'اتصال', disconnect: 'قطع الاتصال', demo: 'تجريبي', c_name: 'القياس', c_value: 'القيمة',
    live_hint: 'علّم ما تريد قراءته. كلما قلّت العناصر زادت سرعة التحديث.',
    scan: 'فحص السيارة', clear: 'مسح الأعطال', save: 'حفظ التقرير',
    s_lang: 'اللغة', s_theme: 'الثيم', s_accent: 'لون التمييز', s_bg: 'صورة الخلفية', s_bgclear: 'إزالة الخلفية',
    s_layout: 'اللوحة', l_classic: 'عدادات كبيرة', l_grid: 'مربعات', s_redline: 'الخط الأحمر (دورة)',
    s_units: 'الوحدات', s_speed: 'السرعة', s_temp: 'الحرارة', s_conn: 'الاتصال', s_baud: 'سرعة المنفذ (Baud)',
    s_conn_hint: 'اقرن محوّل ELM327 أولًا من إعدادات البلوتوث في ويندوز (الرقم السري غالبًا 1234 أو 0000). ينشئ ويندوز منفذ COM، فاختره من القائمة أعلاه. وكذلك لمحوّلات USB. سرعة المنفذ لا تؤثر على محوّلات البلوتوث.',
    st_off: 'غير متصل', st_conn: 'جارٍ الاتصال...', st_on: 'متصل', st_demo: 'تجريبي', st_adapter: 'المحوّل يعمل والسيارة لا تردّ', st_lost: 'انقطع الاتصال',
    no_ports: 'لا توجد منافذ COM', pick_port: 'اختر منفذ COM أولًا', auto_port: 'تلقائي (يجرّب كل منافذ البلوتوث)',
    err_121: 'ويندوز لم يستطع الوصول للمحوّل عبر البلوتوث (خطأ 121). تحقق من: المحوّل مركّب في السيارة ومضاء، والسيارة على وضع ON، وRealDash وأي برنامج OBD آخر مغلق تمامًا، والمحوّل مقرون. إن استمر الخطأ فاحذف الاقتران من إعدادات بلوتوث ويندوز وأعد اقترانه.',
    err_busy: 'منفذ COM مستخدم من برنامج آخر. أغلق RealDash وأي برنامج OBD آخر ثم أعد المحاولة.',
    err_missing: 'هذا المنفذ لم يعد موجودًا (أُلغي اقتران المحوّل أو تغيّر رقم المنفذ). اضغط زر التحديث واختر المنفذ الجديد أو اختر «تلقائي».',
    err_noreply: 'فُتح المنفذ لكن المحوّل لم يردّ. قد يكون منفذ Incoming: اختر «تلقائي» أو المنفذ الآخر لنفس المحوّل، وراجع سرعة المنفذ في الإعدادات.',
    err_noports: 'لا توجد منافذ COM. اقرن المحوّل أولًا من إعدادات بلوتوث ويندوز.',
    err_other: 'فشل الاتصال: ',
    connecting_hint: 'جارٍ الاتصال... قد يستغرق حتى دقيقة بينما يبحث ويندوز عن المحوّل.',
    ign_hint: 'المحوّل ردّ لكن السيارة لم تردّ. شغّل السيارة على وضع ON (لا يلزم تشغيل المحرك) ثم اضغط اتصال مرة أخرى.',
    speed: 'السرعة', rpm: 'الدورات', coolant: 'المبرّد', throttle: 'الخانق', load: 'الحمل', voltage: 'الجهد', iat: 'الشفط', fuel: 'الوقود', oil: 'الزيت', map: 'الضغط', maf: 'الهواء', timing: 'التوقيت',
    d_status: 'الحالة', d_mil: 'لمبة المحرك (Check Engine)', d_on: 'مضيئة', d_off: 'مطفأة', d_stored: 'الأعطال المخزّنة', d_pending: 'الأعطال المعلّقة', d_perm: 'الأعطال الدائمة',
    d_none: 'لا يوجد', d_ready: 'فحوصات الجاهزية', d_done: 'جاهز', d_notdone: 'غير مكتمل', d_vin: 'رقم الهيكل (VIN)', d_volt: 'جهد البطارية', d_scanning: 'جارٍ الفحص...', d_scanned: 'اكتمل الفحص',
    d_connect_first: 'اتصل بالسيارة أولًا.',
    clear_confirm: 'مسح كل الأعطال المخزّنة وإطفاء لمبة المحرك؟\n\nالمسح يعيد ضبط فحوصات الجاهزية ويمسح بيانات اللقطة المجمّدة. وتعود الأعطال إن بقي العطل موجودًا. دوّن الأكواد قبل المسح (حفظ التقرير).',
    cleared: 'تم مسح الأعطال. افحص مرة أخرى للتأكد.', clear_failed: 'فشل المسح: ',
  },
};

// ---- settings ---------------------------------------------------------------
const DEFAULTS = { tankL: 72, afr: 14.7, fcorr: 1, alarm: true, alarmT: 110, ytLock: true, camId: '', recMin: 5, recGb: 10, autoRec: false, camMirror: false, camGuides: true, lang: 'ar', theme: '', accent: '', bg: '', layout: 'classic', carImg: '', carCut: true, fcol: {}, userTheme: '', prevLayout: '', redline: 6500, uspeed: 'kmh', utemp: 'c', baud: '38400', live: [0x0C, 0x0D, 0x05, 0x11, 0x04, 0x42, 0x0F] };
let S = { ...DEFAULTS };
try { S = { ...DEFAULTS, ...JSON.parse(localStorage.getItem('cardash') || '{}') }; } catch (e) { /* use defaults */ }
if (!S.liveV2) { S.live = [...new Set([...S.live, 0x10, 0x2F, 0x46, 0x5E])]; S.liveV2 = true; try { localStorage.setItem('cardash', JSON.stringify(S)); } catch (e) { /* ignore */ } }
const save = () => { try { localStorage.setItem('cardash', JSON.stringify(S)); } catch (e) { /* ignore */ } };
const T = k => (I18N[S.lang] && I18N[S.lang][k]) || I18N.en[k] || k;

const THEMES = [['', '#19c3ff'], ['t-orange', '#ff8a1f'], ['t-ice', '#9fe8ff'], ['t-red', '#ff3b3b'], ['t-green', '#32e08a'], ['t-blue', '#2b6bff'], ['t-purple', '#b36bff'], ['t-gold', '#ffc933'], ['t-white', '#f2f2f2']];

function applyTheme() {
  document.body.className = S.theme;
  if (S.accent) document.body.style.setProperty('--accent', S.accent); else document.body.style.removeProperty('--accent');
  $('#bgimg').style.backgroundImage = S.bg ? `url("${S.bg}")` : 'none';
  $('#themes').innerHTML = '';
  for (const [cls, col] of THEMES) {
    const d = document.createElement('div');
    d.className = 'sw' + (!S.accent && !S.userTheme && cls === S.theme ? ' on' : '');
    d.style.background = col;
    d.onclick = () => { S.theme = cls; S.accent = ''; clearUserTheme(); save(); applyTheme(); };
    $('#themes').appendChild(d);
  }
  if (S.accent) $('#accent').value = S.accent;
}

function applyLang() {
  document.documentElement.lang = S.lang;
  document.documentElement.dir = S.lang === 'ar' ? 'rtl' : 'ltr';
  document.querySelectorAll('[data-i]').forEach(e => { e.textContent = T(e.dataset.i); });
  document.querySelectorAll('[data-ti]').forEach(e => { e.title = T(e.dataset.ti); });
  document.querySelectorAll('[data-ph]').forEach(e => { e.placeholder = T(e.dataset.ph); });
  setConnBtn();
  setPill(lastStatus);
  buildDash();
  buildLive();
  if (typeof renderThemeList === 'function' && document.getElementById('thlist')) renderThemeList();
}

// ---- units ------------------------------------------------------------------
function conv(key, v) {
  if (key === 'speed' && S.uspeed === 'mph') return v * 0.621371;
  if (['coolant', 'iat', 'oil', 'ambient'].includes(key) && S.utemp === 'f') return v * 9 / 5 + 32;
  return v;
}
function unitOf(key, def) {
  if (key === 'speed') return S.uspeed === 'mph' ? 'mph' : 'km/h';
  if (['coolant', 'iat', 'oil', 'ambient'].includes(key)) return S.utemp === 'f' ? '°F' : '°C';
  return def;
}
const PIDMETA = {};

// ---- gauges -----------------------------------------------------------------
const NS = 'http://www.w3.org/2000/svg';
const polar = (cx, cy, r, deg) => { const a = (deg - 90) * Math.PI / 180; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; };
const arc = (cx, cy, r, a0, a1) => {
  const [x0, y0] = polar(cx, cy, r, a0), [x1, y1] = polar(cx, cy, r, a1);
  return `M${x0.toFixed(1)} ${y0.toFixed(1)} A${r} ${r} 0 ${(a1 - a0) > 180 ? 1 : 0} 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`;
};
const mk = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; };

const A0 = 225, SWEEP = 270;
const gauges = {};

function makeGauge(key, { max, step, redFrom, small }) {
  const box = document.createElement('div');
  box.className = 'gauge' + (small ? ' small' : '');
  const svg = mk('svg', { viewBox: '0 -30 450 440' }, box);
  const cx = 225, cy = 210, r = 160;
  mk('path', { class: 'trk', d: arc(cx, cy, r, A0, A0 + SWEEP) }, svg);
  if (redFrom != null && redFrom < max) mk('path', { class: 'red', d: arc(cx, cy, r, A0 + SWEEP * redFrom / max, A0 + SWEEP) }, svg);
  const fg = mk('path', { class: 'fg', d: arc(cx, cy, r, A0, A0 + 0.01) }, svg);
  for (let v = 0; v <= max; v += step) {
    const ang = A0 + SWEEP * v / max;
    const [x0, y0] = polar(cx, cy, r + 20, ang), [x1, y1] = polar(cx, cy, r + 32, ang);
    mk('line', { class: 'tick', x1: x0, y1: y0, x2: x1, y2: y1 }, svg);
    const [tx, ty] = polar(cx, cy, r + 52, ang);
    const t = mk('text', { class: 'tl', x: tx, y: ty + 5 }, svg);
    t.textContent = small || max > 1000 ? (max >= 1000 ? v / 1000 : v) : v;
  }
  const val = mk('text', { class: 'val', x: cx, y: cy + 20 }, svg);
  const unit = mk('text', { class: 'unit', x: cx, y: cy + 52 }, svg);
  const lbl = mk('text', { class: 'lbl', x: cx, y: cy + 100 }, svg);
  lbl.textContent = T(key);
  const g = { key, box, fg, val, unit, max, redFrom, cur: 0, target: 0, cx, cy, r };
  gauges[key] = g;
  return g;
}

function animate() {
  for (const k in gauges) {
    const g = gauges[k];
    g.cur += (g.target - g.cur) * 0.22;
    if (Math.abs(g.target - g.cur) < 0.05) g.cur = g.target;
    const frac = Math.max(0.002, Math.min(1, g.cur / g.max));
    const a0 = g.a0 == null ? A0 : g.a0, sw = g.sweep == null ? SWEEP : g.sweep;
    g.fg.setAttribute('d', arc(g.cx, g.cy, g.r, a0, a0 + sw * frac));
    if (g.needle) g.needle.setAttribute('transform', `rotate(${(sw * frac).toFixed(2)} ${g.cx} ${g.cy})`);
    g.fg.classList.toggle('hot', g.redFrom != null && g.cur >= g.redFrom);
  }
  requestAnimationFrame(animate);
}

// ---- dashboard --------------------------------------------------------------
const TILE_KEYS = ['coolant', 'ambient', 'fuel', 'cons', 'avgcons', 'range', 'trip', 'throttle', 'load', 'voltage', 'iat', 'oil', 'map', 'maf', 'timing'];
const tiles = {};
const lastVals = {};

function speedMax() { return S.uspeed === 'mph' ? 180 : 280; }

// ---- Camaro cluster layout (used by the imported Camaro SS theme) ------------------------------------------
function buildCamaro() {
  const shell = document.createElement('div'); shell.className = 'camaro-shell';
  const g = document.createElement('div'); g.className = 'camaro-gauges';
  const mph = S.uspeed === 'mph';
  const sp = makeGauge('speed', { max: mph ? 160 : 240, step: 20, small: true });
  const rp = makeGauge('rpm', { max: 8000, step: 1000, redFrom: S.redline, small: true });
  const c = document.createElement('div'); c.className = 'camaro-center';
  c.innerHTML = '<div class="camaro-mark"></div><div class="camaro-info"><div class="clk" id="clk"></div><div class="dte" id="dte"></div></div>';
  const img = document.createElement('img'); img.className = 'camaro-car'; img.alt = ''; img.src = carSrc();
  c.appendChild(img);
  g.append(sp.box, c, rp.box);
  const aux = document.createElement('div'); aux.className = 'camaro-aux';
  shell.append(g, aux);
  return { shell, aux };
}

// ---- Frame layout (schema-2 themes): designed bezel image over live gauges, all in one 2560x1440-style SVG -------
let userFrame = null, frameSync = null;
const FICON = {
  temp: c => `<g fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><path d="M-8 -30v34a13 13 0 1 0 16 0v-34a8 8 0 0 0 -16 0z"/><path d="M-26 22q7 -7 13 0t13 0t13 0M-26 36q7 -7 13 0t13 0t13 0"/></g>`,
  fuel: c => `<g fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><rect x="-22" y="-32" width="32" height="64" rx="4"/><rect x="-15" y="-24" width="18" height="16" rx="2"/><path d="M10 -14h8a6 6 0 0 1 6 6v26a5 5 0 0 0 10 0v-30l-8 -8"/></g>`,
  batt: c => `<g fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><rect x="-34" y="-18" width="68" height="44" rx="5"/><path d="M-22 -18v-8h10v8M12 -18v-8h10v8M-24 4h12M18 -2v12M12 4h12"/></g>`,
  road: c => `<g fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><path d="M-12 -34l-24 68M12 -34l24 68"/><path d="M0 -30v12M0 -8v16M0 14v14" stroke-width="6"/></g>`,
  air: c => `<g fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round"><path d="M-30 -10h44a9 9 0 1 0 -9 -9M-30 6h56a9 9 0 1 1 -9 9M-30 22h30"/></g>`,
  none: () => '',
};

function buildFrame(F) {
  const FC = (k, def) => (S.fcol && S.fcol[k]) || def;
  const W = F.width, H = F.height, th = (el, t) => { el.textContent = t; return el; };
  const svg = mk('svg', { viewBox: `0 0 ${W} ${H}`, class: 'framesvg', preserveAspectRatio: 'xMidYMid meet' });
  const defs = mk('defs', {}, svg);
  defs.innerHTML = `<filter id="fglow" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="7" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
    <radialGradient id="fface" cx="50%" cy="45%" r="60%"><stop offset="0" stop-color="#10151c"/><stop offset="1" stop-color="#05070a"/></radialGradient>`;
  mk('rect', { x: 0, y: 0, width: W, height: H, fill: FC('bg', F.bg) }, svg);
  const out = { svg, tiles: {} };
  if (F.backdropData) { const bd = mk('image', { x: 0, y: 0, width: W, height: H, preserveAspectRatio: 'none', 'pointer-events': 'none' }, svg); bd.setAttribute('href', F.backdropData); }
  // car + floor glow
  if (F.car) {
    const c = { ...F.car, glow: FC('glow', F.car.glow) }, ch = c.w * (F.car.ratio || 0.64);
    const g = mk('g', {}, svg);
    g.innerHTML = `<defs><radialGradient id="fcg" cx="50%" cy="55%" r="55%"><stop offset="0" stop-color="${c.glow}" stop-opacity=".42"/><stop offset=".55" stop-color="${c.glow}" stop-opacity=".12"/><stop offset="1" stop-color="${c.glow}" stop-opacity="0"/></radialGradient></defs>
      <ellipse cx="${c.x}" cy="${c.y + ch * 0.12}" rx="${c.w * 0.62}" ry="${ch * 0.62}" fill="url(#fcg)"/>
      <ellipse cx="${c.x}" cy="${c.y + ch * 0.46}" rx="${c.w * 0.42}" ry="${ch * 0.07}" fill="#000" opacity=".55"/>`;
    const im = mk('image', { x: c.x - c.w / 2, y: c.y - ch / 2, width: c.w, height: ch, preserveAspectRatio: 'xMidYMid meet' }, g);
    im.setAttribute('href', carSrc());
  }
  // dials
  F.dials.forEach((d, i) => {
    const mph = d.key === 'speed' && S.uspeed === 'mph';
    const max = mph ? Math.round(d.max * 2 / 3) : d.max, red = d.key === 'rpm' ? S.redline : (d.red == null ? null : (mph ? Math.round(d.red * 2 / 3) : d.red));
    const a0 = d.start, sw = d.end - d.start, ar = d.r - 14, ang = v => a0 + sw * v / max;
    const gid = 'fgrad' + i, c1 = FC('arc1', d.c1), c2 = FC('arc2', d.c2), cred = FC('red', d.cred), ctk = FC('tick', d.tick), cnum = FC('num', d.numc), cval = FC('val', d.valc), cacc = FC('accent', null);
    const g = mk('g', { class: 'fdial' }, svg);
    let h = `<defs><linearGradient id="${gid}" gradientUnits="userSpaceOnUse" x1="${d.cx - d.r}" y1="${d.cy + d.r}" x2="${d.cx + d.r}" y2="${d.cy - d.r}"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient>
      <radialGradient id="fface${i}" cx="50%" cy="45%" r="60%"><stop offset="0" stop-color="${d.face1}"/><stop offset="1" stop-color="${d.face2}"/></radialGradient></defs>`;
    h += `<circle cx="${d.cx}" cy="${d.cy}" r="${d.r + 8}" fill="url(#fface${i})"/>`;
    if (d.ring) h += `<circle cx="${d.cx}" cy="${d.cy}" r="${d.r - d.ringw / 2}" fill="none" stroke="${d.ring}" stroke-width="${d.ringw}"/>`;
    if (d.arc) h += `<path d="${arc(d.cx, d.cy, ar, a0, a0 + sw)}" fill="none" stroke="${d.track}" stroke-width="${d.thick}"/>`;
    if (d.arc && red != null && red < max) h += `<path d="${arc(d.cx, d.cy, ar, ang(red), a0 + sw)}" fill="none" stroke="${cred}" stroke-width="${d.thick}" opacity=".9"/>`;
    for (const b of d.bands) h += `<path d="${arc(d.cx, d.cy, d.r - 10, ang(Math.min(b.from, max)), ang(Math.min(b.to, max)))}" fill="none" stroke="${b.color}" stroke-width="10"/>`;
    const minor = 5;
    if (d.ticks) for (let v = 0; v <= max + 1e-6; v += d.step / minor) {
      const isMajor = Math.abs(v / d.step - Math.round(v / d.step)) < 1e-6, a = ang(v), hot = red != null && v >= red - 1e-6;
      const [x0, y0] = polar(d.cx, d.cy, d.r - 40, a), [x1, y1] = polar(d.cx, d.cy, d.r - (isMajor ? 68 : 54), a);
      h += `<line x1="${x0.toFixed(1)}" y1="${y0.toFixed(1)}" x2="${x1.toFixed(1)}" y2="${y1.toFixed(1)}" stroke="${hot ? cred : (isMajor ? ctk : d.tick2)}" stroke-width="${isMajor ? 6 : 3}"/>`;
    }
    if (d.nums) for (let v = 0; v <= max + 1e-6; v += d.step) {
      const [x, y] = polar(d.cx, d.cy, d.r - 104, ang(v));
      h += `<text x="${x.toFixed(1)}" y="${(y + d.nsize / 3).toFixed(1)}" fill="${cnum}" font-size="${d.nsize}" font-style="italic" font-weight="600" text-anchor="middle">${Math.round(v / d.div)}</text>`;
    }
    h += `<circle cx="${d.cx}" cy="${d.cy}" r="${d.r * 0.5}" fill="#06080b" stroke="#141b23" stroke-width="3"/>`;
    g.innerHTML = h;
    const fg = mk('path', { d: arc(d.cx, d.cy, ar, a0, a0 + 0.01), fill: 'none', stroke: `url(#${gid})`, 'stroke-width': d.thick, 'stroke-linecap': 'butt', filter: 'url(#fglow)', class: 'fg' }, svg);
    if (d.style === 'needle' || !d.arc) fg.setAttribute('display', 'none');
    let needle = null;
    if (d.style === 'needle') {
      const [nx, ny] = polar(d.cx, d.cy, d.r - 58, a0), [bx, by] = polar(d.cx, d.cy, -40, a0);
      needle = mk('g', {}, svg);
      needle.innerHTML = `<line x1="${bx.toFixed(1)}" y1="${by.toFixed(1)}" x2="${nx.toFixed(1)}" y2="${ny.toFixed(1)}" stroke="${FC('needle', d.needlec)}" stroke-width="9" stroke-linecap="round" filter="url(#fglow)"/>`;
      mk('circle', { cx: d.cx, cy: d.cy, r: 30, fill: '#3a424c', stroke: '#8d99a6', 'stroke-width': 5 }, svg);
      mk('circle', { cx: d.cx, cy: d.cy, r: 10, fill: '#cfd6de' }, svg);
    } else if (d.needle !== false) {
      // short tapered needle that sweeps between the digits and the ticks (digits stay readable on top)
      const p = (rad, off) => polar(d.cx, d.cy, rad, a0 + off).map(n => n.toFixed(1)).join(',');
      const tip = p(d.r - 58, 0), r0 = d.r * 0.46;
      const [lx, ly] = polar(d.cx, d.cy, r0, a0 - 8), [rx, ry] = polar(d.cx, d.cy, r0, a0 + 8);
      needle = mk('g', {}, svg);
      needle.innerHTML = `<polygon points="${tip} ${lx.toFixed(1)},${ly.toFixed(1)} ${rx.toFixed(1)},${ry.toFixed(1)}" fill="${FC('needle', d.needlec)}" stroke="#000" stroke-opacity=".35" stroke-width="2" filter="url(#fglow)"/>`;
    }
    const val = mk('text', { x: d.cx, y: d.vy, 'text-anchor': 'middle', fill: cval, 'font-size': d.vsize, 'font-style': 'italic', 'font-weight': 800, 'letter-spacing': -3 }, svg);
    const unit = mk('text', { x: d.cx, y: d.uy, 'text-anchor': 'middle', fill: FC('unit', d.unitc), 'font-size': d.usize, 'font-weight': 600 }, svg);
    unit.textContent = d.unit;
    if (d.noval) { val.setAttribute('display', 'none'); unit.setAttribute('display', 'none'); }
    if (d.sub) th(mk('text', { x: d.cx, y: d.suby || d.uy + 90, 'text-anchor': 'middle', fill: '#7d8793', 'font-size': 34 }, svg), d.sub);
    gauges[d.key] = { key: d.key, box: svg, fg, needle, val, unit, max, redFrom: red, cur: 0, target: 0, cx: d.cx, cy: d.cy, r: ar, a0, sweep: sw, pad: d.pad };
  });
  // analog clock (drawn under the bezel like the dials)
  fx = null;
  if (F.aclock) {
    const k = F.aclock, g = mk('g', {}, svg); let h = `<defs><radialGradient id="facl" cx="50%" cy="45%" r="60%"><stop offset="0" stop-color="${k.face1}"/><stop offset="1" stop-color="${k.face2}"/></radialGradient></defs><circle cx="${k.cx}" cy="${k.cy}" r="${k.r + 8}" fill="url(#facl)"/>`;
    for (let i = 0; i < 60; i++) { const big = i % 5 === 0, [x1, y1] = polar(k.cx, k.cy, k.r - 8, i * 6), [x2, y2] = polar(k.cx, k.cy, k.r - (big ? 36 : 22), i * 6); h += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${k.tick}" stroke-width="${big ? 7 : 3}"/>`; }
    for (let i = 1; i <= 12; i++) { const [x, y] = polar(k.cx, k.cy, k.r - 82, i * 30); h += `<text x="${x.toFixed(1)}" y="${(y + 15).toFixed(1)}" text-anchor="middle" fill="${k.numc}" font-size="46" font-style="italic" font-weight="600">${i}</text>`; }
    g.innerHTML = h + `<text id="fcdate" x="${k.cx + k.r * 0.34}" y="${k.cy - 8}" text-anchor="middle" fill="${k.datec}" font-size="54" font-weight="500"></text><text id="fcmon" x="${k.cx + k.r * 0.34}" y="${k.cy + 36}" text-anchor="middle" fill="${k.datec}" font-size="34"></text>
      <g id="fch"><line x1="${k.cx}" y1="${k.cy + 30}" x2="${k.cx}" y2="${k.cy - k.r * 0.5}" stroke="${k.hand}" stroke-width="14" stroke-linecap="round"/></g>
      <g id="fcm"><line x1="${k.cx}" y1="${k.cy + 36}" x2="${k.cx}" y2="${k.cy - k.r * 0.74}" stroke="${k.hand}" stroke-width="9" stroke-linecap="round"/></g>
      <g id="fcs"><line x1="${k.cx}" y1="${k.cy + 50}" x2="${k.cx}" y2="${k.cy - k.r * 0.8}" stroke="${k.sec}" stroke-width="6" stroke-linecap="round"/></g><circle cx="${k.cx}" cy="${k.cy}" r="14" fill="${k.sec}"/>`;
    fx = { k };
  }
  // bezel
  const im = mk('image', { x: 0, y: 0, width: W, height: H, preserveAspectRatio: 'none', 'pointer-events': 'none' }, svg);
  im.setAttribute('href', F.imageData);
  // clock
  if (F.clock) {
    const c = F.clock;
    if (c.cover) mk('rect', { x: c.cover.x, y: c.cover.y, width: c.cover.w, height: c.cover.h, rx: c.cover.r, fill: c.cover.fill }, svg);
    const t = mk('text', { id: 'clk', x: c.x, y: c.y + c.size * 0.35, 'text-anchor': 'middle', fill: '#fff', 'font-size': c.size, 'font-weight': 800, 'letter-spacing': 3 }, svg);
    t.textContent = '';
  }
  if (F.week) {
    const w = F.week, ar = S.lang === 'ar', names = ar ? ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'] : ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'], order = ar ? [6, 5, 4, 3, 2, 1, 0] : [1, 2, 3, 4, 5, 6, 0], cw = w.w / 7, g = mk('g', {}, svg), today = new Date().getDay();
    order.forEach((di, i) => { const x = w.x - w.w / 2 + i * cw, on = di === today; if (on) mk('rect', { x: x + 4, y: w.y - w.size * 0.95, width: cw - 8, height: w.size * 1.35, rx: 6, fill: w.on }, g); th(mk('text', { x: x + cw / 2, y: w.y, 'text-anchor': 'middle', fill: on ? w.onTxt : w.txt, 'font-size': w.size, 'font-weight': 700 }, g), names[di]); });
  }
  if (F.signals) {
    const s = F.signals, mkArrow = (p, dir) => { const g = mk('g', { style: 'cursor:pointer', transform: `translate(${p.x} ${p.y}) scale(${dir} 1)` }, svg), z = s.size; g.innerHTML = `<rect x="${-z}" y="${-z}" width="${z * 2}" height="${z * 2}" fill="transparent"/><path d="M${z * .9} ${-z * .55} L${-z * .1} ${-z * .55} L${-z * .1} ${-z * .95} L${-z * .95} 0 L${-z * .1} ${z * .95} L${-z * .1} ${z * .55} L${z * .9} ${z * .55} Z" fill="${s.off}" stroke="${s.color}" stroke-opacity=".35" stroke-width="3"/>`; return g.querySelector('path'); };
    const L = mkArrow(s.left, 1), R = mkArrow(s.right, -1); let mode = 0;
    const paint = on => { L.setAttribute('fill', (mode & 1) && on ? s.color : s.off); R.setAttribute('fill', (mode & 2) && on ? s.color : s.off); L.style.filter = (mode & 1) && on ? 'drop-shadow(0 0 14px ' + s.color + ')' : ''; R.style.filter = (mode & 2) && on ? 'drop-shadow(0 0 14px ' + s.color + ')' : ''; };
    L.parentNode.onclick = () => { mode ^= 1; paint(true); }; R.parentNode.onclick = () => { mode ^= 2; paint(true); };
    clearInterval(frameBlink); let on = true; frameBlink = setInterval(() => { on = !on; paint(on); }, 480);
  }
  if (F.media) {
    const m = F.media, g = mk('g', {}, svg), z = m.size, c = m.color, has = !!(window.cardash && window.cardash.media);
    const icons = { note: `<path d="M${-z * .15} ${z * .5} V${-z * .5} L${z * .45} ${-z * .65} V${z * .3}" fill="none" stroke="${c}" stroke-width="6" stroke-linejoin="round"/><circle cx="${-z * .32}" cy="${z * .52}" r="${z * .2}" fill="none" stroke="${c}" stroke-width="6"/><circle cx="${z * .28}" cy="${z * .34}" r="${z * .2}" fill="none" stroke="${c}" stroke-width="6"/>`,
      prev: `<path d="M${z * .45} ${-z * .5} L${-z * .25} 0 L${z * .45} ${z * .5} Z M${-z * .45} ${-z * .5} V${z * .5}" fill="none" stroke="${c}" stroke-width="6" stroke-linejoin="round"/>`,
      play: `<circle r="${z * .78}" fill="none" stroke="${c}" stroke-width="6"/><path d="M${-z * .22} ${-z * .38} L${z * .42} 0 L${-z * .22} ${z * .38} Z" fill="none" stroke="${c}" stroke-width="6" stroke-linejoin="round"/>`,
      next: `<path d="M${-z * .45} ${-z * .5} L${z * .25} 0 L${-z * .45} ${z * .5} Z M${z * .45} ${-z * .5} V${z * .5}" fill="none" stroke="${c}" stroke-width="6" stroke-linejoin="round"/>`,
      loop: `<path d="M${-z * .5} ${-z * .1} V${-z * .25} Q${-z * .5} ${-z * .45} ${-z * .3} ${-z * .45} H${z * .45} M${z * .25} ${-z * .65} L${z * .5} ${-z * .45} L${z * .25} ${-z * .25} M${z * .5} ${z * .1} V${z * .25} Q${z * .5} ${z * .45} ${z * .3} ${z * .45} H${-z * .45} M${-z * .25} ${z * .25} L${-z * .5} ${z * .45} L${-z * .25} ${z * .65}" fill="none" stroke="${c}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>` };
    [['note', 'app'], ['prev', 'prev'], ['play', 'play'], ['next', 'next'], ['loop', 'loop']].forEach(([ic, cmd], i) => {
      const b = mk('g', { transform: `translate(${m.x + (i - 2) * m.gap} ${m.y})`, style: 'cursor:pointer', opacity: has ? 1 : 0.4 }, g);
      b.innerHTML = `<rect x="${-z}" y="${-z}" width="${z * 2}" height="${z * 2}" fill="transparent"/>${icons[ic]}`;
      b.onclick = () => { if (!has) return; b.setAttribute('opacity', .5); setTimeout(() => b.setAttribute('opacity', 1), 140); try { window.cardash.media(cmd); } catch (e) { /* ignore */ } };
    });
  }
  // tiles
  for (const t of F.tiles) {
    const g = mk('g', { class: 'ftile' }, svg);
    const cy = t.y + t.h / 2;
    g.innerHTML = `<rect x="${t.x}" y="${t.y}" width="${t.w}" height="${t.h}" rx="${t.r}"  fill="${t.fill}" fill-opacity=".92" stroke="${t.line}" stroke-width="3"/>
      <g transform="translate(${t.x + 74} ${cy})">${FICON[t.icon](FC('accent', t.accent))}</g>
      <text class="l" x="${t.x + (t.icon === 'none' ? 40 : 140)}" y="${t.y + 62}" fill="${t.lab}" font-size="38"></text>
      <text x="${t.x + (t.icon === 'none' ? 40 : 140)}" y="${t.y + 130}" fill="${t.txt}" font-size="68" font-weight="800"><tspan class="n">--</tspan><tspan class="u" dx="12" font-size="38" font-weight="600" fill="#9aa5b1"></tspan></text>`;
    g.querySelector('.l').textContent = T(t.key);
    out.tiles[t.key] = g;
  }
  // nav strips (the real tab/connect buttons live in the hidden header; these just drive them)
  if (F.nav) {
    const tabs = [...document.querySelectorAll('#tabs button')].filter(b => getComputedStyle(b).display !== 'none');
    const sync = [];
    if (F.nav.main) {
      const n = F.nav.main;
      const list = S.lang === 'ar' ? tabs.slice().reverse() : tabs;
      const wts = list.map(b => b.textContent.length * 16 + 52), tot = wts.reduce((a, b) => a + b, 0), k = (n.w - 16) / tot;
      let x = n.x + 8;
      mk('rect', { x: n.x, y: n.y, width: n.w, height: n.h, rx: n.r, fill: n.fill, stroke: n.line, 'stroke-width': 3 }, svg);
      list.forEach((b, i) => {
        const w = wts[i] * k, g = mk('g', { style: 'cursor:pointer' }, svg), on = b.dataset.tab === 'dash';
        mk('rect', { x: x + 3, y: n.y + 7, width: w - 6, height: n.h - 14, rx: n.r - 8, fill: on ? '#1a1013' : 'transparent', stroke: on ? FC('accent', n.accent) : 'none', 'stroke-width': 3 }, g);
        th(mk('text', { x: x + w / 2, y: n.y + n.h / 2 + 10, 'text-anchor': 'middle', fill: on ? '#fff' : '#aeb7c2', 'font-size': 28, 'font-weight': on ? 700 : 500 }, g), b.textContent);
        g.onclick = () => b.click();
        x += w;
      });
    }
    if (F.nav.side) {
      const n = F.nav.side;
      mk('rect', { x: n.x, y: n.y, width: n.w, height: n.h, rx: n.r, fill: n.fill, stroke: n.line, 'stroke-width': 3 }, svg);
      const mkBtn = (x, w, getTxt, target) => {
        const g = mk('g', { style: 'cursor:pointer' }, svg);
        mk('rect', { x, y: n.y + 10, width: w, height: n.h - 20, rx: 14, fill: '#10161d', stroke: '#2f3844', 'stroke-width': 2 }, g);
        const t = mk('text', { x: x + w / 2, y: n.y + n.h / 2 + 11, 'text-anchor': 'middle', fill: '#e8eef5', 'font-size': 26 }, g);
        g.onclick = () => $(target).click();
        sync.push(() => { t.textContent = getTxt(); });
      };
      mkBtn(n.x + 12, 168, () => $('#btnConnect').textContent, '#btnConnect');
      mkBtn(n.x + 188, 112, () => $('#btnDemo').textContent, '#btnDemo');
      const dot = mk('circle', { cx: n.x + 326, cy: n.y + n.h / 2, r: 10, fill: '#555' }, svg);
      const st = mk('text', { x: n.x + 344, y: n.y + n.h / 2 + 9, fill: '#cfd6de', 'font-size': 24 }, svg);
      sync.push(() => {
        const p = $('#pill');
        dot.setAttribute('fill', p.classList.contains('on') ? '#2fe36a' : p.classList.contains('warn') ? '#ffb020' : '#666');
        st.textContent = p.textContent.length > 9 ? p.textContent.slice(0, 9) : p.textContent;
      });
    }
    frameSync = () => sync.forEach(f => f());
    frameSync();
  } else frameSync = null;
  return out;
}
(function () {
  const b = document.createElement('button'); b.id = 'framemenu'; b.textContent = '☰'; b.setAttribute('aria-label', 'menu');
  b.onclick = () => document.body.classList.toggle('frame-peek');
  document.body.appendChild(b);
})();
function frameMode() {
  const act = document.querySelector('#tabs button.on');
  const on = S.layout === 'frame' && !!userFrame && (!act || act.dataset.tab === 'dash');
  document.body.classList.toggle('frame-dash', on); if (!on) document.body.classList.remove('frame-peek');
}

function buildDash() {
  const box = $('#dashbox');
  box.innerHTML = '';
  for (const k in gauges) delete gauges[k];
  for (const k in tiles) delete tiles[k];
  const row = document.createElement('div');
  row.className = 'gauges';
  let camaro = null, fobj = null;
  if (S.layout === 'frame' && userFrame) {
    row.className = 'gauges framerow';
    fobj = buildFrame(userFrame);
    row.append(fobj.svg);
    row.classList.add('framerow'); const bd = document.createElement('div'); bd.className = 'framebd'; bd.style.backgroundImage = `url(${userFrame.imageData})`; row.prepend(bd);
  } else if (S.layout === 'camaro') {
    row.className = 'gauges camaro-row';
    camaro = buildCamaro();
    row.append(camaro.shell);
  } else if (S.layout === 'decor') {
    row.className = 'gauges analog';
    row.append(buildDecor());
  } else if (S.layout === 'analog') {
    row.className = 'gauges analog';
    row.append(buildAnalog());
  } else if (S.layout === 'cockpit') {
    const sp = makeGauge('speed', { max: speedMax(), step: S.uspeed === 'mph' ? 30 : 40, small: true });
    const rp = makeGauge('rpm', { max: 8000, step: 1000, redFrom: S.redline, small: true });
    const mid = document.createElement('div'); mid.className = 'cockmid';
    mid.innerHTML = '<div class="clk" id="clk"></div><div class="dte" id="dte"></div><div class="mtiles"></div>';
    row.className = 'gauges cockpit';
    row.append(sp.box, mid, rp.box);
  } else if (S.layout === 'center') {
    const c = document.createElement('div'); c.className = 'digi';
    c.innerHTML = '<div class="ledbar"></div><div class="big"><span id="digspd">0</span><small id="digunit"></small></div><div class="dte" id="dte"></div><div class="clk" id="clk"></div>';
    const bar = c.querySelector('.ledbar');
    for (let i = 0; i < 32; i++) { const d = document.createElement('i'); bar.appendChild(d); }
    row.className = 'gauges';
    row.append(c);
  } else if (S.layout === 'classic') {
    const sp = makeGauge('speed', { max: speedMax(), step: S.uspeed === 'mph' ? 20 : 40 });
    const rp = makeGauge('rpm', { max: 8000, step: 1000, redFrom: S.redline });
    row.append(sp.box, rp.box);
  } else {
    const sp = makeGauge('speed', { max: speedMax(), step: S.uspeed === 'mph' ? 30 : 60, small: true });
    const rp = makeGauge('rpm', { max: 8000, step: 2000, redFrom: S.redline, small: true });
    row.append(sp.box, rp.box);
  }
  box.appendChild(row);
  const grid = document.createElement('div');
  grid.className = 'tiles';
  for (const k of TILE_KEYS) {
    const el = document.createElement('div');
    el.className = 'tile';
    el.innerHTML = '<div class="l"></div><div class="n">--</div><div class="u"></div>';
    el.querySelector('.l').textContent = T(k);
    grid.appendChild(el);
    tiles[k] = el;
  }
  box.appendChild(grid);
  if (fobj) {
    grid.className = 'tiles camaro-tiles';
    for (const k in fobj.tiles) tiles[k] = fobj.tiles[k];
  }
  if (camaro) {
    grid.className = 'tiles camaro-tiles';
    for (const k of ['ambient', 'coolant', 'fuel', 'voltage', 'trip']) {
      const el = tiles[k]; if (!el) continue;
      el.className = 'camaro-metric metric-' + k;
      camaro.aux.appendChild(el);
    }
  }
  const mt = box.querySelector('.mtiles');
  if (mt) for (const k of ['ambient', 'trip', 'range', 'cons']) if (tiles[k]) mt.appendChild(tiles[k]);
  clockTick();
  for (const k in lastVals) setValue(k, lastVals[k]);
  if (userFrame && S.layout === 'frame') for (const k of ['speed', 'rpm']) if (!(k in lastVals)) setValue(k, 0);
  for (const k of ['speed', 'rpm']) { const g = gauges[k]; if (g && !(userFrame && S.layout === 'frame')) g.unit.textContent = unitOf(k, 'rpm'); }
  frameMode();
}

// ---- analog layout: needle dials, analog clock, temperature and fuel gauges ----
const dials = {};
function pol(cx, cy, r, deg) { const a = (deg - 90) * Math.PI / 180; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; }
function addDial(svg, cx, cy, r, o) {
  const { key, min, max, step, lstep, start, sweep, fmtL, red, label, nr } = o;
  const g = mk('g', {}, svg);
  mk('circle', { cx, cy, r: r + 8, class: 'dface' }, g);
  if (red != null) { const [x0, y0] = pol(cx, cy, r - 2, start + sweep * (red - min) / (max - min)), [x1, y1] = pol(cx, cy, r - 2, start + sweep); mk('path', { d: `M${x0} ${y0} A${r - 2} ${r - 2} 0 0 1 ${x1} ${y1}`, class: 'dred', 'stroke-width': Math.max(4, r / 18) }, g); }
  for (let v = min; v <= max + 1e-9; v += step) {
    const ang = start + sweep * (v - min) / (max - min), major = Math.abs((v - min) % lstep) < 1e-9;
    const [x0, y0] = pol(cx, cy, r - (major ? r * .14 : r * .07), ang), [x1, y1] = pol(cx, cy, r, ang);
    mk('line', { x1: x0, y1: y0, x2: x1, y2: y1, class: major ? 'dtick maj' : 'dtick', 'stroke-width': major ? Math.max(2, r / 40) : 1.2 }, g);
    if (major) { const [tx, ty] = pol(cx, cy, r - r * .27, ang); const t = mk('text', { x: tx, y: ty, class: 'dnum', 'font-size': Math.max(9, r / 7) }, g); t.textContent = fmtL ? fmtL(v) : v; }
  }
  if (label) { const t = mk('text', { x: cx, y: cy + r * .5, class: 'dlbl', 'font-size': Math.max(9, r / 8) }, g); t.textContent = label; }
  const needle = mk('g', { class: 'needle', style: `transform-origin:${cx}px ${cy}px;transform:rotate(${start}deg)` }, g);
  mk('line', { x1: cx, y1: cy + r * .18, x2: cx, y2: cy - (nr || r * .88), class: 'dneedle', 'stroke-width': Math.max(2.5, r / 22) }, needle);
  mk('circle', { cx, cy, r: Math.max(4, r / 14), class: 'dhub' }, g);
  (dials[key] = dials[key] || []).push({ needle, min, max, start, sweep });
  return g;
}
function dialUpdate(key, v) {
  for (const d of dials[key] || []) {
    const f = Math.max(0, Math.min(1, (v - d.min) / (d.max - d.min)));
    d.needle.style.transform = `rotate(${d.start + d.sweep * f}deg)`;
  }
}
// rear view of the owner's car (orange body, black roof, black wheels) - original vector drawing, no badges or plate
const CAR_SVG = `<svg viewBox="0 0 300 170" class="decocar">
<defs><linearGradient id="cb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff7a2e"/><stop offset=".6" stop-color="#e2501a"/><stop offset="1" stop-color="#9c2f0c"/></linearGradient>
<linearGradient id="cg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a3340"/><stop offset="1" stop-color="#0a0e14"/></linearGradient>
<radialGradient id="cs"><stop offset="0" stop-color="#000" stop-opacity=".7"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient></defs>
<ellipse cx="150" cy="158" rx="140" ry="12" fill="url(#cs)"/>
<rect x="22" y="104" width="30" height="50" rx="8" fill="#0b0b0d"/><rect x="248" y="104" width="30" height="50" rx="8" fill="#0b0b0d"/>
<rect x="30" y="112" width="14" height="34" rx="5" fill="#1c1d22"/><rect x="256" y="112" width="14" height="34" rx="5" fill="#1c1d22"/>
<path d="M62 62 Q150 36 238 62 L250 92 L50 92Z" fill="#101419"/>
<path d="M72 64 Q150 44 228 64 L236 88 L64 88Z" fill="url(#cg)"/>
<path d="M60 56 Q150 30 240 56" stroke="#15181d" stroke-width="7" fill="none" stroke-linecap="round"/>
<path d="M58 92 L242 92 Q272 94 276 118 L278 138 Q278 150 262 150 L38 150 Q22 150 22 138 L24 118 Q28 94 58 92Z" fill="url(#cb)"/>
<path d="M36 96 Q150 84 264 96" stroke="#101216" stroke-width="6" fill="none" stroke-linecap="round"/>
<path d="M30 108 H100 L98 122 H30Z" fill="#7a0d0d"/><path d="M270 108 H200 L202 122 H270Z" fill="#7a0d0d"/>
<path d="M34 111 H96 L95 118 H34Z" fill="#ff2b2b" class="tl"/><path d="M266 111 H204 L205 118 H266Z" fill="#ff2b2b" class="tl"/>
<path d="M38 134 Q150 124 262 134 L266 150 H34Z" fill="#14161a"/>
<ellipse cx="82" cy="146" rx="12" ry="5" fill="#2a2c31" stroke="#777" stroke-width="2"/><ellipse cx="218" cy="146" rx="12" ry="5" fill="#2a2c31" stroke="#777" stroke-width="2"/>
<rect x="116" y="124" width="68" height="16" rx="3" fill="#d9531d" stroke="#0d0f12" stroke-width="2"/>
</svg>`;
function buildDecor() {
  for (const k in dials) delete dials[k];
  const mph = S.uspeed === 'mph';
  const w = document.createElement('div'); w.className = 'decor';
  const bars = side => `<div class="vbar ${side}">${Array.from({ length: 14 }, (_, i) => `<i style="--c:hsl(${Math.round(i * 9)} 90% 52%)"></i>`).join('')}</div>`;
  w.innerHTML = `<div class="dframe"></div>${bars('l')}${bars('r')}
    <div class="dtop"><span id="clk" class="clk"></span><span id="dte" class="dte"></span><span class="dt" id="dectemp"></span></div>
    <div class="dleft"></div><div class="dmid"><svg viewBox="0 0 300 170" class="road"><path d="M120 0 L180 0 L300 170 L0 170Z" fill="#0c1016"/><path d="M118 0 L2 170 M182 0 L298 170" stroke="var(--accent)" stroke-opacity=".5" stroke-width="2" fill="none"/><path class="dash" d="M150 0 V170" stroke="#e8eef5" stroke-width="3" stroke-dasharray="14 18" fill="none"/></svg><img class="decocar" src="${carSrc()}" alt=""></div><div class="dright"></div>
    <div class="dnav">${[['yt', 'dc_yt', '▶'], ['cam', 'dc_cam', '◉'], ['diag', 'dc_diag', '✚'], ['set', 'dc_set', '⚙']].map(([t, k, i]) => `<button data-go="${t}"><b>${i}</b><span>${T(k)}</span></button>`).join('')}</div>`;
  const sl = mk('svg', { viewBox: '0 0 450 450' }); w.querySelector('.dleft').appendChild(sl);
  addDial(sl, 225, 235, 185, { key: 'speed', min: 0, max: mph ? 140 : 240, step: mph ? 5 : 10, lstep: 20, start: -135, sweep: 270, red: mph ? 110 : 180 });
  addDial(sl, 225, 190, 56, { key: 'rpm', min: 0, max: 8, step: 0.5, lstep: 1, start: -135, sweep: 270, red: S.redline / 1000, label: T('a_rpm') });
  const sv = mk('text', { x: 225, y: 340, class: 'dbig', id: 'anaspd' }, sl); sv.textContent = '0';
  const su = mk('text', { x: 225, y: 372, class: 'dlbl', 'font-size': 20, id: 'anaunit' }, sl); su.textContent = mph ? 'mph' : 'km/h';
  const rs = mk('svg', { viewBox: '0 0 450 450' }); w.querySelector('.dright').appendChild(rs); drawClock(rs);
  w.querySelectorAll('[data-go]').forEach(b => { b.onclick = () => document.querySelector(`button[data-tab="${b.dataset.go}"]`).click(); });
  return w;
}
function decorUpdate(key, v) {
  const lit = (side, f) => { const b = document.querySelector('.vbar.' + side); if (!b) return; const n = b.children.length, on = Math.round(Math.max(0, Math.min(1, f)) * n); for (let i = 0; i < n; i++) b.children[n - 1 - i].classList.toggle('on', i < on); };
  if (key === 'rpm') lit('l', v / 8000);
  if (key === 'fuel') lit('r', v / 100);
  if (key === 'coolant') { const e = $('#dectemp'); if (e) e.textContent = Math.round(v) + unitOf('coolant', '°C'); }
  if (key === 'speed') { const d = document.querySelector('.road .dash'); if (d) { d.style.animationDuration = Math.max(.15, 1.6 - raw2(v) / 90) + 's'; d.style.animationPlayState = v > 1 ? 'running' : 'paused'; } }
}
const raw2 = v => Math.min(v, 140);
function drawClock(rs) {
  mk('circle', { cx: 225, cy: 225, r: 193, class: 'dface' }, rs);
  for (let i = 0; i < 60; i++) { const [x0, y0] = pol(225, 225, i % 5 ? 178 : 168, i * 6), [x1, y1] = pol(225, 225, 185, i * 6); mk('line', { x1: x0, y1: y0, x2: x1, y2: y1, class: i % 5 ? 'dtick' : 'dtick maj', 'stroke-width': i % 5 ? 1.2 : 3.5 }, rs); }
  for (let h = 1; h <= 12; h++) { const [x, y] = pol(225, 225, 140, h * 30); const t = mk('text', { x, y, class: 'dnum', 'font-size': 34 }, rs); t.textContent = h; }
  const hh = mk('line', { x1: 225, y1: 245, x2: 225, y2: 135, class: 'chand', 'stroke-width': 10, id: 'hh', style: 'transform-origin:225px 225px' }, rs);
  const mm = mk('line', { x1: 225, y1: 250, x2: 225, y2: 80, class: 'chand', 'stroke-width': 6, id: 'mm', style: 'transform-origin:225px 225px' }, rs);
  const ss = mk('line', { x1: 225, y1: 255, x2: 225, y2: 60, class: 'dneedle', 'stroke-width': 3, id: 'ss', style: 'transform-origin:225px 225px' }, rs);
  mk('circle', { cx: 225, cy: 225, r: 10, class: 'dhub' }, rs);
  const dd = mk('text', { x: 225, y: 300, class: 'dlbl', 'font-size': 22, id: 'cdate' }, rs);
}
function buildAnalog() {
  for (const k in dials) delete dials[k];
  const wrap = document.createElement('div'); wrap.className = 'anawrap';
  const mph = S.uspeed === 'mph', f = S.utemp === 'f';
  // left: speedometer with the rev dial inside
  const L = document.createElement('div'); L.className = 'anabox';
  const sl = mk('svg', { viewBox: '0 0 450 450' }); L.appendChild(sl);
  addDial(sl, 225, 235, 185, { key: 'speed', min: 0, max: mph ? 140 : 240, step: mph ? 5 : 10, lstep: mph ? 20 : 20, start: -135, sweep: 270, red: mph ? 110 : 180 });
  addDial(sl, 225, 190, 56, { key: 'rpm', min: 0, max: 8, step: 0.5, lstep: 1, start: -135, sweep: 270, red: S.redline / 1000, label: T('a_rpm') });
  const sv = mk('text', { x: 225, y: 340, class: 'dbig', id: 'anaspd' }, sl); sv.textContent = '0';
  const su = mk('text', { x: 225, y: 372, class: 'dlbl', 'font-size': 20, id: 'anaunit' }, sl); su.textContent = mph ? 'mph' : 'km/h';
  const tb = document.createElement('div'); tb.className = 'tripbox'; tb.innerHTML = `<small>${T('a_trip')}</small><b id="tripbox">0.0 km</b>`;
  L.appendChild(tb);
  // center: temperature + fuel dials and the info tiles
  const C = document.createElement('div'); C.className = 'anacenter';
  const cs = mk('svg', { viewBox: '0 0 420 200' }); C.appendChild(cs);
  addDial(cs, 105, 100, 85, { key: 'coolant', min: f ? 104 : 40, max: f ? 266 : 130, step: f ? 18 : 10, lstep: f ? 54 : 30, start: -100, sweep: 200, red: f ? 230 : 110, label: T('a_temp') });
  addDial(cs, 315, 100, 85, { key: 'fuel', min: 0, max: 100, step: 12.5, lstep: 50, start: -100, sweep: 200, fmtL: v => v === 0 ? 'E' : v === 50 ? '½' : 'F', red: null, label: T('a_fuel') });
  for (const [x, id] of [[105, 'anatemp'], [315, 'anafuel']]) { const t = mk('text', { x, y: 170, class: 'dro', id }, cs); t.textContent = '--'; }
  const clk = document.createElement('div'); clk.className = 'clk'; clk.id = 'clk'; C.appendChild(clk);
  const dte = document.createElement('div'); dte.className = 'dte'; dte.id = 'dte'; C.appendChild(dte);
  const mt = document.createElement('div'); mt.className = 'mtiles'; C.appendChild(mt);
  // right: analog clock
  const R = document.createElement('div'); R.className = 'anabox';
  const rs = mk('svg', { viewBox: '0 0 450 450' }); R.appendChild(rs);
  drawClock(rs);
  wrap.append(L, C, R);
  return wrap;
}
let fx = null, frameBlink = 0;
function frameClock() {
  if (!fx) return; const k = fx.k, n = new Date(), s = n.getSeconds(), m = n.getMinutes() + s / 60, hr = (n.getHours() % 12) + m / 60, set = (id, deg) => { const e = document.getElementById(id); if (e) e.setAttribute('transform', `rotate(${deg} ${k.cx} ${k.cy})`); };
  set('fch', hr * 30); set('fcm', m * 6); set('fcs', s * 6);
  const d = document.getElementById('fcdate'), mo = document.getElementById('fcmon'); if (d) d.textContent = n.getDate(); if (mo) mo.textContent = n.toLocaleDateString(S.lang === 'ar' ? 'ar-KW' : 'en-GB', { month: 'long' });
}
setInterval(frameClock, 1000);
function analogClock() {
  frameClock();
  const h = $('#hh'); if (!h) return;
  const n = new Date(), s = n.getSeconds(), m = n.getMinutes() + s / 60, hr = (n.getHours() % 12) + m / 60;
  h.style.transform = `rotate(${hr * 30}deg)`; $('#mm').style.transform = `rotate(${m * 6}deg)`; $('#ss').style.transform = `rotate(${s * 6}deg)`;
  const cd = $('#cdate'); if (cd) cd.textContent = n.toLocaleDateString(S.lang === 'ar' ? 'ar-KW' : 'en-GB', { day: 'numeric', month: 'short' });
}
setInterval(analogClock, 1000);

function clockTick() {
  analogClock();
  const c = $('#clk'), d = $('#dte'), now = new Date();
  if (c) c.textContent = now.toLocaleTimeString(S.lang === 'ar' ? 'ar-KW-u-nu-latn' : 'en-GB', { hour: '2-digit', minute: '2-digit', hour12: false });
  if (d) d.textContent = now.toLocaleDateString(S.lang === 'ar' ? 'ar-KW' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
}
setInterval(clockTick, 5000);
function digitalUpdate(key, v) {
  decorUpdate(key, key === 'speed' ? raw2(v) : v);
  if (key === 'coolant') { const e = $('#anatemp'); if (e) e.textContent = Math.round(v) + unitOf('coolant', '°C'); }
  if (key === 'fuel') { const e = $('#anafuel'); if (e) e.textContent = Math.round(v) + '%'; }
  if (dials[key]) dialUpdate(key, key === 'rpm' ? v / 1000 : v);
  if (key === 'speed') { const e = $('#anaspd'); if (e) { e.textContent = Math.round(v); $('#anaunit').textContent = unitOf('speed', 'rpm'); } }
  if (key === 'speed') { const e = $('#digspd'); if (e) { e.textContent = Math.round(v); $('#digunit').textContent = unitOf('speed', 'rpm'); } }
  if (key === 'rpm') {
    const bar = document.querySelector('.ledbar'); if (!bar) return;
    const n = bar.children.length, on = Math.round(Math.min(1, v / 8000) * n), red = Math.round(S.redline / 8000 * n);
    for (let i = 0; i < n; i++) bar.children[i].className = i < on ? (i >= red ? 'on red' : 'on') : '';
  }
}

function fmt(key, v) {
  if (v == null) return '--';
  const d = (key === 'voltage' || key === 'maf') ? 1 : 0;
  return v.toFixed(d);
}

function setValue(key, raw) {
  lastVals[key] = raw;
  if (key === 'speed' || key === 'maf' || key === 'fuelrate') tripTick();
  const v = conv(key, raw);
  digitalUpdate(key, v);
  if (key === 'coolant') alarmCheck(raw);
  if (key === 'speed') ytGuard(raw);
  const g = gauges[key];
  if (g) { g.target = v; g.val.textContent = g.pad ? String(Math.max(0, Math.round(v))).padStart(g.pad, '0') : fmt(key, v); g.unit.textContent = unitOf(key, 'rpm'); if (key === 'rpm') g.unit.textContent = 'RPM'; }
  const t = tiles[key];
  if (t) {
    t.querySelector('.n').textContent = fmt(key, v);
    t.querySelector('.u').textContent = unitOf(key, (PIDMETA[key] || {}).unit || '');
    t.classList.toggle('warn', (key === 'coolant' && raw >= 110) || (key === 'voltage' && (raw < 11.5 || raw > 15.2)));
  }
  const row = liveRows[key];
  if (row) row.textContent = fmt(key, v) + ' ' + unitOf(key, (PIDMETA[key] || {}).unit || '');
}

// ---- derived fuel figures ---------------------------------------------------
const trip = { fuelL: 0, km: 0, t: 0 };
function setDerived(key, v, dec, unit) {
  const t = tiles[key]; if (!t) return;
  t.querySelector('.n').textContent = v == null || !isFinite(v) ? '--' : v.toFixed(dec);
  t.querySelector('.u').textContent = unit;
}
function tripTick() {
  const now = Date.now();
  const dt = trip.t ? (now - trip.t) / 1000 : 0;
  trip.t = now;
  const sp = lastVals.speed;
  let lps = null; // litres of fuel per second
  if (lastVals.fuelrate != null) lps = lastVals.fuelrate / 3600;
  else if (lastVals.maf != null) lps = lastVals.maf / ((S.afr || 14.7) * 745);
  if (lps == null || sp == null) return;
  lps *= S.fcorr || 1;
  if (dt > 0 && dt < 5) { trip.fuelL += lps * dt; trip.km += sp / 3600 * dt; }
  const inst = sp >= 3 ? lps * 3600 / sp * 100 : null;
  setDerived('cons', inst != null ? inst : lps * 3600, 1, inst != null ? 'L/100km' : 'L/h');
  const avg = trip.km >= 0.5 ? trip.fuelL / trip.km * 100 : null;
  setDerived('avgcons', avg, 1, 'L/100km');
  const range = (lastVals.fuel != null && avg) ? (lastVals.fuel / 100 * (S.tankL || 72)) / avg * 100 : null;
  setDerived('range', range, 0, 'km');
  setDerived('trip', trip.km, 1, 'km');
  const tbx = $('#tripbox'); if (tbx) tbx.textContent = trip.km.toFixed(1) + ' km';
}

// ---- live table -------------------------------------------------------------
const liveRows = {};
let pidList = [];
function buildLive() {
  const tb = $('#livetable tbody');
  tb.innerHTML = '';
  for (const k in liveRows) delete liveRows[k];
  for (const p of pidList) {
    const tr = document.createElement('tr');
    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.checked = S.live.includes(p.id);
    cb.onchange = () => {
      S.live = cb.checked ? [...new Set([...S.live, p.id])] : S.live.filter(x => x !== p.id);
      save(); api.setLive(S.live);
    };
    const td0 = document.createElement('td'); td0.appendChild(cb);
    const td1 = document.createElement('td'); td1.textContent = p[S.lang] || p.en;
    const td2 = document.createElement('td'); td2.className = 'v'; td2.textContent = lastVals[p.key] != null ? fmt(p.key, conv(p.key, lastVals[p.key])) + ' ' + unitOf(p.key, p.unit) : '--';
    tr.append(td0, td1, td2);
    tb.appendChild(tr);
    liveRows[p.key] = td2;
  }
}

// ---- connection -------------------------------------------------------------
let lastStatus = { state: 'disconnected' };
let connected = false;
function setConnBtn() { $('#btnConnect').textContent = connected ? T('disconnect') : T('connect'); if (frameSync) frameSync(); }

function setPill(st) {
  lastStatus = st;
  const p = $('#pill');
  let cls = 'off', txt = T('st_off');
  if (st.state === 'connecting') { cls = 'warn'; txt = T('st_conn'); }
  else if (st.state === 'connected') { cls = 'on'; txt = st.info && st.info.demo ? T('st_demo') : T('st_on'); if (st.info && st.info.voltage) txt += '  ' + st.info.voltage + 'V'; }
  else if (st.state === 'adapter-only') { cls = 'warn'; txt = T('st_adapter'); }
  else if (st.state === 'lost') { cls = 'warn'; txt = T('st_lost'); }
  p.className = 'pill ' + cls;
  p.textContent = txt;
  p.title = st.message || (st.state === 'adapter-only' ? T('ign_hint') : '');
  connected = ['connected', 'adapter-only', 'connecting'].includes(st.state);
  setConnBtn();
  if (frameSync) frameSync();
}

async function loadPorts() {
  const list = await api.ports();
  const sel = $('#port');
  const prev = sel.value || S.lastPort || 'auto';
  sel.innerHTML = '';
  const a = document.createElement('option'); a.value = 'auto'; a.textContent = T('auto_port'); sel.appendChild(a);
  for (const p of list) { const o = document.createElement('option'); o.value = p.path; o.textContent = p.label.includes(p.path) ? p.label : p.label + ' (' + p.path + ')'; sel.appendChild(o); }
  sel.value = [...sel.options].some(o => o.value === prev) ? prev : 'auto';
}

function errText(r) {
  const k = 'err_' + (r.code || 'other');
  return T(k) + (r.code === 'other' || !I18N.en[k] ? ' ' + r.error : '');
}

async function doConnect(demo) {
  if (connected) { await api.disconnect(); return; }
  const port = $('#port').value || 'auto';
  await api.setLive(S.live);
  $('#diagmsg').textContent = '';
  if (!demo) { S.lastPort = port; save(); }
  setPill({ state: 'connecting', message: T('connecting_hint') });
  const r = await api.connect(demo ? { demo: true } : { port, baud: parseInt(S.baud, 10) });
  if (!r.ok) alert(errText(r));
  else if (!r.info.carConnected) alert(T('ign_hint'));
  else if (r.info.port && !demo) { await loadPorts(); $('#port').value = r.info.port; S.lastPort = r.info.port; save(); }
}

// ---- diagnostics ------------------------------------------------------------
let lastReport = null;
async function codeRows(list) {
  if (!list.length) return `<div class="mut">${T('d_none')}</div>`;
  let h = '';
  for (const c of list) h += `<div class="code"><b>${c}</b><span>${esc(await api.describe(c, S.lang))}</span></div>`;
  return h;
}
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

async function scan() {
  const msg = $('#diagmsg');
  if (!connected) { msg.textContent = T('d_connect_first'); return; }
  msg.textContent = T('d_scanning');
  const r = await api.diagnose();
  if (!r.ok) { msg.textContent = r.error; return; }
  msg.textContent = T('d_scanned');
  lastReport = r;
  const rd = r.readiness;
  let html = '';
  html += `<div class="card"><h3>${T('d_status')}</h3>
    <div class="row"><span>${T('d_mil')}</span><span class="mil ${rd && rd.mil ? 'on' : 'off'}">${rd ? (rd.mil ? T('d_on') : T('d_off')) : '--'}</span></div>
    <div class="row"><span>${T('d_vin')}</span><span dir="ltr">${esc(r.vin || '--')}</span></div>
    <div class="row"><span>${T('d_volt')}</span><span dir="ltr">${r.voltage != null ? r.voltage + ' V' : '--'}</span></div></div>`;
  html += `<div class="card"><h3>${T('d_stored')} (${r.stored.length})</h3>${await codeRows(r.stored)}</div>`;
  html += `<div class="card"><h3>${T('d_pending')} (${r.pending.length})</h3>${await codeRows(r.pending)}</div>`;
  html += `<div class="card"><h3>${T('d_perm')} (${r.permanent.length})</h3>${await codeRows(r.permanent)}</div>`;
  if (rd) {
    html += `<div class="card"><h3>${T('d_ready')}</h3>` + rd.monitors.map(m =>
      `<div class="row"><span>${esc(m[S.lang] || m.en)}</span><span class="${m.ready ? 'ok' : 'bad'}">${m.ready ? T('d_done') : T('d_notdone')}</span></div>`).join('') + '</div>';
  }
  $('#diagout').innerHTML = html;
}

async function clearCodes() {
  if (!connected) { $('#diagmsg').textContent = T('d_connect_first'); return; }
  if (!confirm(T('clear_confirm'))) return;
  const r = await api.clearDtcs();
  $('#diagmsg').textContent = r.ok ? T('cleared') : T('clear_failed') + (r.error || '');
  if (r.ok) setTimeout(scan, 1500);
}

async function saveReport() {
  if (!lastReport) { await scan(); if (!lastReport) return; }
  const r = lastReport, L = [];
  L.push('CarDash report - ' + new Date().toLocaleString());
  L.push('VIN: ' + (r.vin || '-'), 'Voltage: ' + (r.voltage != null ? r.voltage + ' V' : '-'));
  L.push('MIL: ' + (r.readiness ? (r.readiness.mil ? 'ON' : 'off') : '-'));
  for (const [name, list] of [['Stored', r.stored], ['Pending', r.pending], ['Permanent', r.permanent]]) {
    L.push('', name + ' codes: ' + (list.length || 'none'));
    for (const c of list) L.push('  ' + c + '  ' + await api.describe(c, 'en') + '  |  ' + await api.describe(c, 'ar'));
  }
  if (lastMods) { L.push('', 'Modules:'); for (const m of lastMods) L.push('  ' + m.id + (m.dtcSupported ? ': ' + (m.dtcs.map(d => d.code).join(', ') || 'no faults') : ': no DTC service ' + (m.error || ''))); }
  if (lastMis) { L.push('', 'Misfire counters:'); for (const c of lastMis) L.push('  cyl ' + c.cyl + ': ' + c.tests.map(t => t.value + '(max ' + t.max + ')').join(' / ')); }
  if (r.readiness) { L.push('', 'Readiness:'); for (const m of r.readiness.monitors) L.push('  ' + m.en + ': ' + (m.ready ? 'ready' : 'NOT ready')); }
  await api.saveReport(L.join('\r\n'));
}

// ---- engine temperature alarm -------------------------------------------------
let alarmTesting = false, alarmOn = false, alarmMuted = false, alarmTimer = null, actx = null;
function beepOnce() {
  try {
    actx = actx || new AudioContext();
    const t = actx.currentTime;
    [[880, 0], [1320, 0.28]].forEach(([f, d]) => {
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = 'square'; o.frequency.value = f; g.gain.value = 0.9;
      o.connect(g); g.connect(actx.destination); o.start(t + d); o.stop(t + d + 0.25);
    });
  } catch (e) { /* audio unavailable */ }
}
function startAlarm() {
  if (alarmOn) return; alarmOn = true;
  $('#alarm').classList.add('on'); beepOnce(); alarmTimer = setInterval(beepOnce, 700);
}
function stopAlarm() {
  alarmOn = false; clearInterval(alarmTimer); alarmTimer = null; $('#alarm').classList.remove('on');
}
function alarmCheck(c) {
  const e = $('#alarmtemp'); if (e && alarmOn) e.textContent = Math.round(conv('coolant', c)) + unitOf('coolant', '°C');
  if (!S.alarm) { if (alarmOn) stopAlarm(); return; }
  const th = S.alarmT || 110;
  if (c >= th && !alarmMuted) startAlarm();
  else if (c < th - 3 && !alarmTesting) { stopAlarm(); alarmMuted = false; }
}
$('#alarmmute').onclick = () => { if (alarmTesting) alarmTesting = false; else alarmMuted = true; stopAlarm(); };
$('#alarmon').checked = S.alarm; $('#alarmon').onchange = e => { S.alarm = e.target.checked; save(); };
$('#alarmt').value = S.alarmT; $('#alarmt').onchange = e => { S.alarmT = parseFloat(e.target.value) || 110; save(); };
$('#alarmtest').onclick = () => { alarmTesting = true; startAlarm(); setTimeout(() => { alarmTesting = false; stopAlarm(); }, 4000); };

// ---- YouTube ----------------------------------------------------------------
let ytReady = false;
const yt = () => $('#ytview');
function ytGo() {
  const q = $('#ytq').value.trim(), v = yt(); if (!v) return;
  let url = 'https://m.youtube.com/';
  if (/^https?:\/\//i.test(q)) url = q; else if (q) url = 'https://m.youtube.com/results?search_query=' + encodeURIComponent(q);
  v.src = url;
}
function ytOpen() {
  if (ytReady) return; ytReady = true;
  if (!navigator.onLine) { $('#ytmsg').textContent = T('yt_off'); }
  yt().src = 'https://m.youtube.com/';
}
let ytBlocked = false;
function ytGuard(speedRaw) {
  const lock = S.ytLock && speedRaw > 5;
  if (lock === ytBlocked) return;
  ytBlocked = lock;
  $('#ytblock').classList.toggle('on', lock);
  if (lock && ytReady) { try { yt().executeJavaScript("document.querySelectorAll('video').forEach(v=>v.pause())"); } catch (e) { /* not ready */ } }
}
$('#ytgo').onclick = ytGo; $('#ytq').addEventListener('keydown', e => { if (e.key === 'Enter') ytGo(); });
$('#ythome').onclick = () => { yt().src = 'https://m.youtube.com/'; };
$('#ytback').onclick = () => { try { if (yt().canGoBack()) yt().goBack(); } catch (e) { /* ignore */ } };
$('#ytlock').checked = S.ytLock; $('#ytlock').onchange = e => { S.ytLock = e.target.checked; save(); if (!S.ytLock) { ytBlocked = false; $('#ytblock').classList.remove('on'); } };
document.querySelector('[data-tab="yt"]').addEventListener('click', ytOpen);

// ---- all modules + ignition health -------------------------------------------
const MODNAMES = { '7E0': ['Engine (ECM)', 'المحرك (ECM)'], '7E1': ['Hybrid/Engine 2', 'وحدة ثانية'], '7E2': ['Transmission (TCM)', 'ناقل الحركة (TCM)'] };
let lastMods = null, lastMis = null;
api.onModProgress(p => { $('#diagmsg').textContent = T('d_scanning') + ' ' + Math.round(p.done / p.total * 100) + '% — ' + p.found + ' ' + T('m_found'); });
async function scanMods() {
  const msg = $('#diagmsg');
  if (!connected) { msg.textContent = T('d_connect_first'); return; }
  msg.textContent = T('d_scanning');
  const r = await api.scanModules();
  if (!r.ok) { msg.textContent = r.error; return; }
  lastMods = r.modules;
  msg.textContent = r.modules.length + ' ' + T('m_found');
  let html = `<div class="card"><h3>${T('m_title')} (${r.modules.length})</h3>`;
  for (const m of r.modules) {
    const nm = MODNAMES[m.id] ? MODNAMES[m.id][S.lang === 'ar' ? 1 : 0] : T('m_mod') + ' ' + m.id;
    html += `<div class="row"><b>${esc(nm)}</b><span dir="ltr">${m.id}</span></div>`;
    if (m.dtcSupported && m.dtcs.length) html += await codeRows(m.dtcs.map(d => d.code));
    else html += `<div class="row"><span class="hint">${m.dtcSupported ? T('m_none') : T('m_nodtc') + (m.error ? ' (' + esc(m.error) + ')' : '')}</span></div>`;
  }
  $('#diagout').innerHTML = html + '</div>';
}
async function scanMisfire() {
  const msg = $('#diagmsg');
  if (!connected) { msg.textContent = T('d_connect_first'); return; }
  msg.textContent = T('d_scanning');
  const r = await api.misfire();
  if (!r.ok) { msg.textContent = r.error; return; }
  lastMis = r.cylinders; msg.textContent = '';
  if (!r.cylinders.length) { $('#diagout').innerHTML = `<div class="card"><p>${T('m_misnone')}</p></div>`; return; }
  let html = `<div class="card"><h3>${T('m_misfire')}</h3>`;
  for (const c of r.cylinders) {
    const bad = c.tests.some(t => !t.pass);
    html += `<div class="row"><span>${T('m_cyl')} ${c.cyl}</span><span dir="ltr">${c.tests.map(t => t.value).join(' / ')}</span><span class="${bad ? 'bad' : 'ok'}">${bad ? T('m_misbad') : T('m_misok')}</span></div>`;
  }
  $('#diagout').innerHTML = html + `<p class="hint">${T('m_mishint')}</p></div>`;
}
$('#btnMods').onclick = scanMods; $('#btnMis').onclick = scanMisfire;

// ---- full data scan ---------------------------------------------------------
let lastScan = null;
async function scanAll() {
  const msg = $('#datamsg');
  if (!connected) { msg.textContent = T('d_connect_first'); return; }
  msg.textContent = T('d_scanning2');
  const r = await api.scanAll();
  if (!r.ok) { msg.textContent = r.error; return; }
  lastScan = r;
  msg.textContent = r.rows.length + ' PIDs';
  const tb = $('#datatable tbody'); tb.innerHTML = '';
  for (const row of r.rows) {
    const tr = document.createElement('tr');
    const val = row.value != null ? (Math.abs(row.value) >= 100 ? row.value.toFixed(0) : row.value.toFixed(1)) + ' ' + (row.unit || '') : (row.raw ? '' : '--');
    [row.hex, row.known ? (row[S.lang] || row.en) : (S.lang === 'ar' ? 'غير معروف' : 'unknown'), val, row.raw || (row.error || '--')].forEach((t, i) => {
      const td = document.createElement('td'); td.textContent = t; if (i === 2 || i === 3) td.className = 'v'; tr.appendChild(td);
    });
    tb.appendChild(tr);
  }
}
async function saveData() {
  if (!lastScan) { await scanAll(); if (!lastScan) return; }
  const L = ['CarDash data scan - ' + new Date().toLocaleString(), 'VIN: ' + (lastScan.vin || '-'), 'Supported PIDs: ' + lastScan.supported.map(p => p.toString(16).toUpperCase().padStart(2, '0')).join(' '), ''];
  for (const row of lastScan.rows) L.push(row.hex + '  ' + (row.known ? row.en : 'unknown') + '  =  ' + (row.value != null ? row.value + ' ' + (row.unit || '') : '') + '  [' + (row.raw || row.error || 'no data') + ']');
  await api.saveReport(L.join('\r\n'));
}
$('#btnScanAll').onclick = scanAll; $('#btnSaveData').onclick = saveData;
$('#tankl').value = S.tankL; $('#afr').value = S.afr; $('#fcorr').value = S.fcorr;
$('#tankl').onchange = e => { S.tankL = parseFloat(e.target.value) || 72; save(); };
$('#afr').onchange = e => { S.afr = parseFloat(e.target.value) || 14.7; save(); };
$('#fcorr').onchange = e => { S.fcorr = parseFloat(e.target.value) || 1; save(); };
$('#tripreset').onclick = () => { trip.fuelL = 0; trip.km = 0; trip.t = 0; setDerived('avgcons', null, 1, 'L/100km'); setDerived('range', null, 0, 'km'); setDerived('trip', 0, 1, 'km'); };

// ---- rear camera ------------------------------------------------------------
let camStream = null;
async function listCams() {
  const sel = $('#camsel');
  sel.innerHTML = '';
  let devs = [];
  try {
    // labels are only exposed after one permission grant
    if (!(await navigator.mediaDevices.enumerateDevices()).some(d => d.kind === 'videoinput' && d.label)) {
      const tmp = await navigator.mediaDevices.getUserMedia({ video: true });
      tmp.getTracks().forEach(t => t.stop());
    }
    devs = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'videoinput');
  } catch (e) { $('#camerr').textContent = T('cam_err') + e.message; }
  if (!devs.length) { const o = document.createElement('option'); o.value = ''; o.textContent = T('cam_none'); sel.appendChild(o); return; }
  devs.forEach((d, i) => { const o = document.createElement('option'); o.value = d.deviceId; o.textContent = d.label || ('Camera ' + (i + 1)); sel.appendChild(o); });
  if ([...sel.options].some(o => o.value === S.camId)) sel.value = S.camId;
}
function stopCam() {
  stopRec();
  if (camStream) camStream.getTracks().forEach(t => t.stop());
  camStream = null;
  $('#camv').srcObject = null; $('#camfv').srcObject = null;
}
async function startCam() {
  $('#camerr').textContent = ''; $('#camfsmsg').textContent = '';
  stopCam();
  const id = $('#camsel').value;
  try {
    camStream = await navigator.mediaDevices.getUserMedia({ video: id ? { deviceId: { exact: id }, width: { ideal: 1280 } } : true });
    $('#camv').srcObject = camStream; $('#camfv').srcObject = camStream;
    S.camId = id; save();
    return true;
  } catch (e) {
    const m = T('cam_err') + (e.message || e.name);
    $('#camerr').textContent = m; $('#camfsmsg').textContent = m;
    return false;
  }
}
function applyCamFlags() {
  $('#camfs').classList.toggle('mirror', !!S.camMirror);
  $('#camfs').classList.toggle('guides', !!S.camGuides);
  $('#camv').classList.toggle('mirror', !!S.camMirror);
}
async function openCamFs() {
  applyCamFlags();
  $('#camfs').hidden = false;
  if (!camStream) { if (!$('#camsel').options.length) await listCams(); await startCam(); }
}
function closeCamFs() { $('#camfs').hidden = true; }
$('#btnCam').onclick = openCamFs;
$('#camfull').onclick = openCamFs;
$('#camclose').onclick = closeCamFs;
$('#camfs').onclick = e => { if (e.target.id === 'camfs' || e.target.id === 'camfv') closeCamFs(); };
$('#camstart').onclick = startCam;
$('#camstop').onclick = stopCam;
$('#camrefresh').onclick = listCams;
$('#camsel').onchange = () => { S.camId = $('#camsel').value; save(); if (camStream) startCam(); };
$('#cammirror').checked = !!S.camMirror; $('#camguides').checked = !!S.camGuides;
$('#cammirror').onchange = e => { S.camMirror = e.target.checked; save(); applyCamFlags(); };
$('#camguides').onchange = e => { S.camGuides = e.target.checked; save(); applyCamFlags(); };
document.addEventListener('keydown', e => {
  if (/^(INPUT|SELECT|TEXTAREA)$/.test((e.target.tagName || ''))) return;
  if (e.key === 'Escape') closeCamFs();
  else if (e.key === 'r' || e.key === 'R' || e.key === 'F2') { $('#camfs').hidden ? openCamFs() : closeCamFs(); }
});
document.querySelector('[data-tab="cam"]').addEventListener('click', () => { if (!$('#camsel').options.length) listCams(); });
// ---- dash-cam recording -----------------------------------------------------
let rec = null;
const pad2 = n => String(n).padStart(2, '0');
function recUi() {
  const on = !!rec;
  for (const id of ['#recbtn', '#recfsbtn']) { const b = $(id); b.textContent = T(on ? 'rec_stop' : 'rec_start'); b.classList.toggle('rec-active', on); }
  const ind = $('#recind'); ind.classList.toggle('recon', on);
  if (!on) { ind.textContent = ''; $('#btnCam').classList.remove('rec-active'); return; }
  const sec = Math.floor((Date.now() - rec.t0) / 1000);
  ind.textContent = '● REC ' + pad2(Math.floor(sec / 3600)) + ':' + pad2(Math.floor(sec / 60) % 60) + ':' + pad2(sec % 60);
  $('#btnCam').classList.add('rec-active');
}
function recMime() {
  for (const m of ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm']) if (MediaRecorder.isTypeSupported(m)) return m;
  return '';
}
async function recSegment() {
  const r = rec;
  if (!r || r.stop || !camStream) return;
  await api.recStart(S.recGb);
  const mime = recMime();
  const mr = new MediaRecorder(camStream, mime ? { mimeType: mime, videoBitsPerSecond: 2500000 } : { videoBitsPerSecond: 2500000 });
  r.mr = mr;
  // Handlers keep their own reference to this recording: stopRec() clears the global one before the final events arrive.
  // Chunk writes and the closing call are chained so the last chunk is never written after the file is closed.
  mr.ondataavailable = e => { if (e.data && e.data.size) r.q = r.q.then(async () => api.recChunk(await e.data.arrayBuffer())); };
  mr.onstop = () => { r.q = r.q.then(() => api.recEnd(S.recGb)).then(() => { if (rec === r && !r.stop) recSegment(); }); };
  mr.start(5000);
  r.segTimer = setTimeout(() => { if (mr.state !== 'inactive') mr.stop(); }, S.recMin * 60000);
}
async function startRec() {
  if (rec) return;
  if (!camStream && !(await startCam())) return;
  rec = { t0: Date.now(), stop: false, q: Promise.resolve(), tick: setInterval(recUi, 1000) };
  recUi();
  recSegment();
}
function stopRec() {
  if (!rec) return;
  const r = rec;
  r.stop = true; clearInterval(r.tick); clearTimeout(r.segTimer);
  try { if (r.mr && r.mr.state !== 'inactive') r.mr.stop(); } catch (_) { /* ignore */ }
  rec = null;
  recUi();
}
const toggleRec = () => (rec ? stopRec() : startRec());
$('#recbtn').onclick = toggleRec; $('#recfsbtn').onclick = toggleRec;
$('#recfolder').onclick = () => api.recFolder();
$('#recmin').value = String(S.recMin); $('#recgb').value = String(S.recGb); $('#autorec').checked = !!S.autoRec;
$('#recmin').onchange = e => { S.recMin = parseInt(e.target.value, 10); save(); };
$('#recgb').onchange = e => { S.recGb = parseInt(e.target.value, 10); save(); };
$('#autorec').onchange = e => { S.autoRec = e.target.checked; save(); };
window.addEventListener('beforeunload', stopRec);
applyCamFlags();

// ---- wiring -----------------------------------------------------------------
document.querySelectorAll('#tabs button').forEach(b => b.onclick = () => {
  document.querySelectorAll('#tabs button').forEach(x => x.classList.toggle('on', x === b));
  document.querySelectorAll('.tab').forEach(t => t.classList.toggle('on', t.id === 'tab-' + b.dataset.tab));
  frameMode();
});
$('#btnConnect').onclick = () => doConnect(false);
$('#btnDemo').onclick = () => doConnect(true);
$('#refresh').onclick = loadPorts;
$('#btnScan').onclick = scan;
$('#btnClear').onclick = clearCodes;
$('#btnSave').onclick = saveReport;

const bind = (id, key, after, num) => {
  const el = $(id); el.value = S[key];
  el.onchange = () => { S[key] = num ? parseInt(el.value, 10) : el.value; save(); after && after(); };
};
bind('#lang', 'lang', applyLang);
bind('#layout', 'layout', () => { if (S.userTheme && !['camaro', 'frame'].includes(S.layout)) S.prevLayout = ''; buildDash(); });
bind('#redline', 'redline', buildDash, true);
bind('#uspeed', 'uspeed', buildDash);
bind('#utemp', 'utemp', () => { buildDash(); buildLive(); });
bind('#baud', 'baud');
$('#accent').oninput = e => { S.accent = e.target.value; save(); applyTheme(); };
$('#bgfile').onchange = e => {
  const f = e.target.files[0]; if (!f) return;
  const rd = new FileReader();
  rd.onload = () => { S.bg = rd.result; save(); applyTheme(); };
  rd.readAsDataURL(f);
};
$('#bgclear').onclick = () => { S.bg = ''; save(); applyTheme(); };

// ---- imported themes ---------------------------------------------------------------------------------------
let userCar = '';
function clearUserTheme() {
  userFrame = null; document.body.classList.remove('frame-dash'); if (typeof renderColors === "function") try { renderColors(); } catch (e) {}
  const st = document.getElementById('usertheme'); if (st) st.remove();
  delete document.body.dataset.userTheme;
  userCar = '';
  if (S.userTheme && ['camaro', 'frame'].includes(S.layout) && S.prevLayout) S.layout = S.prevLayout;
  else if (S.userTheme && ['camaro', 'frame'].includes(S.layout)) S.layout = 'classic';
  S.userTheme = ''; S.prevLayout = '';
  const sel = $('#layout'); if (sel) sel.value = S.layout;
}
async function useUserTheme(id, rebuild = true) {
  const r = await api.themeGet(id);
  if (!r || !r.ok) { if (S.userTheme === id) { clearUserTheme(); save(); applyTheme(); buildDash(); } return false; }
  const t = r.theme;
  let st = document.getElementById('usertheme');
  if (!st) { st = document.createElement('style'); st.id = 'usertheme'; document.head.appendChild(st); }
  st.textContent = t.css;
  document.body.dataset.userTheme = t.id;
  userCar = t.carImage || '';
  userFrame = t.frame || null; if (typeof renderColors === "function") try { renderColors(); } catch (e) {}
  if (!S.userTheme && S.layout !== t.layout) S.prevLayout = S.layout;
  S.userTheme = t.id; S.layout = t.layout; save();
  $('#layout').value = S.layout;
  applyTheme();
  if (rebuild) buildDash();
  renderThemeList();
  return true;
}
let userThemes = [];
async function renderThemeList() {
  userThemes = await api.themeList();
  const box = $('#thlist'); if (!box) return;
  box.innerHTML = '';
  if (!userThemes.length) { const p = document.createElement('p'); p.className = 'hint'; p.textContent = T('th_none'); box.appendChild(p); return; }
  for (const t of userThemes) {
    const row = document.createElement('div'); row.className = 'throw' + (S.userTheme === t.id ? ' on' : '');
    const nm = document.createElement('span'); nm.className = 'thname'; nm.textContent = (S.lang === 'ar' ? t.nameAr : t.name) + '  v' + t.version;
    const use = document.createElement('button'); use.textContent = S.userTheme === t.id ? T('th_active') : T('th_apply'); use.disabled = S.userTheme === t.id;
    use.onclick = () => useUserTheme(t.id);
    const del = document.createElement('button'); del.textContent = T('th_remove');
    del.onclick = async () => {
      if (!confirm(T('th_del'))) return;
      if (S.userTheme === t.id) { clearUserTheme(); save(); applyTheme(); buildDash(); }
      await api.themeRemove(t.id); renderThemeList();
    };
    row.append(nm, use, del); box.appendChild(row);
  }
}
$('#thimp').onclick = async () => {
  const msg = $('#thmsg'); msg.textContent = '';
  const r = await api.themeImport();
  if (!r || r.canceled) return;
  if (!r.ok) { msg.textContent = T('th_err') + r.error; msg.className = 'hint bad'; return; }
  msg.className = 'hint good'; msg.textContent = (r.theme.updated ? T('th_upd') : T('th_ok')) + (S.lang === 'ar' ? r.theme.nameAr : r.theme.name);
  await renderThemeList();
};
let isFs = false;
$('#btnFs').onclick = async () => { isFs = await api.fullscreen(); $('#btnFs').classList.toggle('on', isFs); };

// ---- user car image: any photo, background cut out in the page --------------------------------------------
const carSrc = () => S.carImg || userCar || 'car.webp';
function cutBackground(img, cut) {
  const max = 1000, k = Math.min(1, max / Math.max(img.width, img.height));
  const w = Math.max(2, Math.round(img.width * k)), h = Math.max(2, Math.round(img.height * k));
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(img, 0, 0, w, h);
  const id = cx.getImageData(0, 0, w, h), d = id.data;
  let hasAlpha = false; for (let i = 3; i < d.length; i += 4 * 37) if (d[i] < 250) { hasAlpha = true; break; }
  if (cut && !hasAlpha) {
    const px = (x, y) => (y * w + x) * 4;
    const corners = [[0, 0], [w - 1, 0], [0, h - 1], [w - 1, h - 1], [w >> 1, 0], [w >> 1, h - 1]].map(([x, y]) => { const p = px(x, y); return [d[p], d[p + 1], d[p + 2]]; });
    const bg = [0, 1, 2].map(c => Math.round(corners.reduce((a, b) => a + b[c], 0) / corners.length));
    const dist = (p, c) => Math.hypot(d[p] - c[0], d[p + 1] - c[1], d[p + 2] - c[2]);
    const spread = Math.max(...corners.map(c => Math.hypot(c[0] - bg[0], c[1] - bg[1], c[2] - bg[2])));
    if (spread < 60) { // background looks uniform: flood-fill it from the border
      const tol = 46, seen = new Uint8Array(w * h), st = [];
      const push = (x, y) => { const i = y * w + x; if (!seen[i] && dist(i * 4, bg) < tol) { seen[i] = 1; st.push(i); } };
      for (let x = 0; x < w; x++) { push(x, 0); push(x, h - 1); }
      for (let y = 0; y < h; y++) { push(0, y); push(w - 1, y); }
      while (st.length) { const i = st.pop(), x = i % w, y = (i / w) | 0; if (x > 0) push(x - 1, y); if (x < w - 1) push(x + 1, y); if (y > 0) push(x, y - 1); if (y < h - 1) push(x, y + 1); }
      const a = new Uint8Array(w * h); for (let i = 0; i < a.length; i++) a[i] = seen[i] ? 0 : 255;
      for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { // 3x3 soften of the edge only
        const i = y * w + x; if (a[i] === 255 && (!a[i - 1] || !a[i + 1] || !a[i - w] || !a[i + w])) d[i * 4 + 3] = 170;
        else d[i * 4 + 3] = a[i];
      }
      for (let i = 0; i < a.length; i++) if (!a[i]) d[i * 4 + 3] = 0;
      cx.putImageData(id, 0, 0);
    }
  }
  // crop to what is visible so the car fills its box
  const id2 = cx.getImageData(0, 0, w, h), e = id2.data;
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (e[(y * w + x) * 4 + 3] > 24) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < 0) { x0 = 0; y0 = 0; x1 = w - 1; y1 = h - 1; }
  const o = document.createElement('canvas'); o.width = x1 - x0 + 1; o.height = y1 - y0 + 1;
  o.getContext('2d').drawImage(cv, x0, y0, o.width, o.height, 0, 0, o.width, o.height);
  return o.toDataURL('image/webp', 0.9);
}
function applyCarImg() {
  const p = $('#carprev'); if (p) { p.src = carSrc(); }
  buildDash();
}
$('#carfile').onchange = e => {
  const f = e.target.files[0]; if (!f) return;
  const rd = new FileReader();
  rd.onload = () => {
    const img = new Image();
    img.onload = () => { try { S.carImg = cutBackground(img, S.carCut); save(); applyCarImg(); } catch (err) { /* ignore */ } };
    img.src = rd.result;
  };
  rd.readAsDataURL(f); e.target.value = '';
};
$('#carpick').onclick = () => $('#carfile').click(); $('#carcut').checked = S.carCut; $('#carcut').onchange = e => { S.carCut = e.target.checked; save(); };
const FCOLS = ['arc1', 'arc2', 'red', 'glow', 'tick', 'num', 'val', 'unit', 'accent', 'needle', 'bg'];
function renderColors() {
  const box = $('#colgrid'); if (!box) return;
  const d0 = (userFrame && userFrame.dials[0]) || {}, def = { arc1: d0.c1, arc2: d0.c2, red: d0.cred, glow: userFrame && userFrame.car && userFrame.car.glow, tick: d0.tick, num: d0.numc, val: d0.valc, unit: d0.unitc, accent: userFrame && userFrame.tiles[0] && userFrame.tiles[0].accent, needle: d0.needlec, bg: userFrame && userFrame.bg };
  box.innerHTML = '';
  for (const k of FCOLS) {
    const l = document.createElement('label'), i = document.createElement('input'), s = document.createElement('span');
    i.type = 'color'; i.value = (S.fcol && S.fcol[k]) || def[k] || '#888888'; s.textContent = T('c_' + k);
    i.oninput = () => { S.fcol = { ...(S.fcol || {}), [k]: i.value }; save(); clearTimeout(renderColors.t); renderColors.t = setTimeout(buildDash, 120); };
    l.className = 'colrow'; l.append(i, s); box.append(l);
  }
}
$('#colreset').onclick = () => { S.fcol = {}; save(); renderColors(); buildDash(); };
renderColors();
$('#carreset').onclick = () => { S.carImg = ''; save(); applyCarImg(); };

const logbox = $('#logbox');
api.onLog(l => { logbox.textContent += l + '\n'; if (logbox.textContent.length > 60000) logbox.textContent = logbox.textContent.slice(-40000); logbox.scrollTop = logbox.scrollHeight; });
api.onLive(d => setValue(d.key, d.value));
api.onStatus(setPill);

(async () => {
  pidList = await api.pids();
  for (const p of pidList) PIDMETA[p.key] = p;
  applyTheme();
  applyLang();
  const cp = $('#carprev'); if (cp) cp.src = carSrc();
  renderThemeList();
  if (S.userTheme) await useUserTheme(S.userTheme);
  await loadPorts();
  requestAnimationFrame(animate);
  if (S.autoRec) { await listCams(); startRec(); }
})();
