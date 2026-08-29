/* ===== 게임 본체 ===== */
const $  = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];

const SAVE_KEY = 'birthday-quest-v1';
const S = CONFIG.stages;

let state = load();
let timers = [];            // 화면 전환 시 정리할 타이머
let onA = null;             // A 버튼에 연결된 동작

function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(SAVE_KEY) || '{}');
    return { done: raw.done || {}, extra: raw.extra || {} };
  } catch (e) { return { done: {}, extra: {} }; }
}
function save() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch (e) {}
}
const isDone = id => !!state.done[id];
const clearedCount = () => S.filter(s => isDone(s.id)).length;
const currentIndex = () => {
  const i = S.findIndex(s => !isDone(s.id));
  return i === -1 ? S.length : i;
};

/* ---------- 화면 전환 ---------- */
function show(id) {
  timers.forEach(clearInterval); timers = [];
  onA = null;
  $$('.view').forEach(v => v.classList.toggle('is-active', v.id === 'view-' + id));
}
function toast(msg, ms = 1800) {
  const t = $('#toast');
  t.textContent = msg; t.classList.add('show');
  clearTimeout(t._h);
  t._h = setTimeout(() => t.classList.remove('show'), ms);
}
const every = (fn, ms) => { fn(); timers.push(setInterval(fn, ms)); };

/* ---------- 부팅 ---------- */
const BOOT_LINES = [
  '> SYSTEM CHECK ......... OK',
  '> LOADING GIFTS ........ 7 EA',
  '> LOVE LEVEL ........... MAX',
  '> INSERT CARTRIDGE .....',
  '  [ BIRTHDAY QUEST ]',
  '> READY.'
];
function boot() {
  const el = $('#bootLog');
  let i = 0;
  el.textContent = '';
  const t = setInterval(() => {
    el.textContent += (i ? '\n' : '') + BOOT_LINES[i];
    SFX.move();
    if (++i >= BOOT_LINES.length) {
      clearInterval(t);
      setTimeout(() => { show('title'); }, 700);
    }
  }, 380);
  timers.push(t);
}

/* ---------- 맵 ---------- */
function renderMap() {
  show('map');
  const cur = currentIndex();
  $('#mapProgress').textContent = `STAGE ${clearedCount()} / ${S.length}`;
  $('#bagCount').textContent = clearedCount();

  const ul = $('#mapList');
  ul.innerHTML = '';
  S.forEach((st, i) => {
    const done = isDone(st.id);
    const locked = i > cur;
    const li = document.createElement('li');
    li.className = 'node ' + (done ? 'done' : locked ? 'locked' : 'current');
    // 잠긴 스테이지는 제목·시간·선물 전부 비밀
    li.innerHTML = `
      <span class="node-ic">${locked ? '🔒' : st.icon}</span>
      <span class="node-txt">
        <span class="node-no">STAGE ${i + 1}${!locked && st.deadline ? ' · ~' + st.deadline : ''}</span>
        <span class="node-name">${locked ? '？ ？ ？' : st.title}</span>
        <span class="node-gift">🎁 ${locked ? '???' : st.gift.name}</span>
      </span>
      <span class="node-go">${done ? '✔ CLEAR' : locked ? '🔒' : '▶ GO'}</span>`;
    li.addEventListener('click', () => {
      if (locked) {
        SFX.error();
        li.classList.remove('shake'); void li.offsetWidth; li.classList.add('shake');
        toast('앞 단계를 클리어해야 열려요! 🔒');
        return;
      }
      SFX.ok();
      openStage(i);
    });
    ul.appendChild(li);
  });

  if (cur >= S.length) {
    const b = document.createElement('button');
    b.className = 'btn pink';
    b.style.margin = '14px auto 0';
    b.style.display = 'block';
    b.textContent = '★ 엔딩 다시 보기 ★';
    b.addEventListener('click', showEnding);
    ul.appendChild(b);
  }
}

