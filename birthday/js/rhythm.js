/* ===== 스테이지 6: 리듬 게임 (Happy Birthday 4레인) ===== */
const Rhythm = (() => {
  // [MIDI, 길이(박)] — Happy Birthday To You (3/4)
  const MELODY = [
    [67,.5],[67,.5],[69,1],[67,1],[72,1],[71,2],
    [67,.5],[67,.5],[69,1],[67,1],[74,1],[72,2],
    [67,.5],[67,.5],[79,1],[76,1],[72,1],[71,1],[69,1],
    [77,.5],[77,.5],[76,1],[72,1],[74,1],[72,2]
  ];
  const BPM = 96;
  const SPB = 60 / BPM;
  const APPROACH = 1.9;          // 노트가 화면을 내려오는 시간(초)
  const W_PERFECT = 0.09, W_GOOD = 0.17;
  const CLEAR_ACC = 0.70;

  let canvas, cx, notes = [], raf = 0, startAt = 0, running = false;
  let stat, onEnd, onJudge, dpr = 1, LW = 0, HIT = 0;
  let keyHandler = null, lastLaneFlash = [0, 0, 0, 0];

  function buildChart() {
    const ms = MELODY.map(n => n[0]);
    const lo = Math.min(...ms), hi = Math.max(...ms);
    let beat = 0;
    return MELODY.map(([m, len]) => {
      const lane = Math.max(0, Math.min(3, Math.floor((m - lo) / ((hi - lo + 1) / 4))));
      const n = { t: beat * SPB, midi: m, lane, judged: false, res: null };
      beat += len;
      return n;
    });
  }

  function resize() {
    const r = canvas.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = r.width * dpr;
    canvas.height = r.height * dpr;
    cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    LW = r.width / 4;
    HIT = r.height - 46;
  }

  function start(cv, opts) {
    canvas = cv; cx = canvas.getContext('2d');
    onEnd = opts.onEnd; onJudge = opts.onJudge || function () {};
    notes = buildChart();
    stat = { perfect: 0, good: 0, miss: 0, combo: 0, maxCombo: 0, total: notes.length };
    resize();
    const c = SFX.ctx();
    startAt = (c ? c.currentTime : performance.now() / 1000) + 3;   // 3초 카운트다운
    running = true;

    keyHandler = e => {
      const i = ['d', 'f', 'j', 'k'].indexOf(e.key.toLowerCase());
      if (i >= 0 && !e.repeat) { e.preventDefault(); hit(i); }
    };
    window.addEventListener('keydown', keyHandler);
    canvas.addEventListener('pointerdown', onPointer);
    window.addEventListener('resize', resize);
    loop();
  }

  function onPointer(e) {
    e.preventDefault();
    const r = canvas.getBoundingClientRect();
    hit(Math.max(0, Math.min(3, Math.floor((e.clientX - r.left) / (r.width / 4)))));
  }

  function clock() {
    const c = SFX.ctx();
    return (c ? c.currentTime : performance.now() / 1000) - startAt;
  }

  function hit(lane) {
    if (!running) return;
    lastLaneFlash[lane] = performance.now();
    const now = clock();
    let best = null, bestDt = 9;
    for (const n of notes) {
      if (n.judged || n.lane !== lane) continue;
      const dt = Math.abs(n.t - now);
      if (dt < bestDt) { bestDt = dt; best = n; }
    }
    if (!best || bestDt > W_GOOD) { SFX.noise(0.05, 0.05); return; }
    best.judged = true;
    SFX.tone(SFX.midi(best.midi), 0.22, 'square', 0.13);
    if (bestDt <= W_PERFECT) { best.res = 'PERFECT'; stat.perfect++; }
    else { best.res = 'GOOD'; stat.good++; }
    stat.combo++; stat.maxCombo = Math.max(stat.maxCombo, stat.combo);
    onJudge(best.res, stat);
  }

  function loop() {
    if (!running) return;
    const now = clock();

    for (const n of notes) {
      if (!n.judged && now > n.t + W_GOOD) {
        n.judged = true; n.res = 'MISS'; stat.miss++; stat.combo = 0;
        SFX.noise(0.06, 0.05);
        onJudge('MISS', stat);
      }
    }
    draw(now);

    const last = notes[notes.length - 1];
    if (now > last.t + 1.2) return finish();
    raf = requestAnimationFrame(loop);
  }

  function draw(now) {
    const w = canvas.width / dpr, h = canvas.height / dpr;
    cx.clearRect(0, 0, w, h);

    // 레인
    for (let i = 0; i < 4; i++) {
      cx.fillStyle = i % 2 ? 'rgba(255,255,255,.035)' : 'rgba(255,255,255,.06)';
      cx.fillRect(i * LW, 0, LW, h);
      if (performance.now() - lastLaneFlash[i] < 90) {
        cx.fillStyle = 'rgba(95,201,255,.22)';
        cx.fillRect(i * LW, 0, LW, h);
      }
    }
    // 판정선
    cx.fillStyle = '#ffe66d';
    cx.fillRect(0, HIT, w, 3);
    cx.fillStyle = 'rgba(255,230,109,.12)';
    cx.fillRect(0, HIT - 10, w, 23);

    // 노트
    const speed = (HIT + 20) / APPROACH;
    for (const n of notes) {
      if (n.judged && n.res !== 'MISS') continue;
      const y = HIT - (n.t - now) * speed;
      if (y < -24 || y > h + 24) continue;
      const x = n.lane * LW + 4;
      cx.fillStyle = n.res === 'MISS' ? 'rgba(120,120,140,.5)'
        : ['#ff5fa2', '#ffe66d', '#7dff9b', '#5fc9ff'][n.lane];
      cx.fillRect(x, y - 9, LW - 8, 16);
      cx.fillStyle = 'rgba(0,0,0,.35)';
      cx.fillRect(x, y + 3, LW - 8, 4);
    }

    cx.font = '11px monospace';
    cx.textAlign = 'left';
    cx.fillStyle = '#7b8bb0';
    cx.fillText('COMBO ' + stat.combo, 8, 16);
    cx.textAlign = 'right';
    cx.fillStyle = '#7dff9b';
    cx.fillText('MISS ' + stat.miss, w - 8, 16);

    if (now < 0) {  // 카운트다운
      cx.textAlign = 'center';
      cx.fillStyle = '#ffe66d';
      cx.font = 'bold 42px monospace';
      cx.fillText(String(Math.ceil(-now)), w / 2, h / 2);
      cx.font = '11px monospace';
      cx.fillStyle = '#e9f7ff';
      cx.fillText('READY?', w / 2, h / 2 + 26);
    }
  }

  function finish() {
    stop();
    const acc = (stat.perfect + stat.good * 0.6) / stat.total;
    onEnd({ ...stat, acc, cleared: acc >= CLEAR_ACC });
  }

  function stop() {
    running = false;
    cancelAnimationFrame(raf);
    if (keyHandler) window.removeEventListener('keydown', keyHandler);
    window.removeEventListener('resize', resize);
    if (canvas) canvas.removeEventListener('pointerdown', onPointer);
  }

  // notes/time 은 테스트·디버그용
  return { start, stop, hit, CLEAR_ACC, notes: () => notes, time: clock };
})();
