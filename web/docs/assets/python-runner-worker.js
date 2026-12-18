const PYODIDE_VERSION = "314.0.8";
const PYODIDE_BASE = `https://cdn.jsdelivr.net/pyodide/v${PYODIDE_VERSION}/full/`;

let runtimePromise = null;
let activeTask = null;
const namespaces = new Map();
let queue = Promise.resolve();

function post(message) {
  self.postMessage(message);
}

self.addEventListener("message", (event) => {
  const message = event.data || {};
  if (message.type === "reset" && typeof message.runnerId === "string") {
    const namespace = namespaces.get(message.runnerId);
    if (namespace) {
      namespaces.delete(message.runnerId);
      if (typeof namespace.destroy === "function") namespace.destroy();
    }
    return;
  }
  if (message.type !== "run" || typeof message.code !== "string") return;
  queue = queue.then(() => execute(message));
});

async function loadRuntime() {
  if (!runtimePromise) {
    runtimePromise = (async () => {
      const { loadPyodide } = await import(`${PYODIDE_BASE}pyodide.mjs`);
      const pyodide = await loadPyodide({ indexURL: PYODIDE_BASE });
      pyodide.setStdout({
        batched: (line) => {
          if (activeTask) post({ type: "stream", ...activeTask, stream: "stdout", text: `${line}\n` });
        },
      });
      pyodide.setStderr({
        batched: (line) => {
          if (activeTask) post({ type: "stream", ...activeTask, stream: "stderr", text: `${line}\n` });
        },
      });
      pyodide.runPython(`
import builtins

def _web_input(*args, **kwargs):
    raise RuntimeError("网页示例暂不支持 input()，请把输入直接写进代码。")

builtins.input = _web_input
`);
      return pyodide;
    })().catch((error) => {
      runtimePromise = null;
      throw error;
    });
  }
  return runtimePromise;
}

async function execute({ runnerId, runId, code }) {
  activeTask = { runnerId, runId };
  let pyodide;
  try {
    pyodide = await loadRuntime();
  } catch (error) {
    post({ type: "load-error", runnerId, runId, message: describe(error) });
    activeTask = null;
    return;
  }

  post({ type: "phase", runnerId, runId, phase: "running" });
  try {
    let namespace = namespaces.get(runnerId);
    if (!namespace) {
      namespace = pyodide.globals.get("dict")();
      namespace.set("__name__", "__main__");
      namespaces.set(runnerId, namespace);
    }
    await pyodide.runPythonAsync(code, { globals: namespace });
    post({ type: "done", runnerId, runId });
  } catch (error) {
    post({ type: "error", runnerId, runId, message: describe(error) });
  } finally {
    activeTask = null;
  }
}

function describe(error) {
  const message = error && typeof error.message === "string" ? error.message : String(error);
  return cleanTraceback(message);
}

function cleanTraceback(message) {
  if (!message.startsWith("Traceback (most recent call last):")) return message;
  const lines = message.split("\n");
  const kept = [lines[0]];
  let keepFrame = true;
  for (const line of lines.slice(1)) {
    if (/^\s*File "/.test(line)) {
      keepFrame = !/["'][^"']*\/_pyodide\//.test(line);
      if (keepFrame) kept.push(line);
    } else if (!/^\s/.test(line)) {
      kept.push(line);
      keepFrame = false;
    } else if (keepFrame) {
      kept.push(line);
    }
  }
  return kept.join("\n");
}
