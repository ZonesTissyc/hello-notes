# hello-notes · 生物信息学

hello-notes 的第一套教程，中文 Zensical 站点，包含第 0 章「绪论」、第 1 章「数据库」和第 2 章「双序列比对」。

## 预览

双击 `site/index.html` 可以阅读预构建的教程和运行交互实验。全文搜索需要通过本地 HTTP 服务打开。

安装 Python 后，在 `web/` 目录用 PowerShell 启动预览。首次运行会在本目录创建 `.venv/` 并安装依赖，后续直接复用该环境。

```powershell
.\preview.ps1
```

打开 `http://127.0.0.1:8000`。保存源码后，Zensical 会自动重新构建并刷新预览。按 `Ctrl+C` 停止。需要换端口时传入 `-Port`。

```powershell
.\preview.ps1 -Port 8080
```

## 编辑和构建

- `docs/*.md` 存放教程正文、查库练习、算法推导和实验页面。
- `docs/assets/alignment.js` 计算线性缺口模型下的动态规划矩阵和一条最优回溯路径。算法页和实验页共用填表动画。实验可输入两条最多 20 个碱基的 DNA 序列，计算在浏览器中完成。
- `zensical.toml` 管理导航、主题和静态资源。

只构建 `site/` 时，在 `web/` 运行以下命令。

```powershell
.\preview.ps1 -BuildOnly
```
