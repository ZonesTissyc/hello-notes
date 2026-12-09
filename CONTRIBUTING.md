# 贡献与提交规范

本仓库用 Git 记录教程的每一次改动。为了让历史可读、可回溯、可 `git log --grep` 检索，所有提交都必须遵守下面的格式。

**`main` 分支受保护：不允许直接提交。** 任何改动都要新建分支、提交、再合并回来。

## 一、分支

`main` 始终是可构建、可发布的状态。日常改动在临时分支上进行，命名格式：

```
<type>/<简短说明>
```

| 分支示例 | 用途 |
|---|---|
| `content/ch2-scoring` | 写/改某章正文 |
| `fix/align-empty-seq` | 修一个具体问题 |
| `site/nav-ch3` | 调整导航、主题、构建脚本 |
| `docs/repo-readme` | 改仓库文档、参考书目说明 |
| `chore/hooks` | 工具、依赖、配置类杂项 |

- 一个分支只做一件事，合并后删除。
- `type` 用下表第一列的取值，与提交类型保持一致。
- 分支说明用小写英文与连字符，不用中文、不用空格。

### 为什么禁止直接提交 main

- 教程正文改动频繁，混在一条线上无法回退单篇内容；
- 一次误提交（比如带进 `reference/` 的教材 PDF 或 `temp/` 的临时文件）会永久留在历史里，清理成本高；
- 分支上可以先跑 `.\preview.ps1 -BuildOnly` 验证构建，再合并。

仓库已通过 Git 钩子强制这条规则，见文末「钩子」。

## 二、提交信息格式

```
<type>(<scope>): <subject>

<body>

<footer>
```

只有第一行（`subject`）是必需的，`scope`、`body`、`footer` 按需添加。

### 语言：一律中文

提交信息用中文写，标题和正文都是。`type` 与 `scope` 是给机器检索的标识符，保留英文小写；除此之外不写英文句子，也不写中英混排的半截话。

```
content(ch2): 补充 NW 回溯路径的手算示例          ✓
content(ch2): add NW traceback example            ✗ 全英文
content(ch2): 添加 NW traceback 的手算示例         ✗ 关键字以外的英文
```

代码标识符、文件名、命令、链接可以原样写，例如 `fix(align): dp 数组越界时回退到 0`、`docs(repo): 补 preview.ps1 的 -Port 用法`。

同理，合并提交也用中文，不用 Git 默认的 `Merge branch 'xxx'`：

```bash
git merge --no-ff -m "合并分支 content/ch2-scoring" content/ch2-scoring
```

在 GitHub 上点 *Merge pull request* 时，把默认的英文标题改成中文说明。

### type

| type | 含义 | 典型内容 |
|---|---|---|
| `content` | 教程正文 | 新增章节、改写段落、补例子、修正文错别字 |
| `site` | 站点结构与配置 | `zensical.toml` 导航、主题、样式、构建脚本 |
| `feat` | 新功能 | 新的交互实验、图表演示、工具脚本 |
| `fix` | 修复缺陷 | 链接失效、公式渲染错误、JS 报错、构建失败 |
| `docs` | 仓库文档 | `README`、本文件、`reference/<科目>/*.md` 书目说明 |
| `style` | 只改形式 | 缩进、空行、Markdown 排版、CSS 格式，不改变渲染或行为 |
| `refactor` | 重构 | 拆分 `alignment.js`、重排文档结构，行为不变 |
| `build` | 依赖与构建 | 升降 `zensical` 版本、改 `preview.ps1` 流程 |
| `ci` | 自动化 | GitHub Actions、Pages 部署 |
| `chore` | 杂项 | `.gitignore`、钩子、仓库设置 |
| `revert` | 回滚 | 撤销此前的某次提交，正文写明被撤销的哈希 |

`content` 和 `site` 是本仓库的特有类型，用来把「写内容」和「改站点」分开——这两类改动节奏完全不同。

### scope

可省略。需要时用模块名，不用文件路径：

