/* ===== 스테이지 7: 네모로직 (8x8 x 3판 → "사 랑 해") ===== */
const Nonogram = (() => {
  const PUZZLES = [
    { label: '사', rows: [
      '..#....#',
      '..#....#',
      '.#.#...#',
      '.#.#...#',
      '#...#.##',
      '#...#..#',
      '#...#..#',
      '.......#'
    ]},
    { label: '랑', rows: [
      '####...#',
      '#......#',
      '####..##',
      '...#...#',
      '####...#',
      '..####..',
      '.#....#.',
      '..####..'
    ]},
    { label: '해', rows: [
      '..#..#.#',
      '####.#.#',
      '.....#.#',
      '.##..###',
      '#..#.#.#',
      '#..#.#.#',
      '.##..#.#',
      '.....#.#'
    ]}
  ];

  const runs = arr => {
    const out = []; let n = 0;
    for (const v of arr) { if (v) n++; else { if (n) out.push(n); n = 0; } }
    if (n) out.push(n);
    return out.length ? out : [0];
  };

  // container 안에 puzzle 하나를 그림. 다 풀면 onSolve() 호출.
  function render(container, index, onSolve) {
    const pz = PUZZLES[index];
    const sol = pz.rows.map(r => r.split('').map(c => c === '#' ? 1 : 0));
    const N = sol.length, M = sol[0].length;
    const state = sol.map(r => r.map(() => 0));
    const rowClues = sol.map(runs);
    const colClues = [];
    for (let c = 0; c < M; c++) colClues.push(runs(sol.map(r => r[c])));

    let mode = 'fill', done = false, hints = 3;

    container.innerHTML = `
      <p class="hud">네모로직 <b>${index + 1} / ${PUZZLES.length}</b> — 숫자만큼 연속으로 칠하기!</p>
      <div class="modes">
        <button class="mode on" data-mode="fill">■ 칠하기</button>
        <button class="mode" data-mode="x">✕ 표시</button>
        <button class="mode" id="nonoHint">💡 힌트 <span id="hintLeft">3</span></button>
      </div>
      <div class="nono-wrap"><table class="nono"><tbody id="nonoBody"></tbody></table></div>
      <p class="hud" id="nonoMsg">&nbsp;</p>`;

    const body = container.querySelector('#nonoBody');
    const msg = container.querySelector('#nonoMsg');

    // 헤더(열 힌트)
    const head = document.createElement('tr');
    head.appendChild(document.createElement('th'));
    colClues.forEach((cl, c) => {
      const th = document.createElement('th');
      th.className = 'col' + (c % 4 === 0 ? ' b5' : '');
      th.innerHTML = cl.map(n => n || '·').join('<br>');
      head.appendChild(th);
    });
    body.appendChild(head);

    const cells = [];
    for (let r = 0; r < N; r++) {
      const tr = document.createElement('tr');
      if (r % 4 === 0) tr.className = 'b5';
      const th = document.createElement('th');
      th.className = 'row';
      th.textContent = rowClues[r].map(n => n || '·').join(' ');
      tr.appendChild(th);
      cells[r] = [];
      for (let c = 0; c < M; c++) {
        const td = document.createElement('td');
        td.className = 'cell' + (c % 4 === 0 ? ' b5' : '');
        td.dataset.r = r; td.dataset.c = c;
        tr.appendChild(td);
        cells[r][c] = td;
      }
      body.appendChild(tr);
    }

    function paint(r, c) {
      const td = cells[r][c], s = state[r][c];
      td.className = 'cell' + (c % 4 === 0 ? ' b5' : '') + (s === 1 ? ' on' : s === 2 ? ' x' : '');
      td.textContent = s === 2 ? '✕' : '';
    }

    function check() {
      for (let r = 0; r < N; r++)
        for (let c = 0; c < M; c++)
          if ((state[r][c] === 1 ? 1 : 0) !== sol[r][c]) return false;
      return true;
    }

    function finishIfSolved() {
      if (done || !check()) return;
      done = true;
      for (let i = 0; i < N; i++) for (let j = 0; j < M; j++)
        if (state[i][j] === 1) cells[i][j].classList.add('locked');
      SFX.fanfare();
      msg.innerHTML = `완성! 나온 글자는… <b style="font-size:20px;color:#ffe66d">${pz.label}</b>`;
      setTimeout(() => onSolve(pz.label), 900);
    }

    function tap(r, c) {
      if (done) return;
      const cur = state[r][c];
      state[r][c] = mode === 'fill' ? (cur === 1 ? 0 : 1) : (cur === 2 ? 0 : 2);
      paint(r, c);
      SFX.blip();
      finishIfSolved();
    }

    body.addEventListener('click', e => {
      const td = e.target.closest('td.cell');
      if (td) tap(+td.dataset.r, +td.dataset.c);
    });
    // 우클릭 = ✕ 표시
    body.addEventListener('contextmenu', e => {
      const td = e.target.closest('td.cell');
      if (!td) return;
      e.preventDefault();
      const r = +td.dataset.r, c = +td.dataset.c;
      if (done) return;
      state[r][c] = state[r][c] === 2 ? 0 : 2;
      paint(r, c); SFX.blip();
    });

    container.querySelectorAll('.mode[data-mode]').forEach(b => {
      b.addEventListener('click', () => {
        mode = b.dataset.mode;
        container.querySelectorAll('.mode[data-mode]').forEach(x => x.classList.toggle('on', x === b));
        SFX.move();
      });
    });

    container.querySelector('#nonoHint').addEventListener('click', () => {
      if (done) return;
      if (hints <= 0) { SFX.error(); msg.textContent = '힌트를 다 썼어요!'; return; }
      const pool = [];
      for (let r = 0; r < N; r++) for (let c = 0; c < M; c++)
        if (sol[r][c] === 1 && state[r][c] !== 1) pool.push([r, c]);
      if (!pool.length) return;
      const [r, c] = pool[Math.floor(Math.random() * pool.length)];
      state[r][c] = 1; paint(r, c); SFX.coin();
      hints--; container.querySelector('#hintLeft').textContent = hints;
      finishIfSolved();
    });
  }

  return { render, count: PUZZLES.length, labels: PUZZLES.map(p => p.label), puzzles: PUZZLES };
})();