/* ---------- 스테이지 진입 ---------- */
function openStage(i) {
  const st = S[i];
  show('stage');
  $('#stageBarTitle').textContent = `STAGE ${i + 1}`;
  const box = $('#stageBody');
  box.innerHTML = `<h2 class="stage-title">${st.icon} ${st.title}</h2>
                   <p class="stage-brief">${st.brief}</p>
                   <div id="stageMain"></div>`;
  const main = $('#stageMain');
  ({ move: moveStage, explore: exploreStage, delivery: deliveryStage,
     rhythm: rhythmStage, nonogram: nonoStage })[st.type](main, st, i);
}

/* 스테이지 클리어 → 선물 화면 */
function clearStage(st, extra) {
  state.done[st.id] = true;
  if (extra) state.extra[st.id] = extra;
  save();
  SFX.coin();
  showGift(st, extra);
}

/* ---------- 1~3. 이동 미션 ---------- */
function deadlineDate(hhmm) {
  const [h, m] = hhmm.split(':').map(Number);
  const d = new Date(); d.setHours(h, m, 0, 0);
  return d;
}
const hhmm = d => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

function moveStage(box, st) {
  box.innerHTML = `
    <p class="hud">현재 시각 <b id="clock">--:--</b> · 마감 <b>${st.deadline}</b> <span id="left"></span></p>
    <div class="track">
      <span class="runner" id="runner">🏃</span>
      <span class="goal-flag">🚩</span>
    </div>
    <div class="meter"><i id="meterFill"></i></div>
    <button class="mash" id="mashBtn">달려!<br><small>A / 탭</small></button>
    <p class="hud" id="moveMsg">버튼을 연타해서 ${st.place}까지 이동!</p>`;

  every(() => {
    const now = new Date();
    $('#clock').textContent = hhmm(now);
    const diff = Math.round((deadlineDate(st.deadline) - now) / 60000);
    $('#left').textContent = diff >= 0 ? `(${diff}분 남음)` : `(${-diff}분 지남)`;
  }, 1000);

  let p = 0, finished = false;
  const fill = $('#meterFill'), runner = $('#runner'), track = $('.track');

  function push() {
    if (finished) return;
    p = Math.min(100, p + 4.5);
    fill.style.width = p + '%';
    runner.style.left = `calc(${p * 0.86}% + 2px)`;
    runner.classList.toggle('step');
    SFX.step();
    if (p >= 100) arrive();
  }
  onA = push;
  $('#mashBtn').addEventListener('click', push);

  function arrive() {
    finished = true;
    $('#mashBtn').style.display = 'none';
    const now = new Date();
    const onTime = now <= deadlineDate(st.deadline);
    runner.textContent = '🎉';
    if (onTime) {
      SFX.fanfare();
      $('#moveMsg').innerHTML = `<b style="color:var(--green)">${st.place} 정시 도착!</b> (${hhmm(now)})`;
    } else {
      SFX.error();
      $('#moveMsg').innerHTML = CONFIG.allowLate
        ? `<b style="color:var(--yellow)">지각 도장 🔖</b> (${hhmm(now)})<br>그래도 왔으니까… 봐준다!`
        : `<b style="color:var(--pink)">마감 초과!</b> (${hhmm(now)})`;
    }
    const b = document.createElement('button');
    b.className = 'btn';
    b.textContent = '선물 받기 🎁';
    b.addEventListener('click', () => clearStage(st, { time: hhmm(now), late: !onTime }));
    box.appendChild(b);
    onA = () => b.click();
    track.style.borderColor = onTime ? 'var(--green)' : 'var(--yellow)';
  }
}