| scope | 对应 |
|---|---|
| `ch0` `ch1` `ch2` … | 第 N 章正文 |
| `db` | 数据库相关章节 |
| `align` | 双序列比对（正文、算法、实验） |
| `assets` | `web/docs/assets/` 下的 CSS/JS |
| `nav` | `zensical.toml` 的导航与主题 |
| `ref` | `reference/` 下的科目资料与书目 |
| `repo` | 仓库级文件（README、.gitignore、钩子） |
| `deps` | `requirements.txt` |

### subject

- 中文，说清「做了什么」，动宾结构；
- 不超过 50 字（钩子超过 72 字会警告）；
- **不加句号**，中英文句号都不加；
- 不以 `update`、`修改`、`fix` 之类的空词充当整句。

### body

需要解释时再写，同样用中文，回答三件事：为什么改、怎么改、影响哪些页面。每行 72 字符内换行。正文可以用全角标点。

### footer

- 关联议题：`Closes #12`
- 破坏性改动：`BREAKING CHANGE: 站点从 MkDocs 迁到 Zensical，构建命令改为 .\preview.ps1`

## 三、示例

```
content(ch2): 补充 NW 回溯路径的手算示例

读者在 2.3 节看完填表后，常不清楚回溯从哪一格开始。
用两条 8bp 序列走一遍，标出每步选择的方向与依据。

Closes #7
```

```
fix(align): 修正空序列输入导致的矩阵越界

实验页允许留空输入框，此时 dp 数组长度为 0，回溯直接访问 [-1] 报错。
改为输入不合法时只提示、不计算。
```

```
docs(repo): 补充 hello-algo 浅克隆与删除 .git 的步骤
```

```
build(deps): 升级 zensical 到 0.2.0

本地 .venv 已重建，site/ 产物无差异。
```

反例，钩子会挡或评审会打回：

```
update                       # 没有 type，也没说改了什么
修改了一些东西                # 同上
fix bug                      # 没有 scope，没说现象
feat: 加了新章节并重构导航     # 两件事混在一个提交
content(ch2): 改好了。        # 结尾句号，且没有信息量
```

## 四、提交粒度

- **一个提交只做一件事。** 写正文时顺手改的导航、格式化，拆成另一个 `site` 或 `style` 提交。
- 不要把「格式化全仓库」和「修改内容」放在同一提交，否则 diff 无法审阅。
- 提交前 `git status` 过一遍，确认没有 `temp/`、`site/`、`.venv/`、教材 PDF 被加入。这些已在 `.gitignore` 中忽略，若出现在暂存区说明用了 `-f`，请撤销。
- 提交前跑一次构建：

```powershell
cd web
.\preview.ps1 -BuildOnly
```

`--strict` 模式下链接、导航、资源错误都会报错，构建通过再提交。

## 五、钩子

仓库内自带两个钩子（`.githooks/`）：

| 钩子 | 作用 |
|---|---|
| `pre-commit` | 在 `main`/`master` 上拒绝提交；合并提交（存在 `MERGE_HEAD`）放行 |
| `commit-msg` | 校验 `<type>(<scope>): <subject>` 格式、是否为中文、结尾句号、标题长度 |

克隆后执行一次启用（仅当前仓库有效）：

```bash
git config core.hooksPath .githooks
```

Windows 下若提示权限问题，改用 PowerShell：

```powershell
git config core.hooksPath .githooks
```

需要临时绕过（例如仓库初始化、紧急修复）：

```bash
ALLOW_MAIN_COMMIT=1 git commit -m "chore: ..."
git commit --no-verify  # 会同时跳过 commit-msg 校验，少用
```

钩子只能在本地拦人，真正的保护还要在 GitHub 上开启：`Settings → Branches → Add branch protection rule`，对 `main` 勾选 *Require a pull request before merging*。

## 六、合并

```bash
git switch -c content/ch2-scoring
# 编辑、构建、提交
git push -u origin content/ch2-scoring
# 在 GitHub 开 PR，或本地合并
git switch main && git merge --no-ff content/ch2-scoring
```

用 `--no-ff` 保留分支形状，能看出「这一组提交属于同一件事」。压成单个 squash 提交会丢掉章内逐步写作的过程，不建议。
