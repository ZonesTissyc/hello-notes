---
comment_id: python-file-io
---

# 3.5　文件读写与系统 IO

前面写的程序，数据几乎都存在变量、列表和字典里。程序一结束，这些内存里的结果就跟着消失；程序也没法知道用户在命令行里传了什么参数、当前目录有哪些文件、系统配置了哪些环境变量。

真实脚本通常要和**文件**及**操作系统**打交道：把背单词记录保存到文件、处理实验导出的 CSV、批量重命名日志、在命令行接收参数。这一节整理 Python 最基础的系统输入输出：

- 用 `open()` 打开文件，用 `read()`、`write()` 等方法读写；
- 用 `with` 上下文管理器保证文件正确关闭；
- 用 `os` 模块查看路径、目录和环境变量；
- 用 `sys` 模块读取命令行参数、操作标准输入输出流。

> 本页的在线示例运行在浏览器的内存文件系统中，创建的文件不会写到你的电脑上，刷新后也会消失；把代码复制到本机运行时，相对路径的文件会创建在当前工作目录里。

## 文件读写（⭐重点）

文件处理的基本流程是“按正确的模式打开 → 读取或写入 → 关闭”。下面三小节分别看这三步；关闭与异常安全由再下一节的 `with` 统一保证。

### open() 与文件模式

内建函数 `open()` 根据路径和模式返回一个**文件对象**（file object），之后所有读写都通过这个对象完成：

```python
f = open("greeting.txt", "w", encoding="utf-8")
```

- 第一个参数是**文件路径**。只写 `"greeting.txt"` 是相对路径，相对于**当前工作目录**；`"data/score.txt"` 进入子目录；`"C:/work/score.txt"` 这样的完整路径是绝对路径。路径中的目录必须已经存在，`open()` 不会替你创建目录。
- 第二个参数 `mode` 决定“打开来做什么”，默认是 `"r"`（只读文本）。打开前要先想清楚：是要读、覆盖写、追加，还是要求文件必须不存在？
- 文本模式要指定 `encoding`，最常用的是 `"utf-8"`，避免中文在 Windows 默认 GBK 与其他系统 UTF-8 之间产生乱码。二进制模式不能传 `encoding`。

常用的文件模式如下：

| 模式 | 含义 | 文件不存在时 | 文件已存在时 | 读写位置 |
| --- | --- | --- | --- | --- |
| `"r"` | 只读（默认） | 抛 `FileNotFoundError` | 从开头读取 | 开头 |
| `"w"` | 只写 | 创建新文件 | **清空内容**后再写 | 开头 |
| `"a"` | 追加写 | 创建新文件 | 保留原内容，在末尾继续写 | 末尾 |
| `"x"` | 独占创建写 | 创建新文件 | 抛 `FileExistsError`，不会覆盖 | 开头 |
| `"r+"` | 读写 | 抛 `FileNotFoundError` | 可读可写，**不清空** | 开头 |

在模式字母后面加 `b` 就进入**二进制模式**，如 `"rb"`、`"wb"`、`"ab"`；加 `+` 表示同时允许读写。文本模式（`"r"`、`"w"`）读写的是 `str`，Python 会按 `encoding` 自动编码和解码，并把 `\r\n` 等换行统一处理；二进制模式读写的是 `bytes`，适合图片、音频、压缩包等非文本数据。

<div class="py-run" data-py-run data-title="open 写文件再读回来">
<script type="text/x-python">
with open("greeting.txt", "w", encoding="utf-8") as f:
    print(f.write("早上好，世界\n"))
with open("greeting.txt", encoding="utf-8") as f:
    print(type(f).__name__, f.name)
    print(f.read().strip())
print(f.closed)
</script>
</div>

输出四行：

```text
7
TextIOWrapper greeting.txt
早上好，世界
True
```

`f.write("早上好，世界\n")` 返回实际写入的字符数 `7`（六个汉字和标点加一个换行）。第二次用默认的 `"r"` 模式打开同一个文件，`f.name` 是文件名 `"greeting.txt"`，`type(f).__name__` 在文本模式下是 `TextIOWrapper`；`f.read()` 读出包含末尾换行的全部内容，`strip()` 去掉首尾空白后再打印。退出 `with` 后 `f.closed` 为 `True`，文件已经关闭。

### 读文件：read、readline 与逐行遍历

文件对象内部维护一个**读写位置**，每次读取都从当前位置开始，并把位置往后移。常用的读取方法有四种：

| 方法 | 返回值 | 行为 |
| --- | --- | --- |
| `f.read()` | `str`（或二进制模式的 `bytes`） | 读出从当前位置到文件末尾的全部内容；`f.read(n)` 最多读 `n` 个字符（字节） |
| `f.readline()` | `str` | 读出一行，**包含末尾换行符**；到末尾后返回空字符串 `""` |
| `f.readlines()` | `list[str]` | 读出剩余所有行，每行仍带换行符，组成列表 |
| `for line in f:` | 每次一行 | 文件对象本身就是迭代器，逐行遍历，不会一次把所有行读进内存 |

<div class="py-run" data-py-run data-title="read、readline 与 readlines 共用读写位置">
<script type="text/x-python">
with open("menu.txt", "w", encoding="utf-8") as f:
    f.write("奶茶 15\n咖啡 22\n蛋糕 28\n")
with open("menu.txt", encoding="utf-8") as f:
    print(repr(f.read(4)))
    print(repr(f.readline()))
    print(f.readlines())
</script>
</div>

文件内容为 `奶茶 15\n咖啡 22\n蛋糕 28\n`。输出是：

```text
'奶茶 1'
'5\n'
['咖啡 22\n', '蛋糕 28\n']
```

- `f.read(4)` 从开头读 4 个字符，得到 `'奶茶 1'`；此时位置停在 `5` 前面。
- 接着 `f.readline()` 从当前位置读到这一行末尾，返回 `'5\n'`，包含换行符。
- `f.readlines()` 读取剩下的两行，得到 `['咖啡 22\n', '蛋糕 28\n']`。如果此时再调用 `f.read()`，会返回空字符串 `""`，而不是报错。

日常处理按行存储的文本，最推荐的是**直接把文件对象放进 `for` 循环**。它在 3.1 中已经出现过：文件对象实现了 `__iter__()` 和 `__next__()`，每次取出一行。这样写既不用记住 `readline()` 的结束条件，也不会像 `readlines()` 那样把整个大文件一次读进列表：

<div class="py-run" data-py-run data-title="逐行遍历文件并拆分字段">
<script type="text/x-python">
with open("menu.txt", "w", encoding="utf-8") as f:
    f.write("奶茶 15\n咖啡 22\n蛋糕 28\n")
with open("menu.txt", encoding="utf-8") as f:
    for line in f:
        name, price = line.split()
        print(name, int(price))
</script>
</div>

输出三行 `奶茶 15`、`咖啡 22`、`蛋糕 28`。`line` 是带 `\n` 的字符串，`line.split()` 不带参数时按任意空白（空格、制表符、换行）切分，所以末尾换行不会干扰；再用 `int(price)` 把字符串 `"15"` 转成数字。如果只需要行里没有换行的文本，用 `line.strip()`；如果文本本身有空格且不想被 `split()` 拆开，就用 `line.rstrip("\n")` 只去掉行尾的换行。

文件对象还可以用 `seek()` 调整读写位置，用 `tell()` 查看当前位置。下面的例子把同一行读了两遍：

<div class="py-run" data-py-run data-title="seek 把读写位置移回开头">
<script type="text/x-python">
with open("menu.txt", "w", encoding="utf-8") as f:
    f.write("奶茶 15\n咖啡 22\n")
