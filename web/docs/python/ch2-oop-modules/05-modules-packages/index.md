---
comment_id: python-modules-packages
---

# 2.5　模块与库的定义与导入

到目前为止，我们的代码基本都写在一个脚本里：定义几个类、几个函数，最后在文件末尾调用。可当项目变大，一个文件会膨胀到几千行——读取文件、统计文本、处理日期、画图、测试代码全混在一起，改一个函数要上下翻半天，几个人同时改同一个文件还容易冲突。解决思路和整理房间一样：**按功能把代码拆到不同的文件里**。

Python 把每个 `.py` 文件称为一个**模块**（module），把一组相关模块放进同一个目录、加上 `__init__.py` 就得到**包**（package），一组提供某类功能的包或模块合起来称为**库**（library）。这一节讲清楚三件事：怎样**定义**模块和包，怎样用 `import` **导入**它们，以及 Python 的导入机制（缓存、搜索路径、`__name__`、`__init__.py`）是怎么回事。

## 为什么需要模块

拆成模块带来的好处不只是“文件变小了”：

| 好处 | 说明 |
| --- | --- |
| 命名空间隔离 | 每个模块有自己独立的命名空间，`text.word_count` 不会和别的模块里的 `word_count` 冲突 |
| 代码复用 | 写一次 `text.py`，任何项目、任何脚本 `import` 就能用；标准库和第三方库正是这样复用的 |
| 分工协作 | 不同的人负责不同模块，接口确定后可以并行开发，改动互不干扰 |
| 按需加载与缓存 | 用到的模块才导入；导入一次后缓存在内存里，不会重复执行 |
| 易维护、易测试 | 职责单一的文件更容易读懂，也方便单独写测试 |

在 Python 的世界里，**一个 `.py` 文件就是一个模块**，不需要像 Java 那样（通常一个文件一个 public 类）或 C++ 那样（头文件和源文件分开）做额外的组织。模块名就是文件名去掉 `.py` 后缀：`text.py` 的模块名是 `text`。

## 模块：定义与运行

### 定义一个模块

新建一个文件 `wordstats.py`，在里面写文档字符串、常量、函数、类，它就是一个模块：

```python
# wordstats.py
"""简单的文本统计工具。"""

DEFAULT_SEP = None


def word_count(text):
    """返回文本中的单词数。"""
    return len(text.split())


def char_count(text):
    """返回文本的字符数。"""
    return len(text)
```

模块顶层的所有名字（`DEFAULT_SEP`、`word_count`、`char_count`）在导入后都成为**模块的属性**。因为模块本身也是对象（类型是 `module`），它可以被赋给变量、作为参数传递，也可以用 `.` 访问它的成员：

```python
import wordstats

print(type(wordstats))               # <class 'module'>
print(wordstats.__name__)            # wordstats：模块名
print(wordstats.word_count("moyu dianzhang"))   # 2
```

除了 `__name__`，模块对象常见的属性还有：`__doc__`（模块文档字符串）、`__file__`（源文件路径，内置模块可能没有）、`__dict__`（模块的命名空间字典）。`dir(wordstats)` 可以列出模块里的所有名字，`help(wordstats)` 查看文档。这些信息在 1.7 讲函数的 `__doc__` 时已经见过，只不过模块把它们放在了更高一层。

### 模块只执行一次：`__name__` 与 `if __name__ == "__main__":`

模块被导入时，Python 做三件事：**查找**到文件 → **创建模块对象并执行模块的顶层代码一次**（从上到下逐行执行，包括 `def`、`class` 和所有不在函数里的语句）→ 把模块对象缓存到 `sys.modules` 字典里。之后再导入同一个模块，直接从缓存里取，**不会重复执行顶层代码**。

这里有一个关键的内置变量 **`__name__`**：

- 当文件被**直接运行**（`python wordstats.py`，或在网页里点「运行」）时，`__name__` 的值是字符串 `"__main__"`；
- 当文件被**当作模块导入**（`import wordstats`）时，`__name__` 的值是模块名 `"wordstats"`。

所以模块里常常写这样一个判断，把“只有直接运行才执行的代码”和“供别人导入的定义”分开：

```python
# wordstats.py
def word_count(text):
    return len(text.split())

if __name__ == "__main__":
    # 只有直接运行 wordstats.py 时才执行，被 import 时不执行
    print(word_count("moyu dianzhang"))     # 2
```

在网页里运行下面的示例时它就是“直接运行”，所以走 `if` 分支：

<div class="py-run" data-py-run data-title="__name__ 与 __main__">
<script type="text/x-python">
print("__name__ =", __name__)

if __name__ == "__main__":
    print("直接运行：执行演示代码")
else:
    print("被导入：只提供定义")
</script>
</div>

输出 `__name__ = __main__` 和 `直接运行：执行演示代码`。如果把同样的代码保存成 `wordstats.py`，在另一个文件里写 `import wordstats` 并运行那个文件，就会看到 `__name__ = wordstats` 和 `被导入：只提供定义`——说明导入时 `if` 分支没有执行，只把函数定义加载了进来。

这也解释了**为什么模块顶层不要放耗时的或带副作用的操作**：如果把“读取一个大文件”“打印欢迎语”“连接数据库”直接写在模块顶层，别人 `import` 这个模块时这些操作都会执行一次，导入变慢甚至有副作用。顶层只放定义、常量和轻量初始化；演示、测试代码放进 `if __name__ == "__main__":` 里。

> **`__pycache__` 与 `.pyc`**：模块被导入时，解释器会把编译好的字节码缓存到模块旁边的 `__pycache__/` 目录（文件名如 `wordstats.cpython-313.pyc`），下次导入且源文件没改动时直接加载字节码，源文件一改就重新编译。这和第 1 单元 1.1 讲的“CPython 先把源码编译成字节码再执行”是同一件事，只不过对模块来说字节码会被持久化保存。

## import 的几种写法

导入模块的语法有好几种，区别在于**把什么名字绑定到当前命名空间**：

| 写法 | 绑定到当前命名空间的名字 | 之后怎么写 |
| --- | --- | --- |
| `import math` | 模块对象 `math` | `math.sqrt(16)` |
| `import math as m` | 模块对象 `math`，但名字是 `m` | `m.sqrt(16)` |
| `from math import sqrt` | 函数对象 `sqrt` | `sqrt(16)` |
| `from math import sqrt as s` | 函数对象 `sqrt`，名字是 `s` | `s(16)` |
| `from math import sqrt, pi` | 多个名字 `sqrt`、`pi` | `sqrt(16)`、`pi` |
| `from math import *` | 所有不以 `_` 开头的公开名字（受 `__all__` 限制） | `sqrt(16)` |

### import 模块

`import 模块名` 会在当前命名空间里创建一个指向该模块对象的变量。用的时候必须写 `模块名.成员`：

<div class="py-run" data-py-run data-title="import 模块并访问成员">
<script type="text/x-python">
import math
import statistics as st

print(math.sqrt(16), round(math.pi, 4))
print(st.mean([2, 4, 6]), st.median([1, 3, 9]))
</script>
</div>

输出 `4.0 3.1416` 和 `4.0 3`。`import statistics as st` 给模块起了别名 `st`，之后用 `st.mean(...)` 调用它里面的函数；`statistics` 模块还有 `mean`（均值）、`median`（中位数）、`stdev`（标准差）等函数，处理统计量很方便。

