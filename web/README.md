# hello-notes · 生物信息学

hello-notes 的第一套教程，中文 Zensical 站点，包含第 0 章「绪论」、第 1 章「数据库」和第 2 章「双序列比对」。

## 预览

双击 `site/index.html` 可以阅读预构建的教程和运行交互实验，但「Python 在线运行」使用 Worker，需要经下面的 HTTP 预览打开；全文搜索也需要 HTTP 服务。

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
- `docs/python/ch0-preface/01-python-introduction/index.md` 是 Python 语言编程当前的大纲页，归入「前言」章节（导航层级为 Python 语言编程 → 前言 → Python 语言编程）；后续按单元拆页时，同样每单元、每篇文章各建一个文件夹，页面资源与该页 `index.md` 同级存放。
- `docs/assets/` 存放多页共用的公共资源（样式、交互脚本、比对动画脚本、评论与表情、Python 在线运行器等）；页面私有资源不要放这里。`docs/assets/alignment.css` 同时定义侧栏顶层学科图标（生物信息学用 DNA 图标，Python 用品牌标志），新增学科时在这里补充对应规则。
- `docs/index.md` 是站点入口页，访问根路径时自动跳转到 `bioinformatics/ch0-introduction/01-bioinformatics-basics/index.html`。
- `docs/assets/alignment.js` 计算线性缺口模型下的动态规划矩阵和一条最优回溯路径。算法页和实验页共用填表动画。实验可输入两条最多 20 个碱基的 DNA 序列，计算在浏览器中完成。
- `zensical.toml` 管理导航、主题和静态资源。

只构建 `site/` 时，在 `web/` 运行以下命令。

```powershell
.\preview.ps1 -BuildOnly
```

## Python 在线运行

教程页可以嵌入可编辑、可运行的 Python 示例，由浏览器里的 Pyodide（CPython 的 WebAssembly 版本）执行，不需要服务端。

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