with open("menu.txt", encoding="utf-8") as f:
    print(f.readline().strip())
    f.seek(0)
    print(f.readline().strip())
    print(repr(f.read()))
</script>
</div>

输出 `奶茶 15`、`奶茶 15` 和 `'咖啡 22\n'`。`f.seek(0)` 把位置移回文件开头，于是 `readline()` 重新读到第一行；最后的 `read()` 读出剩下的第二行。`f.tell()` 返回当前位置（文本模式下是一个不透明的整数，通常按字节计），只适合交给 `seek()` 使用，不要拿它去数中文字符的个数。绝大多数情况下用 `for` 顺序读就够了，`seek()` 主要用于需要回到开头重读、随机访问固定记录的场合。

### 写文件模式

写文件的常用方法不多，但有两个容易忽略的细节：**`write()` 不自动加换行**，**`writelines()` 也不给每项加分隔符**。

| 方法 | 作用 | 返回值 | 注意 |
| --- | --- | --- | --- |
| `f.write(s)` | 把字符串 `s` 写入当前位置 | 写入的字符数 | 不会自动添加 `\n`，需要就自己写 |
| `f.writelines(lines)` | 把可迭代对象里的多个字符串依次写入 | `None` | 等价于循环调用 `write`，**不会自动插入换行** |
| `print(..., file=f)` | 把内容写到文件对象 | `None` | 默认在末尾加换行，像打印到屏幕一样方便 |

先看 `"w"` 和 `"a"` 的区别：`"w"` 在打开时就把原文件清空，`"a"` 则保留原内容并从末尾接着写。

<div class="py-run" data-py-run data-title="w 清空重写，a 追加内容">
<script type="text/x-python">
with open("log.txt", "w", encoding="utf-8") as f:
    f.write("第1天：背单词\n")
with open("log.txt", "a", encoding="utf-8") as f:
    f.writelines(["第2天：练听力\n", "第3天：读文章\n"])
with open("log.txt", encoding="utf-8") as f:
    print(f.read(), end="")
</script>
</div>

输出三天的记录。第二次用 `"a"` 打开时没有清空文件，`writelines` 把列表里的两个字符串原样依次追加到末尾，所以列表元素里要自己带上 `\n`。如果写成 `f.writelines(["第2天：练听力", "第3天：读文章"])`，两段文字会挤在同一行。

如果每个条目本来就是一行，用 `print()` 更省心：

```python
with open("receipt.txt", "w", encoding="utf-8") as f:
    print("拿铁 x1", file=f)
    print("蛋糕 x1", file=f)
```

`print()` 会默认在每行末尾写换行，`file=f` 只是把输出目标从屏幕改成文件。`write()` 与 `writelines()` 则适合需要精确控制换行、或者已经有带换行字符串的场合。用 `"x"` 模式可以避免误覆盖已有文件：

```python
try:
    with open("report.txt", "x", encoding="utf-8") as f:
        f.write("第一次生成的报告")
except FileExistsError:
    print("report.txt 已存在，先用其他文件名或先备份")
```

二进制模式下 `write()` 必须传入 `bytes`，例如 `f.write("你好".encode("utf-8"))`；读取时拿到的是 `bytes`，需要 `.decode("utf-8")` 才能变回文本。除非处理图片、压缩包等非文本文件，平时用文本模式即可。

## with 与上下文管理器（🔴必考）

文件打开后会占用操作系统资源，写入的数据也可能先留在**缓冲区**里，要等关闭或刷新时才真正写到磁盘。如果中途忘记 `close()`，轻则数据没有写入，重则在 Windows 上文件被占用、无法删除或重命名。更麻烦的是，程序一旦在读写过程中抛出异常，`close()` 就执行不到了。

不用 `with` 时，正确写法是 `try...finally`：

```python
f = open("notes.txt", "w", encoding="utf-8")
try:
    f.write("记得复习\n")
finally:
    f.close()
```

无论 `try` 里正常结束还是抛出异常，`finally` 都会执行 `close()`。而每次写文件都套一层 `try...finally` 太啰嗦，Python 把这种“进入时准备资源、离开时清理资源”的模式抽象成**上下文管理器**（context manager），用 `with` 语句驱动：

```python
with open("notes.txt", "w", encoding="utf-8") as f:
    f.write("记得复习\n")
```

`with open(...) as f:` 执行时，`open(...)` 返回的文件对象就是上下文管理器：进入 `with` 块前调用它的 `__enter__()`，把返回值绑定给 `as f` 后面的变量；无论 `with` 块正常结束、执行了 `return`/`break`/`continue`，还是抛出了异常，离开时都会调用它的 `__exit__()`。文件对象的 `__exit__()` 负责关闭文件，所以不需要手写 `f.close()`。

<figure class="doc-figure doc-figure--diagram">
  <img src="./file-io-flow.svg" alt="文件读写流程示意图：open() 按模式打开文件，文本模式返回 TextIOWrapper 并做编码解码，二进制模式返回字节流；with 语句进入时调用 __enter__ 得到文件对象，读用 read/readline/for 循环，写用 write/writelines，离开时无论正常结束还是异常都调用 __exit__ 自动关闭文件；关闭后 f.closed 为 True，异常继续向外传播" width="720" height="388" loading="lazy">
  <figcaption><code>open()</code> 返回文件对象，<code>with</code> 保证离开时一定关闭；文件关闭后读写位置和缓冲区都已收尾，异常默认继续向外传播。</figcaption>
</figure>

**上下文管理器协议**只有两个特殊方法：

| 方法 | 调用时机 | 返回与作用 |
| --- | --- | --- |
| `__enter__(self)` | 进入 `with` 块时 | 返回值绑定到 `as` 后面的变量；文件对象的 `__enter__` 返回文件对象本身 |
| `__exit__(self, exc_type, exc, tb)` | 离开 `with` 块时 | 正常退出时三个参数都是 `None`；发生异常时依次是异常类、异常实例和 traceback |

`__exit__` 的返回值决定异常是否被吞掉：返回真值（如 `True`）时，异常被抑制，不会继续向外传播；返回 `False` 或 `None` 时，异常在清理后继续抛出。**文件对象的 `__exit__` 返回 `None`（假值），它只负责关闭文件，不会替你掩盖异常**。所以 `with open(...)` 里面出错时，文件会关好，但异常仍然会抛给外面的 `try...except` 或调用者。

我们可以自己写一个上下文管理器，观察进入、离开以及异常传播的顺序：

<div class="py-run" data-py-run data-title="自定义上下文管理器：异常时也会离开">
<script type="text/x-python">
class Stage:
    def __init__(self, name): self.name = name
    def __enter__(self): print("进入", self.name); return self
    def __exit__(self, exc_type, exc, tb):
        print("离开", self.name)
        return False
try:
    with Stage("自习室"):
        raise ValueError("有人开麦")
except ValueError as e:
    print("捕获：", e)
</script>
</div>

输出依次是 `进入 自习室`、`离开 自习室`、`捕获： 有人开麦`。`with` 块里先打印进入信息，随后 `raise ValueError` 中断正常流程；离开 `with` 时 `__exit__` 依然被调用，打印离开信息并返回 `False`，异常继续传播到外层的 `except ValueError`，打印出错误消息。如果把 `__exit__` 的返回值改成 `True`，最后的 `捕获： 有人开麦` 就不会出现——这通常不是我们想要的，除非确实有明确的理由抑制异常。

`with` 还可以同时管理多个资源，用逗号分隔：

```python
with open("source.txt", encoding="utf-8") as src, open("copy.txt", "w", encoding="utf-8") as dst:
    dst.write(src.read())
```

