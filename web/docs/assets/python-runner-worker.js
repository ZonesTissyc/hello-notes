const PYODIDE_VERSION = "314.0.8";
const PYODIDE_BASE = `https://cdn.jsdelivr.net/pyodide/v${PYODIDE_VERSION}/full/`;

let runtimePromise = null;
let activeTask = null;
let pendingInput = null;
const namespaces = new Map();
let queue = Promise.resolve();

function post(message) {
  self.postMessage(message);
}

self.addEventListener("message", (event) => {
  const message = event.data || {};
  if (message.type === "reset" && typeof message.runnerId === "string") {
    if (pendingInput && pendingInput.runnerId === message.runnerId) return;
    const namespace = namespaces.get(message.runnerId);
    if (namespace) {
      namespaces.delete(message.runnerId);
      if (typeof namespace.destroy === "function") namespace.destroy();
    }
    return;
  }
  if (message.type === "input-response") {
    if (pendingInput && pendingInput.runnerId === message.runnerId && pendingInput.runId === message.runId) {
      const pending = pendingInput;
      pendingInput = null;
      pending.resolve(
        message.action === "abort"
          ? { aborted: true }
          : { value: typeof message.value === "string" ? message.value : "" },
      );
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

class _WebInputPending(BaseException):
    pass

def _web_input(*args):
    if len(args) > 1:
        raise TypeError(f"input expected at most 1 argument, got {len(args)}")
    prompt = str(args[0]) if args else ""
    index = getattr(builtins, "_web_input_index", 0)
    builtins._web_input_index = index + 1
    answers = getattr(builtins, "_web_answers", [])
    if index < len(answers):
        value = answers[index]
        print(f"{prompt}{value}")
        return value
    builtins._web_pending_prompt = prompt
    builtins._web_input_pending = True
    raise _WebInputPending()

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

function prepareAttempt(pyodide, answers) {
  pyodide.globals.set("__web_answers", answers);
  pyodide.runPython(`import builtins
builtins._web_answers = list(__web_answers)
builtins._web_input_index = 0
builtins._web_pending_prompt = ""
builtins._web_input_pending = False`);
  pyodide.runPython("del __web_answers");
}

function cloneNamespace(pyodide, namespace) {
  pyodide.globals.set("__web_ns", namespace);
  const snapshot = pyodide.runPython("dict(__web_ns)");
  pyodide.runPython("del __web_ns");
  return snapshot;
}

function restoreNamespace(pyodide, namespace, snapshot) {
  pyodide.globals.set("__web_ns", namespace);
  pyodide.globals.set("__web_snap", snapshot);
  pyodide.runPython("__web_ns.clear()\n__web_ns.update(__web_snap)");
  pyodide.runPython("del __web_ns, __web_snap");
}

function takePendingPrompt(pyodide) {
  const pending = pyodide.runPython("bool(__import__('builtins')._web_input_pending)");
  if (!pending) return null;
  const prompt = pyodide.runPython("str(__import__('builtins')._web_pending_prompt)");
  pyodide.runPython("__import__('builtins')._web_input_pending = False");
  return String(prompt);
}

function requestInput(runnerId, runId, prompt) {
  return new Promise((resolve) => {
    pendingInput = { runnerId, runId, resolve };
    post({ type: "input-request", runnerId, runId, prompt });
  });
}

function splitInputLines(text) {
  const lines = String(text || "").replace(/\r\n?/g, "\n").split("\n");
  if (lines.length && lines[lines.length - 1] === "") lines.pop();
  return lines;
}

async function execute({ runnerId, runId, code, stdin }) {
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
    const snapshot = cloneNamespace(pyodide, namespace);
    // 「示例输入」按钮带入的值按行作为前几次 input() 的返回值；用完后继续弹窗询问。
    const answers = splitInputLines(stdin);
    while (true) {
      prepareAttempt(pyodide, answers);
      try {
        await pyodide.runPythonAsync(code, { globals: namespace });
        post({ type: "done", runnerId, runId });
        return;
      } catch (error) {
        const prompt = takePendingPrompt(pyodide);
        if (prompt === null) {
          post({ type: "error", runnerId, runId, message: describe(error) });
          return;
        }
        restoreNamespace(pyodide, namespace, snapshot);
        const response = await requestInput(runnerId, runId, prompt);
        if (response.aborted) {
          post({ type: "cancelled", runnerId, runId });
          return;
        }
        answers.push(response.value);
      }
    }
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
    if (/^\s*File ".*", line \d+, in _web_input$/.test(line)) continue;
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