**别名**常用于三种情况：模块名很长（`import numpy as np`、`import matplotlib.pyplot as plt`、`import pandas as pd`）；避免和变量重名；让代码更简洁。别名只是同一个模块对象的另一个名字。

### from 模块 import 名字

`from 模块 import 名字` 直接把这个名字从模块里取出来，绑定到当前命名空间，用的时候不用带模块前缀：

<div class="py-run" data-py-run data-title="from ... import ...">
<script type="text/x-python">
from math import sqrt, pi
from math import factorial as fact

print(sqrt(9), round(pi, 2), fact(5))
</script>
</div>

输出 `3.0 3.14 120`。`from math import factorial as fact` 把 `factorial` 改名成 `fact`。代码短了，但要注意：**看不出来 `sqrt` 是哪个模块提供的**，如果当前文件里有同名的变量或函数，后定义或后导入的会把它覆盖掉。

### 不要滥用 from 模块 import *

`from math import *` 会把 `math` 里所有公开名字（以及所有没有 `__all__` 时不以 `_` 开头的名字）一次性全部导入。写起来省事，问题却不少：

- **命名空间被污染**：不知道多了哪些名字，容易和已有变量重名，覆盖后很难排查；
- **名字来源不明**：读代码看到 `sqrt(16)` 不知道它从哪里来，编辑器也无法可靠地自动补全；
- **可读性差**：不同模块可能有同名函数（比如 `random.choice` 和 `numpy.random.choice`），星号导入后只能有一个生效。

所以除了交互式临时试验，**不推荐**在正式代码里写 `from 模块 import *`。库的作者如果想明确规定“星号导入时暴露哪些名字”，可以在模块里定义 `__all__` 列表：

```python
# wordstats.py
__all__ = ["word_count", "char_count"]   # from wordstats import * 只导入这两个名字
```

`__all__` 只影响 `from 模块 import *`，不影响显式地 `from wordstats import DEFAULT_SEP`；它的另一个作用是公开声明模块的对外接口，告诉使用者“这些才是需要关心的名字”。

### import 语句的位置约定

PEP 8 建议把所有 `import` 语句放在文件顶部（文档字符串和注释之后），并按**标准库 → 第三方库 → 本地模块**分成三组，组与组之间空一行：

```python
"""读取文件并统计文本。"""

import math
import statistics          # 标准库

import requests            # 第三方库（需要 pip 安装）

from .text import normalize   # 本地模块（包内相对导入）
```

如果确实需要在函数内部导入（例如延迟加载耗时模块，或解决循环导入），Python 也允许在函数里写 `import`，此时导入操作在函数被调用时才执行。但普通情况下都应放在模块顶部，让依赖关系一目了然。

## 模块的搜索路径：sys.path

执行 `import foo` 时，Python 去哪里找 `foo`？它有一张有序的“地址簿”——`sys.path` 列表，按顺序查找，**找到即停**：

<figure class="doc-figure doc-figure--diagram">
  <img src="./import-lookup.svg" alt="import 查找与加载流程图：import foo 先检查 sys.modules 缓存，命中直接返回；否则按 sys.path 顺序查找（内置模块、脚本目录或当前目录、PYTHONPATH、标准库目录、site-packages）；找到后执行顶层代码一次并缓存，绑定名字；找不到抛 ModuleNotFoundError" width="720" height="316" loading="lazy">
  <figcaption>导入先从 <code>sys.modules</code> 查缓存；未命中才按 <code>sys.path</code> 的顺序找，加载并执行一次后缓存结果。</figcaption>
</figure>

`sys.path` 是一个字符串列表，可以用 `sys` 模块查看：

```python
import sys

print(sys.path)
# 典型输出（顺序大致如下，因系统而异）：
# ['', '/.../myproject', 'C:\\...\\Python313\\Lib', ..., 'C:\\...\\site-packages']
```

列表里的常见目录：

1. **脚本所在目录**（或交互式环境下的当前目录，通常表示为空字符串 `""`）——所以和自己的脚本放在同一目录的 `helper.py` 不用任何配置就能 `import helper`；
2. **`PYTHONPATH` 环境变量**列出的目录（如果有）；
3. **标准库目录**；
4. **第三方库目录 `site-packages`**（用 `pip` 安装的包都在这里）。

内置模块（如 `sys`、`math` 的一部分）由解释器直接编译在内，最先被检查，不依赖 `sys.path`。

可以临时修改这个列表——比如把另一个目录加进去：

```python
import sys

sys.path.append("/path/to/my_modules")   # 追加到末尾，优先级最低
sys.path.insert(0, "/path/to/my_modules")  # 插到最前，优先级最高
```

但这种方式只对当前程序有效，且依赖本机路径，不适合作为正式的组织手段。**正式项目用“包 + 安装”或相对导入**，不要把 `sys.path.append` 当常规写法；环境变量 `PYTHONPATH` 也主要用于开发期临时使用。

### 模块找不到：ModuleNotFoundError

如果 `sys.path` 里所有目录都没有找到名为 `foo` 的模块，会抛出：

```text
ModuleNotFoundError: No module named 'foo'
```

常见原因只有几类：模块名拼错（包括大小写，模块名区分大小写）；文件和脚本不在同一个可搜索的目录；第三方库没有安装；忘了它在某个包里（应写 `from toolbox import text` 或 `import toolbox.text`，而不是直接 `import text`）。

### 同名遮蔽的坑

因为**脚本所在目录排在标准库前面**，如果你在脚本旁边新建了一个自己的 `random.py`，再写 `import random`，导入的是**你自己的文件**而不是标准库的 `random`。结果 `random.randint`、`random.choice` 全部报 `AttributeError`，而且错误信息看起来非常莫名其妙。这也是给文件命名时要避免与标准库模块同名（`random.py`、`json.py`、`email.py`、`re.py`、`copy.py`、`types.py` 等）的原因。

### 模块对象也能被缓存和重载

`sys.modules` 是一个字典，键是模块名，值是已经加载的模块对象。导入时先查它，命中就直接返回。这也意味着：

- 模块的顶层代码只执行一次，多次 `import` 得到的是**同一个模块对象**；
- 开发时如果修改了已导入的模块源码，当前进程里不会自动更新，可以用 `importlib.reload(模块对象)` 重新执行（通常在交互式调试里使用）；
- 自己验证缓存效果可以直接看 `sys.modules`：

<div class="py-run" data-py-run data-title="模块对象与 sys.modules 缓存">
<script type="text/x-python">
import sys
import math

print(math.__name__, type(math).__name__)
print("math" in sys.modules, sys.modules["math"] is math)
print(len([n for n in dir(math) if not n.startswith("_")]), "个公开名字")
</script>
</div>

前两行输出 `math module` 和 `True True`：`sys.modules["math"]` 和 `math` 指向同一个模块对象；第三行打印 `math` 模块公开名字的数量（不同 Python 版本数量略有差异）。`import sys` 放在 `import math` 之前也没关系：导入 `math` 时会自动把 `math` 登记进 `sys.modules`。

## 包（package）与 `__init__.py`

### 包是什么

当模块多了，把它们按主题放进目录里。**包**是一个以文件系统目录形式组织的模块集合，目录里放一个名为 **`__init__.py`** 的文件来标识它，并且可以有**子包**，形成和目录一致的树状层级。模块文件所在的目录就是包，前提是目录中包含初始化文件 `__init__.py`；多层包里每一层目录下都要有 `__init__.py`。