退出时按与进入相反的顺序调用两个 `__exit__`。标准库 `contextlib` 还提供了 `@contextmanager` 装饰器，可以把一个带 `yield` 的生成器函数改写成上下文管理器，适合封装“加锁—解锁”“计时—输出”“临时切换目录”等成对操作；初学阶段先把 `with open(...)` 的协议用熟，记住无论发生什么 `with` 都会保证收尾即可。

## os 模块：路径、目录与环境（⭐重点）

`os`（Operating System）模块是 Python 与操作系统打交道的标准库入口。最常用的是**目录与路径**：查看当前工作目录、拼接路径、创建和删除目录、列出文件、遍历目录树，以及读取环境变量。

### 当前目录与路径拼接

程序里的相对路径都相对于**当前工作目录**，不是相对于代码文件所在目录。用 `os.getcwd()` 可以查看当前工作目录，用 `os.chdir(path)` 改变它；`os.chdir` 影响的是整个进程，写库或公共函数时不要随意切换当前目录。路径拼接用 `os.path.join()`，它会按当前系统选用正确的分隔符（Windows 用 `\`，Linux/macOS 用 `/`），避免手工写 `"data" + "/" + name` 时跨平台出错。

封装好**目录创建、路径拼接、存在性判断、文件名拆分**的一小段代码如下：

<div class="py-run" data-py-run data-title="os.makedirs、os.path 与 open 配合">
<script type="text/x-python">
import os
os.makedirs("study_io/logs", exist_ok=True)
path = os.path.join("study_io", "logs", "today.txt")
with open(path, "w", encoding="utf-8") as f:
    f.write("完成文件读写练习")
name = os.path.basename(path)
print(os.path.exists(path), os.path.isfile(path))
print(name, os.path.splitext(name))
print(sorted(os.listdir("study_io")))
</script>
</div>

输出三行：

```text
True True
today.txt ('today', '.txt')
['logs']
```

- `os.makedirs("study_io/logs", exist_ok=True)` 会递归创建不存在的中间目录（相当于 `mkdir -p`）。不加 `exist_ok=True` 时目录已存在会抛 `FileExistsError`，演示代码反复运行就会因此报错。
- `os.path.join("study_io", "logs", "today.txt")` 生成当前系统风格的路径，随后就可以交给 `open()`。
- `os.path.exists(path)` 判断路径是否存在，`os.path.isfile(path)` 判断是否为文件（对应的 `os.path.isdir()` 判断目录）。
- `os.path.basename(path)` 取最后一段文件名 `today.txt`；`os.path.dirname(path)` 取前面的目录部分；`os.path.splitext(name)` 拆成“扩展名之前的部分”和“扩展名”`('today', '.txt')`。注意 `splitext` 会保留路径部分，所以上面先取了 `basename` 再拆，输出不随系统路径分隔符变化。
- `os.listdir("study_io")` 返回目录下所有条目的名字列表；加 `sorted()` 只是为了让输出顺序稳定。

### 遍历、创建与删除

当目录下还有子目录时，手动递归 `listdir` 很麻烦，`os.walk(top)` 会自顶向下遍历整棵目录树，每次产生一个三元组 `(当前目录路径, 子目录名列表, 文件名列表)`。下面的例子先搭出一棵小目录树，再用 `os.walk` 逐层浏览：

<div class="py-run" data-py-run data-title="os.walk 遍历目录树">
<script type="text/x-python">
import os
os.makedirs("tree/2026/logs", exist_ok=True)
for p in ["tree/a.txt", "tree/2026/b.txt"]:
    with open(p, "w", encoding="utf-8") as f:
        f.write("示例")
for root, dirs, files in os.walk("tree"):
    dirs.sort()
    print(os.path.basename(root), dirs, sorted(files))
</script>
</div>

输出三行：

```text
tree ['2026'] ['a.txt']
2026 ['logs'] ['b.txt']
logs [] []
```

`root` 是从 `"tree"` 开始的当前层级路径；`dirs` 是这一层的子目录名；`files` 是这一层的文件名（都不包含路径前缀）。代码里用 `dirs.sort()` 和 `sorted(files)` 固定顺序；遍历时修改 `dirs`（例如原地删除某些目录名）可以控制 `os.walk` 是否继续进入那些子目录。打印 `os.path.basename(root)` 而不是完整的 `root`，是为了避免 Windows 反斜杠与类 Unix 斜杠造成的输出差异。

实际脚本还常做重命名和删除。`os.replace(src, dst)` 把一个路径替换成另一个，目标已存在时直接覆盖；`os.rename(src, dst)` 在 POSIX 系统上目标存在会覆盖，但在 Windows 上目标已存在时可能抛 `FileExistsError`，需要覆盖时优先用 `os.replace`。删除文件用 `os.remove(path)`（不能删目录），删除空目录用 `os.rmdir(path)`；要删整棵目录树需要 `shutil.rmtree(path)`。这些操作**不可撤销**，代码里应尽量使用明确路径并先检查，不要对用户输入不加校验地拼接路径。

<div class="py-run" data-py-run data-title="os.replace 重命名与 os.remove 删除文件">
<script type="text/x-python">
import os
os.makedirs("cleanup_demo", exist_ok=True)
old = os.path.join("cleanup_demo", "draft.txt")
new = os.path.join("cleanup_demo", "final.txt")
with open(old, "w", encoding="utf-8") as f:
    f.write("定稿")
os.replace(old, new)
print(sorted(os.listdir("cleanup_demo")))
os.remove(new)
print(sorted(os.listdir("cleanup_demo")))
</script>
</div>

输出先是 `['final.txt']`，删除后是 `[]`。这里用 `os.replace` 而不是手工拼路径，避免在 Windows 上遇到分隔符和覆盖问题；`os.remove(new)` 只删除这个文件，不会动到目录。

### 环境变量

**环境变量**是操作系统传给进程的键值对配置，常用于指定运行模式、配置文件路径、密钥等。`os.environ` 是一个映射对象，键和值都是字符串：

<div class="py-run" data-py-run data-title="读取与设置环境变量">
<script type="text/x-python">
import os
os.environ["STUDY_MODE"] = "focus"
print(os.environ.get("STUDY_MODE"))
print(os.environ.get("NO_SUCH_KEY", "未设置"))
</script>
</div>

输出 `focus` 和 `未设置`。直接用 `os.environ["NO_SUCH_KEY"]` 读取不存在的键会抛 `KeyError`，用 `.get(name, default)` 可以在缺失时返回默认值，更适合有可选配置的场景。在真实脚本里，环境变量通常在运行前由系统或部署平台设置，然后用 `os.environ.get("APP_MODE", "dev")` 读取；密码和令牌不要硬编码在源码里，也不要随意打印出来。

### 与 pathlib 对照

标准库还提供了面向对象的路径模块 `pathlib`，现代 Python 代码处理路径时更推荐它。前面的 `os` / `os.path` 写法与 `pathlib.Path` 大致对应：

| 操作 | `os` / `os.path` | `pathlib.Path` |
| --- | --- | --- |
| 拼接路径 | `os.path.join("data", "a.txt")` | `Path("data") / "a.txt"` |
| 建目录 | `os.makedirs(path, exist_ok=True)` | `path.mkdir(parents=True, exist_ok=True)` |
| 判断存在/文件/目录 | `os.path.exists(p)`、`isfile`、`isdir` | `p.exists()`、`p.is_file()`、`p.is_dir()` |
| 列出目录 | `os.listdir(p)` | `list(p.iterdir())` |
| 匹配文件 | `os.listdir` 后手动筛选 | `p.glob("*.txt")`、`rglob("*.txt")` |
| 读写文本 | `with open(p, encoding="utf-8") as f: ...` | `p.read_text(encoding="utf-8")`、`p.write_text(...)` |

这一节把 `os` 作为重点，一是因为它的函数在旧代码和标准库示例里随处可见，二是 `os.walk`、`os.environ`、`os.remove` 这些能力并没有完全被 `pathlib` 取代。实际写新项目时，可以路径操作用 `pathlib`、环境变量和删除用 `os`，两者配合即可。

## sys 模块：命令行参数与标准流（⭐重点）

2.5 讲模块导入时已经接触过 `sys` 的两个属性：`sys.path` 是模块搜索路径列表，`sys.modules` 是已导入模块的缓存字典。这里再补充脚本最常用的三部分：**命令行参数 `sys.argv`**、**标准流 `stdin`/`stdout`/`stderr`**、以及**退出程序 `sys.exit()`**。

### sys.argv：命令行参数

当在终端运行：

```text
python order.py 拿铁 大杯 --sugar 无糖
```

Python 会把命令按空白拆开，保存到 `sys.argv` 列表里：`sys.argv[0]` 是脚本名 `"order.py"`，后面依次是 `"拿铁"`、`"大杯"`、`"--sugar"`、`"无糖"`，**所有元素都是字符串**。需要数字时自己用 `int()` 或 `float()` 转换。为了让在线示例具有固定输出，代码里直接给 `sys.argv` 赋了一个模拟值：

<div class="py-run" data-py-run data-title="sys.argv 读取命令行参数">
<script type="text/x-python">
import sys
sys.argv = ["order.py", "拿铁", "大杯", "--sugar", "无糖"]
print(sys.argv[0], len(sys.argv))
drink, size, flag, sugar = sys.argv[1:]
print(drink, size, flag, sugar)
</script>
</div>

输出 `order.py 5` 和 `拿铁 大杯 --sugar 无糖`。真实脚本不需要手动给 `sys.argv` 赋值，直接读它即可；如果参数较多、需要支持选项和自动生成帮助信息，可以用标准库 `argparse` 解析，而不是自己写一长串 `if sys.argv[i] == "--sugar"`。

### 标准输入、输出与错误流

每个程序启动时，操作系统都会准备好三个**标准流**：

| 流 | 方向 | Python 对象 | 常见用途 |
| --- | --- | --- | --- |
| 标准输入 `stdin` | 外部 → 程序 | `sys.stdin`，可读文本流 | 读取管道输入、交互输入；`input()` 内部就从这里读 |
| 标准输出 `stdout` | 程序 → 外部 | `sys.stdout`，可写文本流 | `print()` 默认写到这里；正常结果 |
| 标准错误 `stderr` | 程序 → 外部 | `sys.stderr`，可写文本流 | 错误、警告和诊断信息 |

`print()` 默认向 `sys.stdout` 写一行，出错提示则建议写到 `sys.stderr`，这样把正常输出重定向到文件时，错误信息仍然能显示在终端上。`sys.stdout.write()` 直接写字符串，**不加换行**，返回值是写入的字符数：

<div class="py-run" data-py-run data-title="sys.stdout.write 不自动换行">
<script type="text/x-python">
import sys
n = sys.stdout.write("进度：")
sys.stdout.write("100%\n")
print("写入字符数", n)
</script>
</div>

输出 `进度：100%` 和 `写入字符数 3`：`"进度："` 是三个字符，包括全角冒号，所以 `write()` 返回 `3`；随后再 `write("100%\n")` 才补齐后面的内容和换行。向错误流输出可以用 `print("文件不存在", file=sys.stderr)`。至于 `sys.stdin`，交互时通常直接用 `input()`，处理管道输入时可以写 `for line in sys.stdin:`。

### sys.exit：以指定状态退出

正常情况下脚本执行到末尾就结束，退出状态是 `0`，表示成功。需要提前结束时用 `sys.exit()`：`sys.exit(0)` 或 `sys.exit()` 表示成功，`sys.exit(1)` 或其他非零整数表示出错，操作系统和其他脚本可以据此判断程序是否成功。`sys.exit()` 的实质是**抛出一个 `SystemExit` 异常**，所以 `finally` 块仍会执行；通常不需要捕获它，但为了观察它的行为，可以像下面这样接住：

<div class="py-run" data-py-run data-title="sys.exit 的退出码可以观察">
<script type="text/x-python">
import sys
def check(n):
    if n < 0:
        sys.exit("分数不能为负")
    return n
try:
    check(-1)
except SystemExit as e:
    print("捕获退出：", e.code)
</script>
</div>

输出 `捕获退出： 分数不能为负`。给 `sys.exit()` 传字符串时，解释器若没捕获 `SystemExit`，会把字符串打印到标准错误并以状态码 `1` 退出；传整数时，`e.code` 就是那个整数。`SystemExit` 继承自 `BaseException` 而不是 `Exception`，所以普通的 `except Exception` 不会拦截它；但裸写 `except:` 会连它一起捕获，这是不要使用裸 `except` 的原因之一。写库和公共函数时不要随便调用 `sys.exit()`，应该抛出 `ValueError` 之类的异常，让调用方决定怎么处理；`sys.exit()` 留给脚本入口使用。

除了上面这些，`sys` 还有一些常见属性：

| 属性 | 含义 |
| --- | --- |
| `sys.argv` | 命令行参数列表，`argv[0]` 是脚本名，其余是字符串参数 |
| `sys.path` | 模块搜索路径列表（见 2.5） |
| `sys.modules` | 已导入模块的缓存字典（见 2.5） |
| `sys.stdin` / `sys.stdout` / `sys.stderr` | 标准输入、输出、错误流 |
| `sys.version` / `sys.platform` | Python 版本字符串、运行平台标识（如 `"win32"`、`"linux"`、`"darwin"`） |
| `sys.getrecursionlimit()` | 当前递归深度限制，默认通常是 `1000` |

## 常见误解

- **“文件不关闭也没关系，程序结束会自动关”**：简单脚本也许碰巧能写入，但写入内容可能还在缓冲区，程序异常退出或被强制结束时就会丢数据；大量文件不关还会耗尽文件描述符。养成一律使用 `with open(...)` 的习惯。
- **“用了 `with` 就不会再抛异常了”**：`with` 只保证离开时调用 `__exit__` 清理资源，并不会吞掉异常。文件对象的 `__exit__` 负责关闭文件并返回 `None`，异常仍会向外传播，需要处理时照样要写 `try...except`。
- **“`"w"` 和 `"a"` 都是打开文件写”**：`"w"` 会在打开瞬间**清空原文件**，再写就只剩新内容；想在末尾续写必须用 `"a"`；想要求文件不存在才写用 `"x"`，它会抛 `FileExistsError` 而不是覆盖。
- **“`writelines()` 会自动给每一项加换行”**：不会。它只是把可迭代对象里的字符串逐个 `write`，有没有换行完全取决于字符串内容；同样，`write()` 也不会自动加换行。
- **“`read()` 到末尾会返回 `None`”**：文本模式下读到末尾返回空字符串 `""`，`readline()` 到末尾也返回 `""`，`readlines()` 返回空列表 `[]`；二进制模式返回 `b""`。判断时用 `if not line:`，不要写 `is None`。
- **“`readlines()` 和直接 `for line in f` 一样”**：结果都能按行取，但 `readlines()` 会一次把全部行读成列表，占用与文件大小成正比的内存；`for line in f` 每次只取一行，更适合大文件。另外 `readlines()` 的每行带 `\n`，要按需处理。
- **“不写 `encoding` 也能正常读写中文”**：默认编码随平台和系统设置变化，Windows 中文环境常是 GBK，Linux 和在线环境通常是 UTF-8，跨平台读写同一文件就可能乱码或抛 `UnicodeDecodeError`。文本模式统一显式写 `encoding="utf-8"`；二进制模式则不能传 `encoding`，读写的是 `bytes`。
- **“相对路径是相对于代码文件所在目录”**：不是，是相对于**当前工作目录**（`os.getcwd()` 的返回值）。从不同目录启动脚本时相对路径会指向不同位置，需要稳定定位时用 `os.path` 或 `pathlib` 根据 `__file__` 构造路径。
- **“`os.path.join` 只是简单加个斜杠”**：它会根据操作系统选分隔符，并且如果后面的参数是绝对路径，前面的部分会被丢弃；正确做法是始终用 `os.path.join` 或 `pathlib`，不要手拼字符串。
- **“`os.remove` 可以删目录，`os.rmdir` 可以删非空目录”**：`os.remove` 只能删文件，`os.rmdir` 只能删空目录；删整棵非空目录要用 `shutil.rmtree`，而且没有回收站，执行前必须确认路径。
- **“`sys.argv` 里的数字可以直接运算”**：`sys.argv` 的所有元素都是字符串，`sys.argv[1] + sys.argv[2]` 做的是字符串拼接，要用 `int()` 或 `float()` 转换，并处理转换失败的情况。
- **“`sys.exit()` 和 `return` 差不多”**：`sys.exit()` 抛出 `SystemExit` 结束整个程序，不是只退出当前函数；在库函数里调用会让调用方无法正常处理，应只在脚本入口使用。另外 `SystemExit` 不属于 `Exception`，`except Exception` 捕不到它。

## 小结

| 主题 | 关键写法 | 要点 |
| --- | --- | --- |
| 打开文件 | `open(path, mode="r", encoding="utf-8")` | 模式：`r` 只读、`w` 清空重写、`a` 追加、`x` 独占创建；加 `b` 二进制，加 `+` 读写 |
| 读文件 | `read()`、`readline()`、`readlines()`、`for line in f` | 共用读写位置；行尾带 `\n`；大文件用 `for` 逐行遍历；`seek(0)` 回到开头 |
| 写文件 | `write(s)`、`writelines(lines)`、`print(..., file=f)` | `write` 返回字符数且不加换行；`writelines` 不加换行；`print` 默认加换行 |
| 上下文管理器 | `with open(...) as f:` | 进入调 `__enter__`，离开必调 `__exit__`；文件对象的 `__exit__` 关闭文件但不吞异常 |
| 自定义上下文 | 类实现 `__enter__` / `__exit__(exc_type, exc, tb)` | `__exit__` 返回 `True` 抑制异常，返回 `False`/`None` 让异常继续传播 |
| `os` 目录与路径 | `os.makedirs`、`os.listdir`、`os.walk`、`os.remove`、`os.replace` | 用 `os.path.join` 拼路径；`splitext` 前先 `basename`；删除操作不可逆 |
| `os.path` | `exists`、`isfile`、`isdir`、`basename`、`dirname`、`splitext` | 字符串形式的路径判断与拆分；新代码可配合 `pathlib` 使用 |
| 环境变量 | `os.environ.get("KEY", "默认值")` | 键值都是字符串；缺失时用默认值；不要把密钥写死在代码里 |
| `sys.argv` | `sys.argv[0]` 是脚本名，其余是字符串参数 | 数字要转换；复杂选项用 `argparse` |
| 标准流 | `sys.stdin`、`sys.stdout`、`sys.stderr` | `write()` 不换行且返回字符数；错误信息写 `stderr` |
| 退出程序 | `sys.exit(code)` / `sys.exit("消息")` | 抛出 `SystemExit`，`finally` 仍会执行；属于 `BaseException`，库函数里不要调用 |

文件读写难免遇到“文件不存在”“编码不对”“没有权限”等错误，`with` 块里的异常也需要有策略地处理。下一节 3.6 就系统讲异常处理、自定义异常与断言测试。

## 【名词解释】

**1.** 文件对象、文件打开模式、文本模式与二进制模式

??? question "名词解释 1 参考答案"
    **文件对象（file object）**：`open()` 返回的对象，用来表示一个已打开的文件并记录当前读写位置。文本模式下类型是 `TextIOWrapper`，读写 `str`，负责按编码自动编解码；二进制模式下是带缓冲的字节流对象，读写 `bytes`。文件对象支持 `read`、`readline`、`readlines`、`write`、`writelines`、`seek`、`tell`、`close` 等方法，也实现了迭代协议，可以直接放进 `for` 循环逐行读取；还支持上下文管理器协议，可以配合 `with` 自动关闭。

    **文件打开模式**：`open(path, mode)` 的第二个参数，决定打开文件后的操作方式和文件不存在时的行为。`"r"` 只读，文件必须存在，默认模式；`"w"` 只写，文件不存在则创建、存在则清空；`"a"` 追加写，不存在则创建、存在则在末尾继续写；`"x"` 独占创建，文件已存在抛 `FileExistsError`；`"r+"` 可读可写且不清空原文件。模式后面可以加 `+` 表示允许读写，加 `b` 进入二进制模式。

    **文本模式与二进制模式**：文本模式（`"r"`、`"w"`、`"a"` 等不带 `b`）以字符串 `str` 为读写单位，按 `encoding` 解码/编码，并处理换行符转换，建议显式写 `encoding="utf-8"`；二进制模式（`"rb"`、`"wb"` 等）以 `bytes` 为读写单位，不做编码和换行转换，不能传 `encoding` 参数，适合图片、音视频、压缩包等非文本文件。二进制模式需要把文本转成字节时，用 `"文本".encode("utf-8")` 和 `data.decode("utf-8")`。

**2.** 上下文管理器与 `with` 语句

??? question "名词解释 2 参考答案"
    **上下文管理器（context manager）**：实现上下文管理器协议的对象，即实现 `__enter__()` 和 `__exit__(self, exc_type, exc, tb)` 两个特殊方法，用于在进入一段代码前准备资源、离开时清理资源，例如打开/关闭文件、获取/释放锁、建立/关闭数据库连接。`__enter__()` 在进入 `with` 块时被调用，其返回值绑定到 `as` 后的变量；`__exit__()` 在离开 `with` 块时被调用，正常退出时三个异常参数都是 `None`，发生异常时依次收到异常类、异常实例和 traceback。

    **`with` 语句**：驱动上下文管理器的语法，写法为 `with 表达式 as 变量:`。执行时先对表达式求值得到上下文管理器，调用其 `__enter__()` 并把返回值绑定给变量；无论块内正常结束、执行 `return`/`break`/`continue` 还是抛出异常，离开时都会调用 `__exit__()`。`__exit__` 返回真值（如 `True`）会抑制异常，返回 `False` 或 `None` 则异常继续向外传播。`with open(...) as f:` 的文件对象在 `__exit__` 中关闭文件并返回 `None`，因此文件一定会被关闭，但块内异常仍会抛出，需要时要在外层写 `try...except`。

    **意义**：`with` 是“`try...finally` 清理资源”模式的标准化封装，让资源管理更简洁、更安全。多个上下文管理器可以用逗号写在同一行：`with open(src, encoding="utf-8") as s, open(dst, "w", encoding="utf-8") as d:`。

## 【选择题】

**1.** 下面代码的输出是？

```python
with open("data.txt", "w", encoding="utf-8") as f:
    f.write("A1\nB2\nC3\n")

