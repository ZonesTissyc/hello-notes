# hello-notes · 多学科教程

hello-notes 是一个中文 Zensical 教程站点，目前包含**生物信息学**和 **Python 语言编程**两门课程。

## 预览

双击 `site/index.html` 可以阅读预构建的页面并运行交互实验和 Python 示例，但「Python 在线运行」使用 Worker，需要经下面的 HTTP 预览打开；全文搜索也需要 HTTP 服务。

安装 Python 后，在 `web/` 目录用 PowerShell 启动预览。首次运行会在本目录创建 `.venv/` 并安装依赖，后续直接复用该环境。

```powershell
.\preview.ps1
```

打开 `http://127.0.0.1:8000`。保存源码后，Zensical 会自动重新构建并刷新预览。按 `Ctrl+C` 停止。需要换端口时传入 `-Port`，需要让同一局域网的设备访问时用 `-BindAddress` 指定本机网卡地址（默认只监听 `127.0.0.1`）。

```powershell
.\preview.ps1 -Port 8080
.\preview.ps1 -BindAddress 192.168.31.20
```

## 编辑和构建

- `docs/bioinformatics/ch0-introduction/`、`ch1-databases/`、`ch2-alignment/` 按章存放生物信息学页面；章内每一篇文章占一个带序号前缀的文件夹（如 `ch0-introduction/01-bioinformatics-basics/index.md`），页面专用资源（图片等）与该页的 `index.md` 放在同一级目录。
- `docs/python/` 按单元存放 Python 语言编程页面：`ch0-preface/01-python-introduction/index.md` 是课程大纲页，归入「前言」章节；`ch1-language-basics/` 是第1单元 语言基础（01–08），`ch2-oop-modules/` 是第2单元 面向对象与模块（01–06），`ch3-advanced-features/` 是第3单元 高级语法特性（01–08），`ch4-advanced-applications/` 是第4单元 高级应用（01–07）。每单元、每篇文章各建一个带序号前缀的文件夹，页面专用资源与该页 `index.md` 同级存放。
- `docs/assets/` 存放多页共用的公共资源（样式、交互脚本、比对动画脚本、评论与表情、Python 在线运行器等）；页面私有资源不要放这里。`docs/assets/alignment.css` 同时定义侧栏顶层学科图标（生物信息学用 DNA 图标，Python 用品牌标志），新增学科时在这里补充对应规则。
- `docs/index.md` 是站点入口页，访问根路径时目前自动跳转到生物信息学首篇文章 `bioinformatics/ch0-introduction/01-bioinformatics-basics/index.html`。
- `docs/assets/alignment.js` 计算线性缺口模型下的动态规划矩阵和一条最优回溯路径。算法页和实验页共用填表动画。实验可输入两条最多 20 个碱基的 DNA 序列，计算在浏览器中完成。
- `zensical.toml` 管理导航、主题和静态资源。

只构建 `site/` 时，在 `web/` 运行以下命令。

```powershell
.\preview.ps1 -BuildOnly
```

## Python 在线运行

课程页面可以嵌入可编辑、可运行的 Python 示例，由浏览器里的 Pyodide（CPython 的 WebAssembly 版本）执行，不需要服务端。

在 Markdown 里放入下面的 HTML 块即可，`<script type="text/x-python">` 内就是初始代码，不要写 `</script>`：

```html
<div class="py-run" data-py-run data-title="第一个程序">
<script type="text/x-python">
print("你好，Python")
</script>
</div>
```

脚本会把占位块替换成编辑器、运行/重置按钮、可选的示例输入按钮和输出区。`data-title` 是工具栏标题，可省略。每个示例有独立的命名空间，重复运行会保留变量，点「重置」恢复示例代码并清空该示例的变量。支持标准库和顶层 `await`；示例可用 `data-py-input="12,8;3,5;20,7"` 预设多组示例输入（组与组用分号分隔，组内多个值用逗号或换行分隔），页面会在代码下方为每组显示一个按钮「示例输入1」「示例输入2」……，点击后在下方展开输入框并填好该组的示例值（可修改；再次点击同一按钮收起，点击其他按钮切换成对应组的值）；输入框展开时点击「运行」会按行把其中内容依次作为每次 `input()` 的输入（输出中会回显输入内容）；输入框收起或未设置该属性时不显示输入框，由 worker 在运行到 `input()` 时通知页面弹出输入框（用户确认后把答案传回，worker 重放当前代码到下一个输入处，页面清掉上一次未完成的输出），输入框内容用完后同样继续弹窗，全部输入完成后输出完整结果；单次运行超过 15 秒会被中断并重启运行环境（等待输入时不计时）。