<figure class="doc-figure doc-figure--diagram">
  <img src="./package-tree.svg" alt="模块、包与库层次示意图：toolbox 目录包含 __init__.py 是包，其中 text.py 与 utils.py 是模块，fmt 是子包，含 __init__.py 与 table.py 模块；右侧给出 import toolbox.text、from toolbox.text import word_count、from toolbox.fmt.table import render_row 和 from ..text import normalize 四种写法" width="720" height="326" loading="lazy">
  <figcaption>一个 <code>.py</code> 文件是模块，带 <code>__init__.py</code> 的目录是包，包可以嵌套子包；库是一组提供某类功能的模块与包。</figcaption>
</figure>

假设我们要写一个文本处理小工具库 `toolbox`，目录结构设计为：

```text
toolbox/
├── __init__.py
├── text.py
├── utils.py
└── fmt/
    ├── __init__.py
    └── table.py
```

- `toolbox/` 是**包**（顶层包），下面的 `text.py`、`utils.py` 是它的子模块；
- `toolbox/fmt/` 是**子包**，它自己的 `__init__.py` 标识它是一个包，`table.py` 是子包里的模块；
- 用点号 `.` 表示层级：`toolbox.fmt.table`；
- `toolbox` 整个项目对外可以称为一个**库**（library）：一组能完成某类功能的模块与包。

各文件的内容大致是：

```python
# toolbox/text.py
def normalize(text):
    """去掉首尾空白并转成小写。"""
    return text.strip().lower()


def word_count(text):
    """返回文本中的单词数。"""
    return len(normalize(text).split())
```

```python
# toolbox/utils.py
def reverse(text):
    """返回反转后的文本。"""
    return text[::-1]
```

```python
# toolbox/fmt/table.py
from ..text import normalize


def render_row(cells):
    """把若干单元格清洗后用竖线拼成一行。"""
    cleaned = []
    for cell in cells:
        cleaned.append(normalize(cell))
    return " | ".join(cleaned)
```

### 导入包里的模块

有了这个包，外部代码可以这样导入：

| 写法 | 绑定到当前命名空间 | 使用方式 | 说明 |
| --- | --- | --- | --- |
| `import toolbox.text` | 顶层包名 `toolbox` | `toolbox.text.word_count(s)` | `toolbox` 与 `toolbox.text` 都会被加载 |
| `import toolbox.text as text` | `text`（指向子模块） | `text.word_count(s)` | 别名指向最末级模块 |
| `from toolbox.text import word_count` | `word_count` | `word_count(s)` | 直接使用函数名 |
| `from toolbox import text` | `text`（子模块） | `text.word_count(s)` | 也会触发子模块加载 |
| `from toolbox.fmt.table import render_row` | `render_row` | `render_row(cells)` | 用点号串联多层包 |

几点容易踩坑的地方：

- **`import toolbox` 不会自动导入所有子模块**，它只执行 `toolbox/__init__.py`；想用 `toolbox.text` 必须显式写 `import toolbox.text`（或者 `__init__.py` 里已经替你导入了它）。
- **导入 `toolbox.text` 时，会先执行 `toolbox/__init__.py`，再执行 `toolbox/text.py`**；导入 `toolbox.fmt.table` 时，会依次执行 `toolbox/__init__.py`、`toolbox/fmt/__init__.py`、`toolbox/fmt/table.py`。路径上的每一层包的初始化文件都会被运行一次。
- 导入子模块后，Python 会在父包对象上绑定一个同名属性指向该子模块（所以 `toolbox.text` 才能通过点号访问到）；但父包的 `__init__.py` 没执行完之前，不要反过来在子模块里依赖包还没准备好的东西。

### `__init__.py` 的四个作用

`__init__.py` 的内容可以为空，但它承担着几种用途：

1. **标识常规包**：告诉 Python 这个目录是一个包；每个子包目录也要有自己的 `__init__.py`。（Python 3.3 起，没有 `__init__.py` 的目录也可以作为“命名空间包”导入，但常规包、需要写初始化或导出接口时都应放这个文件。）
2. **执行包初始化**：包第一次被导入时执行一次。可以定义 `__version__`、包级常量、配置、注册子模块等。**保持精简**，不要在这里做耗时操作或依赖外部环境的 I/O，否则任何一次 `import toolbox` 都要等待。
3. **定义对外接口**：在 `__init__.py` 里把常用函数提前导出，外部就能用更短的路径导入，而且不知道（也不需要知道）它们在哪个子模块。以后调整内部文件结构，只要 `__init__.py` 的导出不变，外部代码就不用改。
4. **用 `__all__` 声明公开接口**：控制 `from toolbox import *` 导入的范围，同时向使用者明确哪些名字是稳定的公共 API。

一个推荐的 `toolbox/__init__.py` 写法：

```python
# toolbox/__init__.py
"""toolbox：简单的文本处理工具包。"""

__version__ = "0.1.0"

from .text import word_count
from .fmt.table import render_row

__all__ = ["word_count", "render_row", "__version__"]
```

这样外部代码可以很简洁地使用：

```python
import toolbox
from toolbox import word_count, render_row

print(toolbox.__version__)                       # 0.1.0
print(word_count("  MoYu  DianZhang "))          # 2
print(render_row(["  A ", "B  "]))               # a | b
```

用 `dir(包名)` 可以查看包里的名字，用 `包.__all__` 可以看它公开了哪些接口。注意 `__init__.py` 导入子模块时子模块的顶层代码也会执行，因此它同样不应该做耗时初始化；如果 `__init__.py` 里导入的模块又反过来 `from toolbox import ...`，还可能引发循环导入（下面会讲）。

### 相对导入与绝对导入

在**包内部**的模块之间互相引用时，可以用**相对导入**：一个点 `.` 表示当前包，两个点 `..` 表示上一级包。

例如 `toolbox/fmt/table.py` 想复用 `toolbox/text.py` 里的 `normalize` 函数：

```python
# toolbox/fmt/table.py
from ..text import normalize    # .. 回到 toolbox，再取 text 模块

def render_row(cells):
    ...
```

也可以写**绝对导入** `from toolbox.text import normalize`，两种写法在这里都能工作。相对导入的好处是包改名或整体移动时不用改内部代码；缺点是层级多了以后 `..` 不够直观。PEP 8 总体上推荐绝对导入，小型紧密的包内部用相对导入也很常见；初学阶段优先写绝对导入。

关于相对导入有两个必知的限制：

- **相对导入只能在包内的模块中使用**。如果直接运行 `python toolbox/text.py` 或者 `python toolbox/fmt/table.py`，该文件会被当作顶层脚本（`__name__ == "__main__"`），没有“所属的包”，写相对导入会报 `ImportError: attempted relative import with no known parent package`。
- 正确的运行方式是把模块当作包的一部分用 **`-m`** 参数执行：`python -m toolbox.text` 或 `python -m toolbox.fmt.table`。此时 Python 会把当前目录当作起点，按模块路径找到它，包的上下文就完整了。常见的 `python -m pip install ...`、`python -m http.server` 也是这个用法（后续项目里还会看到 `python -m unittest` 等）。

### 循环导入

如果 `a.py` 顶层写 `from b import B`，而 `b.py` 顶层又写 `from a import A`，导入 `a` 时就会出问题：`a` 执行到一半转身去导入 `b`，`b` 又要从还没执行完的 `a` 里取 `A`，于是报：

```text
ImportError: cannot import name 'A' from partially initialized module 'a' (most likely due to a circular import)
```

