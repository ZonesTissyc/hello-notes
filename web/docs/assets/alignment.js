function calculateAlignment(a, b, scoring, local) {
  const { match, mismatch, gap } = scoring;
  const scores = Array.from({ length: a.length + 1 }, () => Array(b.length + 1).fill(0));
  const moves = scores.map(row => row.map(() => null));
  const fillOrder = [
    ...scores[0].map((_, j) => [0, j]),
    ...scores.slice(1).map((_, i) => [i + 1, 0]),
    ...scores.slice(1).flatMap((row, i) => row.slice(1).map((_, j) => [i + 1, j + 1])),
  ];
  let end = local ? [0, 0] : [a.length, b.length];

  function candidatesAt(i, j) {
    const candidates = [];
    if (i && j) {
      candidates.push({ move: "diagonal", from: scores[i - 1][j - 1], delta: a[i - 1] === b[j - 1] ? match : mismatch });
    }
    if (i) candidates.push({ move: "up", from: scores[i - 1][j], delta: gap });
    if (j) candidates.push({ move: "left", from: scores[i][j - 1], delta: gap });
    if (local) candidates.push({ move: null, from: 0, delta: 0 });
    return candidates;
  }

  for (const [i, j] of fillOrder) {
    if (!i || !j) {
      if (!local && (i || j)) {
        scores[i][j] = (i + j) * gap;
        moves[i][j] = i ? "up" : "left";
      }
      continue;
    }
    const candidates = candidatesAt(i, j);
    // First maximum wins. Candidate order is diagonal, up, then left.
    const best = candidates.reduce((winner, candidate) =>
      candidate.from + candidate.delta > winner.from + winner.delta ? candidate : winner
    );
    const score = best.from + best.delta;
    scores[i][j] = score;
    moves[i][j] = local && score === 0 ? null : best.move;
    if (local && score > scores[end[0]][end[1]]) end = [i, j];
  }

  let [i, j] = end;
  const score = scores[i][j];
  const path = local && score === 0 ? [] : [[i, j]];
  const alignedA = [];
  const alignedB = [];

  while (moves[i][j]) {
    const move = moves[i][j];
    alignedA.push(move === "left" ? "-" : a[--i]);
    alignedB.push(move === "up" ? "-" : b[--j]);
    path.push([i, j]);
  }

  return {
    scores, moves, candidatesAt, fillOrder, score, path, end,
    start: [i, j],
    alignedA: alignedA.reverse().join(""),
    alignedB: alignedB.reverse().join(""),
  };
}