with open("data.txt", encoding="utf-8") as f:
    print(repr(f.read(2)), repr(f.readline()), f.readlines())
```

- A. `'A1' '\n' ['B2\n', 'C3\n']`
- B. `'A1' 'B2\n' ['C3\n']`
- C. `'A1\n' 'B2\n' ['C3\n']`
- D. `'A1' '' ['B2\n', 'C3\n']`

??? question "第 1 题参考答案与解析"
    **A（`'A1' '\n' ['B2\n', 'C3\n']`）**。

    文件内容是 `A1\nB2\nC3\n`，共三行。`f.read(2)` 最多读 2 个字符，得到 `'A1'`，此时读写位置停在换行符 `\n` 前面。紧接着 `f.readline()` 从当前位置读到本行末尾，读到的是刚才剩下的 `'\n'`，repr 显示为 `'\n'`。之后 `f.readlines()` 读取剩下的两行 `B2\n` 和 `C3\n`，返回 `['B2\n', 'C3\n']`。如果中间调用 `f.seek(0)` 回到开头，`readline()` 才会读到完整的第一行 `'A1\n'`，那是选项 C 的错误来源。

**2.** 执行下面代码后，文件 `note.txt` 的内容是？

```python
with open("note.txt", "w", encoding="utf-8") as f:
    f.write("第一版")