常见解决方式有三种：把两个模块都需要的东西抽到第三个模块（比如 `common.py`）里；把其中一处 `import` 移到函数内部延迟导入；或改成 `import a` 只导入模块对象、在真正使用时再访问属性。设计包时保持**单向依赖**（`text` 不依赖 `fmt`，`fmt` 可以依赖 `text`）是最根本的办法。

## 标准库、第三方库与虚拟环境

### 标准库：随 Python 自带

标准库（Standard Library）是 Python 安装包里自带的一组模块和包，**不需要安装**，直接 `import` 就能用。前文已经用过 `math`、`statistics`、`sys`、`json`、`functools`、`abc`、`copy`；下面这些模块也很常用：

| 模块 | 主要功能 |
| --- | --- |
| `sys` | 访问解释器与运行环境，如 `sys.path`、`sys.argv`、`sys.stdin/stdout` |
| `os` | 操作系统接口，如路径、环境变量、目录操作 |
| `time` / `datetime` | 时间获取、休眠、日期时间计算 |
| `random` | 随机数、随机抽样、打乱顺序 |
| `collections` | 额外数据结构，如 `Counter`、`deque`、`defaultdict`、`namedtuple` |
| `itertools` / `functools` | 迭代工具与函数式工具，如 `chain`、`groupby`、`partial`、`lru_cache` |
| `re` | 正则表达式（后续章节会专门讲） |
| `json` / `csv` | 读写 JSON 与 CSV 数据 |
| `pathlib` / `fileinput` | 面向对象的路径操作、逐行遍历多个文件 |
| `copy` | 浅拷贝与深拷贝 |

内置函数（`len`、`print`、`sorted`、`open`、`int` 等）属于 `builtins` 模块，Python 启动时自动加载，不用写 `import`。

<div class="py-run" data-py-run data-title="使用标准库 json">
<script type="text/x-python">
import json

data = {"name": "小满", "mood": "摸鱼中"}
text = json.dumps(data, ensure_ascii=False)
print(text)
print(json.loads(text)["mood"])
</script>
</div>

输出 `{"name": "小满", "mood": "摸鱼中"}` 和 `摸鱼中`：`json.dumps` 把字典序列化成 JSON 字符串，`json.loads` 再把它解析回 Python 对象。`json` 是标准库，任何装了 Python 的机器都能直接导入。

### 第三方库与 pip

**第三方库**是由其他开发者或组织编写、发布到 **PyPI**（Python Package Index）等仓库的包，需要用自己的包管理器安装后才能导入。Python 官方推荐的工具是 **pip**，常用的命令：

```powershell
pip install requests                 # 安装最新版本
pip install requests==2.32.3         # 安装指定版本
pip install --upgrade requests       # 升级
pip list                             # 查看已安装的库
pip show requests                    # 查看某个库的信息与依赖
pip uninstall requests               # 卸载
pip freeze > requirements.txt        # 导出当前环境的依赖清单
pip install -r requirements.txt      # 按清单重建环境
```

安装时写的是**发行包名**，代码里 `import` 的却可能是另一个名字，这是初学者常遇到的困惑：

| 安装命令里的名字 | 代码里的导入名 |
| --- | --- |
| `pip install pillow` | `import PIL` |
| `pip install beautifulsoup4` | `import bs4` |
| `pip install scikit-learn` | `import sklearn` |
| `pip install opencv-python` | `import cv2` |
| `pip install requests` | `import requests` |

所以遇到 `ModuleNotFoundError` 时，除了看有没有安装，还要确认**导入名**是否写对。安装了第三方库之后，用法和标准库一样，例如（需要先 `pip install requests`，以下代码请在安装了 requests 并且能联网的本机环境运行）：

```python
import requests

r = requests.get("https://example.com")
print(r.status_code)       # 200
```

> 本页的在线运行环境没有预装 `requests`，上面的示例无法在线运行；想在自己电脑上试，需要先安装并配置好环境。

如果访问 PyPI 较慢，可以临时换国内镜像源，例如：

```powershell
pip install -i https://pypi.tuna.tsinghua.edu.cn/simple requests
```

### 虚拟环境：每个项目一套独立的依赖

想象一下：项目 A 需要 `requests 2.31`，项目 B 需要最新的 `requests 2.32`，而 `pip install` 默认装到 Python 的全局 `site-packages`。几个项目用同一个解释器时，无论装哪个版本，另一个项目都可能被弄坏。**虚拟环境**（virtual environment）为每个项目创建一个独立的 `site-packages` 目录，互不干扰。

```powershell
python -m venv .venv                     # 在当前项目目录创建虚拟环境 .venv
.\.venv\Scripts\Activate.ps1             # Windows PowerShell 激活
```

```bash
python3 -m venv .venv                    # macOS / Linux 创建
source .venv/bin/activate                # 激活
```

激活后命令行前面会出现 `(.venv)`，此时的 `python` 和 `pip` 都指向这个虚拟环境，`pip install` 的包只装进 `.venv` 里；用 `deactivate` 退出，回到系统环境。本仓库的 `web/` 目录就是这样做的：`preview.ps1` 首次运行会创建 `web/.venv/` 并安装 `zensical`，不污染你电脑上其他 Python 项目。换一台机器时，凭 `requirements.txt` 执行 `pip install -r requirements.txt` 就能重建同样的依赖环境（虚拟环境目录本身不用提交到版本库）。

### 与 C++、Java 的对比

| 对比项 | Python | Java | C++ |
| --- | --- | --- | --- |
| 组织单位 | 模块（`.py` 文件）、包（目录 + `__init__.py`） | 包（`package`，目录）里的类（`.java`） | 头文件 `.h` + 源文件 `.cpp`（C++20 引入 modules） |
| 导入语句 | `import math`、`from math import sqrt` | `import java.util.List;` | `#include <cmath>`、`using namespace std;` |
| 导入的含义 | 运行时加载模块对象、执行顶层代码一次并缓存 | 编译期给类起短名字，不会执行代码 | 预处理阶段把被包含文件的文本原样复制进来 |
| 命名空间 | 每个模块有自己的命名空间；`模块.名字` | 包名 + 类名 | `namespace`、`using` 声明 |
| 查找路径 | `sys.path` | classpath / module path | 编译器 include 路径、链接器库路径 |
| 访问控制 | 约定 `_名字` 内部使用；`__all__` 控制星号导入 | `public`、包访问权限等由编译器检查 | 头文件决定对外声明，`static`/匿名命名空间限定内部链接 |

三个最值得记住的差异：

1. **C++ 的 `#include` 是文本替换**：`#include <cmath>` 相当于把 `cmath` 里的声明直接粘贴到当前位置，所以容易出现重复定义、命名冲突，需要头文件保护（`#pragma once`）和命名空间；Python 的 `import` 加载的是一个**有独立命名空间的模块对象**，不会把源码文本混进当前文件。
2. **Java 的 `import` 只是简化类名**：`import java.util.List;` 告诉编译器后面写的 `List` 指 `java.util.List`，类由类加载器在需要时加载，`import` 语句本身不执行用户代码；Python 的 `import` 会**执行模块顶层代码**并缓存，所以模块顶层不要写耗时操作，`if __name__ == "__main__":` 也是为此而存在。
3. **Python 的模块是代码组织的第一级单位**：一个 `.py` 文件就是一个模块，里面可以同时有多个函数和类；包只是带 `__init__.py` 的目录。Java 的程序文件通常以类为单位，包是类的容器。

## 常见误解