实现位于 `docs/assets/python-runner.js`（界面与交互）、`python-runner-worker.js`（模块 Worker 内加载 Pyodide 并执行）和 `python-runner.css`（样式）。Pyodide 版本固定在 worker 顶部的 `PYODIDE_VERSION`（当前 `314.0.8`），默认从 jsDelivr 加载，每次打开页面后的首次运行需要联网下载运行环境。若 CDN 访问不稳定，可将 `PYODIDE_BASE` 改为自托管目录或其它镜像；直接双击本地 HTML 文件（`file://`）时 Worker 无法启动，需用 `.\preview.ps1` 或其它 HTTP 服务访问。

### 限制编辑范围（代码填空）与参考答案

示例可以只开放部分代码可编辑，其余内容锁定。三种方式可以组合：

- **行内填空**：模板中写 `___`（连续 3 个及以上下划线，前后不接字母、数字、下划线）表示填空位，同一行可多个。编辑器显示灰色 `___` 占位，点击后直接输入；清空后恢复占位；运行前仍有空填空会提示补全。
- **固定行**：`data-py-editable="2,5-7"`（1 起始行号，逗号分隔，可写单行或区间）。这些行可改文字，但不能增删行，回车和多行粘贴会被拦掉。
- **自由行区**：`data-py-free="4-9"`。该区间内可任意增删行，适合 `import` 之后到 `if __name__ == "__main__":` 之前这类自由发挥区域；区间外的文字以及边界处的换行不能修改。
- **参考答案**：示例 `div` 上加 `data-py-answer`，并再放一段 `<script type="text/x-python" data-py-answer>` 写完整答案代码，工具栏会多出「参考答案」按钮，点击展开/收起只读答案；重置时一并收起。未配置则没有该按钮。

```html
<div class="py-run" data-py-run data-title="填空：平方和" data-py-answer>
<script type="text/x-python">
nums = [3, 4]
total = ___
print(total)
</script>
<script type="text/x-python" data-py-answer>
nums = [3, 4]
total = sum(n * n for n in nums)
print(total)
</script>
</div>
```

编辑器基于 CodeMirror 6，打包后的文件是 `docs/assets/python-code-editor.js`（全局暴露 `window.PythonCodeEditor`），源码与打包配置在 `web/editor/`；修改源码后在 `web/editor/` 里执行 `npm ci && npm run build` 重新生成。`python-runner.js` 通过 `window.PythonCodeEditor.create(...)` 创建编辑器，`data-py-editable` 中的行号按模板源码（去掉 `___` 前的原始模板）的 1 起始行号计算。

## 数学公式

课程页面支持 LaTeX 数学公式：行内写在 `$...$` 中，独立成行的公式写在 `$$...$$` 中，也可以直接写 `\(...\)`、`\[...\]`。构建时由 `pymdownx.arithmatex` 输出数学标记，页面加载后由 `docs/assets/math.js` 调用 KaTeX 渲染成 HTML，数学内容不需要联网。

KaTeX 的样式、脚本和字体放在 `docs/assets/katex/`（MIT 许可，来自 KaTeX 0.16.22 的 `dist/`，字体只保留 `.woff2`）。写作时注意：

- 公式里的 `$` 不要留多余空格，例如 `$3^2 + 6^2 + 9^2$` 能识别，`$ 3^2 $` 不会按公式处理；
- 正文里表示金额等字面美元符号时，写成 `\$` 或放在反引号内，避免被当成公式；
- 图片的 HTML 块（`figure.doc-figure`）中也可以写 `$...$` 公式。

## 课程测验（通用组件）

任何课程页面都可以嵌入自动判分的测验。在 Markdown 里放一个占位块，题库 JSON 与页面 `index.md` 放在同一目录：

```html
<div data-quiz data-course="python" data-src="./quiz.json"></div>
```

脚本与样式是 `docs/assets/quiz/quiz.js` 和 `docs/assets/quiz/quiz.css`，已全局引入，与学科、编程语言无关。`data-course` 与页面路径组成 localStorage 键（`hello-notes:quiz:<课程>:<路径>`）：作答内容（选项、填空、主观题文本与自评、代码）刷新后保留，判定结果和得分不保存，重新检查即可。同一页面可放多个 `[data-quiz]`，各自独立加载。

组件会自动生成答题卡：题号按钮按状态着色（未作答 / 已作答 / 正确 / 部分正确 / 错误），顶部显示已作答进度；点击题号可平滑滚动到对应题目并高亮；「一键交卷」会依次检查所有已作答题目，并在答题卡内汇总自动得分与未作答数量，修改作答后汇总自动收起。宽屏（≥ 60em）时答题卡吸附在正文右侧，占用主题右侧空白栏（原目录位置），窄屏时显示在正文顶部；因此测验页正文建议不要使用二、三级标题，以免与右侧目录冲突。

