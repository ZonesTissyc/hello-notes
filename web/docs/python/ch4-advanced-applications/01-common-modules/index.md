---
comment_id: python-common-modules
---

# 4.1　常用通用模块

前三个单元里，我们写的程序大多是“输入确定、输出确定”的：给定同样的数据，每次运行都得到同样的结果。实际应用中还有很多“不确定”和“动态”的需求：

- 抽奖小程序要从名单里随机抽出中奖者，掷骰子游戏要生成 1–6 的点数，登录页面要发一条带随机验证码的短信；
- 简易计算器要让用户输入 `"3 + 4 * 2"` 这样的算式并算出结果，配置文件里可能直接写着 `"[1, 2, 3]"`、`"{'host': 'localhost'}"` 这样的 Python 字面量；
- 有的程序要在运行时根据配置动态生成函数、批量创建变量、执行一小段脚本。

这一节整理三件常用的工具：

- 标准库 `random` 模块：生成**伪随机数**，完成随机选择、抽样与打乱；
- 内建函数 `eval()`：把字符串当作**表达式**求值并返回结果；
- 内建函数 `exec()`：把字符串当作**语句**动态执行。

`eval()` 和 `exec()` 功能强大，也最容易写出安全漏洞。除了讲清用法，更要讲清它们的**作用范围、返回值和风险**。

## random 模块：生成伪随机数（⭐重点）

计算机本身只按确定的指令运行，纯靠算法生成的是“看起来随机”的数列，称为**伪随机数**（pseudo-random number）。`random` 模块使用梅森旋转算法（Mersenne Twister）实现了一个伪随机数生成器，它生成的序列分布均匀、速度很快，适合模拟、游戏、抽样等**非安全**场景。

### 随机种子与可复现性

伪随机数生成器内部维护一个状态，**随机种子**（seed）就是给这个状态设定的初始值。种子相同，之后依次生成的“随机数”就完全相同；种子不同，序列就不同。不显式设置种子时，Python 会使用操作系统提供的随机源（如时间、硬件噪声）作为种子，所以每次运行结果都不一样。

<div class="py-run" data-py-run data-title="seed 相同，随机序列就相同">
<script type="text/x-python">
import random

random.seed(2026)
a = [random.random(), random.randint(1, 6)]
print(a)
random.seed(2026)
b = [random.random(), random.randint(1, 6)]
print(b, a == b)
</script>
</div>

输出是：

```text
[0.11911988496396309, 5]
[0.11911988496396309, 5] True
```

第一次先用 `seed(2026)` 重置种子，再依次取一个 `[0, 1)` 之间的小数和 1–6 的整数；第二次再次用 `seed(2026)` 重置，后续两个值完全复现，所以 `a == b` 为 `True`。**写测试、做实验、演示算法时**常固定种子，保证每次运行都能得到同一组结果；正式的抽奖或游戏则不应该固定种子，让结果真正不可预测。

> **随机数不等于安全随机数**：`random` 模块面向模拟和统计，其算法和状态可以被推算，**不能用来生成密码、登录令牌、短信验证码、加密密钥**。这类安全敏感场景应使用标准库 `secrets` 模块，例如 `secrets.choice(chars)` 选字符、`secrets.token_hex(8)` 生成随机十六进制串、`secrets.randbelow(10)` 生成 0–9 的随机整数。此外，`random.seed()` 只保证“同一种子下 `random()` 的序列一致”，不同 Python 版本之间的其他函数（如 `sample`）实现细节可能变化，不要把它当作跨版本的固定协议。

### 常用函数一览

`random` 模块的函数很多，按用途可以分成三类：生成单个随机数、从序列中选择、打乱顺序。

| 函数 | 返回值 | 含义与范围 |
| --- | --- | --- |
| `random.random()` | `float` | `[0.0, 1.0)` 之间的小数，**不含 1.0** |
| `random.uniform(a, b)` | `float` | `a` 到 `b` 之间的小数，两端都可能取到 |
| `random.randint(a, b)` | `int` | `a` 到 `b` 之间的整数，**两端都包含**；要求 `a <= b` |
| `random.randrange(start, stop[, step])` | `int` | 相当于从 `range(start, stop, step)` 中随机取一个，**不含 stop** |
| `random.choice(seq)` | 元素 | 从非空序列中随机取**一个**元素；空序列抛 `IndexError` |
| `random.choices(seq, weights=None, k=1)` | `list` | 有放回地取 `k` 个元素，可以重复；`weights` 指定权重 |
| `random.sample(seq, k)` | `list` | **无放回**地取 `k` 个不重复元素；`k` 不能超过序列长度 |
| `random.shuffle(x)` | `None` | 把**可变序列**原地打乱，**不返回新列表** |
| `random.getrandbits(k)` | `int` | 返回一个带 `k` 个随机二进制位的整数，范围 `0` 到 `2**k - 1` |
| `random.gauss(mu, sigma)` | `float` | 均值为 `mu`、标准差为 `sigma` 的正态分布随机数 |

下面用点名和抽奖的场景看几个最常用的选择函数：

<div class="py-run" data-py-run data-title="choice、sample 与 shuffle">
<script type="text/x-python">
import random

random.seed(7)
names = ["小明", "小红", "小刚", "小丽", "小强"]
print(random.choice(names))
print(random.sample(names, 2))
random.shuffle(names)
print(names)
</script>
</div>

输出是：

```text
小刚
['小红', '小丽']
['小红', '小丽', '小刚', '小强', '小明']
```

- `random.choice(names)` 从 5 个人里随机选出 1 个，适合“抽一位幸运观众”。
- `random.sample(names, 2)` 一次抽出 2 个**不重复**的人，返回新列表，原列表不变；适合“抽两名二等奖”。
- `random.shuffle(names)` 直接在原列表上打乱顺序，**返回值是 `None`**。注意打印出来的顺序是打乱后的 `names` 本身，而不是 `shuffle` 的返回值；写 `names = random.shuffle(names)` 会把 `names` 变成 `None`，这是常见错误。

