(function () {
  "use strict";

  // 通用测验组件的 Python 适配器：负责创建代码编辑器、在 Worker 里按用例评测。
  // 其他语言可以照此实现 createEditor / grade 后注册到 window.QuizAdapters。
  const script = document.currentScript;
  const workerUrl = script
    ? new URL("../python-runner-worker.js", script.src).href
    : "python-runner-worker.js";
  const LOAD_TIMEOUT = 120000;
  const DEFAULT_CASE_TIMEOUT = 5000;
  const MIN_CASE_TIMEOUT = 1000;
  const MAX_CASE_TIMEOUT = 15000;

  let worker = null;
  let active = null;
  let requestSeq = 0;
  let chain = Promise.resolve();

  function createWorker() {
    const instance = new Worker(workerUrl, { type: "module" });
    instance.addEventListener("message", handleMessage);
    instance.addEventListener("error", handleWorkerError);
    return instance;
  }

  function ensureWorker() {
    if (!worker) worker = createWorker();
    return worker;
  }

  function terminateWorker() {
    if (!worker) return;
    worker.terminate();
    worker = null;
  }

  function normalizeOutcome(partial) {
    return {
      results: Array.isArray(partial.results) ? partial.results : [],
      loadError: partial.loadError || null,
      timedOut: Boolean(partial.timedOut),
      timedOutIndex: partial.timedOut ? partial.timedOutIndex : null,
    };
  }

  function finish(partial) {
    if (!active) return;
    const current = active;
    active = null;
    clearTimeout(current.timer);
    current.resolve(normalizeOutcome(partial));
  }

  function handleMessage(event) {
    const data = event.data || {};
    if (!active || data.requestId !== active.requestId) return;
    if (data.type === "grade-case-start") {
      clearTimeout(active.timer);
      active.timer = setTimeout(() => handleTimeout(data.index), active.caseTimeoutMs);
      if (typeof active.onProgress === "function") {
        try {
          active.onProgress(data.index, active.total);
        } catch (ignored) {
          // 忽略界面回调里的异常，避免影响评测
        }
      }
    } else if (data.type === "grade-case") {
      clearTimeout(active.timer);
      active.timer = 0;
      active.results[data.index] = data.result || null;
    } else if (data.type === "grade-done") {
      finish({
        results: active.results,
        loadError: data.loadError || null,
      });
    }
  }

  function handleWorkerError() {
    if (!active) {
      terminateWorker();
      return;
    }
    const results = active.results;
    terminateWorker();
    finish({ results, loadError: "Python 运行环境出现异常，请重试。" });
  }

  function handleTimeout(index) {
    if (!active) return;
    const results = active.results;
    terminateWorker();
    finish({ results, timedOut: true, timedOutIndex: index });
  }

  function doGrade({ code, cases, onProgress, caseTimeoutMs }) {
    return new Promise((resolve) => {
      const requestId = `quiz-grade-${++requestSeq}`;
      const list = (Array.isArray(cases) ? cases : []).map((item) => ({
        input: item && typeof item.input === "string" ? item.input : "",
      }));
      const numeric = Number(caseTimeoutMs);
      const timeout =
        Number.isFinite(numeric) && numeric > 0
          ? Math.min(Math.max(numeric, MIN_CASE_TIMEOUT), MAX_CASE_TIMEOUT)
          : DEFAULT_CASE_TIMEOUT;
      const instance = ensureWorker();
      active = {
        requestId,
        results: new Array(list.length).fill(null),
        total: list.length,
        caseTimeoutMs: timeout,
        onProgress,
        resolve,
        timer: 0,
      };
      active.timer = setTimeout(() => handleTimeout(0), LOAD_TIMEOUT);
      instance.postMessage({ type: "grade", requestId, code, cases: list });
    });
  }

  function grade(params) {
    const task = chain.then(() => doGrade(params || {}));
    chain = task.then(
      () => undefined,
      () => undefined,
    );
    return task;
  }

  function createEditor(container, options) {
    if (!window.PythonCodeEditor) return null;
    const opts = options || {};
    // 复用 python-runner.css 里的代码编辑器外观
    if (container && container.classList) container.classList.add("py-run__code-editor");
    return window.PythonCodeEditor.create({
      container,
      source: opts.value || "",
      editable: opts.editable || [],
      free: opts.free || [],
      ariaLabel: opts.ariaLabel || "Python 代码编辑器",
      onRun: opts.onRun,
      onChange: opts.onChange,
      onReject: opts.onReject,
    });
  }

  window.QuizAdapters = window.QuizAdapters || {};
  window.QuizAdapters.python = {
    label: "Python",
    hint: "使用 input() 读入、print() 输出。",
    createEditor,
    grade,
  };
})();