- **“`import toolbox` 会把包里所有模块都导入”**：不会。`import toolbox` 只执行 `toolbox/__init__.py`；要用子模块必须显式写 `import toolbox.text` 或 `from toolbox import text`，除非 `__init__.py` 已经导入了它。
- **“导入模块每次都会重新执行一遍模块代码”**：不会。第一次导入时执行并缓存到 `sys.modules`，后续导入直接取缓存；这也是为什么多次 `import` 得到同一个模块对象。
- **“`from 模块 import *` 只是少打字，没坏处”**：它会污染当前命名空间、覆盖同名名字、让名字来源变得不可追踪；只应用在交互式试验里，正式代码用 `import` 或显式导入。
- **“`__init__.py` 必须是空的”**：内容可以为空，但也可以放 `__version__`、导出常用接口、定义 `__all__`；关键是保持轻量，别在导入包时执行耗时操作。
- **“装了 `pip install pillow` 就能 `import pillow`”**：安装名与导入名不一定相同，Pillow 的导入名是 `PIL`；应以库的文档和 `pip show` 信息为准。

## 小结

| 主题 | 关键写法 | 要点 |
| --- | --- | --- |
| 模块 | 一个 `.py` 文件；模块名去后缀 | 顶层定义成为模块属性；模块是 `module` 对象，有 `__name__`、`__doc__`、`__file__` |
| 执行机制 | 首次导入执行顶层代码一次，存入 `sys.modules` | 之后再导入直接取缓存；顶层别放耗时操作 |
| `__name__` | `if __name__ == "__main__":` | 直接运行时为 `"__main__"`，被导入时为模块名 |
| 导入写法 | `import 模块 [as 别名]`、`from 模块 import 名字 [as 别名]` | `import` 绑定模块对象，`from...import` 绑定成员名字；不滥用 `from ... import *` |
| 搜索路径 | `sys.path` | 脚本目录 → PYTHONPATH → 标准库 → site-packages；内置模块最先；找不到抛 `ModuleNotFoundError` |
| 包 | 带 `__init__.py` 的目录，可嵌套子包 | 用点号连接层级 `toolbox.fmt.table`；导入子模块会先执行路径上各包的 `__init__.py` |
| `__init__.py` | 初始化、导出接口、`__all__` | 标识包、执行一次、对外简化导入；保持精简 |
| 相对导入 | `from .text import ...`、`from ..text import ...` | 仅包内可用；用 `python -m 包.模块` 运行，不要直接运行包内文件 |
| 标准库与第三方库 | `import` / `pip install` | 标准库自带；第三方库从 PyPI 安装，注意安装名与导入名可能不同 |
| 虚拟环境 | `python -m venv .venv` + 激活 | 每个项目独立依赖；`requirements.txt` 记录依赖便于重建 |

到这里，Python 的三件基础装备——语言基础（第 1 单元）、面向对象与软件工程思想（2.1–2.4）、模块与库（2.5）——就齐了。下一节用一套单元测试检验你对面向对象、函数式三思想和模块导入的掌握程度；之后的高级语法特性（迭代器、生成器、装饰器、异常、异步）和高级应用会建立在这些内容之上。

## 【名词解释】

**1.** 模块、包、库

??? question "名词解释 1 参考答案"
    **模块（module）**：Python 中以 `.py` 文件为单位的代码组织单元，文件名去掉后缀就是模块名。模块里定义的变量、函数、类在导入后成为它的属性；模块本身也是对象，类型为 `module`，有 `__name__`、`__doc__`、`__file__` 等属性。模块第一次被导入时执行顶层代码一次并缓存到 `sys.modules`。

    **包（package）**：以目录形式组织的一组模块。目录中含有 `__init__.py` 文件（常规包），可以包含子包，形成与文件系统一致的树状层级；模块之间用点号连接，如 `toolbox.fmt.table`。导入子模块时会依次执行路径上各层包的 `__init__.py`。（Python 3.3+ 无 `__init__.py` 的目录也可作为命名空间包导入，但常规包仍会提供 `__init__.py`。）

    **库（library）**：一组完成某类功能的模块与包的集合。Python 自带的标准库（如 `math`、`statistics`、`json`、`re`）无需安装；第三方库（如 `requests`、`numpy`）需要从 PyPI 用 `pip install` 安装后导入。注意库的安装名与导入名可能不同，如 `pip install pillow` 对应 `import PIL`。

**2.** `import` 与 `from ... import ...`、`from ... import *`

??? question "名词解释 2 参考答案"
    **`import 模块名`**：查找、加载（执行模块顶层代码一次）模块，并把**模块对象**绑定到当前命名空间的名字上。之后必须通过 `模块名.成员` 访问，如 `import math` 后写 `math.sqrt(16)`。`import math as m` 给模块起别名；无论取什么名字，绑定的都是同一个模块对象。

    **`from 模块名 import 名字`**：导入模块，同时把模块里的**指定名字**直接绑定到当前命名空间，之后可以不加模块前缀地使用，例如 `from math import sqrt` 后写 `sqrt(16)`；也支持多个名字（逗号分隔）和别名（`as`）。优点是简短，缺点是名字来源不明显，可能与当前已有名字冲突。

    **`from 模块名 import *`**：把模块中所有公开名字（未定义 `__all__` 时为不以 `_` 开头的名字）一次性导入当前命名空间。写起来省事，但会污染命名空间、可能静默覆盖已有变量、难以追踪名字来源、编辑器也不易静态分析，**不推荐在正式代码中使用**，仅适合交互式试验。模块作者可以用 `__all__` 明确星号导入时暴露哪些名字，也用于声明公共接口。

**3.** `__init__.py`、`__name__` 与 `if __name__ == "__main__":`

??? question "名词解释 3 参考答案"
    **`__init__.py`**：包目录中的初始化文件，内容可以为空。作用有四个：① 标识目录为常规包（每个子包也要有）；② 包第一次被导入时执行一次，可定义 `__version__`、常量、配置等轻量初始化；③ 在包这一层导出常用接口，如 `from .text import word_count`，让外部可以写 `from toolbox import word_count`；④ 定义 `__all__`，声明 `from toolbox import *` 时公开的名字。它应保持精简，避免耗时操作，否则每次导入包都要等待。

    **`__name__`**：每个模块都有的内置属性，值是模块的导入名；当文件作为脚本直接运行时，它的值是 `"__main__"`。

    **`if __name__ == "__main__":`**：模块中常见的判断。直接运行该文件时条件成立，里面的代码执行（通常放测试、演示、命令行入口）；被其他模块导入时条件不成立，这些代码不执行，模块只提供定义。它让同一个文件既能当模块复用，也能当脚本独立运行。

**4.** `sys.path`、虚拟环境

??? question "名词解释 4 参考答案"
    **`sys.path`**：Python 解释器保存的模块搜索路径列表，`import` 时按顺序查找，找到即停。常见顺序：脚本所在目录（或交互式环境的当前目录）、`PYTHONPATH` 环境变量列出的目录、标准库目录、第三方库目录 `site-packages`；内置模块在查路径之前就先被识别。可以用 `sys.path` 查看，也可以临时 `append`/`insert`，但正式项目应通过包、安装或相对导入组织，而不是永久修改它。因为脚本目录排在标准库前面，自己写的同名文件（如 `random.py`）会遮蔽标准库模块。

    **虚拟环境（virtual environment）**：为一个项目单独创建 Python 运行环境的目录（如 `.venv`），拥有独立的 `site-packages`，避免不同项目对第三方库版本的依赖冲突。用 `python -m venv .venv` 创建，Windows 用 `.\.venv\Scripts\Activate.ps1` 激活，macOS/Linux 用 `source .venv/bin/activate` 激活，`deactivate` 退出。激活后 `pip install` 装入当前虚拟环境；用 `pip freeze > requirements.txt` 记录依赖，换机器后 `pip install -r requirements.txt` 即可重建。