如果每个选项的中奖概率不同，用 `choices()` 的 `weights` 参数按权重有放回地抽取。`weights` 里的数字不必加起来等于 1，Python 会按比例分配概率：

<div class="py-run" data-py-run data-title="choices 按权重有放回抽取">
<script type="text/x-python">
import random

random.seed(3)
prizes = ["一等奖", "二等奖", "三等奖"]
result = random.choices(prizes, weights=[1, 3, 6], k=8)
print(result)
print(result.count("三等奖"))
</script>
</div>

输出类似 `['二等奖', '三等奖', '二等奖', '三等奖', '三等奖', '一等奖', '一等奖', '三等奖']`，其中 `result.count("三等奖")` 为 `4`。三个奖项的权重是 1 : 3 : 6，理论上三等奖占 60%，但 `k=8` 的样本很小，8 次里出现几次并不固定；只有抽取次数非常多时频率才会接近权重比例。这也说明：**一次 `choices` 请求里，每个元素被抽中的次数仍然可能重复**，因为它是“有放回”的。

> **为什么 `randint(1, 6)` 和 `randrange(1, 6)` 结果范围不同？** `randint(a, b)` 的设计就是“闭区间”，两端都含；`randrange` 沿用 `range` 的“左闭右开”习惯，`randrange(1, 6)` 只会得到 1–5。要生成 1–100 的整数，用 `randint(1, 100)` 或 `randrange(1, 101)` 都可以。需要带步长时用 `randrange`，例如 `randrange(0, 100, 10)` 只会得到 0、10、…、90。

### 关于安全与命名

- **安全敏感场景改用 `secrets`**：短信/邮箱验证码、密码重置令牌、会话 ID 等要用 `secrets` 模块，它直接使用操作系统提供的密码学安全随机源。
- **不要把文件命名为 `random.py`**：2.5 讲过同名遮蔽，当前目录下的 `random.py` 会挡住标准库 `random`，`import random` 导入的是自己的文件。
- **不要写 `from random import random`**：这样会得到函数 `random`，之后再写 `random.seed(...)` 就会报 `AttributeError`，因为函数没有 `seed` 属性。

## eval()：把字符串当表达式求值（🔴必考）

内建函数 `eval()` 把一串**表达式**（expression）解析并求值，返回结果：

```python
eval(source, globals=None, locals=None)
```

`source` 可以是字符串、字节串或 `compile()` 生成的代码对象，最常用的是字符串。所谓**表达式**，是能算出一个值的语法单位：数字、变量、算术运算、比较、函数调用、列表推导式等都属于表达式。

<div class="py-run" data-py-run data-title="eval 计算表达式并返回结果">
<script type="text/x-python">
x = 12
print(eval("x * 3 + 4"))
print(eval("'Py' + 'thon'"))
print(eval("[i * i for i in range(4)]"))
</script>
</div>

输出三行：

```text
40
Python
[0, 1, 4, 9]
```

- `eval("x * 3 + 4")` 在当前作用域里找到变量 `x` 的值 `12`，算出 `40`。
- `eval("'Py' + 'thon'")` 求值一个字符串拼接表达式，得到 `"Python"`。
- `eval("[i * i for i in range(4)]")` 求值列表推导式，得到 `[0, 1, 4, 9]`。

因为 `eval` 返回的是**表达式的值**，结果可以直接赋给变量、传给函数、参与后续运算，例如 `n = eval("2 ** 10")` 得到 `1024`。

### 作用域：globals 与 locals

不传后两个参数时，`eval` 在**当前调用位置的作用域**里查找名字：先找局部变量，再找全局变量，最后找内建名字。也可以显式传入字典，指定求值时使用的全局和局部命名空间：

<div class="py-run" data-py-run data-title="eval 显式指定命名空间">
<script type="text/x-python">
print(eval("price * count", {"price": 12.5}, {"count": 3}))
print(eval("sum([1, 2, 3])"))
ns = {"a": 10}
print(eval("a + 5", ns), "__builtins__" in ns)
</script>
</div>

输出是：

```text
37.5
6
15 True
```

- 第一个 `eval` 的全局命名空间是 `{"price": 12.5}`，局部命名空间是 `{"count": 3}`，表达式里的 `price` 和 `count` 分别从这两个字典里查到。
- 只传一个字典 `ns` 时，它同时充当全局和局部命名空间，所以 `eval("a + 5", ns)` 能找到 `a`。注意第三行最后打印的是 `True`：**如果传入的字典里没有 `__builtins__` 键，Python 会自动把内建模块加进去**，`sum`、`len`、`print` 这些内建函数仍然可以使用。

这也说明“自己传一个字典就限制了 `eval` 能做的事”是误解：`eval` 里的表达式仍然可以调用内建函数，甚至通过对象属性访问到更多东西。

### eval 不是万能的：只接受表达式

`eval` 只接受**表达式**，赋值语句、`if`/`for` 循环、`def`、`import` 等语句传给 `eval` 会直接报 `SyntaxError`：

```python
>>> eval("a = 1")
  File "<string>", line 1
    a = 1
        ^
SyntaxError: invalid syntax
```

要执行这种语句，需要改用下一节的 `exec()`。反过来，`eval` 也可以调用函数，例如 `eval("print('hi')")` 会先打印 `hi`，再返回 `None`——因为函数调用本身是表达式，它的值是函数的返回值。所以不要把 `eval` 简单理解成“只能算四则运算”。

### 安全风险与安全替代

`eval()` 最大的风险是：**字符串里是什么代码，它就执行什么代码**。如果这段字符串来自用户输入、网页参数、聊天内容、文件名或配置文件，攻击者就可以构造恶意表达式：

