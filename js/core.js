/* غرفة الشغل — البيانات، بناء البرومبت، تحليل الكلام، والتشغيل التلقائي (اختياري) */
(function (global) {
  'use strict';

  var LS_KEY = 'ghorfet_v1';

  /* ---------- أدوار الفريق ---------- */
  var ROLES = [
    {
      key: 'designer', name: 'مصمم', color: '#a8c46a',
      kw: ['تصميم', 'واجهه', 'واجهة', 'الوان', 'لون', 'خط', 'شكل', 'ايقون', 'موبايل', 'شاشه', 'لوجو', 'تجربه المستخدم'],
      core: ['تصميم', 'واجهه', 'الوان', 'شاشه'],
      task: 'اقترح شكل الواجهة وتفاصيلها: الألوان، الخطوط، ترتيب العناصر على الموبايل، وإيه اللي يخلي الشكل بسيط وواضح.'
    },
    {
      key: 'dev', name: 'مبرمج', color: '#4ec08a',
      kw: ['كود', 'برمجه', 'برمج', 'جافاسكريبت', 'api', 'داتا', 'قاعده بيانات', 'سيرفر', 'باك اند', 'فرونت', 'بج', 'اصلاح', 'مكتبه', 'ملف'],
      core: ['كود', 'برمجه', 'برمج', 'ملف', 'مكتبه'],
      task: 'اقترح التنفيذ التقني: الملفات، المكتبات المجانية، طريقة التخزين، وأي مشكلة متوقعة وحلها. اكتب خطوات قابلة للتنفيذ.'
    },
    {
      key: 'writer', name: 'كاتب', color: '#e2b25a',
      kw: ['نص', 'محتوي', 'كتابه', 'كلام', 'وصف', 'برومبت', 'سكريبت', 'رساله', 'عنوان', 'شرح', 'كوبي'],
      core: ['نص', 'محتوي', 'كتابه', 'كلام'],
      task: 'اكتب النصوص اللي المستخدم هيشوفها: العناوين، الشرح، رسائل الحالة والأخطاء. اقترح صياغة قصيرة وواضحة بالعربي.'
    },
    {
      key: 'reviewer', name: 'مراجع', color: '#e07a6a',
      kw: ['مراجعه', 'اختبار', 'نختبر', 'اختبر', 'جوده', 'تحقق', 'ثغره', 'مشكله', 'تست', 'qa', 'تقييم', 'حالات اختبار'],
      core: ['اختبار', 'نختبر', 'مراجعه', 'جوده'],
      task: 'راجع كلام الفريق: اذكر الأخطاء والثغرات والناقص، ومين المسؤول عن إصلاح كل واحدة، ورتبهم بالأهم.'
    },
    {
      key: 'planner', name: 'مدير', color: '#8fb7d6',
      kw: ['خطه', 'تقسيم', 'اولويات', 'جدول', 'تنظيم', 'متابعه', 'قرار', 'مرحله', 'هدف'],
      core: ['خطه', 'تقسيم'],
      task: 'لخّص القرارات، قسّم الشغل على الأعضاء بالاسم، وحدد أول خطوة عملية للجولة الجاية.'
    },
    {
      key: 'researcher', name: 'باحث', color: '#b79ae0',
      kw: ['بحث', 'مصدر', 'مصادر', 'مقارنه', 'معلومات', 'تجارب', 'موقع', 'مرجع', 'افضل حل'],
      core: ['بحث', 'مصادر'],
      task: 'اذكر أفضل الحلول والمصادر المجانية المتاحة، ومقارنة سريعة بينها، وإيه اللي يناسب مشروعنا.'
    },
    {
      key: 'custom', name: 'دور مخصص', color: '#9db0a3',
      core: [],
      kw: [],
      task: 'نفّذ دورك المخصص في الفريق، وركّز على الجزء اللي يخصك.'
    }
  ];

  var PALETTE = ['#a8c46a', '#4ec08a', '#e2b25a', '#e07a6a', '#8fb7d6', '#b79ae0', '#d6a3c8', '#7fd0c8'];

  /* خدمات متوافقة مع OpenAI — العنوان والموديل متأكدين من دوكيومنتيشن الخدمة نفسها */
  var PROVIDERS = [
    { key: 'gemini', name: 'Gemini', base: 'https://generativelanguage.googleapis.com/v1beta/openai', model: 'gemini-helium', note: 'مجاني' },
    { key: 'openrouter', name: 'OpenRouter', base: 'https://openrouter.ai/api/v1', model: '', note: '' },
    { key: 'groq', name: 'Groq', base: 'https://api.groq.com/openai/v1', model: '', note: '' },
    { key: 'openai', name: 'OpenAI', base: 'https://api.openai.com/v1', model: '', note: '' },
    { key: 'custom', name: 'مخصص', base: '', model: '', note: '' }
  ];
  var TEAMS = {
    four: ['designer', 'dev', 'writer', 'reviewer'],
    three: ['designer', 'dev', 'reviewer'],
    solo: ['dev']
  };

  /* ---------- أدوات نص ---------- */
  function norm(s) {
    return String(s || '')
      .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/ى/g, 'ي')
      .replace(/ة/g, 'ه')
      .replace(/[ؤئ]/g, 'ء')
      .toLowerCase();
  }

  function cleanLine(s) {
    return String(s || '')
      .replace(/^\s*(?:[-–—•*·]|\d+[).\-]|[a-z][).])\s*/i, '')
      .replace(/\*\*/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function linesOf(text) {
    return String(text || '')
      .split(/\n+/)
      .map(cleanLine)
      .filter(function (l) { return l.length >= 14 && l.length <= 300; });
  }

  function short(s, n) {
    s = String(s || '');
    return s.length > n ? s.slice(0, n - 1) + '…' : s;
  }

  function uid() {
    return Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-3);
  }

  var DECISION_KW = ['نقرر', 'قررنا', 'القرار', 'هنستخدم', 'نستخدم', 'هنختار', 'نختار', 'اخترنا', 'اتفقنا', 'الخلاصه', 'خلاص هن', 'افضل حل', 'الحل النهائي', 'هنعمل كده', 'ماشي علي', 'من غير', 'بدل', 'مش هن', 'final', 'decided', 'we will use', 'we decided'];
  var ACTION_VERBS = ['ضيف', 'اضف', 'نضيف', 'هنضيف', 'اعمل', 'نعمل', 'هنعمل', 'عدل', 'نعدل', 'هنعدل', 'اكتب', 'نكتب', 'هنكتب', 'صمم', 'نصمم', 'هنصمم', 'برمج', 'نبرمج', 'هنبرمج', 'راجع', 'نراجع', 'هنراجع', 'اختبر', 'نختبر', 'شيل', 'نشيل', 'ظبط', 'نظبط', 'جهز', 'نجهز', 'هنجهز', 'حط', 'نحط', 'خلي', 'نخلي', 'ابني', 'نبني', 'ابن', 'حل', 'نحل', 'اربط', 'نربط', 'غير', 'نغير', 'طور', 'نطور', 'حسن', 'نحسن', 'قسم', 'نقسم', 'لازم', 'محتاج', 'مطلوب', 'start', 'add', 'build', 'fix', 'write', 'design', 'test', 'review', 'update', 'remove', 'create', 'implement', 'refactor', 'improve', 'use', 'يعمل', 'تعمل', 'ينفذ', 'تنفذ', 'نبدا', 'ابدء', 'هبدا', 'يبني', 'تبني', 'نجرب', 'جرب'];

  function isDecision(n) { return DECISION_KW.some(function (k) { return n.indexOf(k) >= 0; }); }
  function isAction(n) {
    var first = n.split(' ').slice(0, 3).join(' ');
    return ACTION_VERBS.some(function (v) { return n.indexOf(v) >= 0 && (first.indexOf(v) >= 0 || n.indexOf(v) < 24); });
  }

  /* ---------- الحالة والتخزين ---------- */
  var state = { rooms: [], activeId: null, tab: 'room' };

  function load() {
    try {
      var raw = localStorage.getItem(LS_KEY);
      if (raw) {
        var d = JSON.parse(raw);
        if (d && Array.isArray(d.rooms)) {
          state.rooms = d.rooms;
          state.activeId = d.activeId || (d.rooms[0] && d.rooms[0].id) || null;
        }
      }
    } catch (e) { console.warn('load failed', e); }
  }

  function save() {
    try {
      localStorage.setItem(LS_KEY, JSON.stringify({ rooms: state.rooms, activeId: state.activeId }));
    } catch (e) {
      if (global.GhorfetUI) global.GhorfetUI.toast('مش قادر أحفظ — مساحة المتصفح مليانة');
    }
  }

  function room() {
    for (var i = 0; i < state.rooms.length; i++) if (state.rooms[i].id === state.activeId) return state.rooms[i];
    return null;
  }

  function roleOf(key) {
    for (var i = 0; i < ROLES.length; i++) if (ROLES[i].key === key) return ROLES[i];
    return ROLES[ROLES.length - 1];
  }

  function createRoom(name, goal) {
    var r = {
      id: 'rm_' + uid(),
      name: (name || 'غرفة جديدة').trim(),
      goal: (goal || '').trim(),
      createdAt: Date.now(),
      round: 1,
      members: [],
      messages: [],
      analysis: null,
      tasks: [],
      settings: { baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai', apiKey: '', model: 'gemini-helium' }
    };
    state.rooms.unshift(r);
    state.activeId = r.id;
    save();
    return r;
  }

  function addMember(r, roleKey, name, provider) {
    var role = roleOf(roleKey);
    var n = r.members.length;
    var m = {
      id: 'mb_' + uid(),
      name: (name || '').trim() || (role.name + ' ' + (n + 1)),
      role: role.name,
      roleKey: role.key,
      provider: (provider || '').trim(),
      color: PALETTE[n % PALETTE.length]
    };
    r.members.push(m);
    save();
    return m;
  }

  function findMember(r, id) {
    for (var i = 0; i < r.members.length; i++) if (r.members[i].id === id) return r.members[i];
    return null;
  }

  function addAnswer(r, memberId, text) {
    var t = String(text || '').trim();
    if (!t) return null;
    var msg = { id: 'ms_' + uid(), memberId: memberId, round: r.round, text: t, ts: Date.now() };
    r.messages.push(msg);
    save();
    return msg;
  }

  function roundAnswers(r, roundNo) {
    var n = roundNo || r.round;
    return r.messages.filter(function (m) { return m.round === n; });
  }

  /* ---------- بناء البرومبت ---------- */
  function discussionTail(r, roundNo, budget) {
    var msgs = r.messages.filter(function (m) { return m.round <= roundNo; });
    if (!msgs.length) return '';
    var out = [];
    var used = 0;
    for (var i = msgs.length - 1; i >= 0; i--) {
      var m = msgs[i];
      var mb = findMember(r, m.memberId);
      var chunk = '[جولة ' + m.round + '] ' + (mb ? mb.name : 'عضو') + ': ' + short(m.text, 700);
      if (used + chunk.length > (budget || 4200)) break;
      out.unshift(chunk);
      used += chunk.length;
    }
    return out.join('\n\n');
  }

  function buildPrompt(r, member, roundNo) {
    var L = [];
    L.push('انت ' + member.name + '، عضو في فريق شغل. دورك: ' + member.role + '.');
    L.push('');
    L.push('## المشروع');
    L.push(r.name + (r.goal ? ' — ' + r.goal : ''));
    L.push('');
    L.push('## الفريق');
    r.members.forEach(function (m) { L.push('- ' + m.name + ' (' + m.role + ')'); });
    var disc = discussionTail(r, roundNo);
    if (disc) {
      L.push('');
      L.push('## الكلام اللي اتقال لحد دلوقتي');
      L.push(disc);
    }
    if (r.analysis && r.analysis.split && r.analysis.split.length) {
      var mine = r.analysis.split.filter(function (s) { return s.memberId === member.id; });
      if (mine.length) {
        L.push('');
        L.push('## الجزء المسؤول عنك من التقسيم');
        mine.forEach(function (s) { L.push('- ' + s.what); });
      }
    }
    L.push('');
    L.push('## المطلوب منك في الجولة ' + roundNo);
    L.push(roleOf(member.roleKey).task);
    L.push('- اكتب ٣ لـ٦ نقاط قصيرة، كل نقطة تبدأ بفعل واضح.');
    L.push('- لو معترض على حاجة الفريق قالها، قولها واقترح البديل.');
    L.push('- في الآخر سطر يبدأ بـ«المقترح:» واذكر مين المفروض ينفّذ.');
    L.push('- عربي مصري، من غير مقدمات ولا اعتذارات.');
    return L.join('\n');
  }

  /* ---------- تحليل الكلام (من غير أي مفتاح) ---------- */
  function bestOwner(r, text, fallbackId) {
    var n = norm(text);
    var best = null, author = null;
    r.members.forEach(function (m) {
      var s = 0;
      var role = roleOf(m.roleKey);
      role.kw.forEach(function (k) {
        if (n.indexOf(norm(k)) >= 0) s += (role.core && role.core.indexOf(k) >= 0) ? 2 : 1;
      });
      if (m.name && n.indexOf(norm(m.name)) >= 0) s += 3;
      var row = { m: m, s: s };
      if (!best || s > best.s) best = row;
      if (m.id === fallbackId) author = row;
    });
    if (best && best.s > 0) {
      if (author && author.s === best.s) return author.m;
      return best.m;
    }
    if (author) return author.m;
    return r.members[0] || { id: null, name: 'أنا' };
  }

  function stripSuggest(s) {
    return String(s || '').replace(/^(?:المقترح|مقترح|اقتراح|الاقتراح)\s*[:：]\s*/, '').trim();
  }

  function actionable(n) {
    var first = n.split(' ')[0] || '';
    for (var i = 0; i < ACTION_VERBS.length; i++) if (first.indexOf(ACTION_VERBS[i]) >= 0) return 0;
    return 1;
  }

  function targetRound(r) {
    var has = r.messages.some(function (m) { return m.round === r.round; });
    if (has) return r.round;
    for (var i = r.messages.length - 1; i >= 0; i--) return r.messages[i].round;
    return r.round;
  }

  function dedupe(arr) {
    var seen = {}, out = [];
    arr.forEach(function (x) {
      var k = norm(x.text).slice(0, 60);
      if (k && !seen[k]) { seen[k] = 1; out.push(x); }
    });
    return out;
  }

  function analyze(r) {
    var roundNo = targetRound(r);
    var msgs = roundAnswers(r, roundNo);
    var decisions = [], actions = [];
    msgs.forEach(function (m) {
      var mb = findMember(r, m.memberId);
      var by = mb ? mb.name : 'عضو';
      linesOf(m.text).forEach(function (ln) {
        var n = norm(ln);
        var clean = stripSuggest(ln);
        if (!clean) return;
        if (isDecision(n)) decisions.push({ text: clean, by: by, memberId: m.memberId });
        else if (isAction(n)) actions.push({ text: clean, by: by, memberId: m.memberId });
      });
    });
    decisions = dedupe(decisions);
    actions = dedupe(actions);
    actions.sort(function (x, y) { return actionable(norm(x.text)) - actionable(norm(y.text)); });
    var soft = false;
    if (!decisions.length) {
      soft = true;
      decisions = actions.slice(0, 4);
    }
    var split = actions.slice(0, 12).map(function (a) {
      var owner = bestOwner(r, a.text, a.memberId);
      return { what: a.text, who: owner.name, memberId: owner.id };
    });
    var next;
    if (split.length) next = { text: split[0].what, who: split[0].who };
    else if (r.members.length) next = { text: 'اطلب من كل عضو يكتب أول خطوة عملية عنده في الجولة الجاية.', who: r.members[0].name };
    else next = { text: 'ضيف أعضاء الفريق الأول.', who: '—' };

    var per = {};
    split.forEach(function (s) { per[s.who] = (per[s.who] || 0) + 1; });

    r.analysis = {
      round: roundNo,
      answers: msgs.length,
      decisions: decisions.slice(0, 8),
      split: split,
      next: next,
      soft: soft,
      perMember: per,
      ts: Date.now()
    };
    save();
    return r.analysis;
  }

  function closeRound(r) {
    var a = analyze(r);
    r.round = r.round + 1;
    save();
    return a;
  }

  function tasksFromAnalysis(r) {
    var a = r.analysis;
    if (!a || !a.split.length) return 0;
    var added = 0;
    a.split.forEach(function (s) {
      var exists = r.tasks.some(function (t) { return norm(t.title) === norm(s.what); });
      if (exists) return;
      r.tasks.push({
        id: 'tk_' + uid(),
        title: s.what,
        owner: s.who,
        memberId: s.memberId,
        status: 'todo',
        prompt: s.memberId ? short(buildPrompt(r, findMember(r, s.memberId) || { name: s.who, role: '', roleKey: 'custom' }, a.round), 1400) : '',
        round: a.round,
        createdAt: Date.now()
      });
      added++;
    });
    save();
    return added;
  }

  /* ---------- تصدير واستيراد ---------- */
  function exportRoom(r) {
    return JSON.stringify({ app: 'ghorfet', version: 1, exportedAt: new Date().toISOString(), room: r }, null, 2);
  }

  function importRoom(text) {
    var d = JSON.parse(text);
    var r = d && d.room ? d.room : d;
    if (!r || !r.id || !Array.isArray(r.members)) throw new Error('الملف مش غرفة صالحة');
    r.id = 'rm_' + uid();
    r.name = r.name || 'غرفة مستوردة';
    r.members = r.members || [];
    r.messages = r.messages || [];
    r.tasks = r.tasks || [];
    r.round = r.round || 1;
    r.settings = r.settings || { baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai', apiKey: '', model: 'gemini-helium' };
    state.rooms.unshift(r);
    state.activeId = r.id;
    save();
    return r;
  }

  /* ---------- التشغيل التلقائي بمفتاح المستخدم ---------- */
  function chatUrl(base) {
    var b = String(base || '').trim().replace(/\/+$/, '');
    if (!b) b = 'https://api.openai.com/v1';
    if (!/\/chat\/completions$/.test(b)) b += '/chat/completions';
    return b;
  }

  async function callModel(settings, messages, signal) {
    var res = await fetch(chatUrl(settings.baseUrl), {
      method: 'POST',
      signal: signal,
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + settings.apiKey },
      body: JSON.stringify({ model: settings.model || 'gpt-4o-mini', messages: messages, temperature: 0.7 })
    });
    var data = null;
    try { data = await res.json(); } catch (e) { /* ignore */ }
    if (!res.ok) {
      var info = errorInfo(data, res.status);
      throw new Error(arabicReason(info.status, info.msg));
    }
    var out = data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
    if (!out) throw new Error('الرد رجع فاضي');
    return String(out).trim();
  }

  function providerFor(base) {
    var b = String(base || '').replace(/\/+$/, '');
    for (var i = 0; i < PROVIDERS.length; i++) {
      if (PROVIDERS[i].base && PROVIDERS[i].base.replace(/\/+$/, '') === b) return PROVIDERS[i];
    }
    return null;
  }

  function errorInfo(data, status) {
    var e = null;
    if (Array.isArray(data)) e = data[0] && data[0].error;
    else if (data && data.error) e = data.error;
    var msg = e && (e.message || e.status || e.code);
    return { status: status, msg: msg || ('HTTP ' + status) };
  }

  function arabicReason(status, msg) {
    var low = String(msg || '').toLowerCase();
    if (status === 401 || status === 403 || low.indexOf('api key') >= 0 || low.indexOf('api_key') >= 0 || low.indexOf('invalid_argument') >= 0) return 'المفتاح مش مقبول — اتأكد إنك نسخته كامل';
    if (status === 404) return 'العنوان أو اسم الموديل غلط';
    if (status === 429) return 'الحد اليومي خلص — جرب بعد شوية';
    if (status >= 500) return 'الخدمة نفسها فيها مشكلة — جرب تاني';
    if (low.indexOf('model') >= 0) return 'اسم الموديل مش موجود في الخدمة دي';
    return msg || ('HTTP ' + status);
  }

  /* طلب صغير جدًا بس للتأكد إن المفتاح شغال */
  async function testKey(settings) {
    var body = {
      model: (settings.model || 'gemini-helium'),
      messages: [{ role: 'user', content: 'اكتب كلمة: تمام' }],
      max_tokens: 8
    };
    var res, data = null;
    try {
      res = await fetch(chatUrl(settings.baseUrl), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + (settings.apiKey || '') },
        body: JSON.stringify(body)
      });
    } catch (e) {
      return { ok: false, message: 'مفيش اتصال بالخدمة — اتأكد من النت' };
    }
    try { data = await res.json(); } catch (e) { /* ignore */ }
    if (res.ok) {
      return { ok: true, message: 'المفتاح شغال ✓ — الموديل ' + body.model };
    }
    var info = errorInfo(data, res.status);
    return { ok: false, message: arabicReason(info.status, info.msg) + ' (' + info.status + ')' };
  }

  async function runRound(r, onStep, onAnswer) {
    if (!r.settings.apiKey) throw new Error('مفيش مفتاح محفوظ');
    var roundNo = r.round;
    var done = [];
    for (var i = 0; i < r.members.length; i++) {
      var m = r.members[i];
      if (onStep) onStep(i, r.members.length, m);
      var prompt = buildPrompt(r, m, roundNo);
      if (done.length) {
        prompt += '\n\n## ردود فريقك في نفس الجولة (اتكلم معاهم، متكررش كلامهم)\n' +
          done.map(function (d) { return d.name + ': ' + short(d.text, 900); }).join('\n\n');
      }
      var msgs = [
        { role: 'system', content: 'انت ' + m.name + '، دورك ' + m.role + ' في فريق شغل. ردك مختصر ومنظم وعملي.' },
        { role: 'user', content: prompt }
      ];
      var text = await callModel(r.settings, msgs);
      addAnswer(r, m.id, text);
      done.push({ name: m.name, text: text });
      if (onAnswer) onAnswer(m, text);
    }
    return done.length;
  }

  global.Ghorfet = {
    ROLES: ROLES, TEAMS: TEAMS, PROVIDERS: PROVIDERS, state: state,
    load: load, save: save, room: room, roleOf: roleOf,
    createRoom: createRoom, addMember: addMember, findMember: findMember,
    addAnswer: addAnswer, roundAnswers: roundAnswers,
    buildPrompt: buildPrompt, analyze: analyze, closeRound: closeRound,
    tasksFromAnalysis: tasksFromAnalysis, exportRoom: exportRoom, importRoom: importRoom,
    runRound: runRound, testKey: testKey, providerFor: providerFor, uid: uid, norm: norm, short: short
  };
})(window);