**5.** 相对导入与绝对导入、循环导入

??? question "名词解释 5 参考答案"
    **绝对导入**：从包的最顶层写完整路径，例如 `from toolbox.text import word_count`、`import toolbox.fmt.table`，无论从哪个文件导入都清晰明确。PEP 8 总体上推荐绝对导入。

    **相对导入**：在包内部的模块中，用 `.` 表示当前包、`..` 表示上一级包来引用同级或上级模块，例如 `from .text import normalize`、`from ..utils import helper`。优点是不依赖包名、包整体改名或移动时内部不用改；限制是只能在包内模块中使用，直接运行包内文件会报 `attempted relative import with no known parent package`，应改用 `python -m 包.模块` 运行。

    **循环导入**：两个模块在顶层互相导入（a 导入 b、b 又导入 a）导致其中一个模块尚未执行完就要提供名字，典型报错为 `ImportError: cannot import name ... from partially initialized module ... (most likely due to a circular import)`。解决方法包括把公共部分抽到第三个模块、把一处导入移到函数内部延迟导入、只用 `import 模块` 而不在顶层导入具体名字，以及从设计上保持依赖单向。

## 【选择题】

**1.** 下列关于模块、包和库的说法，正确的是？

- A. 一个 `.py` 文件就是一个模块，模块名是去掉 `.py` 后缀的文件名
- B. 任何目录都可以直接作为常规包，不需要 `__init__.py`
- C. `import toolbox` 会自动执行 `toolbox` 包下所有子模块的顶层代码
- D. `pip install pillow` 之后，代码里应写 `import pillow`

??? question "第 1 题参考答案与解析"
    **A**。

    - **A 正确**：Python 以 `.py` 文件为模块单位，`text.py` 的模块名是 `text`。
    - **B 错误**：常规包目录中需要 `__init__.py` 来标识并完成初始化；每个子包目录也需要自己的 `__init__.py`。Python 3.3+ 虽然没有 `__init__.py` 的目录可作为命名空间包导入，但说“任何目录都可以直接作为常规包、不需要 `__init__.py`”不成立。
    - **C 错误**：`import toolbox` 只执行 `toolbox/__init__.py`，不会自动导入所有子模块；访问 `toolbox.text` 需要显式 `import toolbox.text` 或 `from toolbox import text`（或由 `__init__.py` 提前导入）。
    - **D 错误**：Pillow 的安装名是 `pillow`，导入名是 `PIL`，应写 `from PIL import Image` 或 `import PIL`。

**2.** 执行下面代码后，输出是？

```python
import math as m
from statistics import mean as avg

print(m.floor(3.8), avg([1.0, 2.0, 3.0]))
```

- A. `3 2.0`
- B. `4 2.0`
- C. `3 6.0`
- D. 报错：`m` 和 `avg` 都不是模块名

??? question "第 2 题参考答案与解析"
    **A（`3 2.0`）**。

    `import math as m` 把 `math` 模块对象绑定到别名 `m`，`m.floor(3.8)` 向下取整得 `3`。`from statistics import mean as avg` 把 `statistics` 里的 `mean` 函数取出来绑定到别名 `avg`，`avg([1.0, 2.0, 3.0])` 求均值得 `2.0`。`as` 既可以给模块起别名，也可以给 `from...import` 导入的成员起别名，但绑定的对象不同：前者是模块，后者是函数。

**3.** （多选）关于 `from 模块 import *` 和 `__all__`，下列说法正确的是？

- A. `from wordstats import *` 会导入 `wordstats` 中所有不以单个下划线开头的名字（在未定义 `__all__` 时）
- B. 如果 `wordstats.py` 定义了 `__all__ = ["word_count"]`，`from wordstats import *` 只导入 `word_count`
- C. 即使定义了 `__all__`，`from wordstats import char_count` 仍然可以显式导入 `char_count`
- D. `from 模块 import *` 是 PEP 8 推荐的标准导入方式
- E. 在大型项目中滥用 `from 模块 import *` 可能覆盖已有的同名变量，导致难以排查的问题

??? question "第 3 题参考答案与解析"
    **A、B、C、E**。

    - **A 正确**：未定义 `__all__` 时，`import *` 导入模块中所有不以 `_` 开头的名字（包括导入到该模块里的其他模块名字，如果它们不以下划线开头）。
    - **B 正确**：定义了 `__all__` 后，`import *` 只导入 `__all__` 列出的名字。
    - **C 正确**：`__all__` 只约束星号导入，显式写名字的 `from wordstats import char_count` 不受限制。
    - **D 错误**：PEP 8 明确不推荐通配符导入（wildcard import），因为它让命名空间里出现哪些名字变得不清楚；正式代码应使用 `import 模块` 或显式 `from 模块 import 名字`。
    - **E 正确**：星号导入会把一堆名字塞进当前命名空间，重名时静默覆盖，读代码的人也看不出某个名字来自哪个模块，调试困难。

**4.** 文件 `wordstats.py` 内容如下，另一个文件 `main.py` 中写 `import wordstats` 并运行 `python main.py`，输出是？

```python
# wordstats.py
print("__name__ =", __name__)

def word_count(text):
    return len(text.split())

if __name__ == "__main__":
    print("直接运行")
else:
    print("被导入")
```

- A. 只输出 `__name__ = __main__` 和 `直接运行`
- B. 只输出 `__name__ = wordstats` 和 `被导入`
- C. 先输出 `__name__ = __main__`，再输出 `被导入`
- D. 什么都不输出，因为 `main.py` 没有调用 `wordstats` 里的函数

??? question "第 4 题参考答案与解析"
    **B（`__name__ = wordstats` 和 `被导入`）**。

    `main.py` 中的 `import wordstats` 会执行 `wordstats.py` 的顶层代码一次。因为 `wordstats.py` 是被导入而不是直接运行，所以 `__name__` 的值是模块名 `"wordstats"`；顶层第一行 `print` 会执行，`if` 条件不成立，走 `else` 分支输出 `被导入`。`def word_count` 只是定义了函数，不会产生输出，也不会被自动调用。若直接运行 `python wordstats.py`，`__name__` 才是 `"__main__"`，输出 `直接运行`。这正是 `if __name__ == "__main__":` 用来区分“直接运行”与“被导入”的原理。

**5.** （多选）关于 `__init__.py` 与包，下列说法正确的是？

- A. 子包目录 `toolbox/fmt/` 也需要自己的 `__init__.py`
- B. `__init__.py` 中写 `from .text import word_count` 后，外部可以直接 `from toolbox import word_count`
- C. 导入 `toolbox.fmt.table` 时，会依次执行 `toolbox/__init__.py`、`toolbox/fmt/__init__.py`、`toolbox/fmt/table.py`
- D. 为了加快加载，应该把读取大文件、下载数据等初始化操作都写进 `__init__.py`
- E. `__all__` 定义在 `__init__.py` 中可以控制 `from toolbox import *` 导入哪些名字