```python
# 危险示范：不要这样写！
expr = input("请输入算式：")
print(eval(expr))        # 用户输入 __import__('os').remove('data.txt') 也会照做
```

上面只是演示思路，真实系统中读取文件、发起网络请求、删除数据的调用都可能通过 `eval` 被执行。**永远不要把未经处理的用户输入直接交给 `eval()`**，也不要把 `exec()` 当成安全沙箱。常见的安全替代：

| 需求 | 不要用 | 改用 |
| --- | --- | --- |
| 把输入转成整数或小数 | `eval(input())` | `int(s)`、`float(s)`，捕获 `ValueError` |
| 解析 `"[1, 2, 3]"`、`"{'a': 1}"` 等 Python 字面量 | `eval(s)` | `ast.literal_eval(s)` |
| 解析 JSON 字符串 | `eval(s)` | `json.loads(s)` |
| 简单计算器 | `eval(expr)` | 用 `ast` 解析并只允许数字和指定运算符，或使用专用表达式库 |

`ast.literal_eval()` 只能把字符串解析成 Python 的**字面量**：数字、字符串、字节串、元组、列表、字典、集合、布尔值、`None` 等，不能包含函数调用和任意运算。遇到不合法的内容会抛出 `ValueError` 或 `SyntaxError`，而不会执行代码：

<div class="py-run" data-py-run data-title="ast.literal_eval 只解析字面量">
<script type="text/x-python">
import ast

print(ast.literal_eval("[1, 2, 3]"))
print(ast.literal_eval("{'name': '小明', 'age': 18}"))
try:
    ast.literal_eval("__import__('os').getcwd()")
except ValueError as e:
    print("拒绝执行：", type(e).__name__)
</script>
</div>

输出是：

```text
[1, 2, 3]
{'name': '小明', 'age': 18}
拒绝执行： ValueError
```

前两行把字符串安全地还原成列表和字典；第三行传入了一个函数调用，`literal_eval` 不会执行它，而是抛出 `ValueError`。注意它也不能计算 `"1 + 2"`（会抛 `ValueError`），因为加法不是字面量；需要算式求值时应自己解析或用专门的库，不要退回 `eval`。

## exec()：动态执行语句（⭐重点）

`exec()` 同样把字符串当作 Python 代码，但它执行的是**语句**（statement）或代码块，而不是求一个值：

```python
exec(source, globals=None, locals=None)
```

赋值、循环、条件、函数与类的定义、`import` 等都可以放在字符串里交给 `exec`。它执行完所有语句后**始终返回 `None`**，语句产生的结果只能通过打印、修改可变对象或写入命名空间字典来观察。

<div class="py-run" data-py-run data-title="exec 执行多行语句">
<script type="text/x-python">
code = """
total = 0
for i in range(1, 6):
    total += i
print("1 到 5 的和：", total)
"""
result = exec(code)
print("返回值：", result)
</script>
</div>

输出是：

```text
1 到 5 的和： 15
返回值： None
```

`code` 是一段带 `for` 循环和赋值的多行语句，这种代码不能交给 `eval`。`exec(code)` 执行时在内部完成了 `total` 的累加并执行了 `print`，但 `exec` 自己返回 `None`，所以 `result` 是 `None`。

### 用字典接收 exec 创建的名字

如果不给 `exec` 传命名空间，它就在当前作用域里执行；想拿到它创建的变量和函数，更可靠的方式是**显式传入一个字典**。只传一个字典时，它同时作为全局和局部命名空间，执行后的变量、函数都会保存在这个字典里：

<div class="py-run" data-py-run data-title="exec 与命名空间字典">
<script type="text/x-python">
ns = {}
exec("def square(x):\n    return x * x", ns)
print(ns["square"](6))
exec("total = square(3) + square(4)", ns)
print(ns["total"])
</script>
</div>

输出是：

```text
36
25
```

第一段代码在 `ns` 里定义函数 `square`，之后用 `ns["square"](6)` 取出并调用；第二段代码又用同一个 `ns` 执行赋值语句，`square` 能正常找到，计算结果 `9 + 16 = 25` 保存为 `ns["total"]`。如果每次都传入新的空字典，前一次定义的函数就找不到了；如果传 `globals()`，则会把名字写进当前模块的全局命名空间，容易污染其他代码。**推荐做法就是自己新建一个字典，专门存放动态执行的代码与结果。**

在函数内部不传字典直接 `exec` 时，对局部变量的修改不一定能反映到函数的局部作用域，还可能触发 `UnboundLocalError`；这也是推荐显式传字典的原因之一。

### eval 与 exec 对比

| 对比项 | `eval(source)` | `exec(source)` |
| --- | --- | --- |
| 处理对象 | 单个**表达式**（必须能算出一个值） | 一条或多条**语句**、代码块 |
| 返回值 | 表达式的值 | 始终为 `None` |
| 典型输入 | `"x * 2 + 1"`、`"[i for i in range(3)]"` | `"x = 1"`、`"for i in ...: ..."`、`"def f(): ..."` |
| 能否含赋值、循环、`def` | 不能，报 `SyntaxError` | 能 |
| 结果如何获取 | 直接接收返回值 | 存入传入的命名空间字典，或通过副作用（打印、修改对象）观察 |
| 典型用途 | 公式求值、简单计算器 | 动态生成函数、加载代码片段、批量定义变量 |
| 安全风险 | 会执行字符串中的任意代码 | 同左，风险更高（能写任何语句） |

两者也可以通过命名空间互相配合：在 `exec` 里可以调用 `eval`，`eval` 的表达式也可以调用 `exec`。实际写业务代码时，先问自己“真的需要执行字符串形式的代码吗？”——大多数需求用字典映射、`if/elif`、函数注册表或 `json` 就能完成；只有写插件系统、代码生成器、教学演示或模板引擎时，才需要 `eval`/`exec`，而且应当确保输入**完全由程序自己控制**，不包含任何用户可控内容。