/* ---------- 4. 하나고 탐험 ---------- */
function exploreStage(box, st) {
  const spots = CONFIG.hanaSpots;
  box.innerHTML = `
    <p class="hud">찾은 곳 <b id="foundN">0</b> / ${spots.length}</p>
    <div class="spots">
      ${spots.map((s, i) => `<button class="spot" data-i="${i}">
          <span class="em">${s.icon}</span>${s.label}</button>`).join('')}
    </div>
    <p class="spot-line" id="spotLine">눌러서 학교를 둘러보자!</p>`;

  const found = new Set();
  box.querySelectorAll('.spot').forEach(btn => {
    btn.addEventListener('click', () => {
      const i = +btn.dataset.i;
      btn.classList.add('found');
      $('#spotLine').textContent = spots[i].line;
      if (!found.has(i)) { found.add(i); SFX.ok(); }
      $('#foundN').textContent = found.size;
      if (found.size === spots.length) {
        SFX.fanfare();
        const b = document.createElement('button');
        b.className = 'btn';
        b.textContent = '선물 받기 💌';
        b.addEventListener('click', () => clearStage(st));
        box.appendChild(b);
        onA = () => b.click();
      }
    });
  });
}

/* ---------- 5. 저녁 배달 ---------- */
function deliveryStage(box, st) {
  const menus = CONFIG.dinnerMenus;
  box.innerHTML = `
    <p class="hud">오늘 저녁, 뭐 먹을래?</p>
    <div class="menus">
      ${menus.map((m, i) => `<button class="menu" data-i="${i}">
         <span class="em">${m.icon}</span>${m.name}</button>`).join('')}
    </div>
    <button class="btn" id="orderBtn" disabled>주문하기 🛵</button>
    <p class="hud" id="orderMsg">&nbsp;</p>
    <div class="meter" id="orderMeter" style="display:none;margin-top:8px"><i id="orderFill"></i></div>`;

  let sel = null;
  box.querySelectorAll('.menu').forEach(b => b.addEventListener('click', () => {
    box.querySelectorAll('.menu').forEach(x => x.classList.toggle('sel', x === b));
    sel = menus[+b.dataset.i];
    $('#orderBtn').disabled = false;
    SFX.blip();
  }));

  const order = () => {
    if (!sel) return;
    $('#orderBtn').disabled = true;
    $('#orderMeter').style.display = 'block';
    const steps = ['주문 접수 중…', '사장님이 조리 중… 🔥', '라이더님 출발! 🛵', '문 앞 도착! 🔔'];
    let i = 0, p = 0;
    SFX.ok();
    const t = setInterval(() => {
      p += 4;
      $('#orderFill').style.width = p + '%';
      const s = Math.min(steps.length - 1, Math.floor(p / 25));
      if (s !== i) { i = s; SFX.blip(); }
      $('#orderMsg').textContent = steps[i];
      if (p >= 100) {
        clearInterval(t);
        SFX.fanfare();
        $('#orderBtn').style.display = 'none';
        $('#orderMsg').innerHTML = `<b style="color:var(--green)">${sel.icon} ${sel.name} 배달 완료!</b>`;
        const b = document.createElement('button');
        b.className = 'btn';
        b.textContent = '선물 받기 🎂';
        b.addEventListener('click', () => clearStage(st, { menu: sel.name }));
        box.appendChild(b);
        onA = () => b.click();
      }
    }, 90);
    timers.push(t);
  };
  $('#orderBtn').addEventListener('click', order);
  onA = order;
}