??? question "第 5 题参考答案与解析"
    **A、B、C、E**。

    - **A 正确**：每个子包目录都是独立的包层级，需要有自己的 `__init__.py`。
    - **B 正确**：`__init__.py` 里把子模块的 `word_count` 导入到包命名空间后，它就成为包的属性，外部可以写 `from toolbox import word_count`，而不必知道它在 `text` 子模块里。
    - **C 正确**：导入 `toolbox.fmt.table` 会沿路径依次执行各层包的 `__init__.py`，最后执行目标模块；每一层都只执行一次。
    - **D 错误**：`__init__.py` 在包每次首次导入时都会执行，写耗时 I/O 会让所有 `import toolbox` 的操作变慢甚至失败，应该保持轻量。
    - **E 正确**：`__all__` 列表规定 `from toolbox import *` 时导出哪些名字，同时也是对外公开接口的声明。

**6.** 包结构为 `toolbox/text.py` 与 `toolbox/fmt/table.py`，`table.py` 开头写了下面的导入。下列说法正确的是？

```python
# toolbox/fmt/table.py
from ..text import normalize
```

- A. 总是报错，因为 `text.py` 不在 `fmt` 目录里
- B. 通过 `import toolbox.fmt.table` 或 `python -m toolbox.fmt.table` 运行时可正常工作；直接运行 `python toolbox/fmt/table.py` 会报 `ImportError: attempted relative import with no known parent package`
- C. 只有把 `text.py` 复制到 `fmt/` 目录下才能工作
- D. `..` 表示当前包，`.` 表示项目根目录

??? question "第 6 题参考答案与解析"
    **B**。

    在包内，**一个点 `.` 表示当前包，两个点 `..` 表示上一级包**。`table.py` 位于包 `toolbox.fmt` 中，当前包是 `toolbox.fmt`，上一级包是 `toolbox`，所以 `from ..text import normalize` 会找到 `toolbox/text.py` 并导入 `normalize`。只要以**包内模块**的身份导入它（例如 `import toolbox.fmt.table`，或用 `python -m toolbox.fmt.table` 运行），包的上下文完整，导入成功。

    但如果直接运行 `python toolbox/fmt/table.py`，该文件被当作顶层脚本（`__name__ == "__main__"`），不属于任何包，相对导入不知道“上一级包”是谁，就会抛出 `ImportError: attempted relative import with no known parent package`。所以 **A、C 错误**（相对导入不需要复制文件，只要按包的方式导入或运行）；**D 错误**（`.` 是当前包，`..` 是上一级包，`.` 不是根目录）；正确写法就是 B 描述的两种情况。

**7.** 下面代码的输出是？

```python
import sys
import json

print(__name__)
print("json" in sys.modules, type(json).__name__)
```

运行方式为网页中直接运行该脚本（作为主程序）。

- A. `__main__` 换行后 `True module`
- B. `json` 换行后 `True module`
- C. `__main__` 换行后 `False module`
- D. 报错：`json` 没有导入

??? question "第 7 题参考答案与解析"
    **A（`__main__` 换行后 `True module`）**。

    脚本被直接运行，`__name__` 是 `"__main__"`。`import json` 加载模块后立刻把它登记到 `sys.modules` 字典，所以 `"json" in sys.modules` 为 `True`；`type(json).__name__` 是 `"module"`。选项 B 错在把 `__name__` 当成了当前导入的最后一个模块名；只有被 `import` 的模块，`__name__` 才是模块名。选项 C 错在以为 `sys.modules` 里没有 `json`——模块加载完成后会立即缓存。

## 【简答题】

**问题1**：模块被 `import` 时发生了什么？为什么模块顶层代码只执行一次？`if __name__ == "__main__":` 有什么作用？

??? question "问题 1 参考答案"
    **导入时的过程**：

    1. **查缓存**：先检查 `sys.modules` 字典里是否已有该模块名，命中就直接取已加载的模块对象返回；
    2. **查找**：未命中时按顺序查找——内置模块、`sys.path` 中的脚本目录/当前目录、`PYTHONPATH`、标准库目录、`site-packages`；都找不到抛 `ModuleNotFoundError`；
    3. **创建并执行**：创建模块对象，把它登记到 `sys.modules`，然后执行模块顶层代码一次（`def`、`class`、常量以及所有不在函数里的语句都会执行）；
    4. **绑定**：根据导入写法把模块对象或模块里的指定名字绑定到当前命名空间；对于包，会先依次执行路径上各层包的 `__init__.py`。

    **只执行一次的原因**：第一次执行的结果（模块对象）被缓存到 `sys.modules` 中，之后 `import` 同一模块直接命中缓存，不会重新查找和重新执行。因此多次 `import` 得到的是同一个模块对象，也意味着模块顶层有副作用的代码（打印、读写文件）只会发生一次，但导入时会拖慢速度——所以顶层只放定义和轻量常量，测试、演示代码放在 `if` 里。

    **`if __name__ == "__main__":` 的作用**：模块的 `__name__` 在直接运行该文件时是 `"__main__"`，被导入时是模块名。这个判断把“直接运行才执行的演示、测试或命令行入口”保护起来：作为脚本运行时执行，被别的模块导入时不执行，从而让同一个文件既可以被复用为模块，也可以独立运行。也可以在模块内写 `python -m toolbox.text` 以模块身份运行包内文件。

**问题2**：`import 模块`、`from 模块 import 名字` 和 `from 模块 import *` 有什么区别？为什么不推荐星号导入？`__all__` 起什么作用？

??? question "问题 2 参考答案"
    - **`import 模块`**：加载模块并把**模块对象**绑定到当前命名空间，之后用 `模块名.成员` 访问，例如 `import math; math.sqrt(16)`。可用 `as` 起别名。命名空间清晰，能一眼看出每个名字属于哪个模块，是 PEP 8 推荐的主要写法。
    - **`from 模块 import 名字`**：把模块中的指定名字（函数、类、常量等）直接绑定到当前命名空间，之后不加前缀即可使用；支持多个名字和 `as` 起别名。缺点是读代码时名字来源不够直观，可能与已有名称冲突。常用于长度较长的常用名或明确要用的几个名字。
    - **`from 模块 import *`**：把模块中所有公开名字（未定义 `__all__` 时是不以 `_` 开头的名字）一次性导入当前命名空间。

    **不推荐星号导入的原因**：① 命名空间被大量未知名字污染，容易与当前文件已有变量、函数或其他模块导入的名字冲突并静默覆盖；② 读代码时不知道某个名字来自哪里，编辑器和静态分析工具也难以补全和检查；③ 多个模块都有同名函数时无法区分；④ 模块新增/删除公开名字时，依赖它的代码行为可能悄然变化。它只适合交互式临时试验。

    **`__all__` 的作用**：模块或包中定义的字符串列表，指定 `from 模块 import *` 时导出哪些名字。未定义时导出所有非下划线开头的名字；定义后只导出列表中的名字。它还可以作为“公开接口清单”，明确告诉使用者哪些名字是稳定的对外 API，哪些是内部实现。`__all__` 不影响显式导入某个名字。

**问题3**：如何组织一个包？`toolbox` 包有 `text.py`、`utils.py` 和子包 `fmt/table.py`，说明目录结构、`__init__.py` 的写法以及外部怎样导入。