<figure class="doc-figure doc-figure--diagram">
  <img src="./eval-vs-exec.svg" alt="eval 与 exec 对比示意图：eval 接收表达式字符串，如 3 + x * 2，解析求值后返回一个值，赋值、循环、import 等语句会报 SyntaxError；exec 接收语句字符串并逐条执行，返回 None，创建的变量保存在传入的命名空间字典中；两者都会执行字符串里的任意 Python 代码，不能直接处理用户输入，解析字面量应使用 ast.literal_eval" width="720" height="352" loading="lazy">
  <figcaption><code>eval()</code> 求表达式的值，<code>exec()</code> 执行语句并返回 <code>None</code>；二者都能执行字符串中的任意代码，绝不要直接处理不受信任的输入。</figcaption>
</figure>

## 常见误解

- **“`random` 生成的数是真的随机数”**：它是用确定算法生成的伪随机数，种子和内部状态决定整个序列；适合模拟和游戏，不具备密码学安全性。生成验证码、令牌、密钥请用 `secrets` 模块。
- **“设置 `seed` 以后每次运行结果一样，所以正式程序也该固定种子”**：固定种子是为了**复现调试和测试**；抽奖、游戏、验证码等需要不可预测的场景不应该写死种子。
- **“`randint(a, b)` 和 `randrange(a, b)` 一样，都不含右端点”**：`randint(a, b)` **包含 `b`**，`randrange(a, b)` 才按 `range` 习惯不含 `b`。要 1–6 的骰子用 `randint(1, 6)` 或 `randrange(1, 7)`。
- **“`shuffle()` 会返回打乱后的新列表”**：`shuffle()` **原地打乱并返回 `None`**，要接返回值就会得到 `None`；想要新列表可以先 `sample(x, len(x))` 或 `copy` 后再 `shuffle`。另外 `shuffle` 不能用于元组、字符串等不可变序列。
- **“`sample` 和 `choices` 都是抽多个，差不多”**：`sample` 是**无放回**抽样，结果不重复且默认不允许 `k` 超过序列长度；`choices` 是**有放回**抽样，同一个元素可以出现多次，并且支持权重。`sample` 不写 `k` 还会报 `TypeError`（`k` 是必填参数）。
- **“`random.choices(seq, k=3)` 抽出来的三个一定各不相同”**：有放回抽取可能重复；要互不相同用 `sample(seq, k)`。
- **“`eval()` 只能算数学算式，不能做别的事”**：`eval` 接受任何表达式，包括函数调用、列表推导式，甚至通过 `__import__` 导入模块。正因为它能做的事太多，才不能把用户输入直接交给它。
- **“`eval` 和 `exec` 一样，只是写法不同”**：`eval` 处理**表达式**并返回结果，`exec` 处理**语句**并返回 `None`；给 `eval("x = 1")` 会报 `SyntaxError`，而 `exec("1 + 2")` 可以运行但什么都不返回。
- **“给 `eval` 传 `{"__builtins__": {}}` 就安全了”**：这只是减少可用的内建名字，并不能构成安全沙箱，仍然可能通过对象模型找到危险操作。安全原则是**不让不可信字符串进入 `eval`/`exec`**，而不是试图过滤。
- **“`ast.literal_eval` 可以替代 `eval` 计算所有表达式”**：它只解析字面量，`"1 + 2"`、函数调用都不支持；它的定位是安全地还原数字、字符串、列表、字典等数据，而不是通用求值器。
- **“没有给 `exec` 传字典，它创建的变量就在外面随便用”**：不传命名空间时，`exec` 在当前作用域执行，在函数内部修改局部变量的行为并不可靠；需要拿到结果时应显式传入一个独立字典，再从字典里取。

## 小结

| 主题 | 关键写法 | 要点 |
| --- | --- | --- |
| 随机种子 | `random.seed(2026)` | 种子相同序列相同，用于复现；正式随机场景不要固定种子 |
| 单个随机数 | `random.random()`、`uniform(a, b)`、`randint(a, b)`、`randrange(a, b, step)`、`getrandbits(k)` | `random()` 范围 `[0, 1)`；`randint` 两端都含；`randrange` 不含右端点 |
| 从序列选取 | `choice(seq)`、`choices(seq, weights=..., k=n)`、`sample(seq, k)` | `choice` 取 1 个；`choices` 有放回且可加权；`sample` 无放回不重复 |
| 打乱序列 | `random.shuffle(x)` | 原地打乱、返回 `None`；只支持可变序列 |
| 安全随机 | `secrets.choice`、`secrets.token_hex`、`secrets.randbelow` | 验证码、令牌、密钥不要用 `random` |
| `eval` | `eval("x * 2 + 1")`、`eval(expr, globals, locals)` | 只接受表达式，返回表达式的值；显式传字典可指定命名空间 |
| `exec` | `exec(code, ns)` | 执行语句，返回 `None`；变量和函数存入传入的字典；传一个字典时兼作 globals 和 locals |
| 安全替代 | `int()`、`float()`、`ast.literal_eval()`、`json.loads()` | 字面量解析用 `literal_eval`；永远不要把用户输入直接交给 `eval`/`exec` |
| 对比 | `eval` 表达式 → 值；`exec` 语句 → `None` | 赋值、循环、`def` 只能交给 `exec` |

下一节 4.2 进入**正则表达式**：同样是在处理字符串，但目标从“求值”换成“按模式查找、提取、替换文本”。

## 【名词解释】

**1.** 伪随机数、随机种子与随机数生成器

