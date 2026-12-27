/* الواجهة — الرسم والأحداث */
(function (global) {
  'use strict';
  var G = global.Ghorfet;
  var V = global.GhorfetViews;
  var esc = V.esc;

  function $(s, el) { return (el || document).querySelector(s); }
  function $$(s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); }

  var toastTimer = null;
  function toast(msg, ms) {
    var t = $('#toast');
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.hidden = true; }, ms || 2200);
  }

  function copy(text) {
    var done = function () { toast('اتنسخ ✓'); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, fallback);
    } else fallback();
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); done(); } catch (e) { toast('انسخ يدوي — المتصفح رفض'); }
      ta.remove();
    }
  }

  function render() {
    var r = G.room();
    $('#roomNameTop').textContent = r ? r.name : '—';
    $$('#tabs button').forEach(function (b) {
      b.classList.toggle('on', b.dataset.tab === G.state.tab);
    });
    var app = $('#app');
    if (!r) {
      app.innerHTML = '<div class="card"><h2>ابدأ غرفة</h2>' +
        '<p class="small mut">غرفة واحدة تجمع أكتر من AI على نفس المشروع: كل واحد له دور وبرومبت، وردودهم ترجع في نقاش واحد، والغرفة تطلع القرارات وتقسيم الشغل.</p>' +
        '<button class="btn btn-primary block" data-action="new-room">+ غرفة جديدة</button>' +
        '<button class="btn btn-ghost block" data-action="import-room">استيراد غرفة (JSON)</button></div>';
      return;
    }
    var fn = { room: V.room, prompts: V.prompts, discussion: V.discussion, result: V.result, tasks: V.tasks }[G.state.tab] || V.room;
    app.innerHTML = fn(r);
    window.scrollTo(0, 0);
    bindInputs(r);
  }

  function bindInputs(r) {
    var name = $('#roomName');
    if (name) name.addEventListener('input', function () { r.name = name.value; $('#roomNameTop').textContent = r.name || '—'; G.save(); });
    var goal = $('#roomGoal');
    if (goal) goal.addEventListener('input', function () { r.goal = goal.value; G.save(); });
  }

  /* ---------- المودالات ---------- */
  function openModal(html) {
    $('#modalCard').innerHTML = html;
    $('#modal').hidden = false;
  }
  function closeModal() { $('#modal').hidden = true; $('#modalCard').innerHTML = ''; }

  function modalNewRoom() {
    openModal(
      '<h2>غرفة جديدة</h2>' +
      '<div class="field"><label>اسم المشروع</label><input type="text" id="nrName" placeholder="مثال: موقع القعدة"></div>' +
      '<div class="field"><label>الهدف</label><textarea id="nrGoal" placeholder="اكتب الهدف في سطرين…"></textarea></div>' +
      '<button class="btn btn-primary block" data-action="create-room">اعمل الغرفة</button>' +
      '<button class="btn btn-ghost block" data-action="close-modal">إلغاء</button>'
    );
    setTimeout(function () { var i = $('#nrName'); if (i) i.focus(); }, 50);
  }

  function modalMember(r) {
    var chips = G.ROLES.map(function (role, i) {
      return '<button class="chip ' + (i === 0 ? 'on' : '') + '" data-role="' + role.key + '">' + role.name + '</button>';
    }).join('');
    openModal(
      '<h2>عضو جديد</h2>' +
      '<div class="field"><label>دور العضو</label><div class="chips" id="roleChips">' + chips + '</div></div>' +
      '<div class="field"><label>الاسم (اختياري)</label><input type="text" id="mbName" placeholder="مثال: جي بي تي"></div>' +
      '<div class="field"><label>المزوّد (اختياري)</label><input type="text" id="mbProv" placeholder="ChatGPT / Claude / Gemini…"></div>' +
      '<button class="btn btn-primary block" data-action="create-member">ضيف العضو</button>' +
      '<button class="btn btn-ghost block" data-action="close-modal">إلغاء</button>'
    );
  }

  function modalSettings(r) {
    var cur = G.providerFor(r.settings.baseUrl);
    var chips = G.PROVIDERS.map(function (p) {
      return '<button class="chip ' + (cur && cur.key === p.key ? 'on' : '') + '" data-provider="' + p.key + '">' +
        p.name + (p.note ? ' · ' + p.note : '') + '</button>';
    }).join('');
    openModal(
      '<h2>مفتاح API</h2>' +
      '<p class="small mut">بالمفتاح الغرفة تنادي كل عضو لوحده، ويردوا على بعض في نفس الجولة من غير نسخ ولزق.</p>' +
      '<div class="field"><label>الخدمة</label><div class="chips" id="provChips">' + chips + '</div>' +
      '<div class="hint" id="provHint"></div></div>' +
      '<div class="field"><label>Base URL</label><input type="url" id="stBase" value="' + esc(r.settings.baseUrl) + '" placeholder="https://api.openai.com/v1"></div>' +
      '<div class="field"><label>الموديل</label><input type="text" id="stModel" value="' + esc(r.settings.model) + '" placeholder="gemini-helium"></div>' +
      '<div class="field"><label>المفتاح</label><input type="password" id="stKey" value="' + esc(r.settings.apiKey) + '" placeholder="الصق المفتاح هنا"></div>' +
      '<div class="hint">المفتاح بيتخزن في متصفحك بس. مفيش سيرفر بتاعنا أصلاً، فمفيش حاجة بتروح لحد.</div>' +
      '<div class="hint" id="stTest"></div>' +
      '<button class="btn btn-primary block" data-action="test-key">جرّب المفتاح</button>' +
      '<button class="btn btn-ghost block" data-action="save-settings">حفظ</button>' +
      '<button class="btn btn-ghost block" data-action="clear-key">امسح المفتاح</button>' +
      '<button class="btn btn-ghost block" data-action="close-modal">إغلاق</button>'
    );
    updateProviderHint();
  }

  function updateProviderHint() {
    var base = $('#stBase'), hint = $('#provHint');
    if (!base || !hint) return;
    var p = G.providerFor(base.value.trim());
    hint.textContent = p && p.key === 'gemini'
      ? 'من Google AI Studio: aistudio.google.com/apikey — مفتاح مجاني، والقراءة والكتابة على gemini-helium مجانية.'
      : (p && p.key === 'custom' ? 'أي خدمة متوافقة مع OpenAI: Base URL + موديل + مفتاح.' : '');
  }

  function modalTask(r) {
    openModal(
      '<h2>مهمة جديدة</h2>' +
      '<div class="field"><label>المهمة</label><textarea id="tkTitle" placeholder="مثال: اعمل شاشة البداية"></textarea></div>' +
      '<div class="field"><label>المسؤول</label><select id="tkOwner"><option value="">أنا</option>' +
      r.members.map(function (m) { return '<option value="' + m.id + '">' + esc(m.name) + '</option>'; }).join('') +
      '</select></div>' +
      '<button class="btn btn-primary block" data-action="create-task">ضيف المهمة</button>' +
      '<button class="btn btn-ghost block" data-action="close-modal">إلغاء</button>'
    );
  }

  /* ---------- الغرف (الدرج) ---------- */
  function renderRooms() {
    var list = $('#roomsList');
    list.innerHTML = G.state.rooms.map(function (r) {
      return '<div class="room-item ' + (r.id === G.state.activeId ? 'on' : '') + '" data-action="pick-room" data-id="' + r.id + '">' +
        '<b>' + esc(r.name) + '</b>' +
        '<small>جولة ' + r.round + ' · ' + r.members.length + ' عضو · ' + r.messages.length + ' رد</small>' +
        '</div>';
    }).join('') || '<div class="empty">مفيش غرف</div>';
  }

  function openDrawer() { renderRooms(); $('#drawer').hidden = false; }
  function closeDrawer() { $('#drawer').hidden = true; }

  /* ---------- تشغيل الجولة تلقائي ---------- */
  var running = false;
  async function autoRound() {
    if (running) return;
    var r = G.room();
    if (!r || !r.members.length) return toast('ضيف أعضاء الأول');
    if (!r.settings.apiKey) return modalSettings(r);
    running = true;
    G.state.running = { name: r.members[0].name, i: 1, total: r.members.length };
    G.state.tab = 'discussion';
    render();
    try {
      var n = await G.runRound(r,
        function (i, total, m) {
          G.state.running = { name: m.name, i: i + 1, total: total };
          render();
        },
        function () { render(); }
      );
      toast('خلصت الجولة: ' + n + ' رد — اضغط اقفل الجولة', 3500);
    } catch (e) {
      toast('وقفت: ' + (e.message || 'خطأ في الاتصال'), 5000);
    }
    running = false;
    G.state.running = null;
    render();
  }

  /* ---------- الأحداث ---------- */
  document.addEventListener('click', async function (e) {
    var tabBtn = e.target.closest('#tabs button');
    if (tabBtn) { G.state.tab = tabBtn.dataset.tab; render(); return; }

    var provChip = e.target.closest('#provChips .chip');
    if (provChip) {
      $$('#provChips .chip').forEach(function (c) { c.classList.remove('on'); });
      provChip.classList.add('on');
      var prov = null;
      G.PROVIDERS.forEach(function (p) { if (p.key === provChip.dataset.provider) prov = p; });
      if (prov) {
        if (prov.base) $('#stBase').value = prov.base;
        $('#stModel').value = prov.model || '';
        $('#stModel').placeholder = prov.model || 'اسم الموديل';
        var box = $('#stTest'); if (box) box.textContent = '';
        updateProviderHint();
      }
      return;
    }

    var roleChip = e.target.closest('#roleChips .chip');
    if (roleChip) {
      $$('#roleChips .chip').forEach(function (c) { c.classList.remove('on'); });
      roleChip.classList.add('on');
      return;
    }

    var el = e.target.closest('[data-action]');
    if (!el) {
      if (e.target.id === 'modal') closeModal();
      return;
    }
    var a = el.dataset.action, id = el.dataset.id, r = G.room();

    switch (a) {
      case 'open-rooms': openDrawer(); break;
      case 'close-drawer': closeDrawer(); break;
      case 'close-modal': closeModal(); break;
      case 'new-room': closeDrawer(); modalNewRoom(); break;
      case 'pick-room':
        G.state.activeId = id; G.save(); closeDrawer(); render(); break;
      case 'create-room': {
        var nm = $('#nrName').value.trim() || 'غرفة جديدة';
        var gl = $('#nrGoal').value.trim();
        G.createRoom(nm, gl);
        closeModal(); G.state.tab = 'room'; render(); toast('اتعملت الغرفة');
        break;
      }
      case 'del-room':
        if (confirm('تحذف الغرفة «' + r.name + '»؟ مفيش رجوع.')) {
          G.state.rooms = G.state.rooms.filter(function (x) { return x.id !== r.id; });
          G.state.activeId = G.state.rooms[0] ? G.state.rooms[0].id : null;
          G.save(); render();
        }
        break;
      case 'open-settings': modalSettings(r); break;
      case 'test-key': {
        var st = {
          baseUrl: $('#stBase').value.trim() || 'https://generativelanguage.googleapis.com/v1beta/openai',
          model: $('#stModel').value.trim(),
          apiKey: $('#stKey').value.trim()
        };
        var box = $('#stTest');
        if (!st.apiKey) { box.innerHTML = '<span style="color:var(--bad)">الصق المفتاح الأول</span>'; break; }
        box.innerHTML = '<span class="spinner"></span> بجرب المفتاح…';
        el.disabled = true;
        var res = await G.testKey(st);
        el.disabled = false;
        box.innerHTML = (res.ok ? '<span style="color:var(--acc2)">' : '<span style="color:var(--bad)">') + esc(res.message) + '</span>';
        if (res.ok) {
          r.settings.baseUrl = st.baseUrl;
          r.settings.model = st.model || 'gemini-helium';
          r.settings.apiKey = st.apiKey;
          G.save();
          box.innerHTML += '<div class="hint">اتحفظ — اقفل النافذة وابدأ الجولة.</div>';
        }
        break;
      }
      case 'save-settings':
        r.settings.baseUrl = $('#stBase').value.trim() || 'https://api.openai.com/v1';
        r.settings.model = $('#stModel').value.trim() || 'gpt-4o-mini';
        r.settings.apiKey = $('#stKey').value.trim();
        G.save(); closeModal(); render(); toast('اتحفظ');
        break;
      case 'clear-key':
        r.settings.apiKey = ''; G.save(); closeModal(); render(); toast('اتمسح المفتاح');
        break;
      case 'add-member': modalMember(r); break;
      case 'create-member': {
        var chip = $('#roleChips .chip.on');
        var roleKey = chip ? chip.dataset.role : 'custom';
        G.addMember(r, roleKey, $('#mbName').value, $('#mbProv').value);
        closeModal(); render(); toast('اتضاف العضو');
        break;
      }
      case 'rename-member': {
        var mm = G.findMember(r, id);
        var nn = prompt('اسم العضو', mm ? mm.name : '');
        if (nn && nn.trim()) { mm.name = nn.trim(); G.save(); render(); }
        break;
      }
      case 'del-member':
        r.members = r.members.filter(function (m) { return m.id !== id; });
        G.save(); render(); break;
      case 'team': {
        var keys = G.TEAMS[el.dataset.team] || [];
        var have = r.members.map(function (m) { return m.roleKey; });
        keys.forEach(function (k) { if (have.indexOf(k) < 0) G.addMember(r, k); });
        render(); toast('الفريق جاهز');
        break;
      }
      case 'go-tab': G.state.tab = el.dataset.tab; render(); break;
      case 'copy-prompt': {
        var m = G.findMember(r, id);
        copy(G.buildPrompt(r, m, r.round));
        break;
      }
      case 'save-answer': {
        var ta = document.querySelector('textarea[data-answer="' + id + '"]');
        if (!ta || !ta.value.trim()) return toast('الصق الرد الأول');
        G.addAnswer(r, id, ta.value);
        ta.value = '';
        render(); toast('الرد دخل المناقشة');
        break;
      }
      case 'auto-round': autoRound(); break;
      case 'close-round': {
        if (!G.roundAnswers(r).length) return toast('مفيش ردود في الجولة دي');
        var an = G.closeRound(r);
        G.state.tab = 'result'; render();
        toast('الجولة ' + an.round + ' اتقفلت: ' + an.decisions.length + ' قرار، ' + an.split.length + ' نقطة شغل', 3500);
        break;
      }
      case 'reanalyze': G.analyze(r); render(); toast('اتحلل تاني'); break;
      case 'copy-thread': {
        var txt = r.messages.map(function (m) {
          var mb = G.findMember(r, m.memberId);
          return '[' + m.round + '] ' + (mb ? mb.name : '') + ': ' + m.text;
        }).join('\n\n');
        copy(txt || 'مفيش كلام');
        break;
      }
      case 'to-tasks': {
        var n = G.tasksFromAnalysis(r);
        G.state.tab = 'tasks'; render();
        toast(n ? 'اتضاف ' + n + ' مهمة' : 'المهام موجودة بالفعل');
        break;
      }
      case 'add-task': modalTask(r); break;
      case 'create-task': {
        var title = $('#tkTitle').value.trim();
        if (!title) return toast('اكتب المهمة');
        var ownerId = $('#tkOwner').value;
        var mem = ownerId ? G.findMember(r, ownerId) : null;
        r.tasks.push({
          id: 'tk_' + G.uid(), title: title, owner: mem ? mem.name : 'أنا', memberId: ownerId || null,
          status: 'todo', prompt: mem ? G.short(G.buildPrompt(r, mem, r.round), 1400) : '', round: r.round, createdAt: Date.now()
        });
        G.save(); closeModal(); render(); toast('اتضافت');
        break;
      }
      case 'cycle-task': {
        var t = r.tasks.filter(function (x) { return x.id === id; })[0];
        if (!t) break;
        t.status = t.status === 'todo' ? 'doing' : t.status === 'doing' ? 'done' : 'todo';
        G.save(); render();
        break;
      }
      case 'del-task':
        r.tasks = r.tasks.filter(function (x) { return x.id !== id; });
        G.save(); render(); break;
      case 'copy-task': {
        var tk = r.tasks.filter(function (x) { return x.id === id; })[0];
        if (tk) copy(tk.prompt || tk.title);
        break;
      }
      case 'export-room': {
        var blob = new Blob([G.exportRoom(r)], { type: 'application/json' });
        var url = URL.createObjectURL(blob);
        var link = document.createElement('a');
        link.href = url;
        link.download = 'ghorfet-' + (r.name || 'room').replace(/\s+/g, '-') + '.json';
        document.body.appendChild(link); link.click(); link.remove();
        setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
        toast('اتصدّرت');
        break;
      }
      case 'import-room': $('#importFile').click(); break;
    }
  });

  $('#importFile').addEventListener('change', function (e) {
    var f = e.target.files[0];
    if (!f) return;
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var room = G.importRoom(String(reader.result));
        closeDrawer(); G.state.tab = 'room'; render();
        toast('اتستوردت: ' + room.name);
      } catch (err) {
        toast('الملف مش غرفة صالحة');
      }
    };
    reader.readAsText(f);
    e.target.value = '';
  });

  /* ---------- تشغيل ---------- */
  G.load();
  render();
  global.GhorfetUI = { toast: toast, render: render };
})(window);