/* ---------- 6. 리듬 게임 ---------- */
function rhythmStage(box, st) {
  box.innerHTML = `
    <p class="hud">D F J K · 화면 탭 · 정확도 ${Math.round(Rhythm.CLEAR_ACC * 100)}% 이상 클리어</p>
    <p class="judge" id="judge">&nbsp;</p>
    <canvas id="rhythmCanvas"></canvas>
    <div class="keys">
      ${['D', 'F', 'J', 'K'].map((k, i) => `<button class="key" data-lane="${i}">${k}</button>`).join('')}
    </div>
    <button class="btn" id="playBtn">▶ START</button>`;

  const judge = $('#judge');
  box.querySelectorAll('.key').forEach(b =>
    b.addEventListener('pointerdown', e => { e.preventDefault(); Rhythm.hit(+b.dataset.lane); }));

  const play = () => {
    $('#playBtn').style.display = 'none';
    judge.textContent = '';
    Rhythm.start($('#rhythmCanvas'), {
      onJudge: (res) => {
        judge.textContent = res;
        judge.style.color = res === 'PERFECT' ? 'var(--yellow)'
          : res === 'GOOD' ? 'var(--green)' : 'var(--pink)';
      },
      onEnd: (r) => {
        const acc = Math.round(r.acc * 100);
        judge.textContent = `정확도 ${acc}% · 최대 콤보 ${r.maxCombo}`;
        const b = document.createElement('button');
        b.className = 'btn' + (r.cleared ? '' : ' ghost');
        if (r.cleared) {
          SFX.fanfare();
          judge.style.color = 'var(--green)';
          b.textContent = '선물 받기 👕';
          b.addEventListener('click', () => clearStage(st, { acc }));
        } else {
          SFX.error();
          judge.style.color = 'var(--pink)';
          b.textContent = '↻ 다시 도전';
          b.addEventListener('click', () => rhythmStage(box, st));
        }
        box.appendChild(b);
        onA = () => b.click();
      }
    });
  };
  $('#playBtn').addEventListener('click', play);
  onA = play;
}

/* ---------- 7. 스페셜: 네모로직 ---------- */
function nonoStage(box, st) {
  let idx = 0;
  const got = [];
  const holder = document.createElement('div');
  box.appendChild(holder);

  const next = () => {
    if (idx < Nonogram.count) {
      Nonogram.render(holder, idx, (label) => { got.push(label); idx++; next(); });
    } else {
      finale();
    }
  };

  function finale() {
    SFX.love();
    holder.innerHTML = `
      <p class="hud">숨겨진 말이 완성됐다!</p>
      <p class="big">${got.join(' ')}</p>
      <p class="stage-brief">이제… 나한테 직접 말해줘.<br>아래에 그대로 입력하면 마지막 선물이 열려!</p>
      <input class="word-input" id="wordIn" placeholder="여기에 입력" autocomplete="off">
      <br><button class="btn pink" id="sayBtn">말하기 ❤️</button>
      <p class="hud" id="sayMsg">&nbsp;</p>`;

    const send = () => {
      const v = ($('#wordIn').value || '').replace(/\s/g, '');
      if (v.includes(CONFIG.magicWord)) {
        SFX.fanfare();
        $('#sayMsg').innerHTML = '<b style="color:var(--green)">전달 완료!</b>';
        setTimeout(() => clearStage(st, { said: true }), 600);
      } else {
        SFX.error();
        $('#sayMsg').textContent = '음… 다시 한 번! (힌트: ' + got.join('') + ')';
      }
    };
    $('#sayBtn').addEventListener('click', send);
    $('#wordIn').addEventListener('keydown', e => { if (e.key === 'Enter') send(); });
    onA = send;
  }
  next();
}

/* ---------- 선물 화면 ---------- */
function typewrite(el, text, done) {
  el.textContent = '';
  let i = 0;
  const t = setInterval(() => {
    el.textContent += text[i];
    if (i % 3 === 0) SFX.move();
    if (++i >= text.length) { clearInterval(t); if (done) done(); }
  }, 38);
  timers.push(t);
  return t;
}

