(function () {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];

  /* ---------- 吊車動畫 ---------- */
  const PIVOT = [170, 328];
  const INTRO = 3.2;   // 開車進場秒數
  const LOOP = 13;     // 每輪舉升秒數
  const ease = (t) => (t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t));
  const el = {};
  ['truck', 'legs', 'ram', 'boom', 'b2', 'b3', 'basket', 'arm', 'sign', 'w1', 'w2'].forEach((id) => { el[id] = $('#' + id); });

  function pose({ x = 0, legs = 1, angle = 30, ext = 95, arm = 0, lit = true }) {
    const a = angle * Math.PI / 180;
    const at = (l) => [PIVOT[0] + l * Math.cos(a), PIVOT[1] - l * Math.sin(a)];
    const tip = at(190 + ext);
    const ram = at(105);
    el.truck.setAttribute('transform', `translate(${x} 0)`);
    el.legs.setAttribute('transform', `translate(0 ${(legs - 1) * 34})`);
    el.boom.setAttribute('transform', `translate(${PIVOT[0]} ${PIVOT[1]}) rotate(${-angle})`);
    el.b2.setAttribute('transform', `translate(${(ext - 95) / 2} 0)`);
    el.b3.setAttribute('transform', `translate(${ext - 95} 0)`);
    el.ram.setAttribute('d', `M176 392 ${ram[0]} ${ram[1] + 12}`);
    el.basket.setAttribute('transform', `translate(${tip[0]} ${tip[1]})`);
    el.arm.setAttribute('transform', `rotate(${arm} 42 -36)`);
    el.sign.classList.toggle('off', !lit);
    el.w1.setAttribute('transform', `rotate(${x} 96 451)`);
    el.w2.setAttribute('transform', `rotate(${x} 328 451)`);
  }

  function frame(t) {
    if (t < INTRO) {
      const k = 1 - Math.pow(1 - t / INTRO, 3);
      return pose({ x: 760 * (1 - k), legs: 0, angle: 3, ext: 0, lit: false });
    }
    const s = (t - INTRO) % LOOP;
    const first = t - INTRO < LOOP;
    const up = ease((s - 0.9) / 1.8) - ease((s - 10.2) / 1.8);
    const out = ease((s - 2.1) / 1.8) - ease((s - 9.2) / 1.8);
    const working = s > 4.1 && s < 6.6;
    pose({
      legs: first ? ease(s / 0.8) : 1,
      angle: 3 + 27 * up,
      ext: 95 * out,
      arm: working ? 22 * Math.sin((s - 4.1) * 11) : (s >= 6.6 && s < 9 ? -45 + 14 * Math.sin(s * 8) : 0),
      lit: s > 6.6 && s < 12
    });
  }

  const playing = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  let visible = true;
  let clock = 0;
  let last = 0;
  function tick(now) {
    if (playing && visible) {
      clock += Math.min((now - last) / 1000, 0.1);
      frame(clock);
    }
    last = now;
    requestAnimationFrame(tick);
  }
  new IntersectionObserver((e) => { visible = e[e.length - 1].isIntersecting; }).observe($('#scene'));
  document.documentElement.classList.toggle('still', !playing); // 系統關閉動畫效果時保持靜止
  if (playing) frame(0);
  requestAnimationFrame(tick);

  /* ---------- 影片 ---------- */
  if (location.protocol === 'file:') {
    // YouTube 不允許在直接開啟的本機檔案裡播放
    $('#player').innerHTML = '<p>直接開啟檔案時無法播放YouTube影片。<br>請改用「預覽網站.bat」開啟，或上線後觀看。</p>';
  } else {
    const v = $('#player iframe');
    v.src = v.dataset.src;
  }

  /* ---------- 頁內視窗：申請書、一覽表 ---------- */
  const form = (id, name, ext) => ({
    title: `${name}申請書`,
    images: [[`images/form-${id}-1.webp`, '危險性機械檢查申請書正面'], [`images/form-${id}-2.webp`, '申請書背面：代行檢查收費基準表']]
  });
  const sheet = (id, title, pages) => ({
    title,
    images: Array.from({ length: pages }, (_, i) => [`images/${id}-${i + 1}.webp`, `${title}第${i + 1}頁`])
  });
  const VIEWS = {
    'spec-sheet': sheet('spec-sheet', '移動式起重機明細表', 1),
    'self-check': sheet('self-check', '移動式起重機自行檢查紀錄', 3),
    'affidavit-date': sheet('affidavit-date', '設置時間切結書', 1),
    'affidavit-vehicle': sheet('affidavit-vehicle', '監理資料切結書', 1),
    list: sheet('documents-list', '檢附資料一覽表', 1),
    'form-boiler': form('boiler', '中華鍋爐協會', 'doc'),
    'form-cimea': form('cimea', '中華產業機械設備協會', 'doc'),
    'form-isha': form('isha', '中華民國工業安全衛生協會', 'docx')
  };
  const dialogs = {};
  function build(key) {
    const v = VIEWS[key];
    const d = document.createElement('dialog');
    d.setAttribute('aria-label', v.title);
    const body = v.images.map(([src, alt]) => `<img src="${src}" alt="${alt}">`).join('');
    d.innerHTML = `<div class="dlg-head"><h2>${v.title}</h2><button type="button" class="btn">關閉</button></div><div class="dlg-body">${body}</div>`;
    d.querySelector('button').addEventListener('click', () => d.close());
    d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
    document.body.append(d);
    return d;
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-open]');
    if (!b) return;
    const key = b.dataset.open;
    (dialogs[key] = dialogs[key] || build(key)).showModal();
  });

  /* ---------- 申請流程圖：一次展開一個步驟 ---------- */
  const nodes = $$('#flow .node');
  const openStep = (n) => nodes.forEach((b, i) => {
    const on = i === n;
    b.setAttribute('aria-expanded', on);
    document.getElementById(b.getAttribute('aria-controls')).hidden = !on;
  });
  // 橫式流程圖且有滑鼠時，移到步驟上就展開；直式（手機）維持點選開合，避免版面跳動
  const hoverable = matchMedia('(hover: hover) and (min-width: 961px)');
  let hoverTimer;
  nodes.forEach((b, i) => {
    b.addEventListener('pointerenter', (e) => {
      if (e.pointerType !== 'mouse' || !hoverable.matches) return;
      hoverTimer = setTimeout(() => openStep(i), 150); // 略等一下，避免滑過時誤切換
    });
    b.addEventListener('pointerleave', () => clearTimeout(hoverTimer));
    b.addEventListener('focus', () => { if (hoverable.matches && b.matches(':focus-visible')) openStep(i); });
    b.addEventListener('click', () => {
      const close = !hoverable.matches && b.getAttribute('aria-expanded') === 'true';
      openStep(close ? -1 : i);
    });
  });
  openStep(0);
  $$('#flow [data-step]').forEach((b) => b.addEventListener('click', () => {
    const n = b.dataset.step - 1;
    openStep(n);
    nodes[n].focus({ preventScroll: true });
    nodes[n].scrollIntoView({ block: 'nearest' });
  }));

  /* ---------- 適用判斷 ---------- */
  const RESULTS = {
    existing: {
      must: true, title: '需要申請「既有機械檢查」',
      text: '115年12月23日起，檢查合格才能使用。備齊文件後，向所屬轄區的代行檢查機構送件。',
      link: ['#docs', '看應備文件']
    },
    fresh: {
      must: true, title: '需要申請「使用檢查」',
      text: '新製造或進口的機具，使用前要經使用檢查合格，並檢附製造設施型式檢查合格證明，進口機具則附品管等相關文件。文件和既有機具不同，請先致電確認受理單位。',
      link: ['#office', '找諮詢電話']
    },
    over: {
      must: true, title: '本來就要檢查合格才能使用',
      text: '3公噸以上的移動式起重機，不論有沒有搭乘設備，早已列為危險性機械，不受這次新制的施行日影響。如果還沒檢查，請立即聯絡代行檢查機構。',
      link: ['#office', '找諮詢電話']
    },
    none: {
      must: false, title: '不在這次納管範圍',
      text: '未滿3公噸且只吊貨物的移動式起重機，不用申請這項檢查，但不能用來載人。日後要加裝搭乘設備，請先洽代行檢查機構。'
    }
  };
  const checker = $('#checker');
  const box = $('#result');
  checker.addEventListener('submit', (e) => e.preventDefault());
  checker.addEventListener('change', () => {
    const { basket, load, age } = Object.fromEntries(new FormData(checker));
    let key;
    if (load === 'over') key = 'over';
    else if (load === 'under' && basket === 'no') key = 'none';
    else if (load === 'under' && basket === 'yes' && age) key = age === 'old' ? 'existing' : 'fresh';
    if (!key || box.dataset.key === key) return;
    const r = RESULTS[key];
    box.dataset.key = key;
    box.classList.toggle('must', r.must);
    box.classList.toggle('ok', !r.must);
    box.classList.remove('pop');
    void box.offsetWidth; // 重新觸發彈跳動畫
    box.classList.add('pop');
    box.innerHTML = `<h3>${r.title}</h3><p>${r.text}</p>` +
      (r.link ? `<a class="btn" href="${r.link[0]}">${r.link[1]}</a>` : '');
  });
  checker.reset();

  /* ---------- 文件勾選 ---------- */
  const KEY = 'crane-docs';
  const boxes = $$('#doclist input');
  let saved = [];
  try { saved = JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { /* 無法讀取時從空白開始 */ }
  boxes.forEach((b, i) => { b.checked = !!saved[i]; });
  const update = () => {
    const n = boxes.filter((b) => b.checked).length;
    $('#done').textContent = n;
    $('.track').style.setProperty('--p', n / boxes.length);
    try { localStorage.setItem(KEY, JSON.stringify(boxes.map((b) => b.checked))); } catch (e) { /* 無法儲存仍可勾選 */ }
  };
  $('#doclist').addEventListener('change', update);
  $('#reset').addEventListener('click', () => { boxes.forEach((b) => { b.checked = false; }); update(); });
  $('#print').addEventListener('click', () => window.print());
  update();

  /* ---------- 縣市對應代行檢查機構 ---------- */
  const OFFICES = {
    boiler: ['臺北市', '新北市', '基隆市', '桃園市', '新竹市', '新竹縣', '宜蘭縣', '花蓮縣', '連江縣（馬祖）'],
    cimea: ['苗栗縣', '臺中市', '彰化縣', '南投縣', '雲林縣'],
    isha: ['嘉義市', '嘉義縣', '臺南市', '高雄市', '屏東縣', '臺東縣', '澎湖縣', '金門縣']
  };
  const select = $('#county');
  for (const [id, list] of Object.entries(OFFICES)) {
    for (const name of list) {
      const o = new Option(name, name);
      o.dataset.office = id;
      select.add(o);
    }
  }
  const pick = () => {
    const id = select.selectedOptions[0].dataset.office;
    $('.offices').classList.toggle('picked', !!id);
    $('#picked').textContent = '';
    $$('.offices article').forEach((a) => {
      const on = a.dataset.office === id;
      a.classList.toggle('on', on);
      if (on) $('#picked').textContent = `請洽${a.querySelector('h3').textContent}`;
    });
    $$('.print-offices input').forEach((b) => { b.checked = b.dataset.office === id; });
  };
  select.addEventListener('change', pick);
  pick();
})();