with open("note.txt", "w", encoding="utf-8") as f:
    f.write("第二版")
with open("note.txt", "a", encoding="utf-8") as f:
    f.write("+补充")
```

- A. `第一版第二版+补充`
- B. `第二版`
- C. `第二版+补充`
- D. `第一版+补充`

??? question "第 2 题参考答案与解析"
    **C（`第二版+补充`）**。

    第一次以 `"w"` 打开创建文件并写入 `"第一版"`。第二次再以 `"w"` 打开同一个文件时，文件会先被**清空**，位置回到开头，所以 `"第一版"` 被覆盖丢失，内容变成 `"第二版"`。第三次以 `"a"` 追加模式打开，原内容保留，写入位置在末尾，于是接着写入 `"+补充"`，最终内容是 `"第二版+补充"`。若想保留第一版，就不该再次用 `"w"`，而应在第二次写时改用 `"a"`，或者在第一次中写完全部内容。

**3.** 下面代码的输出是？

```python
with open("t.txt", "w", encoding="utf-8") as f:
    n = f.write("甲乙")
    f.writelines(["丙", "丁"])

with open("t.txt", encoding="utf-8") as f:
    print(n, f.read())
```

- A. 第一行 `2 甲乙`，第二行 `丙 丁`
- B. `2 甲乙丙丁`
- C. 第一行 `3`，第二行 `甲乙、丙、丁`
- D. 报错，因为 `writelines` 只能接收字符串

??? question "第 3 题参考答案与解析"
    **B（`2 甲乙丙丁`）**。

    `f.write("甲乙")` 返回实际写出的字符数 `2`，并写入 `"甲乙"`，不会自动加换行或空格。`f.writelines(["丙", "丁"])` 只是依次对列表中的每个字符串调用 `write`，**不会自动插入换行或分隔符**，所以文件内容连起来是 `"甲乙丙丁"`，不是两行。最后以读模式打开读出全部内容，`print(n, f.read())` 输出 `2 甲乙丙丁`（中间是 `print` 加的一个空格）。`writelines` 可以接收任何产生字符串的可迭代对象，D 错在限制成只能传字符串。

**4.** 下面代码的输出是？

```python
class Box:
    def __enter__(self):
        print("开箱")
        return "礼物"
    def __exit__(self, exc_type, exc, tb):
        print("关箱")
        return False