function showGift(st, extra) {
  show('gift');
  $('#giftIcon').textContent = st.gift.icon;
  $('#giftName').textContent = st.gift.name;
  $('#giftDesc').textContent = st.gift.desc;
  const ex = $('#giftExtra');
  ex.innerHTML = '';

  if (st.id === 'hana') {                       // 편지 = 타자기 효과
    ex.className = 'gift-extra letter-paper';
    typewrite(ex, CONFIG.letter.join('\n\n') + `\n\n- ${CONFIG.fromName} -`);
  } else if (st.id === 'dinner' && extra?.menu) {
    ex.className = 'gift-extra';
    ex.textContent = `오늘의 저녁: ${extra.menu} 🍽️`;
  } else if (extra?.late) {
    ex.className = 'gift-extra';
    ex.textContent = `도착 ${extra.time} · 지각 도장 🔖 (그래도 통과!)`;
  } else if (extra?.time) {
    ex.className = 'gift-extra';
    ex.textContent = `도착 ${extra.time} · 정시 도착 ⭐`;
  } else if (extra?.acc != null) {
    ex.className = 'gift-extra';
    ex.textContent = `정확도 ${extra.acc}% 🎵`;
  } else {
    ex.className = 'gift-extra';
  }

  const ok = $('#btnGiftOk');
  ok.textContent = (st.id === S[S.length - 1].id) ? '마지막 선물 열기 ❤️' : '받았다!';
  onA = () => ok.click();
}

/* ---------- 엔딩 ---------- */
function showEnding() {
  show('ending');
  SFX.love();
  $('#endingBody').innerHTML = `
    <h2>HAPPY<br>BIRTHDAY!</h2>
    <div class="hearts">♥ ♥ ♥ ♥ ♥</div>
    <p>${CONFIG.playerName}, 나도 사랑해.
7개 스테이지 전부 클리어!
오늘 하루 같이 있어줘서 고마워.</p>
    <div class="bag-grid" style="display:grid;padding:14px 0">
      ${S.map(s => `<div class="bag-item"><span class="em">${s.gift.icon}</span>${s.gift.name}</div>`).join('')}
    </div>
    <p class="credits">
      ── STAFF ──<br>
      기획 · 제작 : ${CONFIG.fromName}<br>
      주인공 : ${CONFIG.playerName}<br>
      배경음악 : Happy Birthday To You<br>
      ${CONFIG.birthdayLabel}<br><br>
      THANK YOU FOR PLAYING!
    </p>
    <button class="btn ghost" id="endBack">맵으로 돌아가기</button>`;
  $('#endBack').addEventListener('click', renderMap);
}

/* ---------- 보관함 ---------- */
function showBag() {
  show('bag');
  $('#bagGrid').innerHTML = S.map(s => {
    const has = isDone(s.id);
    return `<div class="bag-item${has ? '' : ' empty'}">
      <span class="em">${has ? s.gift.icon : '❔'}</span>${has ? s.gift.name : '???'}</div>`;
  }).join('');
}

/* ---------- 이벤트 배선 ---------- */
$('#titleFor').textContent = `FOR: ${CONFIG.playerName.toUpperCase()}`;
$('#btnStart').addEventListener('click', () => { SFX.coin(); renderMap(); });
$('#btnBack').addEventListener('click', () => { SFX.move(); renderMap(); });
$('#btnBag').addEventListener('click', () => { SFX.blip(); showBag(); });
$('#btnBagBack').addEventListener('click', () => { SFX.move(); renderMap(); });
$('#btnGiftOk').addEventListener('click', () => {
  SFX.ok();
  if (clearedCount() >= S.length) showEnding(); else renderMap();
});
$('#btnReset').addEventListener('click', () => {
  if (!confirm('모든 진행 기록을 지울까요?')) return;
  state = { done: {}, extra: {} };
  save();
  toast('기록을 초기화했어요');
});
$('#padA').addEventListener('click', () => { if (onA) onA(); else SFX.blip(); });
$('#padB').addEventListener('click', () => {
  SFX.move();
  const v = $('.view.is-active').id;
  if (v === 'view-stage' || v === 'view-bag' || v === 'view-gift') renderMap();
});
window.addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') return;
  if (e.code === 'Space' || e.code === 'Enter' || e.key === 'a' || e.key === 'A') {
    if (onA) { e.preventDefault(); onA(); }
  }
});
// 부팅 화면 아무데나 누르면 스킵
$('#view-boot').addEventListener('click', () => show('title'));

boot();
if (clearedCount() > 0) toast(`이어하기: ${clearedCount()}스테이지 클리어 상태`);
