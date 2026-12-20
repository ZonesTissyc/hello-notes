# hello-notes

一个分享各学科学习教程与笔记的站点。内容以 Markdown 撰写，由 [Zensical](https://zensical.org/) 生成静态站点。

命名沿用对标项目 hello-algo 的「hello + 领域」写法，一眼能看出是同一类开源教程站。

目前上线了**生物信息学**和 **Python 语言编程**两门课程，后续按学科继续扩充。

## 参考与对标

对标项目：[hello-algo](https://github.com/krahets/hello-algo)，一个开源的算法学习网站。

我们复用它的站点结构、排版与行文风格，在此基础上搭建自己的教程站点——`web/` 是本仓库的正式工程，`hello-algo/` 只是本地对标样例，不纳入版本控制。

## 目录结构

```
.
├── web/                  站点源码
│   ├── docs/             教程正文，按学科、章、页面逐级分目录
│   │   ├── bioinformatics/  生物信息学
│   │   │   ├── ch0-introduction/      第0章 绪论
│   │   │   │   ├── 01-bioinformatics-basics/  0.1 生物信息学基础（index.md 与本页资源同级）
│   │   │   │   └── …                   每篇文章各占一个带序号前缀的文件夹
│   │   │   ├── ch1-databases/         第1章 数据库
│   │   │   └── ch2-alignment/         第2章 双序列比对
│   │   ├── python/         Python 语言编程
│   │   │   ├── ch0-preface/            前言（01-python-introduction / 02-online-python-runner / 03-python-basics-quiz）
│   │   │   ├── ch1-language-basics/    第1单元 语言基础（01-python-overview … 08-unit-test）
│   │   │   ├── ch2-oop-modules/        第2单元 面向对象与模块（01-oop-basics … 06-unit-test）
│   │   │   ├── ch3-advanced-features/  第3单元 高级语法特性（01-iterators … 08-unit-test）
│   │   │   └── ch4-advanced-applications/  第4单元 高级应用（01-common-modules … 07-multidomain-applications）
│   │   └── assets/        公共资源：样式、交互脚本与共用图片
│   ├── zensical.toml     导航、主题、静态资源配置
│   ├── preview.ps1       一键建虚拟环境、装依赖、本地预览/构建
│   ├── requirements.txt  zensical==0.1.0
│   └── site/             构建产物（不追踪）
├── hello-algo/           对标项目浅克隆（不追踪）
├── reference/            各科目参考教材（只追踪 md 说明）
│   └── <科目>/           ppt、教材原文等大文件不进仓库
├── temp/                 agent 临时工作区（完全忽略）
└── README.md
```

## 获取与搭建

克隆本仓库：

```bash
git clone <本仓库地址> 笔记教程网站
```

`hello-algo/` 用浅克隆取一份参考代码，并**删掉它自带的 `.git`**，避免嵌套仓库干扰：

```bash
git clone --depth 1 https://github.com/krahets/hello-algo.git hello-algo
rm -rf hello-algo/.git
```

Windows PowerShell 下删除目录：

```powershell
Remove-Item -Recurse -Force hello-algo/.git
```

## 本地预览

需要先安装 Python（3.9+），然后在 `web/` 目录执行：

```powershell
.\preview.ps1
```

首次运行会在 `web/` 下创建 `.venv/` 并安装依赖，之后直接复用。打开 <http://127.0.0.1:8000>，保存源码后自动重建并刷新，`Ctrl+C` 停止。

```powershell
.\preview.ps1 -Port 8080    # 换端口
.\preview.ps1 -BindAddress 192.168.31.20    # 监听指定网卡地址，局域网可访问
.\preview.ps1 -BuildOnly    # 只构建 web/site/，不启服务
```

也可以直接双击 `web/site/index.html` 阅读已构建的页面并运行交互实验和 Python 示例，只是**全文搜索和 Python 在线运行需要经 HTTP 服务打开**才能用（Python 组件使用 Worker，`file://` 下无法启动）。

## 编写约定

- 正文按「学科 → 单元/章 → 页面」逐级分目录存放在 `web/docs/<学科>/<章>/<页面>/*.md`：每一单元或章节都要有专门的文件夹，章内每一篇文章也各自占一个带序号前缀的文件夹，如 `web/docs/bioinformatics/ch0-introduction/01-bioinformatics-basics/index.md`、`ch1-databases/01-databases/index.md`。页面正文统一命名为 `index.md`。
- 页面专用的资源（图片、该页独用的脚本或数据等）与该页的 `index.md` 放在同一级目录，随该页面文件夹一起管理；多页共用的样式、脚本、图片才放 `web/docs/assets/`。`web/docs/index.md` 是站点入口页，目前自动跳转到生物信息学首篇文章；Python 的大纲页已归入 `web/docs/python/ch0-preface/01-python-introduction/index.md`（前言章节），后续按单元拆页时同样逐级建文件夹。新增页面要在 `web/zensical.toml` 的 `nav` 里登记，否则不会出现在导航中。
- 交互脚本与样式放在 `web/docs/assets/`，通过 `extra_css` / `extra_javascript` 引入。`alignment.js` 计算线性缺口模型下的动态规划矩阵和一条最优回溯路径，算法页与实验页共用填表动画，实验可输入两条不超过 20 个碱基的 DNA 序列并在浏览器中完成计算；`python-runner.js` 在浏览器里用 Pyodide 运行教程中的 Python 示例；`quiz/` 是与学科、语言无关的通用测验组件（单选、多选、填空、主观题、代码题），任何课程页面都可用页面同目录的题库 JSON 接入。用法见 `web/README.md`。
- `reference/<科目>/` 按科目建子目录。ppt、pdf、教材原文等大文件**不要提交**，改用同名 md 记录书名、版本、来源链接与获取方式，方便换机器时重新拿到。
- `temp/` 供 agent 存放临时文件，完全忽略，也不要在里面留需要长期保留的东西。
- 搭建过程中需要写的缓存工具、一次性测试脚本，直接放在本文件夹下（或对应子目录），不要塞进 agent 工具自身的 work 目录。

## 贡献与提交规范

改动**不允许直接提交到 `main`**：先建分支（`<type>/<说明>`），在分支上提交，构建通过后再合并。

提交信息采用 `<type>(<scope>): <subject>`，type 取值 `content` `site` `feat` `fix` `docs` `style` `refactor` `build` `ci` `chore` `revert`。完整规则、示例与钩子说明见 [CONTRIBUTING.md](CONTRIBUTING.md)。

克隆后启用仓库自带的钩子（会拦住 main 上的直接提交与不合规的提交信息）：

```bash
git config core.hooksPath .githooks
```

## 致谢

站点结构、交互与行文风格参考 [hello-algo](https://github.com/krahets/hello-algo)（MIT License）。
