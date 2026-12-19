(function () {
  "use strict";

  const script = document.currentScript;
  if (!script) return;
  const blocks = document.querySelectorAll("[data-py-run]");
  if (!blocks.length) return;

  const workerUrl = new URL("python-runner-worker.js", script.src).href;
  const LOAD_TIMEOUT = 120000;
  const RUN_TIMEOUT = 15000;

  const runners = [];
  const runnerById = new Map();
  let worker = null;
  let runSequence = 0;

  let dialogEl = null;
  let dialogInput = null;
  let dialogLabel = null;
  let dialogOwner = null;

  function makeWorker() {
    // 模块 Worker，便于从 CDN 动态导入 Pyodide 的 ES 模块版本。
    const instance = new Worker(workerUrl, { type: "module" });
    instance.addEventListener("message", handleMessage);
    instance.addEventListener("error", handleWorkerError);
    return instance;
  }

  function ensureWorker() {
    if (!worker) worker = makeWorker();
    return worker;
  }

  function terminateWorker() {
    if (!worker) return;
    worker.terminate();
    worker = null;
  }

  function handleMessage(event) {
    const data = event.data || {};
    const runner = runnerById.get(data.runnerId);
    if (!runner || !runner.busy || data.runId !== runner.runId) return;

    switch (data.type) {
      case "stream":
        appendOutput(runner, data.text, data.stream === "stderr" ? "stderr" : "stdout");
        break;
      case "phase":
        beginExecution(runner);
        break;
      case "input-request":
        pauseForInput(runner, data.prompt || "");
        break;
      case "cancelled":
        finishCancelled(runner);
        break;
      case "done":
        finishSuccess(runner);
        break;
      case "error":
        finishError(runner, data.message || "Python 代码运行出错。", "运行出错");
        break;
      case "load-error":
        finishError(
          runner,
          `无法加载 Python 运行环境：${data.message || "网络请求失败"}\n请检查网络后重新运行。`,
          "运行环境加载失败",
        );
        break;
    }
  }

  function handleWorkerError() {
    closeInputDialog();
    terminateWorker();
    failAll("Python 运行环境出现异常，请刷新页面后重试。", "运行环境异常");
  }

  function handleTimeout(runner) {
    if (!runner.busy) return;
    closeInputDialog();
    const wasRunning = runner.phase === "running";
    terminateWorker();
    for (const other of runners) {
      if (!other.busy) continue;
      if (other === runner) {
        finishError(
          other,
          wasRunning
            ? `运行超过 ${RUN_TIMEOUT / 1000} 秒，已中断。运行环境已重启，之前定义的变量需要重新执行才能恢复。`
            : "加载 Python 运行环境超时，请检查网络后重新运行。",
          wasRunning ? "运行超时" : "加载超时",
        );
      } else {
        finishError(other, "Python 运行环境已重启，本次运行已中断，请重新点击运行。", "运行中断");
      }
    }
  }

  function failAll(message, statusText) {
    closeInputDialog();
    for (const runner of runners) {
      if (runner.busy) finishError(runner, message, statusText);
    }
  }

  function ensureDialog() {
    if (dialogEl) return dialogEl;
    dialogEl = document.createElement("dialog");
    dialogEl.className = "py-run-dialog";
    dialogEl.setAttribute("aria-labelledby", "py-run-dialog-label");

    const form = document.createElement("form");
    form.className = "py-run-dialog__form";

    const hint = document.createElement("p");
    hint.className = "py-run-dialog__hint";
    hint.textContent = "程序运行到 input()，正在等待你的输入";

    dialogLabel = document.createElement("label");
    dialogLabel.className = "py-run-dialog__label";
    dialogLabel.id = "py-run-dialog-label";
    dialogLabel.setAttribute("for", "py-run-dialog-input");

    dialogInput = document.createElement("input");
    dialogInput.className = "py-run-dialog__input";
    dialogInput.id = "py-run-dialog-input";
    dialogInput.type = "text";
    dialogInput.autocomplete = "off";
    dialogInput.setAttribute("autocapitalize", "off");
    dialogInput.setAttribute("autocorrect", "off");
    dialogInput.spellcheck = false;

    const actions = document.createElement("div");
    actions.className = "py-run-dialog__actions";
    const cancelButton = document.createElement("button");
    cancelButton.type = "button";
    cancelButton.className = "py-run-dialog__button";
    cancelButton.textContent = "取消运行";
    const okButton = document.createElement("button");
    okButton.type = "submit";
    okButton.className = "py-run-dialog__button py-run-dialog__button--primary";
    okButton.textContent = "确定";
    actions.append(cancelButton, okButton);

    form.append(hint, dialogLabel, dialogInput, actions);
    dialogEl.append(form);
    document.body.append(dialogEl);

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      submitInput();
    });
    cancelButton.addEventListener("click", () => cancelInput());
    dialogEl.addEventListener("cancel", (event) => {
      event.preventDefault();
      cancelInput();
    });
    return dialogEl;
  }

  function setInputDialogPrompt(prompt) {
    const dialog = ensureDialog();
    const text = String(prompt);
    dialogLabel.textContent = text || "请输入：";
    return dialog;
  }

  function openInputDialog(runner, prompt, runId) {
    const dialog = setInputDialogPrompt(prompt);
    dialogOwner = { runner, runId };
    dialogInput.value = "";
    if (dialog.open) dialog.close();
    dialog.showModal();
    dialogInput.focus();
  }

  function closeInputDialog() {
    dialogOwner = null;
    if (dialogEl && dialogEl.open) dialogEl.close();
  }

  function pauseForInput(runner, prompt) {
    clearTimer(runner);
    if (runner.startedAt) {
      runner.elapsed += performance.now() - runner.startedAt;
      runner.startedAt = 0;
    }
    runner.phase = "input";
    clearOutput(runner);
    setStatus(runner, "等待输入…", "input");
    openInputDialog(runner, prompt, runner.runId);
  }

  function submitInput() {
    if (!dialogOwner) return;
    const owner = dialogOwner;
    closeInputDialog();
    const runner = owner.runner;
    if (!runner.busy) return;
    clearTimer(runner);
    runner.phase = "running";
    runner.startedAt = performance.now();
    setStatus(runner, "正在运行…", "running");
    runner.timer = setTimeout(() => handleTimeout(runner), RUN_TIMEOUT);
    ensureWorker().postMessage({
      type: "input-response",
      runnerId: runner.id,
      runId: owner.runId,
      value: dialogInput.value,
    });
  }

  function cancelInput() {
    if (!dialogOwner) return;
    const owner = dialogOwner;
    closeInputDialog();
    const runner = owner.runner;
    if (!runner.busy) return;
    setStatus(runner, "正在取消…", "running");
    ensureWorker().postMessage({
      type: "input-response",
      runnerId: runner.id,
      runId: owner.runId,
      action: "abort",
    });
  }

  function currentStdin(runner) {
    // 输入框展开时才读取其中的文本；未展开则交给运行时弹窗询问。
    if (!runner.stdinWrap || runner.stdinWrap.hidden) return "";
    return runner.stdin.value;
  }

  function runRunner(runner) {
    if (runner.busy) return;
    const code = runner.editor.getValue();
    if (!code.trim()) {
      setStatus(runner, "代码为空，请先输入要运行的 Python 代码。", "idle");
      runner.editor.focus();
      return;
    }
    const emptyBlankLine = runner.editor.firstEmptyBlankLine();
    if (emptyBlankLine) {
      setStatus(runner, `请先补全第 ${emptyBlankLine} 行的填空。`, "idle");
      runner.editor.focusFirstEmptyBlank();
      return;
    }

    runner.busy = true;
    runner.runId = String(++runSequence);
    runner.phase = "loading";
    runner.startedAt = 0;
    runner.elapsed = 0;
    setBusy(runner, true);
    clearOutput(runner);
    setStatus(runner, "正在准备 Python 运行环境…", "loading");
    runner.timer = setTimeout(() => handleTimeout(runner), LOAD_TIMEOUT);
    ensureWorker().postMessage({
      type: "run",
      runnerId: runner.id,
      runId: runner.runId,
      code,
      // 输入框展开时使用它的内容；未展开则交给运行时弹窗询问。
      stdin: currentStdin(runner),
    });
  }

  function beginExecution(runner) {
    clearTimer(runner);
    runner.phase = "running";
    runner.startedAt = performance.now();
    setStatus(runner, "正在运行…", "running");
    runner.timer = setTimeout(() => handleTimeout(runner), RUN_TIMEOUT);
  }

  function finishSuccess(runner) {
    if (!runner.busy) return;
    clearTimer(runner);
    const hasTiming = runner.startedAt > 0 || runner.elapsed > 0;
    const total = runner.elapsed + (runner.startedAt ? performance.now() - runner.startedAt : 0);
    const elapsed = hasTiming ? total / 1000 : null;
    settleRunner(runner);
    if (runner.output.hidden || !runner.output.textContent) {
      appendOutput(runner, "（程序没有输出，可以用 print() 打印结果。）", "meta");
    }
    setStatus(runner, elapsed == null ? "运行完成" : `运行完成 · 用时 ${elapsed.toFixed(2)} 秒`, "done");
  }

  function finishError(runner, message, statusText) {
    if (!runner.busy) return;
    clearTimer(runner);
    settleRunner(runner);
    appendOutput(runner, message, "error");
    setStatus(runner, statusText, "error");
  }

  function parsePresetGroups(raw) {
    const text = String(raw == null ? "" : raw).trim();
    if (!text) return [];
    return text
      .split(/[;；]/)
      .map((group) => {
        const trimmed = group.trim();
        if (!trimmed) return null;
        const parts = /[\r\n]/.test(trimmed) ? trimmed.split(/[\r\n]+/) : trimmed.split(/[,，]/);
        const values = parts.map((part) => part.trim()).filter(Boolean);
        return values.length ? values : null;
      })
      .filter(Boolean);
  }

  function setStdinOpen(runner, open) {
    if (!runner.stdinWrap) return;
    runner.stdinWrap.hidden = !open;
    if (!open) runner.activePreset = -1;
    runner.presetButtons.forEach((button, index) => {
      button.setAttribute("aria-expanded", String(open && index === runner.activePreset));
    });
    if (open) runner.stdin.focus();
  }

  function togglePreset(runner, index) {
    if (runner.activePreset === index && !runner.stdinWrap.hidden) {
      setStdinOpen(runner, false);
      return;
    }
    runner.activePreset = index;
    runner.stdin.value = runner.presetGroups[index].join("\n");
    syncStdinRows(runner);
    setStdinOpen(runner, true);
  }

  function finishCancelled(runner) {
    if (!runner.busy) return;
    clearTimer(runner);
    settleRunner(runner);
    setStatus(runner, "已取消运行。", "idle");
  }

  function settleRunner(runner) {
    runner.busy = false;
    runner.phase = "";
    runner.startedAt = 0;
    runner.elapsed = 0;
    setBusy(runner, false);
  }

  function setAnswerOpen(runner, open) {
    if (!runner.answerWrap) return;
    runner.answerWrap.hidden = !open;
    runner.answerButton.setAttribute("aria-expanded", String(open));
    runner.answerButton.textContent = open ? "收起答案" : "参考答案";
  }

  function resetRunner(runner) {
    if (runner.busy) return;
    runner.editor.reset();
    setAnswerOpen(runner, false);
    if (runner.stdinWrap) {
      setStdinOpen(runner, false);
      runner.stdin.value = runner.presetGroups[0] ? runner.presetGroups[0].join("\n") : "";
      syncStdinRows(runner);
    }
    clearOutput(runner);
    setStatus(runner, "已重置为示例代码。", "idle");
    if (worker) worker.postMessage({ type: "reset", runnerId: runner.id });
    runner.editor.focus();
  }

  function clearTimer(runner) {
    if (runner.timer) {
      clearTimeout(runner.timer);
      runner.timer = 0;
    }
  }

  function setBusy(runner, busy) {
    runner.runButton.disabled = busy;
    runner.resetButton.disabled = busy;
    runner.runButton.textContent = busy ? "运行中…" : "运行";
    runner.presetButtons.forEach((button) => {
      button.disabled = busy;
    });
    if (runner.stdinRunButton) {
      runner.stdinRunButton.disabled = busy;
      runner.stdinRunButton.textContent = busy ? "运行中…" : "运行";
    }
  }

  function setStatus(runner, text, state) {
    runner.status.textContent = text;
    runner.root.dataset.state = state;
  }

  function clearOutput(runner) {
    runner.output.replaceChildren();
    runner.output.hidden = true;
  }

  function appendOutput(runner, text, kind) {
    const output = runner.output;
    const wasHidden = output.hidden;
    output.hidden = false;
    if (kind !== "stdout" && !wasHidden && output.textContent && !output.textContent.endsWith("\n")) {
      output.append(document.createTextNode("\n"));
    }
    if (kind === "stdout") {
      output.append(document.createTextNode(text));
    } else {
      const span = document.createElement("span");
      span.className = kind === "meta" ? "py-run__meta" : "py-run__stderr";
      span.textContent = text;
      output.append(span);
    }
    output.scrollTop = output.scrollHeight;
  }

  function syncStdinRows(runner) {
    if (!runner.stdin) return;
    const lines = runner.stdin.value.split("\n").length;
    runner.stdin.rows = Math.min(Math.max(lines, 2), 10);
  }

  function parseLineSpecs(raw) {
    const ranges = [];
    String(raw == null ? "" : raw)
      .split(/[,，]/)
      .forEach((part) => {
        const token = part.trim();
        if (!token) return;
        const match = token.match(/^(\d+)\s*(?:[-~～]\s*(\d+))?$/);
        if (!match) return;
        const start = parseInt(match[1], 10);
        const end = match[2] ? parseInt(match[2], 10) : start;
        if (!start || !end) return;
        ranges.push([Math.min(start, end), Math.max(start, end)]);
      });
    return ranges;
  }

  function cleanSource(text) {
    const lines = String(text).replace(/\r\n?/g, "\n").split("\n");
    while (lines.length && !lines[0].trim()) lines.shift();
    while (lines.length && !lines[lines.length - 1].trim()) lines.pop();
    const indentOf = (line) => (line.match(/^[ \t]*/) || [""])[0].length;
    const indents = lines.filter((line) => line.trim()).map(indentOf);
    const margin = indents.length ? Math.min(...indents) : 0;
    if (!margin) return lines.join("\n");
    return lines
      .map((line) => (line.trim() ? line.slice(Math.min(margin, indentOf(line))) : ""))
      .join("\n");
  }

  function makeElement(tag, className, text) {
    const node = document.createElement(tag);
    node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function setup(root, index) {
    if (!window.PythonCodeEditor) {
      root.textContent = "Python 代码编辑器加载失败，请刷新页面重试。";
      return;
    }
    const scripts = Array.from(root.querySelectorAll('script[type="text/x-python"]'));
    const sourceScript = scripts.find((item) => !item.hasAttribute("data-py-answer"));
    if (!sourceScript) return;
    const answerScript = root.hasAttribute("data-py-answer")
      ? scripts.find((item) => item.hasAttribute("data-py-answer") && item !== sourceScript)
      : null;
    const source = cleanSource(sourceScript.textContent || "");
    const answer = answerScript ? cleanSource(answerScript.textContent || "") : "";
    const titleText = root.dataset.title || "Python 示例";
    const runner = {
      id: `py-run-${index + 1}`,
      root,
      source,
      busy: false,
      phase: "idle",
      runId: "",
      timer: 0,
      startedAt: 0,
      elapsed: 0,
      presetGroups: [],
      presetButtons: [],
      activePreset: -1,
      answerButton: null,
      answerWrap: null,
    };

    const toolbar = makeElement("div", "py-run__toolbar");
    const title = makeElement("span", "py-run__title", titleText);
    const shortcut = makeElement("span", "py-run__shortcut", "Ctrl + Enter 运行");
    shortcut.setAttribute("aria-hidden", "true");
    const resetButton = makeElement("button", "py-run__button", "重置");
    resetButton.type = "button";
    resetButton.setAttribute("aria-label", `重置示例代码：${titleText}`);
    const runButton = makeElement("button", "py-run__button py-run__run", "运行");
    runButton.type = "button";
    runButton.setAttribute("aria-label", `运行示例代码：${titleText}`);
    let answerButton = null;
    if (answerScript) {
      answerButton = makeElement("button", "py-run__button py-run__answer-toggle", "参考答案");
      answerButton.type = "button";
      answerButton.setAttribute("aria-label", `查看参考答案：${titleText}`);
      answerButton.setAttribute("aria-expanded", "false");
      answerButton.setAttribute("aria-controls", `${runner.id}-answer`);
      toolbar.append(title, shortcut, answerButton, resetButton, runButton);
    } else {
      toolbar.append(title, shortcut, resetButton, runButton);
    }

    const codeHost = makeElement("div", "py-run__code-editor");
    const editor = window.PythonCodeEditor.create({
      container: codeHost,
      source,
      editable: parseLineSpecs(root.dataset.pyEditable),
      free: parseLineSpecs(root.dataset.pyFree),
      ariaLabel: `Python 代码编辑器：${titleText}`,
      onRun: () => runRunner(runner),
      onReject: () => {
        if (!runner.busy) setStatus(runner, "这部分代码已锁定，不能修改。", "idle");
      },
    });

    const presetGroups = parsePresetGroups(root.dataset.pyInput);
    let presetsWrap = null;
    const presetButtons = [];
    let stdinWrap = null;
    let stdinInput = null;
    let stdinRunButton = null;
    if (presetGroups.length) {
      presetsWrap = makeElement("div", "py-run__presets");
      presetGroups.forEach((group, index) => {
        const presetLabel = `示例输入${index + 1}`;
        const button = makeElement("button", "py-run__button py-run__preset", presetLabel);
        button.type = "button";
        button.setAttribute("aria-label", `${presetLabel}（${group.join("、")}）：展开或收起输入框`);
        button.setAttribute("aria-expanded", "false");
        button.setAttribute("aria-controls", `${runner.id}-stdin`);
        presetButtons.push(button);
        presetsWrap.append(button);
      });

      stdinWrap = makeElement("div", "py-run__stdin");
      stdinWrap.hidden = true;
      const stdinLabel = makeElement("label", "py-run__stdin-label", "输入（每行对应一次 input()，可修改）");
      stdinLabel.setAttribute("for", `${runner.id}-stdin`);
      const stdinRow = makeElement("div", "py-run__stdin-row");
      stdinInput = document.createElement("textarea");
      stdinInput.className = "py-run__stdin-input";
      stdinInput.id = `${runner.id}-stdin`;
      stdinInput.rows = 2;
      stdinInput.spellcheck = false;
      stdinInput.placeholder = "每行填写一次 input() 的值";
      stdinInput.setAttribute("autocapitalize", "off");
      stdinInput.setAttribute("autocomplete", "off");
      stdinInput.setAttribute("autocorrect", "off");
      stdinInput.setAttribute("aria-label", `示例输入（每行对应一次 input()）：${titleText}`);
      stdinInput.value = presetGroups[0].join("\n");
      stdinRunButton = makeElement("button", "py-run__button py-run__run py-run__stdin-run", "运行");
      stdinRunButton.type = "button";
      stdinRunButton.setAttribute("aria-label", `使用输入框内容运行：${titleText}`);
      stdinRow.append(stdinInput, stdinRunButton);
      stdinWrap.append(stdinLabel, stdinRow);
    }

    let answerWrap = null;
    if (answerScript) {
      answerWrap = makeElement("div", "py-run__answer");
      answerWrap.id = `${runner.id}-answer`;
      answerWrap.hidden = true;
      const answerLabel = makeElement("p", "py-run__answer-label", "参考答案");
      const answerCode = makeElement("pre", "py-run__answer-code", answer);
      answerWrap.append(answerLabel, answerCode);
    }

    const output = document.createElement("pre");
    output.className = "py-run__output";
    output.hidden = true;
    output.tabIndex = 0;
    output.setAttribute("aria-label", `运行输出：${titleText}`);

    const status = document.createElement("p");
    status.className = "py-run__status";
    status.setAttribute("role", "status");
    status.textContent = "就绪，点击「运行」执行；首次运行需要联网加载 Python 运行环境。";

    runner.editor = editor;
    runner.presetGroups = presetGroups;
    runner.presetButtons = presetButtons;
    runner.stdinWrap = stdinWrap;
    runner.stdin = stdinInput;
    runner.stdinRunButton = stdinRunButton;
    runner.answerButton = answerButton;
    runner.answerWrap = answerWrap;
    runner.output = output;
    runner.status = status;
    runner.runButton = runButton;
    runner.resetButton = resetButton;
    runners.push(runner);
    runnerById.set(runner.id, runner);

    root.dataset.state = "idle";
    root.replaceChildren(
      toolbar,
      codeHost,
      ...(presetsWrap ? [presetsWrap, stdinWrap] : []),
      ...(answerWrap ? [answerWrap] : []),
      output,
      status,
    );
    syncStdinRows(runner);

    runButton.addEventListener("click", () => runRunner(runner));
    if (presetGroups.length) {
      presetButtons.forEach((button, index) => {
        button.addEventListener("click", () => togglePreset(runner, index));
      });
      stdinRunButton.addEventListener("click", () => runRunner(runner));
      stdinInput.addEventListener("input", () => syncStdinRows(runner));
      stdinInput.addEventListener("keydown", (event) => {
        if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
          event.preventDefault();
          runRunner(runner);
        }
      });
    }
    if (answerButton) {
      answerButton.addEventListener("click", () => {
        setAnswerOpen(runner, runner.answerWrap.hidden);
      });
    }
    resetButton.addEventListener("click", () => resetRunner(runner));
  }

  blocks.forEach(setup);
})();
