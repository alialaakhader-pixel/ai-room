/* الشاشات — بترجع HTML لكل تاب */
(function (global) {
  'use strict';
  var G = global.Ghorfet;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function avatar(m, size) {
    return '<span class="avatar" style="background:' + (m.color || '#a8c46a') + '">' + esc(String(m.name || '؟').slice(0, 2)) + '</span>';
  }

  function memberRow(r, m) {
    return '<div class="member">' + avatar(m) +
      '<div class="grow"><div class="who">' + esc(m.name) + '</div>' +
      '<div class="role">' + esc(m.role) + (m.provider ? ' · ' + esc(m.provider) : '') + '</div></div>' +
      '<button class="mini-x" data-action="rename-member" data-id="' + m.id + '">تعديل</button>' +
      '<button class="mini-x" data-action="del-member" data-id="' + m.id + '">حذف</button></div>';
  }

  /* ---------- الغرفة ---------- */
  function room(r) {
    var answers = G.roundAnswers(r).length;
    var h = '';
    h += '<div class="card">' +
      '<div class="field"><label>اسم المشروع</label><input type="text" id="roomName" value="' + esc(r.name) + '"></div>' +
      '<div class="field"><label>الهدف — إيه اللي عايز الفريق يوصله؟</label>' +
      '<textarea id="roomGoal" placeholder="مثال: موقع صغير للعبة، لازم يفتح على موبايل ضعيف، وفيه ٣ شاشات بس.">' + esc(r.goal) + '</textarea>' +
      '<div class="hint">الهدف ده بيتحط في برومبت كل عضو، فكل ما كان أوضح كل ما الردود كانت أحسن.</div></div>' +
      '</div>';

    h += '<div class="card">' +
      '<div class="row spread"><h2>الفريق <span class="badge">' + r.members.length + '</span></h2>' +
      '<button class="btn btn-sm" data-action="add-member">+ عضو</button></div>';
    if (!r.members.length) {
      h += '<div class="empty">مفيش أعضاء. ابدأ بفريق جاهز في ضغطة:</div>' +
        '<button class="btn btn-primary block" data-action="team" data-team="four">فريق ٤: مصمم + مبرمج + كاتب + مراجع</button>' +
        '<button class="btn btn-ghost block" data-action="team" data-team="three">فريق ٣ خفيف: مصمم + مبرمج + مراجع</button>';
    } else {
      r.members.forEach(function (m) { h += memberRow(r, m); });
      h += '<div class="hr"></div><div class="chips">' +
        '<button class="chip" data-action="team" data-team="four">+ فريق ٤ كامل</button>' +
        '<button class="chip" data-action="team" data-team="three">+ فريق ٣ خفيف</button>' +
        '</div>';
    }
    h += '</div>';

    h += '<div class="card">' +
      '<div class="row spread"><h2>الجولة ' + r.round + '</h2><span class="badge">' + answers + ' رد</span></div>' +
      '<p class="small mut">كل جولة: كل عضو بياخد برومبته، تجيب رده وتلزقه، والغرفة تطلع القرارات وتقسيم الشغل.</p>' +
      '<button class="btn btn-primary block" data-action="go-tab" data-tab="prompts">افتح برومبتات الجولة</button>' +
      '<button class="btn btn-ghost block" data-action="close-round"' + (answers ? '' : ' disabled') + '>اقفل الجولة واستخرج القرارات</button>' +
      '</div>';

    h += '<div class="card tight">' +
      '<div class="row wrap">' +
      '<button class="btn btn-sm" data-action="export-room">تصدير الغرفة</button>' +
      '<button class="btn btn-sm" data-action="import-room">استيراد</button>' +
      '<button class="btn btn-sm btn-danger" data-action="del-room">حذف الغرفة</button>' +
      '</div>' +
      '<div class="hint">كل حاجة محفوظة في المتصفح على جهازك. التصدير بيطلع ملف JSON فيه الغرفة كلها.</div>' +
      '</div>';
    return h;
  }

  /* ---------- البرومبتات ---------- */
  function prompts(r) {
    if (!r.members.length) return '<div class="card empty">ضيف أعضاء الفريق الأول من تاب «الغرفة».</div>';
    var answered = {};
    G.roundAnswers(r).forEach(function (m) { answered[m.memberId] = true; });
    var h = '';

    h += '<div class="card tight">' +
      '<div class="row spread"><b>الجولة ' + r.round + '</b><span class="badge">' + G.roundAnswers(r).length + '/' + r.members.length + ' رد</span></div>' +
      '<div class="hint">انسخ برومبت كل عضو، حطه في أي AI، وارجع الصق رده هنا. البرومبت جواه هدف المشروع والكلام اللي اتقال ودور العضو.</div>' +
      (r.settings.apiKey
        ? '<button class="btn btn-primary block" data-action="auto-round">شغّل الجولة تلقائي — ' + r.members.length + ' أعضاء يردوا لوحدهم</button>' +
          '<div class="hint">بالموديل ' + esc(r.settings.model || '') + '. أو انسخ برومبت أي عضو تحت لو حابب تجيبه من بره.</div>'
        : '<button class="btn btn-ghost block" data-action="open-settings">ضيف مفتاح API — وخليهم يتكلموا لوحدهم</button>' +
          '<div class="hint">من غير مفتاح، انسخ برومبت كل عضو والصق رده — كله شغال.</div>') +
      '</div>';

    r.members.forEach(function (m) {
      var prompt = G.buildPrompt(r, m, r.round);
      h += '<div class="card" data-card="' + m.id + '">' +
        '<div class="row">' + avatar(m) + '<div class="grow"><div class="who">' + esc(m.name) + '</div>' +
        '<div class="role">' + esc(m.role) + '</div></div>' +
        '<button class="btn btn-sm" data-action="copy-prompt" data-id="' + m.id + '">انسخ</button></div>' +
        '<pre class="prompt" id="pr_' + m.id + '">' + esc(prompt) + '</pre>' +
        '<textarea data-answer="' + m.id + '" placeholder="الصق هنا رد ' + esc(m.name) + '…"></textarea>' +
        '<button class="btn btn-primary block" data-action="save-answer" data-id="' + m.id + '">أضف رد ' + esc(m.name) + '</button>' +
        (answered[m.id] ? '<div class="hint">✓ فيه رد من العضو ده في الجولة ' + r.round + '</div>' : '') +
        '</div>';
    });
    return h;
  }

  /* ---------- المناقشة ---------- */
  function discussion(r) {
    if (!r.messages.length) {
      return '<div class="card empty">لسه مفيش كلام. افتح تاب «البرومبت»، خد برومبت كل عضو، وارجع الصق ردوده.</div>';
    }
    var h = '';
    if (G.state.running) {
      h += '<div class="card" style="border-color:var(--acc2)">' +
        '<div class="row"><span class="spinner"></span><b>بيكلم ' + esc(G.state.running.name) + ' (' + G.state.running.i + '/' + G.state.running.total + ')</b></div>' +
        '<div class="hint">كل عضو بياخد برومبته وردود اللي قبله في نفس الجولة، وردوده بتنزل هنا لوحدها.</div></div>';
    }
    var lastRound = null;
    r.messages.forEach(function (msg) {
      var m = G.findMember(r, msg.memberId) || { name: 'عضو', role: '', color: '#9db0a3' };
      if (msg.round !== lastRound) {
        h += '<div class="round-sep">الجولة ' + msg.round + '</div>';
        lastRound = msg.round;
      }
      h += '<div class="msg">' +
        '<div class="msg-head">' + avatar(m) +
        '<div><div class="msg-name">' + esc(m.name) + '</div><div class="msg-role">' + esc(m.role) + '</div></div></div>' +
        '<div class="msg-body">' + esc(msg.text) + '</div>' +
        '</div>';
    });
    h = '<div class="card">' + h + '</div>';
    h += '<div class="card tight">' +
      '<button class="btn btn-primary block" data-action="close-round">اقفل الجولة ' + r.round + ' واستخرج القرارات</button>' +
      '<button class="btn btn-ghost block" data-action="copy-thread">انسخ المناقشة كلها</button>' +
      '</div>';
    return h;
  }

  /* ---------- القرارات ---------- */
  function result(r) {
    var a = r.analysis;
    if (!a) {
      return '<div class="card empty">' +
        '<p>لسه مفيش تحليل. اقفل الجولة الأول (أو اضغط الزرار ده) والغرفة هتطلع القرارات وتقسيم الشغل من كلام الفريق.</p>' +
        '<button class="btn btn-primary block" data-action="close-round">استخرج القرارات من الجولة ' + r.round + '</button>' +
        '</div>';
    }
    var h = '';
    h += '<div class="card">' +
      '<div class="row spread"><h2>قرارات الجولة ' + a.round + '</h2><span class="badge">' + a.answers + ' رد</span></div>' +
      (a.soft ? '<div class="hint">مفيش صيغة قرار صريحة في الردود، فدي أقرب النقاط العملية اللي اتقالت.</div>' : '');
    if (a.decisions.length) {
      h += '<ul class="list">' + a.decisions.map(function (d) {
        return '<li><span class="tag">' + esc(d.by) + '</span>' + esc(d.text) + '</li>';
      }).join('') + '</ul>';
    } else {
      h += '<div class="empty">مفيش قرارات واضحة. اطلب من الفريق يكتب قراره في سطر يبدأ بـ«نقرر…».</div>';
    }
    h += '</div>';

    h += '<div class="card">' +
      '<h2>تقسيم الشغل</h2>';
    if (a.split.length) {
      h += '<ul class="list">' + a.split.map(function (s) {
        return '<li><span class="tag">' + esc(s.who) + '</span>' + esc(s.what) + '</li>';
      }).join('') + '</ul>';
    } else {
      h += '<div class="empty">مفيش نقاط عملية واضحة في الردود.</div>';
    }
    h += '</div>';

    h += '<div class="card" style="border-color:var(--acc)">' +
      '<h2>الخطوة الجاية</h2>' +
      '<p><b>' + esc(a.next.who) + ':</b> ' + esc(a.next.text) + '</p>' +
      '<div class="row wrap">' +
      '<button class="btn btn-primary" data-action="to-tasks">حوّل التقسيم لمهام</button>' +
      '<button class="btn btn-sm" data-action="reanalyze">أعد التحليل</button>' +
      '<button class="btn btn-sm" data-action="go-tab" data-tab="tasks">افتح المهام</button>' +
      '</div></div>';
    return h;
  }

  /* ---------- المهام ---------- */
  var ST = { todo: 'على السلك', doing: 'شغال', done: 'خلص' };
  function tasks(r) {
    var h = '<div class="card tight"><div class="row spread"><b>مهام الغرفة</b>' +
      '<button class="btn btn-sm" data-action="add-task">+ مهمة</button></div>' +
      '<div class="hint">دوس على الحالة عشان تغيّرها: على السلك → شغال → خلص.</div></div>';
    if (!r.tasks.length) {
      h += '<div class="card empty">مفيش مهام. اقفل جولة، وبعدها اضغط «حوّل التقسيم لمهام».</div>';
      return h;
    }
    var order = { todo: 0, doing: 1, done: 2 };
    r.tasks.slice().sort(function (x, y) { return order[x.status] - order[y.status]; }).forEach(function (t) {
      h += '<div class="task ' + (t.status === 'done' ? 'done' : '') + '">' +
        '<div class="task-title">' + esc(t.title) + '</div>' +
        '<div class="task-meta">' +
        '<button class="status-pill st-' + t.status + '" data-action="cycle-task" data-id="' + t.id + '">' + ST[t.status] + '</button>' +
        '<span>👤 ' + esc(t.owner || 'أنا') + '</span>' +
        (t.prompt ? '<button data-action="copy-task" data-id="' + t.id + '">برومبت المهمة</button>' : '') +
        '<button class="btn-danger" data-action="del-task" data-id="' + t.id + '">حذف</button>' +
        '</div></div>';
    });
    return h;
  }

  global.GhorfetViews = { room: room, prompts: prompts, discussion: discussion, result: result, tasks: tasks, esc: esc, ST: ST };
})(window);