function createAlignmentMatrix(container, onFillState = () => {}) {
  const find = selector => container.querySelector(selector);
  if (!find(".seq-matrix-scroll")) {
    container.innerHTML = `
      <div class="seq-matrix-scroll"></div>
      <div class="seq-inspector" aria-live="polite"></div>
    `;
  }
  container.insertAdjacentHTML("afterbegin", `
    <div class="seq-fill-actions" role="group" aria-label="填表动画">
      <button type="button" data-fill="play">播放填表</button>
      <button type="button" data-fill="step">填一格</button>
      <button type="button" data-fill="reset">清空矩阵</button>
      <button type="button" data-fill="finish">填完矩阵</button>
    </div>
    <p class="seq-hint seq-fill-status" role="status"></p>
  `);
  const matrix = find(".seq-matrix-scroll");
  const inspector = find(".seq-inspector");
  const fillStatus = find(".seq-fill-status");
  const play = find('[data-fill="play"]');
  const step = find('[data-fill="step"]');
  const reset = find('[data-fill="reset"]');
  const finish = find('[data-fill="finish"]');
  const directions = { diagonal: "↖ 左上", up: "↑ 上方", left: "← 左方" };
  let result;
  let cells;
  let selected;
  let sources = [];
  let local;
  let sequences;
  let filled = 0;
  let timer = null;

  function drawMatrix(a, b) {
    const table = document.createElement("table");
    table.className = "seq-matrix";
    table.setAttribute("aria-label", "动态规划分数矩阵");
    const head = table.createTHead().insertRow();
    ["A ↓ / B →", "∅", ...b].forEach(symbol => {
      const header = document.createElement("th");
      header.scope = "col";
      header.textContent = symbol;
      head.append(header);
    });

    const body = table.createTBody();
    cells = result.scores.map((scores, i) => {
      const row = body.insertRow();
      const header = document.createElement("th");
      header.scope = "row";
      header.textContent = i ? a[i - 1] : "∅";
      row.append(header);
      return scores.map((_, j) => {
        const button = document.createElement("button");
        button.type = "button";
        button.tabIndex = -1;
        button.disabled = true;
        button.dataset.row = i;
        button.dataset.col = j;
        button.setAttribute("aria-label", `F[${i},${j}]，未填`);
        row.insertCell().append(button);
        return button;
      });
    });
    matrix.replaceChildren(table);
    selected = null;
    sources = [];
  }

  function selectCell(i, j, focus = false) {
    if (selected) {
      selected.classList.remove("is-selected");
      selected.tabIndex = -1;
      selected.setAttribute("aria-pressed", "false");
    }
    selected = cells[i][j];
    selected.classList.add("is-selected");
    selected.tabIndex = 0;
    selected.setAttribute("aria-pressed", "true");
    if (focus) selected.focus();

    sources.forEach(button => button.classList.remove("is-source"));
    const candidates = result.candidatesAt(i, j);
    sources = [];
    if (i && j) {
      sources = [cells[i - 1][j - 1], cells[i - 1][j], cells[i][j - 1]];
    } else if (!local && (i || j)) {
      sources = [i ? cells[i - 1][j] : cells[i][j - 1]];
    }
    sources.forEach(button => button.classList.add("is-source"));

    const score = result.scores[i][j];
    const title = document.createElement("strong");
    title.textContent = `F[${i},${j}] = ${score}`;
    const details = document.createElement("p");

    if (!i || !j) {
      details.textContent = local || (!i && !j)
        ? "初始化为 0。"
        : `前缀有 ${i + j} 个碱基，每个都和缺口配对。分数是 ${i + j} 次缺口罚分的总和。`;
    } else {
      const calculations = candidates.map(({ move, from, delta }) => {
        if (!move) return "从 0 重新开始";
        const sign = delta < 0 ? "−" : "+";
        return `${directions[move]} ${from} ${sign} ${Math.abs(delta)} = ${from + delta}`;
      });
      const move = result.moves[i][j];
      const chosen = move ? `取 ${directions[move]}。` : "这一格填 0，局部回溯到这里就停。";
      details.textContent = `${calculations.join("　·　")}。 ${chosen}`;
    }
    inspector.replaceChildren(title, details);
  }

  function scrollToSelected() {
    const cell = selected.getBoundingClientRect();
    const view = matrix.getBoundingClientRect();
    const rowHeader = selected.closest("tr").firstElementChild.getBoundingClientRect();
    const columnHeader = matrix.querySelector("thead th").getBoundingClientRect();
    const right = view.left + matrix.clientWidth;
    const bottom = view.top + matrix.clientHeight;
    if (cell.left < rowHeader.right) matrix.scrollLeft += cell.left - rowHeader.right;
    if (cell.right > right) matrix.scrollLeft += cell.right - right;
    if (cell.top < columnHeader.bottom) matrix.scrollTop += cell.top - columnHeader.bottom;
    if (cell.bottom > bottom) matrix.scrollTop += cell.bottom - bottom;
  }

  function revealCell(i, j) {
    const button = cells[i][j];
    const score = result.scores[i][j];
    button.textContent = score;
    button.setAttribute("aria-label", `F[${i},${j}]，${score} 分`);
    button.disabled = false;
  }

  function updatePlayback() {
    const total = result.fillOrder.length;
    const ready = filled === total;
    const playing = timer !== null;
    play.textContent = playing ? "暂停填表" : ready ? "重播填表" : "播放填表";
    step.disabled = playing || ready;
    reset.disabled = filled === 0 && !playing;
    finish.disabled = ready;
    inspector.setAttribute("aria-live", playing ? "off" : "polite");
    fillStatus.setAttribute("aria-live", playing ? "off" : "polite");
    const mode = local ? "局部比对" : "全局比对";
    const progress = `${mode} · 已填 ${filled} / ${total} 格`;
    fillStatus.textContent = ready
      ? `${progress} · 比对得分 ${result.score}`
      : `${progress} · 先填边界，再逐行填内部`;
  }

  function pause() {
    clearInterval(timer);
    timer = null;
    updatePlayback();
  }

  function clearMatrix() {
    filled = 0;
    matrix.scrollTop = 0;
    matrix.scrollLeft = 0;
    inspector.textContent = "点「播放填表」或「填一格」开始。描边标出当前格，浅黄色标出计算用到的格子。";
    pause();
    onFillState(false);
  }

  function advance(all = false) {
    const order = result.fillOrder;
    const end = all ? order.length : filled + 1;
    while (filled < end) revealCell(...order[filled++]);
    selectCell(...order[filled - 1]);
    scrollToSelected();
    if (filled === order.length) {
      pause();
      onFillState(true);
    } else {
      updatePlayback();
    }
  }

  function load(a, b, calculation, isLocal, showAll = false) {
    result = calculation;
    local = isLocal;
    sequences = [a, b];
    drawMatrix(a, b);
    if (showAll) {
      result.fillOrder.forEach(([i, j]) => revealCell(i, j));
      filled = result.fillOrder.length;
      pause();
      selectCell(...result.end);
      onFillState(true, true);
    } else {
      clearMatrix();
    }
  }

  function restart() {
    const [a, b] = sequences;
    drawMatrix(a, b);
    clearMatrix();
  }

  play.addEventListener("click", () => {
    if (timer !== null) {
      pause();
      return;
    }
    const total = result.fillOrder.length;
    if (filled === total) restart();
    const delay = Math.max(65, Math.min(300, 12000 / total));
    timer = setInterval(advance, delay);
    updatePlayback();
    advance();
  });
  step.addEventListener("click", () => advance());
  reset.addEventListener("click", restart);
  finish.addEventListener("click", () => advance(true));

  matrix.addEventListener("click", event => {
    const button = event.target.closest("button[data-row]");
    if (!button || button.disabled) return;
    if (timer !== null) pause();
    selectCell(Number(button.dataset.row), Number(button.dataset.col));
  });
  matrix.addEventListener("keydown", event => {
    const offsets = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
    const offset = offsets[event.key];
    if (!offset || !event.target.matches("button[data-row]")) return;
    event.preventDefault();
    const [di, dj] = offset;
    const i = Number(event.target.dataset.row) + di;
    const j = Number(event.target.dataset.col) + dj;
    const button = cells[i]?.[j];
    if (!button || button.disabled) return;
    if (timer !== null) pause();
    selectCell(i, j, true);
  });

  return {
    load,
    inspect(i, j) {
      selectCell(i, j);
      scrollToSelected();
    },
    showPath(path) {
      cells.flat().forEach(button => button.classList.remove("is-trace"));
      path.forEach(([i, j]) => cells[i][j].classList.add("is-trace"));
    },
  };
}

