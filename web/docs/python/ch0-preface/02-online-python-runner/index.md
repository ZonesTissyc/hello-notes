---
comment_id: python-online-runner
---

# 0.2　在线运行 Python

本站的 Python 教程支持**在浏览器里直接运行代码**，不需要安装 Python，也不需要服务器。每一段示例代码都可以修改：点击「运行」或按 `Ctrl + Enter` 执行，结果和报错会显示在代码下方。

运行环境是编译为 WebAssembly 的 CPython（Pyodide），在当前页面中执行，**Python 版本为 3.14.2**（对应 Pyodide `314.0.8`）。首次运行需要联网下载几 MB 的运行环境，可能需要等几秒钟；之后浏览器会缓存，再次打开就会快很多。这里在线运行的版本与你自己电脑上 `python` 命令的版本可能不同。

## 试一试

下面这段代码可以直接修改并运行。点击「运行」或按 `Ctrl + Enter`，输出会显示在代码下方；首次运行需要联网加载 Python 运行环境，需要多等几秒。

<div class="py-run" data-py-run data-title="第一个 Python 程序">
<script type="text/x-python">
names = ["小满", "阿禾"]
for name in names:
    print(f"你好，{name}！")

scores = [3, 8, 5]
print("总和：", sum(scores))
print("平均值：", sum(scores) / len(scores))
</script>
</div>

改一改 `names` 和 `scores` 里的内容，再点一次「运行」，就能看到新的输出。

## 运行规则

- **编辑与快捷键**：可以直接在代码框中修改；`Tab` 增加缩进、`Shift+Tab` 减少缩进；`Ctrl + Enter` 运行
- **保留变量**：同一个示例多次「运行」时会保留之前定义的变量，方便接着上一段继续写；点「重置」会恢复成示例代码并清空变量
- **支持完整语法**：`__name__ == "__main__"` 正常工作，也可以在顶层直接使用 `await`
- **超时保护**：单次运行超过 15 秒（例如写出死循环）会自动中断并提示，环境随后自动重启
- **输入 `input()`**：代码里用到 `input()` 时会显示「输入」框，每行填写一次 `input()` 的返回值（按调用顺序读取）；如果填写的行数不够，运行时会提示没有更多输入
- **文件读写**：可以正常用 `open()` 读写示例文件，但文件只存在于浏览器的内存文件系统中，不会影响你电脑上的文件

## 读取输入

用到 `input()` 的代码，运行时会多出一个「输入」框。每行填写一次 `input()` 的返回值，程序会按调用顺序依次读取；也可以把光标放进输入框后按 `Ctrl + Enter` 运行。

下面这段代码会读两行，分别作为两个整数求和。先在输入框里填两行数字（例如第一行 `12`、第二行 `8`），再点击「运行」：

<div class="py-run" data-py-run data-title="读取两次输入">
<script type="text/x-python">
a = int(input("第一个数："))
b = int(input("第二个数："))
print(f"{a} + {b} = {a + b}")
</script>
</div>

提示：`input()` 读到的始终是字符串，所以相加前要用 `int()` 转成整数；否则 `"12"` 和 `"8"` 会被拼接成 `128`。

## 报错怎么看

代码写错时，运行结果会显示错误类型和说明，例如除以零会提示 `ZeroDivisionError: division by zero`，下标越界会提示 `IndexError`。先看最后一行的错误类型，再对照报错里指出的行号回到代码中检查。

<div class="py-run" data-py-run data-title="看看报错信息">
<script type="text/x-python">
values = [3, 1, 2]
print("检查前面三个元素：", values[0], values[1], values[2])
print(values[5])
</script>
</div>

把 `values[5]` 改成 `values[1]` 再运行一次，报错就会消失。