try:
    with Box() as b:
        print("拿到", b)
        raise RuntimeError("惊喜")
except RuntimeError as e:
    print("捕获", e)
```

- A. `开箱`、`拿到 礼物`、`关箱`、`捕获 惊喜`
- B. `开箱`、`拿到 礼物`、`捕获 惊喜`、`关箱`
- C. `开箱`、`拿到 礼物`、`关箱`，异常没有被捕获
- D. `开箱`、`拿到 礼物`，没有输出 `关箱`

??? question "第 4 题参考答案与解析"
    **A（`开箱`、`拿到 礼物`、`关箱`、`捕获 惊喜`）**。

    进入 `with` 时调用 `__enter__()`，打印 `开箱`，返回值 `"礼物"` 绑定给 `b`。块内先打印 `拿到 礼物`，然后 `raise RuntimeError("惊喜")`。离开 `with` 时先调用 `__exit__`，打印 `关箱`；它返回 `False`，表示不抑制异常，于是异常继续传播到外层的 `except RuntimeError`，打印 `捕获 惊喜`。如果 `__exit__` 返回 `True`，`关箱` 之后异常会被吞掉，不会执行 `except` 分支。`__exit__` 总是在离开时执行，所以不会出现 B 的顺序或 D 的情况。

**5.** 文件 `lines.txt` 的内容是 `第一行\n第二行\n第三行\n`，下面代码的输出是？

```python
with open("lines.txt", encoding="utf-8") as f:
    print(f.readline().strip(), f.readline().strip())
    print(list(f))
```

- A. 第一行 `第一行 第二行`；第二行 `['第三行\\n']`
- B. 第一行 `第一行`；第二行 `['第二行\n', '第三行\n']`
- C. 第一行 `第一行 第二行 第三行`；第二行 `[]`
- D. 第一行 `第一行 第二行`；第二行 `['第三行']`

??? question "第 5 题参考答案与解析"
    **A（第一行 `第一行 第二行`；第二行 `['第三行\\n']`）**。

    第一次 `readline()` 读到第一行 `'第一行\n'`，`strip()` 去掉换行得到 `'第一行'`；第二次 `readline()` 读到第二行 `'第二行\n'`，去掉换行得到 `'第二行'`，`print` 用空格隔开两个参数，输出 `第一行 第二行`。此时读写位置已到第三行开头，`list(f)` 把文件剩余内容按行取出，得到包含第三行原始字符串的列表 `['第三行\n']`，换行符仍然保留，所以不是 `['第三行']`。文件对象是迭代器，读过两行后不会重新从头开始。

**6.** 下面代码的输出是？

```python
import os

os.makedirs("a/b", exist_ok=True)
p = os.path.join("a", "b", "note.txt")
name = os.path.basename(p)
print(name, os.path.splitext(name))
print(os.path.exists("a/b"), os.path.isdir(p))
```

- A. 第一行 `note.txt ('note', '.txt')`；第二行 `True False`
- B. 第一行 `note.txt ('a/b/note', '.txt')`；第二行 `True True`
- C. 第一行 `a/b/note.txt ('note', '.txt')`；第二行 `True False`
- D. 第一行 `note.txt ('.note', 'txt')`；第二行 `True False`

??? question "第 6 题参考答案与解析"
    **A（`note.txt ('note', '.txt')` 和 `True False`）**。

    `os.makedirs("a/b", exist_ok=True)` 创建目录 `a/b`，已存在也不报错。`os.path.join("a", "b", "note.txt")` 得到当前系统的路径（在 Windows 上是 `a\b\note.txt`，类 Unix 上是 `a/b/note.txt`），`os.path.basename(p)` 只取最后一段 `"note.txt"`，所以不会暴露路径分隔符差异。`os.path.splitext("note.txt")` 在扩展名最后一个点处拆分，得到 `('note', '.txt')`。`a/b` 是刚创建的目录，存在，所以 `exists("a/b")` 为 `True`；`p` 指向尚未创建的文件路径，不是目录，`isdir(p)` 为 `False`（它也不存在，但 `isdir` 只回答“是不是目录”）。

**7.** 在终端执行 `python calc.py 3 5`，`calc.py` 的内容如下，输出是？

```python
import sys