const practiceScoring = { match: 2, mismatch: -1, gap: -2 };
const alignmentExamples = {
  gap: { a: "GACTA", b: "GCTA", scoring: practiceScoring },
  motif: { a: "TTACGTAA", b: "GGACGTCC", scoring: practiceScoring },
  zero: { a: "AAAA", b: "TTTT", scoring: practiceScoring },
  lecture: { a: "CAATTGA", b: "GAATCTGC", scoring: { match: 8, mismatch: -5, gap: -3 } },
};

document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll("[data-matrix-demo]").forEach(container => {
    const local = container.dataset.matrixDemo === "local";
    const { a, b, scoring } = local ? alignmentExamples.lecture : alignmentExamples.gap;
    createAlignmentMatrix(container).load(a, b, calculateAlignment(a, b, scoring, local), local);
  });

  const lab = document.getElementById("alignment-lab");
  if (!lab) return;

  const find = selector => lab.querySelector(selector);
  const form = find("#alignment-form");
  const sequenceA = find("#sequence-a");
  const sequenceB = find("#sequence-b");
  const status = find("#alignment-status");
  const resetTrace = find("#trace-reset");
  const nextTrace = find("#trace-next");
  const fullTrace = find("#trace-all");
  const traceStatus = find("#trace-status");
  let result;
  let traceStep;
  let matrixReady;
  let local;
  const matrixView = createAlignmentMatrix(find("#lab-matrix"), (ready, initiallyComplete) => {
    matrixReady = ready;
    traceStep = initiallyComplete ? result.path.length - 1 : -1;
    drawTrace();
  });

  function drawTrace() {
    const { path } = result;
    matrixView.showPath(path.slice(0, traceStep + 1));
    const atEnd = traceStep >= path.length - 1;
    resetTrace.disabled = !matrixReady || !path.length || traceStep === 0;
    nextTrace.disabled = !matrixReady || atEnd;
    fullTrace.disabled = !matrixReady || atEnd;
    if (!matrixReady) {
      traceStatus.textContent = "填完矩阵后就可以回溯。";
    } else if (!path.length) {
      traceStatus.textContent = "最高分是 0，没有可回溯的局部比对。";
    } else {
      const origin = `从 F[${path[0].join(",")}] 出发。`;
      traceStatus.textContent = traceStep < 0
        ? `可以开始回溯了。${origin}`
        : `回溯第 ${traceStep} / ${path.length - 1} 步 · ${origin}`;
    }
  }

  function moveTrace(step) {
    traceStep = step;
    drawTrace();
    matrixView.inspect(...result.path[step]);
  }

  function renderResult() {
    const { score, path, start, end, alignedA, alignedB } = result;
    find("#alignment-score").textContent = `得分 ${score}`;
    const summary = find("#alignment-summary");
    const output = find("#alignment-output");
    output.hidden = !path.length;
    if (!path.length) {
      summary.textContent = "没有正分局部比对。可以换一对序列或调整打分。";
      output.textContent = "";
      return;
    }

    const marks = Array.from(alignedA, (base, index) => {
      const other = alignedB[index];
      if (base === "-" || other === "-") return " ";
      return base === other ? "|" : ".";
    }).join("");
    const matches = [...marks].filter(mark => mark === "|").length;
    const mismatches = [...marks].filter(mark => mark === ".").length;
    const gaps = marks.length - matches - mismatches;
    const mode = local ? "局部" : "全局";
    summary.textContent = `${mode}比对 · A 第 ${start[0] + 1}–${end[0]} 位，B 第 ${start[1] + 1}–${end[1]} 位 · ${matches} 匹配 / ${mismatches} 错配 / ${gaps} 缺口列`;
    output.textContent = `A  ${alignedA}\n   ${marks}\nB  ${alignedB}`;
  }

  function run() {
    const a = sequenceA.value.replace(/\s/g, "").toUpperCase();
    const b = sequenceB.value.replace(/\s/g, "").toUpperCase();
    const invalid = [[sequenceA, a], [sequenceB, b]].find(([, sequence]) => !/^[ACGT]{1,20}$/.test(sequence));
    if (invalid) {
      const [input] = invalid;
      input.setAttribute("aria-invalid", "true");
      status.textContent = `序列 ${input === sequenceA ? "A" : "B"} 需要包含 1–20 个 A、C、G、T 碱基。当前显示上一次结果。`;
      input.focus();
      return;
    }

    local = form.elements["alignment-mode"].value === "local";
    result = calculateAlignment(a, b, {
      match: find("#score-match").valueAsNumber,
      mismatch: find("#score-mismatch").valueAsNumber,
      gap: find("#score-gap").valueAsNumber,
    }, local);
    sequenceA.value = a;
    sequenceB.value = b;
    status.textContent = "";
    matrixView.load(a, b, result, local, true);
    renderResult();
  }

  form.addEventListener("submit", event => {
    event.preventDefault();
    run();
  });
  form.addEventListener("input", event => {
    event.target.removeAttribute("aria-invalid");
    status.textContent = "输入已修改。点击「计算比对」更新结果。";
  });
  lab.querySelectorAll("[data-example]").forEach(button => {
    button.addEventListener("click", () => {
      const { a, b, scoring } = alignmentExamples[button.dataset.example];
      sequenceA.value = a;
      sequenceB.value = b;
      find("#score-match").value = scoring.match;
      find("#score-mismatch").value = scoring.mismatch;
      find("#score-gap").value = scoring.gap;
      sequenceA.removeAttribute("aria-invalid");
      sequenceB.removeAttribute("aria-invalid");
      status.textContent = "已载入示例。请修正无效的打分后重新计算。";
      form.requestSubmit();
    });
  });
  resetTrace.addEventListener("click", () => moveTrace(0));
  nextTrace.addEventListener("click", () => moveTrace(traceStep + 1));
  fullTrace.addEventListener("click", () => moveTrace(result.path.length - 1));
  run();
});