题库 JSON 结构为 `{ "questions": [...] }`。每题都有 `id`（题库内唯一）、`type`、`points`、`stem`；`stem`、`analysis`、`reference` 支持反引号行内代码、三反引号围栏代码块和换行。题型：

| type | 字段 | 判分 |
| --- | --- | --- |
| `single` | `options`、`answer`（正确选项下标，从 0 起） | 答对得满分 |
| `multiple` | `options`、`answer`（正确下标数组） | 全对得满分，漏选或错选不得分 |
| `blank` | `blanks: [{ "answers": ["可接受答案", ...], "ignoreCase": false, "trim": true }]`。题干中用 `{{1}}`、`{{2}}`……（从 1 起）把输入框嵌到指定位置（围栏代码块内也可以），没放占位符的空按顺序列在题干下方 | 按空平分，分值保留两位小数 |
| `short` | `reference`（参考答案） | 不计分；展开参考答案后三档自评（掌握了 / 部分掌握 / 还需练习） |
| `code` | `language`、`starter`（初始代码）、`answer`（可选，只读参考答案）、`hint`（可选提示）、`editable` / `free`（原样传给编辑器适配器）、`cases: [{ "input": "...", "output": "期望输出", "hidden": true }]`、`compare`、`caseTimeoutMs` | 按通过用例比例给分；测试用例列表只列公开样例，隐藏用例只在评测结果中显示是否通过 |

代码题的 `compare` 可写 `{ "trim": false, "ignoreCase": true, "tolerance": 0.001 }`：默认忽略每行行尾空白和首尾空行；`tolerance` 按空白分词后对数字做容差比较。`caseTimeoutMs` 默认 5000，单组超时会中断并重建执行环境，其余用例标记为「未运行」。`code` 题也可用 `hint` 覆盖代码区默认提示；修改作答或代码会清除该题旧的判定与得分，需要重新检查。

### 语言适配器

代码题的实际执行交给 `window.QuizAdapters[language]`，核心只负责输出比对、结果展示和计分。适配器对象：

- `label`：语言显示名，用于无障碍标签与提示。
- `hint`（可选）：代码区默认提示，例如「使用 input() 读入、print() 输出。」。
- `createEditor(container, options)`：创建编辑器。`options` 含 `value`、`editable`、`free`、`ariaLabel`、`onChange`、`onReject`、`onRun`（Ctrl + Enter）；返回带 `getValue()`、`focus()`、`destroy()` 的对象。返回 `null` 时核心回退到多行文本框。
- `grade({ code, cases, caseTimeoutMs, onProgress })`：按用例执行代码，返回 Promise，结果为 `{ results, loadError, timedOut, timedOutIndex }`。`results[i]` 为 `{ stdout, stderr, error, elapsedMs }`，`error` 非空表示该组运行出错；`onProgress(index, total)` 在每组开始时调用。

仓库内置 Python 适配器 `docs/assets/quiz/python-adapter.js`：编辑器与锁定范围复用 `PythonCodeEditor`，评测复用 `python-runner-worker.js` 的 `grade` 消息——每组用例在新建的命名空间里执行，`input()` 按该组输入逐行返回且不回显，stdout/stderr 记入结果；页面侧对每组单独计时，超时则终止 Worker 并按需重建。其他语言照上述接口写适配器，并在 `zensical.toml` 的 `extra_javascript` 中引入即可。

现有示例：`docs/python/ch0-preface/03-python-basics-quiz/quiz.json`（0.3 Python 基础自测，共 10 题）。

## 文章评论

文章默认显示评论区。新建文章时，在 Markdown 文件开头指定全站唯一的 `comment_id`，例如下面的写法。

```yaml
---
comment_id: bioinformatics-example
---
```

标题或文件名变更时请保留原标识。复制文章创建新页面时请换一个标识，以免两篇文章共用评论。没有标识的页面默认按网址区分。要关闭某页评论，在同一段元数据中加入 `comments: false`。

评论模板在 `overrides/partials/comments.html`，客户端在 `docs/assets/waline-3.16.3/`，来自 `@waline/client@3.16.3` 的发布包，附带原许可。评论区接近可视范围时才加载客户端。本地预览也连接线上评论服务，提交的内容会公开显示。

评论表情使用 `@waline/emojis@1.4.0` 中的 B 站小黄脸、B 站表情和贴吧表情。图片、清单与原始许可存放在 `docs/assets/waline-emojis-1.4.0/`。升级时请保留原有表情标识，确保旧评论中的表情仍能显示。