??? question "名词解释 1 参考答案"
    **伪随机数（pseudo-random number）**：由确定性算法根据内部状态计算出来的、统计性质近似随机的数列。只要初始状态相同，产生的序列就完全一样，因此它不是真正的随机数；`random` 模块使用梅森旋转算法生成伪随机数，适合模拟、游戏、抽样等非安全场景，不能用于密码学。

    **随机种子（seed）**：伪随机数生成器的初始状态。通过 `random.seed(a)` 设置同一个种子，之后调用 `random()` 等函数得到的序列可以完全复现；不显式设置时，Python 使用系统时间或操作系统随机源作为种子，每次运行得到不同结果。

    **随机数生成器（PRNG）**：维护内部状态并按算法产生随机序列的对象或算法。对同一个生成器连续调用函数会不断推进其状态；`random` 模块提供的是模块级的全局生成器，也可以用 `random.Random(seed)` 创建独立的生成器实例。安全敏感场景（密码、令牌、验证码）应使用基于操作系统随机源的 `secrets` 模块，而不是 `random`。

**2.** `eval()` 与 `exec()`

??? question "名词解释 2 参考答案"
    **`eval()`**：Python 内建函数，签名 `eval(expression, globals=None, locals=None)`。它把字符串（或代码对象）当作**表达式**解析求值，并返回表达式的值。可以访问当前作用域或显式传入的命名空间中的变量，能调用函数、计算推导式等；但只接受表达式，传入赋值、循环、`def` 等语句会抛出 `SyntaxError`。

    **`exec()`**：Python 内建函数，签名 `exec(source, globals=None, locals=None)`。它把字符串（或代码对象）当作**语句或代码块**执行，支持赋值、循环、条件、函数与类定义、`import` 等；执行完毕后**返回 `None`**。它创建的名字保存在命名空间字典中，通常传入一个独立字典 `ns = {}`，再从 `ns` 中读取变量和函数。

    **共同风险**：两者都会执行字符串里的任意 Python 代码。`eval` 看似只算表达式，但函数调用也是表达式（例如 `eval("__import__('os').system('...')")`），`exec` 则能执行任何语句。因此绝不能直接处理用户输入，也不能把限制 `__builtins__` 当作安全沙箱；解析字面量应改用 `ast.literal_eval()` 或 `json.loads()`。

**3.** `ast.literal_eval()` 与安全求值

??? question "名词解释 3 参考答案"
    **`ast.literal_eval()`**：标准库 `ast` 提供的安全求值函数，只把字符串解析为 Python **字面量**，包括数字、字符串、字节串、元组、列表、字典、集合、布尔值和 `None` 等，不会执行函数调用或任意代码。遇到不符合字面量语法的内容时抛出 `ValueError`、`SyntaxError` 等异常。

    **与 `eval()` 的区别**：`eval()` 是通用表达式求值器，会执行任意表达式并可能产生副作用；`literal_eval()` 只做“把文本还原成数据”，不接受函数调用、导入或一般运算（如 `"1 + 2"` 会失败）。它适合读取配置文件、解析列表/字典形式的字符串，而 `json.loads()` 适合标准 JSON 格式。

    **安全求值原则**：根据输入的数据类型选择最小权限的解析方式——整数用 `int()`、小数用 `float()`、JSON 用 `json.loads()`、Python 字面量用 `ast.literal_eval()`；确实需要计算用户输入的公式时，应使用语法分析器或专用库限定可用的运算，而不是把原始字符串交给 `eval`。

## 【选择题】

**1.** 下面代码的输出是？

```python
import random

random.seed(1)
x = random.random()
random.seed(1)
y = random.random()
print(x == y, random.randint(1, 6))
```

- A. `True 1`
- B. `False 1`
- C. `True 6`
- D. `False 6`

??? question "第 1 题参考答案与解析"
    **A（`True 1`）**。

    两个 `random.seed(1)` 把生成器重置到同一个初始状态，第一次 `random.random()` 和第二次 `random.random()` 取到的是同一个数，所以 `x == y` 为 `True`。第二个 `random.random()` 之后生成器继续推进，接着调用 `random.randint(1, 6)` 得到 `1`（本地 Python 3.13 实测结果），与是否重置种子无关。注意 `True` 在 `print` 中显示为首字母大写的 `True`。这道题想说明的是：**重置种子会从头复现序列**，两次 `random()` 相等，但此后的下一次调用仍按当前状态继续产生新值。

**2.** 要生成 1–100 之间（包含 1 和 100）的随机整数，下列写法正确的是？

- A. `random.randint(1, 100)`
- B. `random.randrange(1, 100)`
- C. `random.random(1, 100)`
- D. `random.uniform(1, 100)`

??? question "第 2 题参考答案与解析"
    **A（`random.randint(1, 100)`）**。

    `randint(a, b)` 生成 `[a, b]` 闭区间内的整数，两端都包含。`randrange(1, 100)` 沿用 `range` 的左闭右开规则，只能得到 1–99，缺少 100。`random()` 不接受参数，只返回 `[0.0, 1.0)` 之间的小数，调用 `random.random(1, 100)` 会报 `TypeError`。`uniform(1, 100)` 返回的是 `1` 到 `100` 之间的**浮点数**，不保证是整数，虽然两端可能取到，但不符合“随机整数”的要求。

**3.** 从 10 名同学中随机选出 3 名，要求三人互不重复，最合适的写法是？

- A. `random.choice(names)` 调用 3 次
- B. `random.sample(names, 3)`
- C. `random.choices(names, k=3)`
- D. `random.shuffle(names)` 后取 `names[:3]`

??? question "第 3 题参考答案与解析"
    **B（`random.sample(names, 3)`）**。

    `sample(population, k)` 是**无放回**抽样，直接返回包含 `k` 个不重复元素的新列表，不修改原列表。A 中 `choice` 每次独立选取，3 次可能抽到同一个人，且要自己处理去重；C 中 `choices` 是**有放回**抽样，同样可能重复；D 的 `shuffle` 会原地打乱 `names`，虽然取前 3 个时也不会重复，但会破坏原列表顺序，而且写法比 `sample` 啰嗦，不是“最合适”的选择。

