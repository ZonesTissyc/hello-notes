(function () {
  "use strict";

  // 通用测验组件：与学科、语言无关。
  // 页面放一个 <div data-quiz data-course="..." data-src="./quiz.json"></div> 即可；
  // 题型支持 single / multiple / blank / short / code，代码题按 language 交给 window.QuizAdapters 中的适配器评测。

  const STORAGE_PREFIX = "hello-notes:quiz:";
  const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const TYPE_LABELS = {
    single: "单选",
    multiple: "多选",
    blank: "填空",
    short: "主观题",
    code: "代码题",
  };
  const DIFFICULTY_LABELS = {
    basic: "基础",
    medium: "进阶",
    hard: "挑战",
  };
  const SELF_LABELS = {
    full: "掌握了",
    part: "部分掌握",
    low: "还需练习",
  };
  const SELF_TONES = { full: "ok", part: "warn", low: "bad" };
  let blockSeq = 0;

  // ---------- 基础工具 ----------

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function createButton(text, className) {
    const button = el("button", `quiz__button ${className || ""}`.trim(), text);
    button.type = "button";
    return button;
  }

  function escapeHtml(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function toNumber(value, fallback) {
    const number = Number(value);
    return Number.isFinite(number) ? number : fallback;
  }

  function roundScore(value) {
    return Math.round((Number(value) || 0) * 100) / 100;
  }

  function formatScore(value) {
    const number = roundScore(value);
    return Number.isInteger(number) ? String(number) : String(Number(number.toFixed(2)));
  }

  // 行内富文本：HTML 转义后支持 `行内代码` 与 **加粗**；反引号内的星号不参与加粗。
  function renderInline(text) {
    const codes = [];
    let html = escapeHtml(text).replace(/`([^`\n]+)`/g, (match, code) => {
      codes.push(`<code>${code}</code>`);
      return `\u0000${codes.length - 1}\u0000`;
    });
    html = html.replace(/\*\*([^*\n]+?)\*\*/g, "<strong>$1</strong>");
    return html.replace(/\u0000(\d+)\u0000/g, (match, index) => codes[Number(index)]);
  }

  // 简单的题面富文本：``` 代码块、`行内代码`、**加粗**、换行，以及可选的 {{n}} 填空槽位。
  function renderRich(text, options) {
    const opts = options || {};
    const slots = Boolean(opts.slots);
    const source = String(text == null ? "" : text);
    const plain = (chunk) =>
      renderInline(chunk)
        .replace(/\{\{\s*(\d+)\s*\}\}/g, (match, number) =>
          slots ? `<span class="quiz__slot" data-slot="${number}"></span>` : match,
        )
        .replace(/\n/g, "<br>");
    let html = "";
    let last = 0;
    const fence = /```[^\n]*\n([\s\S]*?)```/g;
    let match;
    while ((match = fence.exec(source))) {
      html += plain(source.slice(last, match.index));
      const code = escapeHtml(match[1].replace(/\n$/, "")).replace(
        /\{\{\s*(\d+)\s*\}\}/g,
        (token, number) => (slots ? `<span class="quiz__slot" data-slot="${number}"></span>` : token),
      );
      html += `<pre class="quiz__code-block"><code>${code}</code></pre>`;
      last = match.index + match[0].length;
    }
    html += plain(source.slice(last));
    return html;
  }

  function setBadge(badge, text, tone) {
    badge.textContent = text;
    badge.dataset.tone = tone || "idle";
  }

  function setFeedback(feedback, tone, title, analysis, extraLines) {
    feedback.dataset.tone = tone;
    feedback.replaceChildren();
    if (title) feedback.append(el("p", "quiz__feedback-title", title));
    (extraLines || []).forEach((line) => feedback.append(el("p", "quiz__feedback-line", line)));
    if (analysis) {
      const body = el("div", "quiz__analysis");
      body.innerHTML = renderRich(analysis);
      feedback.append(body);
    }
    feedback.hidden = false;
  }

  // ---------- 输出比对 ----------

  function normalizeOutput(text, compare) {
    const cfg = compare || {};
    let value = String(text == null ? "" : text).replace(/\r\n?/g, "\n");
    if (cfg.trim !== false) {
      value = value
        .split("\n")
        .map((line) => line.replace(/[ \t]+$/g, ""))
        .join("\n")
        .replace(/^\n+/, "")
        .replace(/\n+$/, "");
    }
    if (cfg.ignoreCase) value = value.toLowerCase();
    return value;
  }

  function outputsMatch(actual, expected, compare) {
    const cfg = compare || {};
    const normalizedActual = normalizeOutput(actual, cfg);
    const normalizedExpected = normalizeOutput(expected, cfg);
    if (typeof cfg.tolerance === "number" && Number.isFinite(cfg.tolerance) && cfg.tolerance >= 0) {
      const actualTokens = normalizedActual.split(/\s+/).filter(Boolean);
      const expectedTokens = normalizedExpected.split(/\s+/).filter(Boolean);
      if (actualTokens.length !== expectedTokens.length) return normalizedActual === normalizedExpected;
      return actualTokens.every((token, index) => {
        const expectedToken = expectedTokens[index];
        if (token === expectedToken) return true;
        const a = Number(token);
        const b = Number(expectedToken);
        return Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) <= cfg.tolerance;
      });
    }
    return normalizedActual === normalizedExpected;
  }

  function firstDiffLine(expected, actual, compare) {
    const normalizedActual = normalizeOutput(actual, compare).split("\n");
    const normalizedExpected = normalizeOutput(expected, compare).split("\n");
    const length = Math.max(normalizedActual.length, normalizedExpected.length);
    for (let index = 0; index < length; index += 1) {
      if (normalizedActual[index] !== normalizedExpected[index]) return index + 1;
    }
    return null;
  }

  // ---------- 题目公共外壳 ----------

  function createShell(def, ctx, index, extra) {
    const opts = extra || {};
    const type = def.type;
    const points = toNumber(def.points, type === "short" ? 0 : 2);
    const article = el("article", "quiz__item");
    article.dataset.questionId = ctx.id;
    article.dataset.type = type;
    article.tabIndex = -1;
    const head = el("header", "quiz__item-head");
    const number = el("span", "quiz__number", `第 ${index + 1} 题`);
    const typeTag = el("span", "quiz__type", TYPE_LABELS[type] || type || "未知");
    const level = typeof def.difficulty === "string" ? def.difficulty.trim().toLowerCase() : "";
    const levelTag = DIFFICULTY_LABELS[level]
      ? el("span", `quiz__level quiz__level--${level}`, DIFFICULTY_LABELS[level])
      : null;
    const pointsTag = el("span", "quiz__points", opts.pointsText || `${formatScore(points)} 分`);
    const badge = el("span", "quiz__badge", "未作答");
    badge.dataset.tone = "idle";
    if (levelTag) {
      article.dataset.difficulty = level;
      head.append(number, typeTag, levelTag, pointsTag, badge);
    } else {
      head.append(number, typeTag, pointsTag, badge);
    }
    const stem = el("div", "quiz__stem");
    stem.id = `${ctx.uid}-${ctx.id}-stem`;
    stem.innerHTML = renderRich(def.stem, { slots: Boolean(opts.slots) });
    const feedback = el("div", "quiz__feedback");
    feedback.hidden = true;
    feedback.setAttribute("role", "status");
    const actions = el("div", "quiz__actions");
    article.append(head, stem);
    return { article, head, badge, stem, points, pointsTag, feedback, actions };
  }

  // ---------- 单选 / 多选 ----------

  function buildChoice(def, ctx, index) {
    const multiple = def.type === "multiple";
    const points = toNumber(def.points, 2);
    const options = Array.isArray(def.options) ? def.options.map((item) => String(item)) : [];
    let correct = [];
    if (multiple) {
      correct = Array.isArray(def.answer)
        ? def.answer
            .map(Number)
            .filter((n) => Number.isInteger(n) && n >= 0 && n < options.length)
        : [];
    } else {
      const single = Number(def.answer);
      correct = Number.isInteger(single) && single >= 0 && single < options.length ? [single] : [];
    }
    const correctSet = new Set(correct);
    const saved = ctx.getAnswer();
    let answer = multiple
      ? Array.isArray(saved)
        ? Array.from(new Set(saved.filter((n) => Number.isInteger(n) && n >= 0 && n < options.length))).sort(
            (a, b) => a - b,
          )
        : []
      : Number.isInteger(saved) && saved >= 0 && saved < options.length
        ? saved
        : null;
    let result = null;

    const shell = createShell(def, ctx, index);
    const { article, badge, stem, feedback, actions } = shell;

    const optionsWrap = el("div", "quiz__options");
    optionsWrap.setAttribute("role", multiple ? "group" : "radiogroup");
    optionsWrap.setAttribute("aria-labelledby", stem.id);
    const labels = [];
    const inputs = [];

    options.forEach((text, optionIndex) => {
      const label = el("label", "quiz__option");
      const input = document.createElement("input");
      input.type = multiple ? "checkbox" : "radio";
      input.name = `${ctx.uid}-${ctx.id}`;
      input.value = String(optionIndex);
      input.checked = multiple ? answer.includes(optionIndex) : answer === optionIndex;
      const key = el("span", "quiz__option__key", LETTERS[optionIndex] || String(optionIndex + 1));
      const content = el("span", "quiz__option__text");
      content.innerHTML = renderInline(text);
      label.append(input, key, content);
      input.addEventListener("change", () => {
        if (multiple) {
          answer = Array.from(optionsWrap.querySelectorAll("input:checked"))
            .map((item) => Number(item.value))
            .sort((a, b) => a - b);
        } else {
          answer = optionIndex;
        }
        clearResult();
        ctx.setAnswer(answer);
        refreshBadge();
      });
      labels.push(label);
      inputs.push(input);
      optionsWrap.append(label);
    });

    const checkButton = createButton("检查本题", "quiz__button--primary");
    const resetButton = createButton("重置本题", "quiz__reset");
    actions.append(checkButton, resetButton);

    function status() {
      if (result) {
        if (result.status === "ok") return { tone: "ok", label: "正确" };
        if (result.status === "partial") return { tone: "warn", label: "部分正确" };
        return { tone: "bad", label: "错误" };
      }
      const answered = multiple ? answer.length > 0 : answer != null;
      return answered ? { tone: "info", label: "已作答" } : { tone: "idle", label: "未作答" };
    }

    function refreshBadge() {
      const current = status();
      setBadge(badge, current.label, current.tone);
    }

    function clearMarks() {
      labels.forEach((label) => label.classList.remove("is-correct", "is-wrong"));
    }

    function clearResult() {
      result = null;
      clearMarks();
      feedback.hidden = true;
      feedback.replaceChildren();
    }

    function markAnswer() {
      clearMarks();
      if (multiple) {
        const selected = new Set(answer);
        labels.forEach((label, optionIndex) => {
          if (correctSet.has(optionIndex)) label.classList.add("is-correct");
          else if (selected.has(optionIndex)) label.classList.add("is-wrong");
        });
      } else {
        labels.forEach((label, optionIndex) => {
          if (optionIndex === correct[0]) label.classList.add("is-correct");
          else if (optionIndex === answer) label.classList.add("is-wrong");
        });
      }
    }

    function isAnswered() {
      return multiple ? answer.length > 0 : answer != null;
    }

    function check() {
      if (!isAnswered()) {
        setFeedback(feedback, "warn", multiple ? "请至少选择一个选项。" : "请先选择一个选项。");
        return Promise.resolve({ checked: false, reason: "empty" });
      }
      if (!correct.length) {
        setFeedback(feedback, "warn", "这道题还没有配置正确答案。");
        return Promise.resolve({ checked: false, reason: "invalid" });
      }
      const selected = multiple ? answer : [answer];
      const missing = multiple ? correct.filter((i) => !selected.includes(i)) : [];
      const wrong = multiple
        ? selected.filter((i) => !correctSet.has(i))
        : answer === correct[0]
          ? []
          : [answer];
      const ok = missing.length === 0 && wrong.length === 0;
      const lines = [];
      let status;
      let score;
      let title;
      if (ok) {
        status = "ok";
        score = points;
        title = "回答正确。";
      } else if (multiple) {
        status = selected.some((i) => correctSet.has(i)) ? "partial" : "bad";
        score = 0;
        const parts = [];
        if (missing.length) parts.push(`漏选 ${missing.map((i) => LETTERS[i] || String(i + 1)).join("、")}`);
        if (wrong.length) parts.push(`错选 ${wrong.map((i) => LETTERS[i] || String(i + 1)).join("、")}`);
        title = `回答不完全正确：${parts.join("，")}。`;
        lines.push(`正确答案：${correct.map((i) => LETTERS[i] || String(i + 1)).join("、")}。`);
      } else {
        status = "bad";
        score = 0;
        title = `回答错误，正确答案是 ${LETTERS[correct[0]] || String(correct[0] + 1)}。`;
      }
      result = { status, score };
      markAnswer();
      setFeedback(feedback, ok ? "ok" : status === "partial" ? "warn" : "bad", title, def.analysis, lines);
      refreshBadge();
      ctx.refresh();
      return Promise.resolve({ checked: true });
    }

    function reset() {
      answer = multiple ? [] : null;
      result = null;
      inputs.forEach((input) => {
        input.checked = false;
      });
      clearMarks();
      feedback.hidden = true;
      feedback.replaceChildren();
      ctx.clearAnswer();
      refreshBadge();
    }

    function syncDisabled() {
      const locked = ctx.isBusy();
      checkButton.disabled = locked;
      resetButton.disabled = locked;
    }

    checkButton.addEventListener("click", () => {
      if (ctx.isBusy()) return;
      check();
    });
    resetButton.addEventListener("click", () => {
      if (ctx.isBusy()) return;
      reset();
    });

    article.append(optionsWrap, actions, feedback);
    refreshBadge();

    return {
      id: ctx.id,
      type: def.type,
      el: article,
      scored: true,
      points,
      isAnswered,
      status,
      score: () => (result ? result.score : 0),
      check,
      reset,
      syncDisabled,
    };
  }

  // ---------- 填空 ----------

  function normalizeBlank(value, spec) {
    let text = String(value == null ? "" : value);
    if (spec.trim !== false) text = text.trim();
    if (spec.ignoreCase) text = text.toLowerCase();
    return text;
  }

  function buildBlank(def, ctx, index) {
    const points = toNumber(def.points, 2);
    const specs = Array.isArray(def.blanks) ? def.blanks.map((item) => (item && typeof item === "object" ? item : {})) : [];
    const perBlank = specs.length ? points / specs.length : points;
    const saved = ctx.getAnswer();
    let values = specs.map((_, i) => (Array.isArray(saved) && typeof saved[i] === "string" ? saved[i] : ""));
    let result = null;

    const shell = createShell(def, ctx, index, { slots: true });
    const { article, badge, stem, feedback, actions } = shell;

    const slotsWrap = el("div", "quiz__blanks");
    const inputs = [];
    specs.forEach((spec, i) => {
      const input = document.createElement("input");
      input.type = "text";
      input.className = "quiz__blank";
      input.value = values[i];
      input.autocomplete = "off";
      input.spellcheck = false;
      input.setAttribute("autocapitalize", "off");
      input.setAttribute("autocorrect", "off");
      input.setAttribute("aria-label", `第 ${i + 1} 空`);
      input.addEventListener("input", () => {
        values[i] = input.value;
        clearResult();
        ctx.setAnswer(values.slice());
        refreshBadge();
      });
      inputs.push(input);
      const slot = stem.querySelector(`.quiz__slot[data-slot="${i + 1}"]`);
      if (slot) {
        slot.replaceWith(input);
      } else {
        const row = el("label", "quiz__blank-row");
        row.append(el("span", "quiz__blank-label", `第 ${i + 1} 空`), input);
        slotsWrap.append(row);
      }
    });
    stem.querySelectorAll(".quiz__slot").forEach((slot) => slot.remove());

    const checkButton = createButton("检查本题", "quiz__button--primary");
    const resetButton = createButton("重置本题", "quiz__reset");
    actions.append(checkButton, resetButton);

    function firstAnswer(spec) {
      const list = Array.isArray(spec.answers) ? spec.answers : spec.answer != null ? [spec.answer] : [];
      return list.length ? String(list[0]) : "";
    }

    function isAnswered() {
      return values.some((value) => value.trim() !== "");
    }

    function status() {
      if (result) {
        if (result.status === "ok") return { tone: "ok", label: "正确" };
        if (result.status === "partial") return { tone: "warn", label: "部分正确" };
        return { tone: "bad", label: "错误" };
      }
      return isAnswered() ? { tone: "info", label: "已作答" } : { tone: "idle", label: "未作答" };
    }

    function refreshBadge() {
      const current = status();
      setBadge(badge, current.label, current.tone);
    }

    function clearMarks() {
      inputs.forEach((input) => input.classList.remove("is-correct", "is-wrong"));
    }

    function clearResult() {
      result = null;
      clearMarks();
      feedback.hidden = true;
      feedback.replaceChildren();
    }

    function check() {
      if (!isAnswered()) {
        setFeedback(feedback, "warn", "请先填写答案。");
        return Promise.resolve({ checked: false, reason: "empty" });
      }
      const flags = specs.map((spec, i) => {
        const accepted = (Array.isArray(spec.answers) ? spec.answers : spec.answer != null ? [spec.answer] : []).map(
          String,
        );
        const value = normalizeBlank(values[i], spec);
        return accepted.some((item) => normalizeBlank(item, spec) === value);
      });
      const correctCount = flags.filter(Boolean).length;
      const allOk = specs.length > 0 && correctCount === specs.length;
      const score = allOk ? points : roundScore(perBlank * correctCount);
      const status = allOk ? "ok" : correctCount > 0 ? "partial" : "bad";
      result = { status, score };
      inputs.forEach((input, i) => {
        input.classList.toggle("is-correct", Boolean(flags[i]));
        input.classList.toggle("is-wrong", !flags[i]);
      });
      const lines = [];
      let title;
      if (allOk) {
        title = "回答正确。";
      } else {
        title = `答对 ${correctCount} / ${specs.length} 个空。`;
        const answers = specs.map((spec, i) => `第 ${i + 1} 空：${firstAnswer(spec) || "（未配置答案）"}`);
        lines.push(`正确答案：${answers.join("；")}。`);
      }
      setFeedback(feedback, allOk ? "ok" : status === "partial" ? "warn" : "bad", title, def.analysis, lines);
      refreshBadge();
      ctx.refresh();
      return Promise.resolve({ checked: true });
    }

    function reset() {
      values = specs.map(() => "");
      result = null;
      inputs.forEach((input) => {
        input.value = "";
      });
      clearMarks();
      feedback.hidden = true;
      feedback.replaceChildren();
      ctx.clearAnswer();
      refreshBadge();
    }

    function syncDisabled() {
      const locked = ctx.isBusy();
      checkButton.disabled = locked;
      resetButton.disabled = locked;
    }

    checkButton.addEventListener("click", () => {
      if (ctx.isBusy()) return;
      check();
    });
    resetButton.addEventListener("click", () => {
      if (ctx.isBusy()) return;
      reset();
    });

    if (slotsWrap.children.length) article.append(slotsWrap);
    article.append(actions, feedback);
    refreshBadge();

    return {
      id: ctx.id,
      type: "blank",
      el: article,
      scored: true,
      points,
      isAnswered,
      status,
      score: () => (result ? result.score : 0),
      check,
      reset,
      syncDisabled,
    };
  }

  // ---------- 主观题 ----------

  function buildShort(def, ctx, index) {
    const saved = ctx.getAnswer();
    const answer = {
      text: saved && typeof saved.text === "string" ? saved.text : "",
      self: saved && typeof SELF_LABELS[saved.self] === "string" ? saved.self : "",
    };
    let referenceOpen = false;

    const shell = createShell(def, ctx, index, { pointsText: "自评 · 不计分" });
    const { article, badge, stem, actions } = shell;

    const textarea = document.createElement("textarea");
    textarea.className = "quiz__short-input";
    textarea.rows = 4;
    textarea.placeholder = "在这里写下你的答案……";
    textarea.spellcheck = false;
    textarea.value = answer.text;
    textarea.setAttribute("aria-labelledby", stem.id);
    textarea.addEventListener("input", () => {
      answer.text = textarea.value;
      ctx.setAnswer({ text: answer.text, self: answer.self });
      refreshBadge();
    });

    const toggleButton = createButton("查看参考答案", "quiz__button--outline");
    toggleButton.setAttribute("aria-expanded", "false");
    toggleButton.setAttribute("aria-controls", `${ctx.uid}-${ctx.id}-reference`);
    const resetButton = createButton("重置本题", "quiz__reset");
    actions.append(toggleButton, resetButton);

    const referenceWrap = el("div", "quiz__reference");
    referenceWrap.id = `${ctx.uid}-${ctx.id}-reference`;
    referenceWrap.hidden = true;
    const referenceBody = el("div", "quiz__reference-body");
    referenceBody.innerHTML = renderRich(def.reference || "（暂无参考答案）");
    referenceWrap.append(el("p", "quiz__reference-label", "参考答案"), referenceBody);

    const selfWrap = el("div", "quiz__self");
    selfWrap.append(el("span", "quiz__self-label", "对照参考答案，给自己一个评价："));
    const selfButtons = [];
    Object.keys(SELF_LABELS).forEach((key) => {
      const button = createButton(SELF_LABELS[key], "quiz__self-button");
      button.setAttribute("aria-pressed", String(answer.self === key));
      button.addEventListener("click", () => {
        if (ctx.isBusy()) return;
        answer.self = answer.self === key ? "" : key;
        ctx.setAnswer({ text: answer.text, self: answer.self });
        syncSelf();
        refreshBadge();
      });
      selfButtons.push(button);
      selfWrap.append(button);
    });
    referenceWrap.append(selfWrap);

    function syncSelf() {
      selfButtons.forEach((button, i) => {
        const key = Object.keys(SELF_LABELS)[i];
        button.setAttribute("aria-pressed", String(answer.self === key));
      });
    }

    function setReferenceOpen(open) {
      referenceOpen = Boolean(open);
      referenceWrap.hidden = !referenceOpen;
      toggleButton.setAttribute("aria-expanded", String(referenceOpen));
      toggleButton.textContent = referenceOpen ? "收起参考答案" : "查看参考答案";
    }

    function status() {
      const hasText = answer.text.trim() !== "";
      if (!hasText) return { tone: "idle", label: "未作答" };
      if (!answer.self) return { tone: "info", label: "待自评" };
      return { tone: SELF_TONES[answer.self] || "info", label: `自评：${SELF_LABELS[answer.self]}` };
    }

    function refreshBadge() {
      const current = status();
      setBadge(badge, current.label, current.tone);
    }

    function reset() {
      answer.text = "";
      answer.self = "";
      textarea.value = "";
      setReferenceOpen(false);
      syncSelf();
      ctx.clearAnswer();
      refreshBadge();
    }

    function syncDisabled() {
      const locked = ctx.isBusy();
      toggleButton.disabled = locked;
      resetButton.disabled = locked;
      selfButtons.forEach((button) => {
        button.disabled = locked;
      });
    }

    toggleButton.addEventListener("click", () => {
      if (ctx.isBusy()) return;
      setReferenceOpen(!referenceOpen);
    });
    resetButton.addEventListener("click", () => {
      if (ctx.isBusy()) return;
      reset();
    });

    article.append(textarea, actions, referenceWrap);
    refreshBadge();

    return {
      id: ctx.id,
      type: "short",
      el: article,
      scored: false,
      points: 0,
      isAnswered: () => answer.text.trim() !== "",
      status,
      score: () => 0,
      check: null,
      reset,
      syncDisabled,
    };
  }

  // ---------- 代码题 ----------

  function buildCode(def, ctx, index) {
    const language = typeof def.language === "string" ? def.language.trim() : "";
    const adapter = ctx.adapter(language);
    const points = toNumber(def.points, 5);
    const starter = typeof def.starter === "string" ? def.starter : "";
    const cases = Array.isArray(def.cases)
      ? def.cases.filter((item) => item && typeof item === "object")
      : [];
    const publicCount = cases.filter((item) => !item.hidden).length;
    const hiddenCount = cases.length - publicCount;
    const compare = def.compare && typeof def.compare === "object" ? def.compare : {};
    const caseTimeoutMs = Math.min(Math.max(toNumber(def.caseTimeoutMs, 5000), 1000), 15000);
    const canRun = Boolean(adapter && typeof adapter.grade === "function" && cases.length > 0);
    const saved = ctx.getAnswer();
    let code = typeof saved === "string" ? saved : starter;
    let result = null;
    let busy = false;
    let runningKind = "";
    let referenceOpen = false;

    const shell = createShell(def, ctx, index);
    const { article, badge, actions } = shell;

    const baseHint =
      typeof def.hint === "string" && def.hint.trim()
        ? def.hint.trim()
        : adapter && typeof adapter.hint === "string" && adapter.hint.trim()
          ? adapter.hint.trim()
          : "评测时会按每组输入运行代码并比对程序输出";
    const hint = el(
      "p",
      "quiz__code-hint",
      `${/[。.!！]$/.test(baseHint) ? baseHint : `${baseHint}。`}按 Ctrl + Enter 可提交评测。`,
    );

    // 测试用例说明（公开给出输入输出，隐藏只给数量）
    const samples = document.createElement("details");
    samples.className = "quiz__samples";
    samples.open = true;
    const sampleSummary = document.createElement("summary");
    sampleSummary.textContent = `测试用例：公开 ${publicCount} 组${hiddenCount ? ` · 隐藏 ${hiddenCount} 组` : ""}（每组限时 ${Math.round(caseTimeoutMs / 1000)} 秒）`;
    samples.append(sampleSummary);
    if (publicCount > 0) {
      const sampleList = el("div", "quiz__sample-list");
      let publicSeen = 0;
      cases.forEach((item) => {
        if (item.hidden) return;
        publicSeen += 1;
        const row = el("div", "quiz__sample");
        row.append(el("span", "quiz__sample-name", `公开样例 ${publicSeen}`));
        const io = el("div", "quiz__sample-io");
        const inputValue = typeof item.input === "string" ? item.input : "";
        const outputValue = typeof item.output === "string" ? item.output : "";
        io.append(
          buildSampleBlock("输入", inputValue || "（无输入）"),
          buildSampleBlock("期望输出", outputValue),
        );
        row.append(io);
        sampleList.append(row);
      });
      samples.append(sampleList);
    }

    // 编辑器
    const editorWrap = el("div", "quiz__editor-wrap");
    const editorContainer = el("div", "quiz__code-editor");
    editorWrap.append(editorContainer);

    // 操作按钮
    const runButton = publicCount > 0 ? createButton("试运行", "") : null;
    const gradeButton = createButton("提交评测", "quiz__button--primary");
    const resetButton = createButton("重置本题", "quiz__reset");
    actions.append(gradeButton, resetButton);
    if (runButton) actions.insertBefore(runButton, gradeButton);
    let referenceButton = null;
    if (typeof def.answer === "string" && def.answer) {
      referenceButton = createButton("参考答案", "quiz__button--outline");
      referenceButton.setAttribute("aria-expanded", "false");
      referenceButton.setAttribute("aria-controls", `${ctx.uid}-${ctx.id}-code-reference`);
      actions.insertBefore(referenceButton, resetButton);
      referenceButton.addEventListener("click", () => {
        if (ctx.isBusy()) return;
        referenceOpen = !referenceOpen;
        referencePanel.hidden = !referenceOpen;
        referenceButton.setAttribute("aria-expanded", String(referenceOpen));
        referenceButton.textContent = referenceOpen ? "收起答案" : "参考答案";
      });
    }

    const codeStatus = el("p", "quiz__code-status");
    codeStatus.setAttribute("role", "status");

    const runWrap = el("div", "quiz__run-output");
    runWrap.hidden = true;
    const runLabel = el("p", "quiz__run-label");
    const runPre = document.createElement("pre");
    runPre.className = "quiz__run-pre";
    runWrap.append(runLabel, runPre);

    const referencePanel = el("div", "quiz__reference");
    referencePanel.id = `${ctx.uid}-${ctx.id}-code-reference`;
    referencePanel.hidden = true;
    if (typeof def.answer === "string" && def.answer) {
      const referenceCode = document.createElement("pre");
      referenceCode.className = "quiz__reference-code";
      referenceCode.textContent = def.answer;
      referencePanel.append(el("p", "quiz__reference-label", "参考答案"), referenceCode);
    }

    const gradeWrap = el("div", "quiz__grade");
    gradeWrap.hidden = true;

    let editor = null;
    editor = createEditorInstance(code);

    function createEditorInstance(initialValue) {
      if (editor && typeof editor.destroy === "function") {
        try {
          editor.destroy();
        } catch (ignored) {
          // 忽略销毁旧编辑器时的异常
        }
      }
      editorContainer.replaceChildren();
      editorContainer.classList.remove("quiz__code-editor--fallback");
      let instance = null;
      if (adapter && typeof adapter.createEditor === "function") {
        instance = adapter.createEditor(editorContainer, {
          value: initialValue,
          editable: Array.isArray(def.editable) ? def.editable : [],
          free: Array.isArray(def.free) ? def.free : [],
          ariaLabel: `${adapter && adapter.label ? adapter.label : "代码"}编辑器：第 ${index + 1} 题`,
          onChange: handleCodeChange,
          onReject: handleRejected,
          onRun: handleShortcutRun,
        });
      }
      if (!instance) {
        const textarea = document.createElement("textarea");
        textarea.className = "quiz__code-fallback";
        textarea.rows = 7;
        textarea.spellcheck = false;
        textarea.value = initialValue;
        textarea.setAttribute("aria-label", `代码：第 ${index + 1} 题`);
        textarea.addEventListener("input", handleCodeChange);
        textarea.addEventListener("keydown", (event) => {
          if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
            event.preventDefault();
            handleShortcutRun();
          }
        });
        editorContainer.classList.add("quiz__code-editor--fallback");
        editorContainer.append(textarea);
        instance = {
          getValue: () => textarea.value,
          reset: () => {
            textarea.value = initialValue;
          },
          focus: () => textarea.focus(),
        };
      }
      return instance;
    }

    function handleCodeChange() {
      code = editor.getValue();
      hideRunOutput();
      clearCodeResult();
      setCodeStatus("");
      ctx.setAnswer(code);
      refreshBadge();
    }

    function handleRejected() {
      setCodeStatus("这部分代码已锁定，不能修改。", "warn");
    }

    function handleShortcutRun() {
      if (ctx.isBusy() || busy) return;
      gradeNow();
    }

    function setCodeStatus(text, tone) {
      codeStatus.textContent = text || "";
      if (tone) codeStatus.dataset.tone = tone;
      else delete codeStatus.dataset.tone;
    }

    function hideRunOutput() {
      runWrap.hidden = true;
      runWrap.removeAttribute("data-tone");
      runPre.textContent = "";
      runLabel.textContent = "";
    }

    function showRunOutput(text, tone, label) {
      runWrap.hidden = false;
      runWrap.dataset.tone = tone;
      runLabel.textContent = label;
      runPre.textContent = text || "（没有输出）";
    }

    function clearCodeResult() {
      if (!result) return;
      result = null;
      gradeWrap.hidden = true;
      gradeWrap.replaceChildren();
    }

    function isAnswered() {
      return Boolean(code && code.trim() && code !== starter);
    }

    function status() {
      if (busy) return { tone: "info", label: runningKind === "run" ? "试运行中" : "评测中" };
      if (result) {
        const total = result.total;
        const passed = result.passed;
        const tone = total && passed === total ? "ok" : passed > 0 ? "warn" : "bad";
        return { tone: total ? tone : "idle", label: total ? `通过 ${passed} / ${total}` : "未评测" };
      }
      return isAnswered() ? { tone: "info", label: "待评测" } : { tone: "idle", label: "未作答" };
    }

    function refreshBadge() {
      const current = status();
      setBadge(badge, current.label, current.tone);
    }

    function syncDisabled() {
      const locked = busy || ctx.isBusy();
      if (runButton) runButton.disabled = locked || !canRun;
      gradeButton.disabled = locked || !canRun;
      resetButton.disabled = locked;
    }

    function missingAdapterMessage() {
      const target = adapter && adapter.label ? adapter.label : language;
      return target
        ? `当前页面没有接入 ${target} 评测适配器，可以填写代码，但暂时无法自动评测。`
        : "当前页面没有接入评测适配器，可以填写代码，但暂时无法自动评测。";
    }

    function checkEditorReady() {
      code = editor.getValue();
      if (!code.trim()) {
        setCodeStatus("代码为空，请先编写代码。", "warn");
        editor.focus();
        return false;
      }
      const emptyBlank = typeof editor.firstEmptyBlankLine === "function" ? editor.firstEmptyBlankLine() : 0;
      if (emptyBlank) {
        setCodeStatus(`请先补全第 ${emptyBlank} 行的填空。`, "warn");
        if (typeof editor.focusFirstEmptyBlank === "function") editor.focusFirstEmptyBlank();
        return false;
      }
      return true;
    }

    function gradeNow() {
      if (busy) return Promise.resolve({ checked: false, reason: "busy" });
      if (!checkEditorReady()) {
        refreshBadge();
        return Promise.resolve({ checked: false, reason: "empty" });
      }
      if (!canRun) {
        setCodeStatus(
          adapter ? "本题没有配置测试用例，暂时无法评测。" : missingAdapterMessage(),
          "warn",
        );
        return Promise.resolve({ checked: false, reason: "no-adapter" });
      }
      const requestCode = code;
      busy = true;
      runningKind = "grade";
      result = null;
      gradeWrap.hidden = true;
      gradeWrap.replaceChildren();
      hideRunOutput();
      setCodeStatus(`正在评测… 第 1 / ${cases.length} 组用例`);
      refreshBadge();
      syncDisabled();
      ctx.refresh();
      return adapter
        .grade({
          code: requestCode,
          cases: cases.map((item) => ({ input: typeof item.input === "string" ? item.input : "" })),
          caseTimeoutMs,
          onProgress: (caseIndex, total) => {
            if (busy && runningKind === "grade") {
              setCodeStatus(`正在评测… 第 ${Math.min(caseIndex + 1, total)} / ${total} 组用例`);
            }
          },
        })
        .catch((error) => ({
          results: [],
          loadError: error && error.message ? error.message : String(error),
          timedOut: false,
          timedOutIndex: null,
        }))
        .then((outcome) => {
          busy = false;
          runningKind = "";
          syncDisabled();
          if (editor.getValue() !== requestCode) {
            setCodeStatus("代码已修改，本次评测结果未计入，请重新提交评测。", "warn");
            refreshBadge();
            ctx.refresh();
            return { checked: false, reason: "changed" };
          }
          if (!outcome || outcome.loadError) {
            const message = outcome && outcome.loadError ? outcome.loadError : "未知错误";
            setCodeStatus(`无法加载评测环境：${message}`, "bad");
            refreshBadge();
            ctx.refresh();
            return { checked: false, reason: "load-error" };
          }
          applyOutcome(outcome);
          return { checked: true };
        });
    }

    function applyOutcome(outcome) {
      const rawResults = Array.isArray(outcome.results) ? outcome.results : [];
      const timedOutIndex = outcome.timedOut ? outcome.timedOutIndex : null;
      const items = cases.map((caseDef, caseIndex) => {
        const raw = rawResults[caseIndex] || null;
        const hidden = Boolean(caseDef.hidden);
        const expected =
          typeof caseDef.output === "string"
            ? caseDef.output
            : caseDef.output == null
              ? ""
              : String(caseDef.output);
        const input = typeof caseDef.input === "string" ? caseDef.input : "";
        const timedOut = Boolean(outcome.timedOut) && caseIndex === timedOutIndex;
        const notRun = !raw && !timedOut;
        const actual = raw && typeof raw.stdout === "string" ? raw.stdout : "";
        const error = raw && raw.error ? String(raw.error) : "";
        const stderr = raw && raw.stderr ? String(raw.stderr) : "";
        const ok = Boolean(raw) && !error && outputsMatch(actual, expected, compare);
        return {
          index: caseIndex,
          hidden,
          input,
          expected,
          actual,
          error,
          stderr,
          elapsedMs: raw && typeof raw.elapsedMs === "number" ? raw.elapsedMs : null,
          timedOut,
          notRun,
          ok,
        };
      });
      const total = items.length;
      const passed = items.filter((item) => item.ok).length;
      const score = total ? roundScore((points * passed) / total) : 0;
      result = { passed, total, score, cases: items, timedOut: Boolean(outcome.timedOut) };
      renderGrade(result);
      const parts = [`评测完成：通过 ${passed} / ${total} 组，得分 ${formatScore(score)} / ${formatScore(points)}。`];
      if (result.timedOut) {
        parts.push(`有一组用例运行超过 ${Math.round(caseTimeoutMs / 1000)} 秒，已中断。`);
      }
      setCodeStatus(parts.join(" "), total && passed === total ? "ok" : "warn");
      refreshBadge();
      ctx.refresh();
    }

    function buildDetailBlock(label, text, tone) {
      const block = el("div", "quiz__detail-block");
      block.append(el("span", "quiz__detail-label", label));
      const pre = document.createElement("pre");
      pre.className = "quiz__detail-pre";
      if (tone) pre.dataset.tone = tone;
      pre.textContent = text;
      block.append(pre);
      return block;
    }

    function renderGrade(current) {
      gradeWrap.hidden = false;
      gradeWrap.replaceChildren();
      const summary = el("div", "quiz__grade-summary");
      summary.append(
        el("span", "quiz__grade-title", `通过 ${current.passed} / ${current.total} 组用例`),
        el("span", "quiz__grade-score", `得分 ${formatScore(current.score)} / ${formatScore(points)}`),
      );
      gradeWrap.append(summary);
      if (current.timedOut) {
        gradeWrap.append(
          el(
            "p",
            "quiz__grade-note",
            `有用例运行超过 ${Math.round(caseTimeoutMs / 1000)} 秒，已中断（可能存在死循环）。运行环境已重置，修改后可重新评测。`,
          ),
        );
      }
      const list = el("div", "quiz__case-list");
      let publicSeen = 0;
      let hiddenSeen = 0;
      current.cases.forEach((item) => {
        const name = item.hidden ? `隐藏用例 ${(hiddenSeen += 1)}` : `公开样例 ${(publicSeen += 1)}`;
        const row = el("div", "quiz__case");
        row.dataset.tone = item.ok ? "ok" : "bad";
        const head = el("div", "quiz__case-head");
        head.append(
          el("span", "quiz__case-mark", item.ok ? "✓" : "✗"),
          el("span", "quiz__case-name", name),
          el(
            "span",
            "quiz__case-state",
            item.ok ? "通过" : item.timedOut ? "超时" : item.notRun ? "未运行" : "未通过",
          ),
        );
        row.append(head);
        if (!item.ok) {
          const detail = el("div", "quiz__case-detail");
          if (item.timedOut) {
            detail.append(
              el(
                "p",
                "quiz__case-note",
                `运行超过 ${Math.round(caseTimeoutMs / 1000)} 秒，已中断（可能存在死循环）。`,
              ),
            );
          } else if (item.notRun) {
            detail.append(el("p", "quiz__case-note", "前面的用例超时或出错，这一组没有运行。"));
          }
          if (item.hidden) {
            if (!item.timedOut && !item.notRun) {
              detail.append(el("p", "quiz__case-note", "隐藏用例不显示输入、输出与期望结果。"));
            }
          } else if (!item.timedOut && !item.notRun) {
            if (item.error) detail.append(buildDetailBlock("错误信息", item.error, "bad"));
            else if (item.stderr) detail.append(buildDetailBlock("标准错误输出", item.stderr, "bad"));
            detail.append(buildDetailBlock("输入", item.input || "（无输入）"));
            detail.append(buildDetailBlock("期望输出", item.expected || "（空）"));
            detail.append(buildDetailBlock("实际输出", item.actual || "（无输出）"));
            if (!item.error) {
              const diffLine = firstDiffLine(item.expected, item.actual, compare);
              if (diffLine) {
                detail.append(
                  el(
                    "p",
                    "quiz__case-note",
                    `从第 ${diffLine} 行开始与期望输出不一致（比对时忽略行尾空白和末尾空行）。`,
                  ),
                );
              }
            }
          }
          row.append(detail);
        }
        list.append(row);
      });
      gradeWrap.append(list);
    }

    function runSample() {
      if (busy || ctx.isBusy()) return;
      if (!canRun) {
        setCodeStatus("当前环境无法试运行。", "warn");
        return;
      }
      const sampleIndex = cases.findIndex((item) => !item.hidden);
      if (sampleIndex < 0) {
        setCodeStatus("本题没有公开样例，无法试运行。", "warn");
        return;
      }
      if (!checkEditorReady()) return;
      const requestCode = code;
      const publicNumber = cases.slice(0, sampleIndex + 1).filter((item) => !item.hidden).length;
      busy = true;
      runningKind = "run";
      hideRunOutput();
      setCodeStatus(`正在试运行（公开样例 ${publicNumber}）…`);
      refreshBadge();
      syncDisabled();
      ctx.refresh();
      adapter
        .grade({
          code: requestCode,
          cases: [{ input: typeof cases[sampleIndex].input === "string" ? cases[sampleIndex].input : "" }],
          caseTimeoutMs,
        })
        .catch((error) => ({
          results: [],
          loadError: error && error.message ? error.message : String(error),
          timedOut: false,
          timedOutIndex: null,
        }))
        .then((outcome) => {
          busy = false;
          runningKind = "";
          syncDisabled();
          const label = `试运行 · 公开样例 ${publicNumber}`;
          if (editor.getValue() !== requestCode) {
            setCodeStatus("代码已修改，本次试运行结果已丢弃。", "warn");
            refreshBadge();
            ctx.refresh();
            return;
          }
          if (!outcome || outcome.loadError) {
            setCodeStatus(`无法加载运行环境：${outcome && outcome.loadError ? outcome.loadError : "未知错误"}`, "bad");
            refreshBadge();
            ctx.refresh();
            return;
          }
          if (outcome.timedOut) {
            showRunOutput(
              `运行超过 ${Math.round(caseTimeoutMs / 1000)} 秒，已中断（可能存在死循环）。运行环境已重置，请重新试运行。`,
              "bad",
              label,
            );
            setCodeStatus("试运行超时，运行环境已重置。", "bad");
            refreshBadge();
            ctx.refresh();
            return;
          }
          const raw = outcome.results[0] || null;
          if (!raw) {
            setCodeStatus("试运行没有返回结果。", "bad");
          } else if (raw.error) {
            const detail = raw.error + (raw.stderr ? `\n${raw.stderr}` : "");
            showRunOutput(detail, "bad", label);
            setCodeStatus("试运行出错，详见下方输出。", "bad");
          } else {
            showRunOutput(raw.stdout, "ok", label);
            const seconds = typeof raw.elapsedMs === "number" ? ` · 用时 ${(raw.elapsedMs / 1000).toFixed(2)} 秒` : "";
            setCodeStatus(`试运行完成${seconds}。`, "ok");
          }
          refreshBadge();
          ctx.refresh();
        });
    }

    function reset() {
      if (busy) return;
      code = starter;
      result = null;
      referenceOpen = false;
      if (referenceButton) {
        referencePanel.hidden = true;
        referenceButton.setAttribute("aria-expanded", "false");
        referenceButton.textContent = "参考答案";
      }
      hideRunOutput();
      gradeWrap.hidden = true;
      gradeWrap.replaceChildren();
      setCodeStatus("");
      editor = createEditorInstance(starter);
      ctx.clearAnswer();
      refreshBadge();
      syncDisabled();
    }

    gradeButton.addEventListener("click", () => {
      if (ctx.isBusy() || busy) return;
      gradeNow();
    });
    if (runButton) runButton.addEventListener("click", runSample);
    resetButton.addEventListener("click", () => {
      if (ctx.isBusy() || busy) return;
      reset();
    });

    if (cases.length) article.append(hint, samples, editorWrap, actions, codeStatus, runWrap, referencePanel, gradeWrap);
    else article.append(hint, editorWrap, actions, codeStatus, runWrap, referencePanel, gradeWrap);

    if (!cases.length) {
      setCodeStatus("本题没有配置测试用例，暂时无法评测。", "warn");
    } else if (!canRun) {
      setCodeStatus(adapter ? "暂时无法加载评测工具" : missingAdapterMessage(), "warn");
    }
    refreshBadge();
    syncDisabled();

    return {
      id: ctx.id,
      type: "code",
      el: article,
      scored: true,
      points,
      isAnswered,
      status,
      score: () => (result ? result.score : 0),
      check: gradeNow,
      reset,
      syncDisabled,
    };
  }

  function buildSampleBlock(label, text) {
    const block = el("div", "quiz__sample-block");
    block.append(el("span", "quiz__sample-label", label));
    const pre = document.createElement("pre");
    pre.className = "quiz__sample-pre";
    pre.textContent = text;
    block.append(pre);
    return block;
  }

  // ---------- 兜底 ----------

  function buildUnsupported(def, ctx, index, type) {
    const shell = createShell(def, ctx, index, { pointsText: "—" });
    shell.article.append(
      el("p", "quiz__code-hint", `未知题型「${type || "未填写"}」，请检查题库配置。`),
    );
    setBadge(shell.badge, "不支持", "idle");
    return {
      id: ctx.id,
      type: type || "unknown",
      el: shell.article,
      scored: false,
      points: 0,
      isAnswered: () => false,
      status: () => ({ tone: "idle", label: "不支持" }),
      score: () => 0,
      check: null,
      reset: () => {},
      syncDisabled: () => {},
    };
  }

  // ---------- 加载与挂载 ----------

  function buildStorageKey(root, index) {
    const course = (root.dataset.course || "default").trim() || "default";
    const page = root.dataset.key || location.pathname;
    return `${STORAGE_PREFIX}${course}:${page}${index > 0 ? `:${index + 1}` : ""}`;
  }

  function readStore(key) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object" && parsed.answers && typeof parsed.answers === "object") {
        return parsed.answers;
      }
    } catch (ignored) {
      // 本地存储不可用或内容损坏时按空作答处理
    }
    return {};
  }

  function createQuestion(def, baseCtx, index) {
    const safeDef = def && typeof def === "object" ? def : {};
    const type = typeof safeDef.type === "string" ? safeDef.type : "";
    const id = typeof safeDef.id === "string" && safeDef.id ? safeDef.id : `q${index + 1}`;
    const ctx = baseCtx.forQuestion(id);
    if (type === "single" || type === "multiple") return buildChoice(safeDef, ctx, index);
    if (type === "blank") return buildBlank(safeDef, ctx, index);
    if (type === "short") return buildShort(safeDef, ctx, index);
    if (type === "code") return buildCode(safeDef, ctx, index);
    return buildUnsupported(safeDef, ctx, index, type);
  }

  function mount(root, data, index) {
    const uid = `quiz-${++blockSeq}`;
    const list = Array.isArray(data && data.questions) ? data.questions : [];
    if (!list.length) {
      root.replaceChildren(el("p", "quiz__error", "题库中没有题目。"));
      return;
    }
    const storageKey = buildStorageKey(root, index);
    const state = {
      answers: readStore(storageKey),
      busy: false,
      busyMode: "",
      questions: [],
    };

    function save() {
      try {
        localStorage.setItem(storageKey, JSON.stringify({ version: 1, answers: state.answers }));
      } catch (ignored) {
        // 忽略隐私模式等导致的写入失败
      }
    }

    let sheetReady = false;

    function refresh() {
      renderSummary();
      if (sheetReady) renderSheet();
    }

    function forQuestion(id) {
      return {
        uid,
        id,
        getAnswer: () => state.answers[id],
        setAnswer: (value) => {
          state.answers[id] = value;
          save();
          refresh();
        },
        clearAnswer: () => {
          delete state.answers[id];
          save();
          refresh();
        },
        adapter: (name) => {
          const registry = window.QuizAdapters || {};
          return registry[name] || null;
        },
        isBusy: () => state.busy,
        refresh,
      };
    }

    const baseCtx = { uid, forQuestion };
    const questions = list.map((def, questionIndex) => createQuestion(def, baseCtx, questionIndex));
    state.questions = questions;
    const scoredQuestions = questions.filter((question) => question.scored && question.points > 0);
    const totalPoints = roundScore(scoredQuestions.reduce((sum, question) => sum + question.points, 0));
    const shortCount = questions.filter((question) => question.type === "short").length;

    // 顶部概览
    const summary = el("section", "quiz__summary");
    summary.setAttribute("aria-label", "测验概览");
    const summaryTop = el("div", "quiz__summary-top");
    const stats = el("div", "quiz__stats");
    const statQuestions = makeStat(String(questions.length), "题目");
    const statDone = makeStat(`0 / ${questions.length}`, "已作答");
    const statScore = makeStat(totalPoints > 0 ? `0 / ${formatScore(totalPoints)}` : "—", "自动得分");
    stats.append(statQuestions.root, statDone.root, statScore.root);
    const summaryActions = el("div", "quiz__summary-actions");
    const checkAllButton = createButton("检查全部", "quiz__button--primary");
    const resetAllButton = createButton("重置本页", "");
    summaryActions.append(checkAllButton, resetAllButton);
    summaryTop.append(stats, summaryActions);
    const progress = el("div", "quiz__progress");
    progress.setAttribute("role", "progressbar");
    progress.setAttribute("aria-valuemin", "0");
    progress.setAttribute("aria-valuemax", String(questions.length));
    progress.setAttribute("aria-label", "已作答进度");
    const progressFill = el("div", "quiz__progress-fill");
    progress.append(progressFill);
    const noteParts = ["作答会自动保存在本机浏览器中。"];
    if (shortCount > 0) noteParts.push(`主观题（${shortCount} 题）对照参考答案自评，不计入自动得分。`);
    noteParts.push("刷新页面后作答进度仍在，重新点「检查全部」即可再次判分。");
    const note = el("p", "quiz__summary-note", noteParts.join(""));
    const summaryStatus = el("p", "quiz__summary-status");
    summaryStatus.setAttribute("role", "status");
    summary.append(summaryTop, progress, note, summaryStatus);

    function makeStat(value, label) {
      const rootNode = el("div", "quiz__stat");
      const valueNode = el("span", "quiz__stat-value", value);
      const labelNode = el("span", "quiz__stat-label", label);
      rootNode.append(valueNode, labelNode);
      return { root: rootNode, value: valueNode };
    }

    function renderSummary() {
      const answered = state.questions.filter((question) => question.isAnswered()).length;
      const score = roundScore(state.questions.reduce((sum, question) => sum + question.score(), 0));
      statDone.value.textContent = `${answered} / ${questions.length}`;
      statScore.value.textContent = totalPoints > 0 ? `${formatScore(score)} / ${formatScore(totalPoints)}` : "—";
      const ratio = questions.length ? Math.round((answered / questions.length) * 100) : 0;
      progressFill.style.width = `${ratio}%`;
      progress.setAttribute("aria-valuenow", String(answered));
      progress.setAttribute("aria-valuetext", `已作答 ${answered} / ${questions.length} 题`);
    }

    function setSummaryStatus(text, tone) {
      summaryStatus.textContent = text || "";
      if (tone) summaryStatus.dataset.tone = tone;
      else delete summaryStatus.dataset.tone;
    }

    // 答题卡
    const sheet = el("aside", "quiz__sheet");
    sheet.setAttribute("aria-label", "答题卡");
    const sheetHead = el("div", "quiz__sheet-head");
    const sheetTitle = el("p", "quiz__sheet-title", "答题卡");
    const sheetProgressText = el("span", "quiz__sheet-progress-text", `已答 0 / ${questions.length}`);
    sheetHead.append(sheetTitle, sheetProgressText);
    const sheetProgress = el("div", "quiz__sheet-progress");
    sheetProgress.setAttribute("aria-hidden", "true");
    const sheetProgressFill = el("div", "quiz__sheet-progress-fill");
    sheetProgress.append(sheetProgressFill);
    const sheetNav = el("nav", "quiz__sheet-grid");
    sheetNav.setAttribute("aria-label", "题目导航");
    const sheetButtons = questions.map((question, questionIndex) => {
      const button = el("button", "quiz__sheet-btn", String(questionIndex + 1));
      button.type = "button";
      button.dataset.tone = "idle";
      button.addEventListener("click", () => jumpToQuestion(question));
      sheetNav.append(button);
      return button;
    });
    const sheetLegend = el("ul", "quiz__sheet-legend");
    [
      ["idle", "未答"],
      ["info", "已答"],
      ["ok", "正确"],
      ["warn", "部分"],
      ["bad", "错误"],
    ].forEach(([tone, label]) => {
      const item = el("li", "quiz__sheet-legend-item");
      const dot = el("span", "quiz__sheet-dot");
      dot.dataset.tone = tone;
      item.append(dot, document.createTextNode(label));
      sheetLegend.append(item);
    });
    const submitButton = createButton("一键交卷", "quiz__button--primary quiz__sheet-submit");
    const sheetResult = el("div", "quiz__sheet-result");
    sheetResult.hidden = true;
    sheetResult.setAttribute("role", "status");
    sheet.append(sheetHead, sheetProgress, sheetNav, sheetLegend, submitButton, sheetResult);
    sheetReady = true;

    let sheetMessageSignature = "";
    let jumpTimer = 0;

    function answerSignature() {
      try {
        return JSON.stringify(state.answers);
      } catch (ignored) {
        return "";
      }
    }

    function hideSheetResult() {
      sheetResult.hidden = true;
      sheetResult.replaceChildren();
      sheetResult.removeAttribute("data-tone");
      sheetMessageSignature = "";
    }

    function showSheetResult(info) {
      sheetResult.replaceChildren();
      sheetResult.hidden = false;
      sheetResult.dataset.tone = info.tone || "info";
      sheetMessageSignature = answerSignature();
      if (info.title) sheetResult.append(el("p", "quiz__sheet-result-title", info.title));
      if (info.score) sheetResult.append(el("p", "quiz__sheet-result-score", info.score));
      (info.lines || []).forEach((line) => sheetResult.append(el("p", "quiz__sheet-result-line", line)));
    }

    function jumpToQuestion(question) {
      const target = question.el;
      const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      target.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
      target.classList.remove("is-jump-target");
      void target.offsetWidth;
      target.classList.add("is-jump-target");
      clearTimeout(jumpTimer);
      jumpTimer = setTimeout(() => target.classList.remove("is-jump-target"), 1600);
      if (typeof target.focus === "function") {
        try {
          target.focus({ preventScroll: true });
        } catch (ignored) {
          target.focus();
        }
      }
    }

    function renderSheet() {
      let answered = 0;
      questions.forEach((question, questionIndex) => {
        if (question.isAnswered()) answered += 1;
        let current = { tone: "idle", label: "未作答" };
        if (typeof question.status === "function") {
          try {
            current = question.status() || current;
          } catch (ignored) {
            current = { tone: "idle", label: "未作答" };
          }
        }
        const button = sheetButtons[questionIndex];
        const typeLabel = TYPE_LABELS[question.type] || question.type || "";
        button.dataset.tone = current.tone || "idle";
        button.title = `第 ${questionIndex + 1} 题 · ${current.label}`;
        button.setAttribute(
          "aria-label",
          `第 ${questionIndex + 1} 题${typeLabel ? `，${typeLabel}` : ""}，${current.label}`,
        );
      });
      sheetProgressText.textContent = `已答 ${answered} / ${questions.length}`;
      const ratio = questions.length ? Math.round((answered / questions.length) * 100) : 0;
      sheetProgressFill.style.width = `${ratio}%`;
      if (!sheetResult.hidden && sheetMessageSignature && sheetMessageSignature !== answerSignature()) {
        hideSheetResult();
      }
    }

    function syncBusy() {
      checkAllButton.disabled = state.busy;
      checkAllButton.textContent = state.busy ? (state.busyMode === "submit" ? "交卷中…" : "检查中…") : "检查全部";
      resetAllButton.disabled = state.busy;
      submitButton.disabled = state.busy;
      submitButton.textContent = state.busy ? (state.busyMode === "submit" ? "交卷中…" : "检查中…") : "一键交卷";
      state.questions.forEach((question) => {
        if (typeof question.syncDisabled === "function") question.syncDisabled();
      });
    }

    async function runCheckAll(mode) {
      if (state.busy) return;
      const isSubmit = mode === "submit";
      if (isSubmit && !state.questions.some((question) => question.isAnswered())) {
        showSheetResult({ tone: "warn", lines: ["还没有作答任何题目，先完成几道题再交卷。"] });
        return;
      }
      state.busy = true;
      state.busyMode = isSubmit ? "submit" : "check";
      hideSheetResult();
      syncBusy();
      setSummaryStatus(isSubmit ? "正在交卷…" : "正在检查全部题目…", "info");
      let checked = 0;
      let skipped = 0;
      try {
        for (const question of state.questions) {
          if (question.type === "short" || !question.check) continue;
          if (!question.isAnswered()) {
            skipped += 1;
            continue;
          }
          let outcome = null;
          try {
            outcome = await question.check();
          } catch (error) {
            outcome = null;
          }
          if (outcome && outcome.checked) checked += 1;
          else skipped += 1;
        }
      } finally {
        state.busy = false;
        state.busyMode = "";
        syncBusy();
      }
      renderSummary();
      renderSheet();
      if (isSubmit) {
        const answered = state.questions.filter((question) => question.isAnswered()).length;
        const score = roundScore(state.questions.reduce((sum, question) => sum + question.score(), 0));
        const lines = [`已作答 ${answered} / ${questions.length} 题`];
        if (skipped > 0) lines.push(`${skipped} 题未作答或未完成，按 0 分计`);
        if (shortCount > 0) lines.push(`主观题（${shortCount} 题）需自评，不计入自动得分`);
        const scoreText =
          totalPoints > 0 ? `自动得分 ${formatScore(score)} / ${formatScore(totalPoints)}` : "本页没有自动判分的题目";
        showSheetResult({
          tone: skipped > 0 ? "warn" : "ok",
          title: "交卷完成",
          score: scoreText,
          lines,
        });
        const statusText =
          totalPoints > 0
            ? `已交卷：自动得分 ${formatScore(score)} / ${formatScore(totalPoints)}${skipped > 0 ? `，${skipped} 题未作答或未完成` : ""}。`
            : `已交卷${skipped > 0 ? `，${skipped} 题未作答或未完成` : ""}。`;
        setSummaryStatus(statusText, skipped > 0 ? "warn" : "ok");
        return;
      }
      if (skipped > 0) {
        setSummaryStatus(`已检查 ${checked} 题，${skipped} 题未作答或未完成。`, "info");
      } else {
        setSummaryStatus(`已检查 ${checked} 题，自动判分完成。`, "ok");
      }
    }

    let resetArmed = false;
    let resetTimer = 0;
    function disarmReset() {
      clearTimeout(resetTimer);
      resetArmed = false;
      resetAllButton.textContent = "重置本页";
    }

    checkAllButton.addEventListener("click", () => {
      runCheckAll("check");
    });

    submitButton.addEventListener("click", () => {
      runCheckAll("submit");
    });

    resetAllButton.addEventListener("click", () => {
      if (state.busy) return;
      if (!resetArmed) {
        resetArmed = true;
        resetAllButton.textContent = "再点一次确认重置";
        clearTimeout(resetTimer);
        resetTimer = setTimeout(disarmReset, 3000);
        return;
      }
      disarmReset();
      state.questions.forEach((question) => question.reset());
      try {
        localStorage.removeItem(storageKey);
      } catch (ignored) {
        // 忽略本地存储不可用
      }
      hideSheetResult();
      renderSummary();
      renderSheet();
      setSummaryStatus("已重置本页作答。", "ok");
    });

    const mainColumn = el("div", "quiz__main");
    mainColumn.append(summary, ...questions.map((question) => question.el));
    const layout = el("div", "quiz__layout");
    layout.append(mainColumn, sheet);
    root.replaceChildren(layout);
    renderSummary();
    renderSheet();
    syncBusy();
  }

  function initBlock(root, index) {
    root.classList.add("quiz");
    const source = (root.dataset.src || "").trim();
    if (!source) {
      root.replaceChildren(el("p", "quiz__error", "测验缺少题库地址（data-src）。"));
      return;
    }
    const url = new URL(source, location.href).href;
    root.replaceChildren(el("p", "quiz__loading", "正在加载题库…"));
    fetch(url, { cache: "no-cache" })
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.json();
      })
      .then((data) => mount(root, data, index))
      .catch((error) => {
        const message = error && error.message ? error.message : String(error);
        root.replaceChildren(el("p", "quiz__error", `题库加载失败：${message}`));
      });
  }

  function boot() {
    const roots = Array.from(document.querySelectorAll("[data-quiz]"));
    roots.forEach((root, index) => initBlock(root, index));
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
