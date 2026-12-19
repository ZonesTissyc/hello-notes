(function () {
  "use strict";

  const script = document.currentScript;
  if (!script) return;
  const blocks = document.querySelectorAll("[data-py-run]");
  if (!blocks.length) return;

  const workerUrl = new URL("python-runner-worker.js", script.src).href;
  const LOAD_TIMEOUT = 120000;
  const RUN_TIMEOUT = 15000;
  const INDENT = "    ";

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

  function runRunner(runner, usePreset = false) {
    if (runner.busy) return;
    const code = runner.code.value;
    if (!code.trim()) {
      setStatus(runner, "代码为空，请先输入要运行的 Python 代码。", "idle");
      runner.code.focus();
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
      // 点击「示例输入」按钮时把预设值按行带入，其余情况交给运行时弹窗询问。
      stdin: usePreset ? runner.presetInputs.join("\n") : "",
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

  function parsePresetInput(raw) {
    const text = String(raw == null ? "" : raw).trim();
    if (!text) return [];
    const parts = /[\r\n]/.test(text) ? text.split(/[\r\n]+/) : text.split(/[,，]/);
    return parts.map((part) => part.trim()).filter(Boolean);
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

  function resetRunner(runner) {
    if (runner.busy) return;
    runner.code.value = runner.source;
    syncRows(runner);
    clearOutput(runner);
    setStatus(runner, "已重置为示例代码。", "idle");
    if (worker) worker.postMessage({ type: "reset", runnerId: runner.id });
    runner.code.focus();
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
    if (runner.presetButton) runner.presetButton.disabled = busy;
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

  function syncRows(runner) {
    const lines = runner.code.value.split("\n").length;
    runner.code.rows = Math.min(Math.max(lines, 4), 20);
  }

  function applyIndent(area, outdent) {
    const value = area.value;
    const start = area.selectionStart;
    const end = area.selectionEnd;

    if (start === end && !outdent) {
      area.setRangeText(INDENT, start, end, "end");
      return;
    }

    if (start === end && outdent) {
      const lineStart = value.lastIndexOf("\n", start - 1) + 1;
      const before = value.slice(lineStart, start);
      const removable = Math.min((before.match(/^ */) || [""])[0].length, INDENT.length);
      if (removable) area.setRangeText("", start - removable, start, "end");
      return;
    }

    const lineStart = value.lastIndexOf("\n", start - 1) + 1;
    let lineEnd = value.indexOf("\n", end);
    if (lineEnd === -1) lineEnd = value.length;
    const lines = value.slice(lineStart, lineEnd).split("\n");
    let changed = false;
    const updated = lines.map((line) => {
      if (outdent) {
        const match = line.match(/^ {1,4}/);
        if (match) {
          changed = true;
          return line.slice(match[0].length);
        }
        return line;
      }
      changed = true;
      return INDENT + line;
    });
    if (!changed) return;
    const replacement = updated.join("\n");
    area.setRangeText(replacement, lineStart, lineEnd, "select");
    area.selectionStart = lineStart;
    area.selectionEnd = lineStart + replacement.length;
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
    const sourceScript = root.querySelector('script[type="text/x-python"]');
    if (!sourceScript) return;
    const source = cleanSource(sourceScript.textContent || "");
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
    toolbar.append(title, shortcut, resetButton, runButton);

    const code = document.createElement("textarea");
    code.className = "py-run__code";
    code.spellcheck = false;
    code.wrap = "off";
    code.setAttribute("autocapitalize", "off");
    code.setAttribute("autocomplete", "off");
    code.setAttribute("autocorrect", "off");
    code.setAttribute("aria-label", `Python 代码编辑器：${titleText}`);
    code.value = source;

    const presetInputs = parsePresetInput(root.dataset.pyInput);
    let presetsWrap = null;
    let presetButton = null;
    if (presetInputs.length) {
      presetsWrap = makeElement("div", "py-run__presets");
      const presetText = presetInputs.join("、");
      presetButton = makeElement("button", "py-run__button py-run__preset", `示例输入：${presetText}`);
      presetButton.type = "button";
      presetButton.setAttribute("aria-label", `使用示例输入运行：${presetText}`);
      const presetHint = makeElement(
        "span",
        "py-run__presets-hint",
        "点击用这组值运行；直接点「运行」则运行时逐个询问",
      );
      presetsWrap.append(presetButton, presetHint);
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

    runner.code = code;
    runner.presetInputs = presetInputs;
    runner.presetButton = presetButton;
    runner.output = output;
    runner.status = status;
    runner.runButton = runButton;
    runner.resetButton = resetButton;
    runners.push(runner);
    runnerById.set(runner.id, runner);

    root.dataset.state = "idle";
    root.replaceChildren(toolbar, code, ...(presetsWrap ? [presetsWrap] : []), output, status);
    syncRows(runner);

    runButton.addEventListener("click", () => runRunner(runner));
    if (presetButton) presetButton.addEventListener("click", () => runRunner(runner, true));
    resetButton.addEventListener("click", () => resetRunner(runner));
    code.addEventListener("keydown", (event) => {
      if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
        event.preventDefault();
        runRunner(runner);
      } else if (event.key === "Tab" && !event.ctrlKey && !event.metaKey && !event.altKey) {
        event.preventDefault();
        applyIndent(code, event.shiftKey);
        syncRows(runner);
      }
    });
    code.addEventListener("input", () => syncRows(runner));
  }

  blocks.forEach(setup);
})();