**4.** 下面代码的输出是？

```python
x = 5
print(eval("x * 2 + 1"), eval("'3' + '4'"))
```

- A. `11 7`
- B. `11 34`
- C. `30 34`
- D. 抛出 `TypeError`

??? question "第 4 题参考答案与解析"
    **B（`11 34`）**。

    第一个 `eval` 在当前作用域里找到 `x = 5`，计算 `5 * 2 + 1 = 11`。第二个 `eval` 求值字符串 `'3' + '4'`，两个操作数都是字符串，`+` 做的是拼接，结果是 `"34"`，不是数字相加 `7`。`print` 用空格分隔两个结果，输出 `11 34`。如果想让第二个表达式做加法，应写成 `eval("3 + 4")` 或 `eval("int('3') + int('4')")`。

**5.** 执行 `print(eval("a = 1"))` 会发生什么？

- A. 输出 `1`
- B. 输出 `None`
- C. 抛出 `SyntaxError`
- D. 抛出 `NameError`

??? question "第 5 题参考答案与解析"
    **C（抛出 `SyntaxError`）**。

    `eval` 只接受**表达式**，而 `a = 1` 是赋值**语句**，不是表达式，解析阶段就会失败。正确做法是改用 `exec("a = 1")` 执行赋值语句（返回 `None`），或者直接用普通赋值 `a = 1`。`NameError` 是名字找不到时才抛出的，这里语法层面就已经不合法，轮不到名字查找。

**6.** 下面代码的输出是？

```python
ns = {}
exec("x = 2\ny = x + 3", ns)
print(ns["y"], exec("z = 1", ns))
```

- A. `5 None`
- B. `5 1`
- C. `None None`
- D. 报错，因为 `x` 没有在外部定义

??? question "第 6 题参考答案与解析"
    **A（`5 None`）**。

    第一条 `exec` 在字典 `ns` 中执行两条赋值语句，`x` 为 2、`y` 为 5，都存进 `ns`，所以 `ns["y"]` 是 `5`。第二条 `exec("z = 1", ns)` 虽然成功执行并把 `z = 1` 存入 `ns`，但 `exec` 本身的**返回值始终是 `None`**，因此 `print` 的第二个输出是 `None`。`x` 是在 `ns` 里定义的，同一次 `exec` 中的 `y = x + 3` 能正常找到它，不需要在外部定义。

**7.** （多选）关于 `random`、`eval` 与 `exec`，下列说法正确的是？

- A. `eval` 接收表达式字符串并返回表达式的值，`exec` 接收语句字符串并返回 `None`
- B. `eval` 和 `exec` 都会执行字符串里的 Python 代码，不能直接处理不可信的用户输入
- C. `ast.literal_eval` 只能解析数字、字符串、列表、字典等字面量，不执行函数调用
- D. `random` 模块可以生成验证码、密码重置令牌等安全敏感数据，替代 `secrets` 模块
- E. `eval` 只能计算四则运算，不能调用 `len` 这样的函数

??? question "第 7 题参考答案与解析"
    **A、B、C**。

    - **A 正确**：`eval("1 + 2")` 返回 `3`；`exec("x = 1")` 执行后返回 `None`。
    - **B 正确**：字符串里的代码会被解释器真正执行，用户可控的输入进入 `eval`/`exec` 等同于允许对方在你的程序里运行任意 Python 代码。
    - **C 正确**：`ast.literal_eval("[1, 2]")` 返回列表，`ast.literal_eval("len('abc')")` 抛 `ValueError`，它不会调用函数。
    - **D 错误**：`random` 是伪随机数，算法和状态可被推算，不能用于密码、令牌、验证码等安全场景；这类需求应使用 `secrets` 模块。
    - **E 错误**：函数调用也是表达式，`eval("len('abc')")` 正常返回 `3`；`eval("print('hi')")` 还会产生打印输出。正因为 `eval` 不止能做四则运算，才需要特别警惕它的安全风险。

**8.** 下面代码的输出是？

```python
import random

items = [1, 2, 3]
result = random.shuffle(items)
print(result)
```

- A. `[1, 2, 3]` 的某种排列
- B. `None`
- C. `3`
- D. 抛出 `TypeError`，因为 `shuffle` 不能用于列表

??? question "第 8 题参考答案与解析"
    **B（`None`）**。

    `random.shuffle(items)` 把列表 `items` **原地**打乱，返回值是 `None`。代码把返回值赋给了 `result`，所以打印 `result` 得到 `None`；如果打印 `items` 才能看到打乱后的列表。若写成 `items = random.shuffle(items)`，原列表也会丢失引用变成 `None`，之后无法再使用。需要“返回打乱后的新列表”时，可以先用 `copy()` 复制再 `shuffle`，或者用 `random.sample(items, len(items))`。

## 【简答题】

**问题1**：说明 `random.seed()` 的作用以及“可复现”的含义。为什么不能用 `random` 模块生成短信验证码或密码？应该用什么模块？