??? question "问题 3 参考答案"
    **目录结构**：

    ```text
    toolbox/
    ├── __init__.py
    ├── text.py
    ├── utils.py
    └── fmt/
        ├── __init__.py
        └── table.py
    ```

    `toolbox/` 与 `toolbox/fmt/` 下都要有 `__init__.py`，每个模块文件名符合小写标识符规范；模块名用点号连接层级：`toolbox.text`、`toolbox.fmt.table`。

    **`__init__.py` 写法**（可以保持精简并导出常用接口）：

    ```python
    """toolbox：简单的文本处理工具包。"""

    __version__ = "0.1.0"

    from .text import word_count
    from .fmt.table import render_row

    __all__ = ["word_count", "render_row", "__version__"]
    ```

    `toolbox/text.py` 定义 `word_count(text)`、`normalize(text)`，`toolbox/utils.py` 定义 `reverse(text)`，`toolbox/fmt/table.py` 定义 `render_row(cells)`；子包里的模块需要复用其他模块时，可用相对导入，例如 `table.py` 里 `from ..text import normalize`（`..` 回到 `toolbox` 包）或绝对导入 `from toolbox.text import normalize`。

    **外部导入方式**：

    - `import toolbox` 然后 `toolbox.word_count("hello world")`、`toolbox.__version__`；
    - `from toolbox import word_count, render_row`；
    - `import toolbox.text` 然后 `toolbox.text.word_count("hello world")`（注意 `import toolbox` 本身不会自动加载 `text` 子模块）；
    - `from toolbox.fmt.table import render_row`；
    - 导入 `toolbox.fmt.table` 时，会依次执行 `toolbox/__init__.py`、`toolbox/fmt/__init__.py` 和 `table.py` 的顶层代码。

    若要让 `toolbox` 能被任意目录的脚本导入，可在项目根目录用虚拟环境安装（`pip install -e .`，配置 `pyproject.toml`），或在开发时通过包所在目录进入 `sys.path`/`PYTHONPATH`；不要依赖在包内部手工改 `sys.path`。

**问题4**：什么是虚拟环境？为什么需要它？如何用 `pip` 与 `requirements.txt` 管理第三方库？

??? question "问题 4 参考答案"
    **虚拟环境**：用 `python -m venv .venv` 创建的独立 Python 运行环境目录，内部有独立的解释器入口和 `site-packages`。创建后用激活脚本启用（Windows：`.\.venv\Scripts\Activate.ps1`；macOS/Linux：`source .venv/bin/activate`），激活后命令行提示符出现 `(.venv)`，此后的 `python`、`pip` 都作用于这个环境，`deactivate` 退出。

    **为什么需要**：不同项目可能依赖同一个库的不同版本（例如项目 A 要 `requests 2.31`，项目 B 要 `requests 2.32`），如果全部装在全局环境里会互相破坏；此外系统 Python 的全局包通常需要管理员权限，也不便于复现。虚拟环境让每个项目有独立的依赖集合，互不影响，删除项目目录即可清理，也方便记录和重建。

    **pip 与 requirements.txt**：

    - `pip install 包名` 安装最新版，`pip install 包名==版本号` 安装指定版本，`pip uninstall 包名` 卸载，`pip list` 查看当前环境已安装的包，`pip show 包名` 查看详情与依赖。
    - `pip freeze > requirements.txt` 把当前环境的依赖及精确版本导出到清单；
    - 换机器或重新部署时，先创建并激活虚拟环境，再 `pip install -r requirements.txt` 重建同样的依赖。
    - 注意安装名与导入名可能不同（`pip install pillow` 对应 `import PIL`），以文档为准；国内网络慢可用 `-i` 指定镜像源，如 `pip install -i https://pypi.tuna.tsinghua.edu.cn/simple requests`。

## 【代码填空】

**1.** 补全导入语句。需要补全 **3 处 `___`**，使程序输出：

```text
3 3.0 3 24
```

其余代码已锁定：

<div class="py-run" data-py-run data-title="代码填空：import 的三种写法" data-py-answer>
<script type="text/x-python">
___ math                              # ① 导入整个 math 模块
from statistics ___ mean, median      # ② 从 statistics 导入指定名字
from math import factorial ___ fact   # ③ 给 factorial 起别名 fact

print(math.floor(3.8), mean([2.0, 4.0]), median([1, 3, 9]), fact(4))
</script>
<script type="text/x-python" data-py-answer>
import math
from statistics import mean, median
from math import factorial as fact

print(math.floor(3.8), mean([2.0, 4.0]), median([1, 3, 9]), fact(4))
</script>
</div>

??? question "代码填空 1 参考答案与解析"
    **三处答案**：

    1. `___ math` 填 **`import`**：导入整个 `math` 模块，把模块对象绑定到名字 `math`，后面才能写 `math.floor(3.8)`（得 `3`）；
    2. `from statistics ___ mean, median` 填 **`import`**：`from 模块 import 名字` 结构，把 `mean` 和 `median` 两个函数直接绑定到当前命名空间；`mean([2.0, 4.0])` 得 `3.0`，`median([1, 3, 9])` 得 `3`；
    3. `factorial ___ fact` 填 **`as`**：给导入的名字起别名，之后 `fact(4)` 调用 `factorial(4)` 得 `24`。

    输出 `3 3.0 3 24`。

    **要点**：

    - `from ... import name1, name2` 一次可以导入多个名字，用逗号分隔；
    - `import 模块 as 别名` 和 `from 模块 import 名字 as 别名` 的 `as` 用法相同，但绑定的对象不同（前者是模块，后者是成员）；
    - 注意 `math.floor` 返回整数 `3`，`statistics.mean` 对浮点列表返回浮点 `3.0`，`statistics.median` 对奇数个整数返回中间那个整数 `3`。

**2.** 补全模块执行与缓存相关的代码。需要补全 **3 处 `___`**，使程序输出：

```text
__name__ = __main__
math module
math 在缓存中: True
```

其余代码已锁定：

<div class="py-run" data-py-run data-title="代码填空：导入 sys、__main__ 与 sys.modules" data-py-answer>
<script type="text/x-python">
import ___                              # ① 导入提供 sys.modules 的模块
import math

print("__name__ =", ___ )                # ② 判断直接运行时 __name__ 的值
print(___.__name__, type(math).__name__)   # ③ 打印模块自身记录的模块名
print("math 在缓存中:", "math" in sys.modules)
</script>
<script type="text/x-python" data-py-answer>
import sys
import math

print("__name__ =", __name__)
print(math.__name__, type(math).__name__)
print("math 在缓存中:", "math" in sys.modules)
</script>
</div>

??? question "代码填空 2 参考答案与解析"
    **三处答案**：

    1. `import ___` 填 **`sys`**：`sys.modules` 是保存已导入模块的缓存字典，必须由 `sys` 模块提供；后面第三行输出用到了 `sys.modules`；
    2. `print("__name__ =", ___)` 填 **`__name__`**：直接运行的脚本中 `__name__` 的值是 `"__main__"`，所以输出 `__name__ = __main__`；如果填字符串 `"__main__"` 虽然输出一样，但没有真正演示 `__name__` 变量，不算正确；
    3. `print(___.__name__, ...)` 填 **`math`**：模块对象的 `__name__` 属性记录模块的名字 `"math"`，`type(math).__name__` 是 `"module"`，输出 `math module`。

    最后一行 `"math" in sys.modules` 为 `True`：`import math` 加载模块后会立刻把它登记到缓存中，之后任何地方再次 `import math` 都直接取缓存，不会重新执行模块顶层代码。这三行也说明了如何查看模块的 `__name__` 与导入缓存，排查“模块到底有没有被加载、加载的是哪一个”时很有用。
