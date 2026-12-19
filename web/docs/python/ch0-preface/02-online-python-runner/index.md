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
- **锁定与填空**：部分示例只开放高亮区域（行内 `___` 填空、指定行或可增删行的区域），其余代码已锁定、不能修改；带「参考答案」按钮的示例可点开查看
- **保留变量**：同一个示例多次「运行」时会保留之前定义的变量，方便接着上一段继续写；点「重置」会恢复成示例代码并清空变量
- **支持完整语法**：`__name__ == "__main__"` 正常工作，也可以在顶层直接使用 `await`
- **超时保护**：单次运行超过 15 秒（例如写出死循环）会自动中断并提示，环境随后自动重启
- **输入 `input()`**：代码下方会显示「示例输入1」「示例输入2」……按钮，点按钮展开输入框并填好这组的值，可直接运行或修改后运行；不展开直接运行，则运行到 `input()` 时弹窗询问。点「取消运行」或按 Esc 可中止
- **文件读写**：可以正常用 `open()` 读写示例文件，但文件只存在于浏览器的内存文件系统中，不会影响你电脑上的文件

## 读取输入

用到 `input()` 的示例会在代码下方显示几个按钮：「示例输入1」「示例输入2」……，每个按钮是一组现成的输入。

- 点一个按钮，会在下方展开输入框并填好这组的值（每行对应一次 `input()`）；可以直接修改，再点框旁的「运行」。
- 再点同一个按钮会收起输入框；点其他按钮会换成那组的值。
- 不展开输入框直接点「运行」，程序运行到 `input()` 时会弹出输入框询问。

下面这个示例读两个数相加，预设了 4 组示例输入：`12,8`、`3,5`、`20,7`、`100,1`。点「示例输入1」再运行，得到 `12 + 8 = 20`；点「示例输入2」再运行，得到 `3 + 5 = 8`：

<div class="py-run" data-py-run data-title="读取两次输入" data-py-input="12,8;3,5;20,7;100,1">
<script type="text/x-python">
a = int(input("第一个数："))
b = int(input("第二个数："))
print(f"{a} + {b} = {a + b}")
</script>
</div>

输出区会显示：`第一个数：12`、`第二个数：8`、`12 + 8 = 20`。

提示：`input()` 读到的是字符串，相加前要用 `int()` 转成整数，否则 `"12"` 和 `"8"` 会拼成 `128`。

`input()` 也能读文字。点「示例输入1」展开输入框后运行：

<div class="py-run" data-py-run data-title="输入名字" data-py-input="小满">
<script type="text/x-python">
name = input("你的名字：")
print(f"你好，{name}！欢迎学习 Python。")
</script>
</div>

运行后会看到 `你的名字：小满` 和 `你好，小满！欢迎学习 Python。`。

## 填空练习

下面的示例锁定了大部分代码，只能修改第 1 行的数字列表，以及第 4、5 行的 `___` 填空。先自己补全再运行，想不出来可以点「参考答案」核对。

<div class="py-run" data-py-run data-title="填空：挑出偶数" data-py-editable="1" data-py-answer>
<script type="text/x-python">
numbers = [3, 8, 5, 12, 7]
evens = []
for n in numbers:
    if ___:
        evens.append(___)
print(evens)
</script>
<script type="text/x-python" data-py-answer>
numbers = [3, 8, 5, 12, 7]
evens = []
for n in numbers:
    if n % 2 == 0:
        evens.append(n)
print(evens)
</script>
</div>

`n % 2 == 0` 表示 `n` 除以 2 余数为 0，也就是偶数；补全后运行会输出 `[8, 12]`。点「重置」会恢复成空白填空，并收起参考答案。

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

学到这里，可以去做一做 [0.3　Python 基础自测](../03-python-basics-quiz/index.md)，检验一下自己掌握了多少。