??? question "问题 1 参考答案"
    **`random.seed()` 的作用**：给伪随机数生成器设置初始状态（随机种子）。`random` 模块的随机数由确定性的梅森旋转算法生成，生成器内部有一个状态；种子确定了初始状态，之后每次调用 `random()`、`randint()` 等函数都会按固定算法推进状态并产生确定的序列。因此，只要在开始前用相同的种子重置，例如 `random.seed(2026)`，后续生成的随机数序列就会完全一致。

    **“可复现”的含义**：同一种子、同一调用顺序下，每次运行得到同样的结果。它适合写单元测试、做实验对照、调试抽奖逻辑或算法演示；如果不设置种子，Python 会从操作系统获取随机源作为种子，每次运行结果不同。注意可复现性只针对同一版本、同一调用序列，不同 Python 版本的内部实现细节可能变化，跨版本不保证完全一致。

    **不能用于验证码/密码的原因**：`random` 是**伪随机数**，面向模拟、游戏和统计，算法公开且状态可以被观测和推算，攻击者在看到足够多的输出后有可能预测后续序列；它也没有使用操作系统的密码学安全随机源。用它生成验证码、登录令牌、密码重置链接或加密密钥，会带来可预测的安全风险。

    **应该用什么**：标准库 **`secrets`** 模块。它直接调用操作系统的密码学安全随机源，提供 `secrets.choice(chars)`、`secrets.randbelow(n)`、`secrets.token_hex(8)`、`secrets.token_urlsafe(16)` 等函数，适合生成验证码、会话令牌、密码和密钥。例如生成 6 位数字验证码：`"".join(secrets.choice("0123456789") for _ in range(6))`。

**问题2**：比较 `eval()` 与 `exec()` 的异同：各自接受什么输入、返回什么、适用于什么场景？为什么不能对用户输入直接使用它们？如果只想解析 `"[1, 2, 3]"` 或 `"{'host': 'localhost'}"` 这样的字符串，应该用什么？

??? question "问题 2 参考答案"
    **相同点**：两者都是内建函数，都把字符串（或 `compile()` 生成的代码对象）当作 Python 代码交给解释器执行；都可以通过 `globals`、`locals` 参数指定命名空间；都具有执行任意代码的能力，因此都存在严重的安全风险。

    **不同点**：

    - **输入**：`eval` 只能接受**表达式**，例如 `"3 + 4 * 2"`、`"len(items)"`、`"[i * i for i in range(4)]"`；`exec` 接受**语句或代码块**，例如 `"x = 1"`、带缩进的 `for` 循环、`def` 函数定义、`import`。
    - **返回值**：`eval` 返回表达式的值，可直接赋给变量；`exec` 始终返回 `None`，执行产生的变量、函数需要从传入的命名空间字典中读取（如 `ns["total"]`），或通过打印、修改对象观察。
    - **典型场景**：`eval` 用于简单公式求值、计算器一类需要“算出一个值”的场合；`exec` 用于动态定义函数、根据配置批量创建变量、执行代码片段等“做一连串动作”的场合。绝大多数业务需求用字典映射、`if/elif` 或函数注册表就能完成，不一定需要它们。

    **为什么不能处理用户输入**：字符串里写什么就会执行什么。用户可以在 `eval` 的表达式里调用函数，例如 `__import__('os').system(...)`、`open(...).read()`、删除文件、发起网络请求；`exec` 更是可以直接写任意语句。即使传入 `{"__builtins__": {}}` 限制内建名字，也不能当作可靠沙箱。**规则是：`eval`/`exec` 的输入必须完全来自程序自身，绝不要拼接或直接接收用户可控内容。**

    **解析字面量**：使用标准库 `ast.literal_eval()`，它能安全地把 `"[1, 2, 3]"`、`"{'host': 'localhost'}"`、数字、字符串、元组、集合、布尔值和 `None` 还原成对应的 Python 对象，遇到函数调用等非法内容会抛出 `ValueError`/`SyntaxError`，不会执行代码。如果数据采用标准 JSON 格式（键和字符串用双引号），用 `json.loads()` 更合适。解析单个数字用 `int()`/`float()`，并捕获 `ValueError`。

**问题3**：不少科研论文被爆出使用随机数生成器造假实验数据。为什么会被检测？

??? question "问题 3 参考答案"
    **伪随机数是确定性算法，不是真随机**：`random` 模块以及各类软件内置的随机数生成器都是伪随机数生成器，算法公开，种子决定整个序列。造假者为了让自己反复调整的表格“稳定”，常常固定种子（如 `seed(0)`、`seed(42)`）或沿用软件的默认种子；只要算法、种子和调用顺序相同，任何人都能生成**一模一样**的数列。审稿人或读者用同样的种子重新生成，就能得到与论文表格逐位一致的数据；不同论文、不同实验组之间出现相同的“随机”数字串，更是直接证据。即使不知道种子，常见的种子数量有限，也可以逐个穷举比对。

    **统计特征不像实验数据**：真实实验数据来自测量，往往带有舍入痕迹、分组差异、批次效应、离群值和固定的有效数字位数；而用 `random.uniform()`、`randint()`、Excel `RAND()` 等直接生成的数据，各位数字分布**过于均匀**，相邻数值彼此独立，没有测量误差的结构和相关性。常用的检验包括末位数字分布（真实数据常因舍入而 0、5 偏多）、重复值比例、卡方拟合、游程检验、自相关，以及对适用数据（跨越多个数量级的测量值）的首位数字本福特定律检验等。真实数据里极其罕见的“完美均匀”，在随机数生成的数据里却是常态，据此可以判断数据不是实验测得的。例如用 `randint(1, 5)` 生成问卷评分，五个等级的频数几乎相等、均值与标准差也“太整齐”，明显不符合真实调查。

    **与论文内部数据对不上**：摘要、表格中的均值、标准差、样本量之间可能自相矛盾。例如 GRIM 检验会检查给定样本量时整数评分的均值是否可能出现，不满足时说明数据并非实际观测后统计得到；随机生成的原始数据也容易与论文中的统计量、自由度对不上。

    **启示**：4.1 讲的“固定种子使结果可复现”本是为了调试、写测试和做对照，在造假中反而变成可复现的指纹：随机数生成器既能被重新生成、被统计检验识别，又难以模拟真实实验数据的噪声结构，所以靠它编造的数据容易被检测。规范的做法是保留原始数据和随机化记录（算法、种子、调用过程），使数据可核查。

