/* ===== 8비트 사운드 엔진 (WebAudio, 외부 음원 없음) ===== */
const SFX = (() => {
  let ctx = null;

  function ac() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  // 단음 재생 (t: 시작 시각, 생략하면 지금)
  function tone(freq, dur = 0.12, type = 'square', vol = 0.14, t) {
    const c = ac(); if (!c) return;
    const at = t == null ? c.currentTime : t;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, at);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(vol, at + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    osc.connect(g).connect(c.destination);
    osc.start(at);
    osc.stop(at + dur + 0.02);
  }

  function noise(dur = 0.08, vol = 0.08) {
    const c = ac(); if (!c) return;
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    const g = c.createGain();
    g.gain.value = vol;
    src.buffer = buf;
    src.connect(g).connect(c.destination);
    src.start();
  }

  const midi = m => 440 * Math.pow(2, (m - 69) / 12);

  return {
    ctx: ac,
    now: () => (ac() ? ac().currentTime : 0),
    midi, tone, noise,
    blip:   () => tone(880, 0.06, 'square', 0.10),
    move:   () => tone(1046, 0.04, 'square', 0.07),
    step:   () => { tone(220 + Math.random() * 60, 0.05, 'square', 0.06); },
    ok:     () => { tone(660, 0.09); tone(880, 0.09, 'square', 0.13, SFX.now() + 0.09); },
    error:  () => { tone(150, 0.18, 'sawtooth', 0.10); },
    coin:   () => { tone(988, 0.07); tone(1319, 0.22, 'square', 0.13, SFX.now() + 0.07); },
    fanfare(){
      const c = ac(); if (!c) return;
      const t0 = c.currentTime;
      [[72,0],[76,0.12],[79,0.24],[84,0.36],[79,0.56],[84,0.68]]
        .forEach(([m, d]) => tone(midi(m), d > 0.5 ? 0.5 : 0.16, 'square', 0.13, t0 + d));
    },
    love(){
      const c = ac(); if (!c) return;
      const t0 = c.currentTime;
      [[76,0],[79,0.18],[83,0.36],[88,0.54],[83,0.8],[88,1.0]]
        .forEach(([m, d]) => tone(midi(m), 0.3, 'triangle', 0.12, t0 + d));
    }
  };
})();