total = int(sys.argv[1]) + int(sys.argv[2])
print(sys.argv[0], total, len(sys.argv))
```

- A. `3 8 2`
- B. `calc.py 35 2`
- C. `calc.py 8 3`
- D. `8 calc.py 3`

??? question "第 7 题参考答案与解析"
    **C（`calc.py 8 3`）**。

    运行 `python calc.py 3 5` 时，`sys.argv` 是 `['calc.py', '3', '5']`，`argv[0]` 是脚本名 `"calc.py"`，`argv[1]` 和 `argv[2]` 分别是字符串 `"3"` 和 `"5"`。`int()` 把它们转成整数相加得到 `8`；`len(sys.argv)` 是 `3`，包含脚本名本身。A 错在把脚本名去掉了并把长度当成 2；B 错在把两个参数当字符串拼接成 `"35"`；D 顺序错误。注意所有命令行参数原本都是字符串，不转换的话 `+` 会做拼接。

**8.** （多选）关于文件读写和系统 IO，下列说法正确的是？

- A. 文本模式读写的是 `str`，建议显式指定 `encoding="utf-8"`；二进制模式读写 `bytes`，不能传 `encoding`
- B. `"w"` 会清空已存在的文件，`"x"` 在文件已存在时抛出 `FileExistsError`，`"a"` 在文件末尾追加
- C. `with open(...) as f:` 的文件对象在退出 `with` 时会关闭；如果块内抛出异常，文件仍会关闭，且异常默认继续向外传播
- D. `os.walk` 只能用于空目录，遇到子目录会直接抛出异常
- E. `sys.argv` 中除脚本名外的元素都是字符串，计算前通常需要用 `int()` 或 `float()` 转换

??? question "第 8 题参考答案与解析"
    **A、B、C、E**。

    - **A 正确**：文本模式负责编解码，返回 `str`，显式 `encoding="utf-8"` 能避免跨平台乱码；二进制模式读写 `bytes`，传递 `encoding` 会报 `ValueError`。
    - **B 正确**：`"w"` 存在即清空、不存在则创建；`"x"` 是独占创建，已存在时抛 `FileExistsError`；`"a"` 在末尾追加、不存在则创建。
    - **C 正确**：文件对象的 `__exit__` 会关闭文件并返回 `None`（假值），所以异常不会被 `with` 吞掉，而是继续向外传播；需要处理要在 `with` 外面写 `try...except`。
    - **D 错误**：`os.walk` 正是用来递归遍历目录树的，会依次产出当前目录、子目录名列表和文件名列表，遇到子目录会继续深入（默认自顶向下），并不要求目录为空。
    - **E 正确**：`sys.argv` 是字符串列表，`argv[0]` 为脚本名，后面的参数也是字符串；直接相加会拼接字符串，要用 `int()`、`float()` 转换。

## 【简答题】

**问题1**：什么是上下文管理器？`with` 语句的执行过程是怎样的？它如何保证文件被关闭，发生异常时又会怎样？为什么要优先使用 `with open(...)` 而不是手动 `close()`？

??? question "问题 1 参考答案"
    **上下文管理器**：实现 `__enter__()` 和 `__exit__(self, exc_type, exc, tb)` 的对象，用于封装资源的获取和释放。**`with` 的执行过程**：① 计算 `with` 后的表达式得到上下文管理器；② 调用其 `__enter__()`，把返回值绑定到 `as` 后的变量；③ 执行 `with` 块；④ 无论块内是正常结束、执行 `return`/`break`/`continue`，还是抛出异常，离开时都会调用 `__exit__()`；⑤ 若 `__exit__` 返回真值则抑制异常，返回假值则异常继续向外传播。

    **对文件而言**：`open()` 返回的文件对象就是上下文管理器，`__enter__` 返回文件对象自身，`__exit__` 关闭文件。它等价于：

    ```python
    f = open("notes.txt", "w", encoding="utf-8")
    try:
        f.write("记得复习\n")
    finally:
        f.close()
    ```

    **异常时的行为**：即使 `with` 块内抛出 `ValueError` 等异常，离开时仍会调用文件对象的 `__exit__` 关闭文件，然后因为 `__exit__` 返回 `None`（不抑制异常），异常继续抛给外层；文件会被安全关闭，但异常不会被 `with` 悄悄吞掉。如果自定义的 `__exit__` 返回 `True`，异常会被抑制。

    **为什么优先用 `with`**：① 更简洁，不会忘记 `close()`；② 即使发生异常、提前 `return` 或 `break` 也能关闭文件，避免文件句柄泄漏和缓冲数据丢失；③ 在 Windows 上及时关闭文件可以避免文件被占用无法删除或重命名；④ 多个资源可以用逗号写在同一个 `with` 中，退出时按相反顺序清理。手动 `close()` 一旦在它之前抛异常或提前返回就会漏掉，需要自己写 `try...finally`，容易出错。

**问题2**：比较 `read()`、`readline()`、`readlines()` 和 `for line in f` 四种读法；读取包含中文的文本文件时要注意什么？`read()` 读到末尾会返回什么？

??? question "问题 2 参考答案"
    四种读法都从文件对象当前读写位置开始，读取后位置后移，区别在于一次读多少、返回什么：

    - `f.read()`：读到文件末尾，返回一个包含全部剩余内容的字符串；`f.read(n)` 最多读 `n` 个字符（二进制模式为字节）。适合文件较小、需要整体处理的场景，例如 `json.loads` 前读出全部文本或一次性查找替换。
    - `f.readline()`：读一行，包含行尾的 `\n`（最后一行可能没有），到末尾后返回空字符串 `""`。适合只取第一行、表头，或配合循环逐行读取；循环结束条件是读到 `""`。
    - `f.readlines()`：一次读完剩余所有行，返回字符串列表，每个元素保留行尾换行符。适合需要列表切片、按行多次访问的小文件；大文件会占用大量内存。
    - `for line in f:`：文件对象实现迭代协议，每次取一行，内存开销小，是处理大文件、按行解析最推荐的写法。逐行拿到后常用 `line.strip()` 去掉首尾空白与换行，或 `line.rstrip("\n")` 只去换行，再用 `split()`、`int()` 解析字段。

    **中文与编码注意**：文本模式必须显式指定 `encoding="utf-8"`（读写同一文件时保持一致），不要依赖系统默认编码，否则在 Windows（默认常为 GBK）与 Linux/在线环境（默认 UTF-8）之间切换可能乱码或抛 `UnicodeDecodeError`。`open()` 默认的 `"r"` 只读文本，不要处理二进制文件；中文换行和空格用 `strip()`、`split()` 时注意不要误删有意义的内容。

    **到末尾的返回值**：文本模式下 `read()` 返回空字符串 `""`，`readline()` 返回 `""`，`readlines()` 返回 `[]`，迭代自动停止；二进制模式下 `read()`、`readline()` 返回 `b""`。`read()` 不会返回 `None`，所以判断应用 `if not text:` 而不是 `if text is None:`。

**问题3**：写一个脚本，统计 `data` 目录下所有 `.txt` 文件的总行数，并把每个文件的行数写入 `summary.txt`。说明用到了哪些 `os` / `os.path` 函数，以及需要注意什么。

??? question "问题 3 参考答案"
    一种实现：

    ```python
    import os

    total = 0
    rows = []
    for root, dirs, files in os.walk("data"):
        dirs.sort()
        for name in sorted(files):
            if name.endswith(".txt"):
                path = os.path.join(root, name)
                with open(path, encoding="utf-8") as f:
                    count = sum(1 for _ in f)
                rows.append(f"{path}: {count}")
                total += count

    with open("summary.txt", "w", encoding="utf-8") as f:
        for row in rows:
            f.write(row + "\n")
        f.write(f"总计: {total}\n")
    ```

    **用到的函数**：`os.walk("data")` 递归遍历目录树，每层给出 `root`、子目录名 `dirs`、文件名 `files`；`os.path.join(root, name)` 按系统分隔符拼出文件路径；普通字符串方法 `name.endswith(".txt")` 判断扩展名（不涉及 `os`）；`open(path, encoding="utf-8")` 读文本、`open("summary.txt", "w", encoding="utf-8")` 写汇总；`sum(1 for _ in f)` 逐行计数，不把整个文件读入内存。

    **注意**：① 遍历前要确认 `data` 目录存在，否则 `os.walk` 不会产出任何结果（它不报 `FileNotFoundError`，会静默得到空循环），可以用 `os.path.isdir("data")` 检查或先给出提示；② 对 `dirs` 和 `files` 排序让输出顺序确定；③ `.txt` 判断用 `name` 而不是完整路径，且只匹配小写扩展名，需要不区分大小写就用 `name.lower().endswith(".txt")`；④ 读写文本显式指定 `encoding="utf-8"`；⑤ 输出文件 `summary.txt` 放在被遍历的 `data` 外，避免把汇总文件本身算进去；⑥ 实际项目里可以改用 `pathlib.Path("data").rglob("*.txt")`，更简洁。

**问题4**：什么是 `sys.argv`、标准流和 `sys.exit()`？写一个脚本 `add.py`，从命令行接收两个整数并输出它们的和；如果参数个数不对或不是整数，打印错误信息到标准错误并以非零状态退出。

??? question "问题 4 参考答案"
    **`sys.argv`**：命令行参数列表，`argv[0]` 是脚本名，后面各元素是传入的参数字符串，例如 `python add.py 3 5` 得到 `['add.py', '3', '5']`。**标准流**：`sys.stdin`（标准输入，通常由终端或管道提供）、`sys.stdout`（标准输出，`print` 默认写这里）、`sys.stderr`（标准错误，用于错误信息，可直接写 `print(..., file=sys.stderr)`）。**`sys.exit()`**：抛出 `SystemExit` 提前结束程序，`sys.exit(0)` 表示成功，非零整数表示失败，传字符串会把它输出到标准错误并以状态码 1 退出；`finally` 仍会执行，通常只在脚本入口使用。

    示例脚本：

    ```python
    import sys

    def main():
        args = sys.argv[1:]
        if len(args) != 2:
            print("用法：python add.py 整数1 整数2", file=sys.stderr)
            sys.exit(2)
        try:
            a, b = int(args[0]), int(args[1])
        except ValueError as e:
            print("参数必须是整数：", e, file=sys.stderr)
            sys.exit(1)
        print(a + b)

    if __name__ == "__main__":
        main()
    ```

    运行效果：`python add.py 3 5` 输出 `8`，退出状态为 0；`python add.py 3` 向标准错误打印用法并以状态码 2 退出；`python add.py 3 abc` 捕获 `ValueError`，打印错误信息并以状态码 1 退出。把逻辑放进 `main()`、最后用 `if __name__ == "__main__":` 调用，导入该模块时不会自动执行或退出，也方便单元测试。更复杂的选项解析可以使用标准库 `argparse`。

## 【代码填空】

**1.** 补全文件写入与逐行读取，使程序输出：

```text
['早读', '听力', '写作']
```

需要补全 **4 处 `___`**。其余代码已锁定：

<div class="py-run" data-py-run data-title="代码填空：with 写文件与逐行筛选" data-py-answer>
<script type="text/x-python">
with open("notes.txt", ___, encoding="utf-8") as f:   # ①
    f.writelines(["早读\n", "听力\n", "写作\n"])
with ___("notes.txt", encoding="utf-8") as f:          # ②
    lines = [line.___() for line in f if line.___()]   # ③ ④
print(lines)
</script>
<script type="text/x-python" data-py-answer>
with open("notes.txt", "w", encoding="utf-8") as f:
    f.writelines(["早读\n", "听力\n", "写作\n"])
with open("notes.txt", encoding="utf-8") as f:
    lines = [line.strip() for line in f if line.strip()]
print(lines)
</script>
</div>

??? question "代码填空 1 参考答案与解析"
    **四处答案**：

    1. `open("notes.txt", ___, encoding="utf-8")` 填 **`"w"`**：需要先创建文件并写入三行内容。若用 `"w"` 写入会清空旧内容，反复运行结果一致；如果误填 `"r"`，文件不存在时会抛 `FileNotFoundError`，已存在时又会以只读模式写入而抛 `io.UnsupportedOperation`。
    2. `with ___("notes.txt", encoding="utf-8") as f` 填 **`open`**：打开文件得到上下文管理器；`with` 后面必须是 `open(...)` 的返回对象，不能填字符串或文件路径。
    3. 列表推导式里第一个 `line.___()` 填 **`strip`**：`line` 从文件逐行取出时带有末尾换行符 `\n`，`strip()` 去掉首尾空白后得到干净的 `'早读'`、`'听力'`、`'写作'`；若用 `rstrip()` 只去右侧空白也行，结果同样不含换行。
    4. 末尾条件 `if line.___()` 同样填 **`strip`**：`if line.strip()` 用来排除空行。这里文件三行都非空，去掉 `strip()` 写 `if line` 也能通过，但遇到空行 `"\n"` 时 `bool("\n")` 为真，空行会被保留成 `''`，所以先 `strip()` 再判断更稳。

    完整结果：写入三行带换行的文本，再逐行读取、去掉换行并过滤空行，得到 `['早读', '听力', '写作']`。

**2.** 补全命令行参数与目录操作，使程序输出：

```text
['2026-12-20.txt']
True
```

需要补全 **4 处 `___`**。其余代码已锁定：

<div class="py-run" data-py-run data-title="代码填空：sys.argv 与 os 路径操作" data-py-answer>
<script type="text/x-python">
import os, sys
sys.___ = ["journal.py", "2026-12-20", "晴"]      # ①
os.makedirs("journal", ___)                         # ②
name = sys.argv[1] + ".txt"
path = os.path.___("journal", name)                 # ③
with open(path, "w", encoding="utf-8") as f:
    f.write("、".join(sys.argv[1:]))
print(sorted(os.listdir("journal")))
print(os.path.___(path))                            # ④
</script>
<script type="text/x-python" data-py-answer>
import os, sys
sys.argv = ["journal.py", "2026-12-20", "晴"]
os.makedirs("journal", exist_ok=True)
name = sys.argv[1] + ".txt"
path = os.path.join("journal", name)
with open(path, "w", encoding="utf-8") as f:
    f.write("、".join(sys.argv[1:]))
print(sorted(os.listdir("journal")))
print(os.path.exists(path))
</script>
</div>

??? question "代码填空 2 参考答案与解析"
    **四处答案**：

    1. `sys.___ = [...]` 填 **`argv`**：把模拟的命令行参数列表赋给 `sys.argv`。列表第一项 `"journal.py"` 对应脚本名，后面的 `"2026-12-20"`、`"晴"` 是参数；`sys.argv[1]` 取到日期 `"2026-12-20"`，`sys.argv[1:]` 是 `['2026-12-20', '晴']`。
    2. `os.makedirs("journal", ___)` 填 **`exist_ok=True`**：目录不存在时创建，已经存在时不报错，保证程序可以反复运行。如果省略这个参数，第二次运行时 `journal` 已存在，会抛 `FileExistsError`。
    3. `os.path.___("journal", name)` 填 **`join`**：按操作系统的路径分隔符把目录和文件名拼起来，得到 `journal/2026-12-20.txt`（Windows 下为 `journal\2026-12-20.txt`），再交给 `open()` 写入。
    4. `os.path.___(path)` 填 **`exists`**：判断 `path` 是否存在。文件刚用 `"w"` 模式创建并写入，所以返回 `True`，打印 `True`。用 `isfile(path)` 也能得到 `True`，但 `exists` 是最直接的“存在性判断”。

    补全后的执行过程：设置命令行参数 → 创建 `journal` 目录 → 用日期参数拼出文件名 → 用 `os.path.join` 构造路径并写入 `"2026-12-20、晴"` → 列出目录打印 `['2026-12-20.txt']` → 输出 `True`。