**问题4**：写一段代码模拟掷两枚骰子 1000 次，统计点数之和为 7 出现的频率（保留两位小数）。说明代码中用到了哪些 `random` 函数，以及固定种子有什么作用。

??? question "问题 4 参考答案"
    一种实现：

    ```python
    import random

    random.seed(42)                 # 固定种子，结果可复现
    total = 1000
    count = 0
    for _ in range(total):
        a = random.randint(1, 6)
        b = random.randint(1, 6)
        if a + b == 7:
            count += 1

    print(f"点数和为 7 的频率：{count / total:.2f}")
    ```

    **说明**：每次循环用两次 `random.randint(1, 6)` 模拟两枚骰子，各自得到 1–6 的整数；判断 `a + b == 7` 时累加计数器；最后用 `count / total` 得到频率，并用 f-string 的 `:.2f` 保留两位小数。理论概率是 6/36 ≈ 0.1667，1000 次模拟的频率通常在 0.15–0.18 附近波动，不会恰好等于理论值。也可以用 `random.choices(range(1, 7), k=2000)` 一次生成全部点数再两两配对，或用 `sum(random.randint(1, 6) for _ in range(2))` 简化。

    **固定种子的作用**：`random.seed(42)` 让每次运行得到相同的骰子序列，因此输出的频率完全一致，方便调试、写测试和对比不同写法；如果去掉种子，每次运行结果会略有不同，但都围绕理论概率波动。正式抽奖或游戏不应固定种子。

## 【代码填空】

**1.** 补全随机验证码与抽奖程序，使程序输出：

```text
验证码： DSS5DH
抽中： [5, 4]
```

需要补全 **4 处 `___`**。其余代码已锁定：

<div class="py-run" data-py-run data-title="代码填空：随机验证码与抽样" data-py-answer>
<script type="text/x-python">
import random

random.___(2026)                                    # ①
chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
code = "".join(random.___(chars, k=___))            # ② ③
print("验证码：", code)
nums = [1, 2, 3, 4, 5]
print("抽中：", random.___(nums, 2))                # ④
</script>
<script type="text/x-python" data-py-answer>
import random

random.seed(2026)
chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
code = "".join(random.choices(chars, k=6))
print("验证码：", code)
nums = [1, 2, 3, 4, 5]
print("抽中：", random.sample(nums, 2))
</script>
</div>

??? question "代码填空 1 参考答案与解析"
    **四处答案**：

    1. `random.___` 填 **`seed`**：`random.seed(2026)` 固定随机种子，保证每次运行都得到相同的验证码和抽奖结果。不固定种子时结果每次不同，就无法与题目给出的输出对应。
    2. `random.___(chars, k=...)` 填 **`choices`**：从字符集 `chars` 中有放回地取字符组成验证码，这是 `choices` 的典型用法；`choice` 一次只能取一个字符，`sample` 不支持 `k` 超过字符集长度或语义不匹配（虽然这里字符集够长，但验证码允许重复字符，应用 `choices`）。
    3. `k=___` 填 **`6`**：验证码一共 6 位，`choices(chars, k=6)` 返回长度为 6 的列表，再用 `"".join(...)` 拼成字符串。
    4. `random.___(nums, 2)` 填 **`sample`**：从 5 个号码中抽出 2 个互不重复的号码；`choices` 可能抽到重复数字，不符合抽奖要求。

    补全后，在种子 `2026` 下 `choices` 生成的验证码为 `DSS5DH`，`sample` 抽中的两个号码为 `[5, 4]`。验证码字符集去掉了容易混淆的 `0`、`O`、`1`、`I` 等字符，这是实际系统中常见的做法。

**2.** 补全动态执行语句与求值的程序，使程序输出：

```text
13 4
```

需要补全 **4 处 `___`**。其余代码已锁定：

<div class="py-run" data-py-run data-title="代码填空：exec 定义变量，eval 求值" data-py-answer>
<script type="text/x-python">
ns = ___                                    # ①
___("a = 3\nb = 4", ns)                     # ②
value = ___("a * b + 1", ns)                # ③
print(value, ns.___("b"))                   # ④
</script>
<script type="text/x-python" data-py-answer>
ns = {}
exec("a = 3\nb = 4", ns)
value = eval("a * b + 1", ns)
print(value, ns.get("b"))
</script>
</div>

??? question "代码填空 2 参考答案与解析"
    **四处答案**：

    1. `ns = ___` 填 **`{}`**：创建一个空字典作为命名空间，让 `exec` 把创建的变量 `a`、`b` 存进去，也让后面的 `eval` 能从这个字典里找到它们。不能用 `[]` 或 `set()`，命名空间必须是字典。
    2. `___(... ，ns)` 填 **`exec`**：`"a = 3\nb = 4"` 是两条赋值**语句**，只能用 `exec` 执行；`eval` 遇到赋值会报 `SyntaxError`。
    3. `value = ___(...)` 填 **`eval`**：`"a * b + 1"` 是一个**表达式**，需要算出结果 `3 * 4 + 1 = 13` 并赋给 `value`，用 `eval` 并传入同一个命名空间 `ns`。
    4. `ns.___("b")` 填 **`get`**：从命名空间字典中取出 `b` 的值 `4`，`ns.get("b")` 返回 `4`；也可以用 `ns["b"]`，但题面是方法调用写法，所以填 `get`。

    补全后的执行过程：`exec` 在 `ns` 中创建 `a = 3`、`b = 4`；`eval` 在同一个 `ns` 中求值表达式得到 `13`；最后 `ns.get("b")` 取出 `4`，`print` 输出 `13 4`。注意如果 `eval` 不传 `ns`，在当前作用域里找不到 `a` 和 `b`，会抛出 `NameError`。
