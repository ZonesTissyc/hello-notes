---
comment_id: python-exceptions-testing
---

# 3.6　异常处理与测试

写程序时，意外几乎不可避免：用户把分数输成“九十”、要读的文件被删掉、字典里没有指定的键、除数为零、网络请求超时。有些问题可以在发生前检查，例如先判断除数是不是零；但更多时候，错误来自函数调用链深处，靠逐层返回特殊值来“报错”会让正常逻辑和错误处理缠在一起。

Python 用**异常**（exception）统一表示运行时的错误：某个操作无法完成时**抛出**异常，调用栈逐层向上寻找能处理它的 `except`，找不到就打印 traceback 并终止程序。这一节系统学习：

- 异常体系和怎样读 traceback；
- `try / except / else / finally` 的执行顺序；
- 用 `raise` 主动抛出异常、保留异常链；
- 自定义异常类；
- 用 `assert` 断言和自动化测试提前发现问题。

3.1 的 `StopIteration`、3.5 的 `FileNotFoundError` 和 `with` 清理机制、`sys.exit()` 抛出的 `SystemExit`，都会在这里串起来。

## 异常体系与 traceback

Python 把错误分成两类。**语法错误**（`SyntaxError`）是代码不符合语法，例如少写冒号、括号不匹配，解释器在编译阶段就拒绝执行，通常无法用同一个文件里的 `try` 捕获；**异常**是语法正确、运行到某一步才发生的错误，例如 `int("九十")` 抛出 `ValueError`。异常也是对象，有类型、消息、traceback，并遵循继承体系：

```text
BaseException
├── SystemExit                 # sys.exit() 抛出
├── KeyboardInterrupt          # 用户按 Ctrl+C
├── GeneratorExit
└── Exception                  # 绝大多数普通异常的基类
    ├── ValueError             # 类型对、值不对：int("九十")
    ├── TypeError              # 类型不对："a" + 1
    ├── LookupError
    │   ├── IndexError         # 列表下标越界
    │   └── KeyError           # 字典键不存在
    ├── OSError
    │   ├── FileNotFoundError  # 文件不存在
    │   └── PermissionError    # 没有权限
    ├── ArithmeticError
    │   └── ZeroDivisionError  # 10 / 0
    ├── AttributeError         # 对象没有该属性
    ├── NameError              # 变量名未定义
    ├── ImportError
    │   └── ModuleNotFoundError
    └── AssertionError         # assert 断言失败
```

这张树最重要的结论是：**捕获父类会同时捕获它的子类**。例如 `except LookupError` 能接住 `KeyError` 和 `IndexError`，`except OSError` 能接住 `FileNotFoundError` 和 `PermissionError`。`Exception` 是普通程序错误的共同父类；`SystemExit`、`KeyboardInterrupt` 直接继承 `BaseException`，故意不被 `except Exception` 捕获，以便按 Ctrl+C 或调用 `sys.exit()` 时仍能正常退出。

常见内置异常及触发场景：

| 异常类型 | 典型触发例子 | 含义 |
| --- | --- | --- |
| `ValueError` | `int("九十")`、`math.sqrt(-1)` | 参数类型正确，但取值不合法 |
| `TypeError` | `"总分" + 95`、`len(5)` | 对类型不支持的操作，或参数个数/类型不对 |
| `NameError` | 使用未赋值的变量 `total` | 名字没有定义 |
| `IndexError` | `[10, 20][5]` | 序列下标越界 |
| `KeyError` | `{"a": 1}["b"]` | 字典中不存在该键 |
| `ZeroDivisionError` | `10 / 0`、`10 % 0` | 除数为零 |
| `FileNotFoundError` | `open("missing.txt")` | 文件或目录不存在（`OSError` 子类） |
| `AttributeError` | `None.strip()` | 对象没有所访问的属性或方法 |
| `ImportError` / `ModuleNotFoundError` | `import 不存在的模块` | 导入失败 |
| `AssertionError` | `assert False` | 断言条件不成立 |

**traceback**（回溯信息）是异常没有被捕获时解释器打印的调用栈。读 traceback 的诀窍是**从最后一行看起**：最后一行形如 `ValueError: invalid literal for int() with base 10: '九十'`，冒号前是异常类型，后面是消息；往上的 `File "...", line N, in 函数名` 是调用栈，越靠下越接近真正出错的那一行（最内层），最上面通常是程序入口。不要在几十行路径里迷路，先看最后一行确定错误类型和原因，再找最后一个属于自己代码的栈帧。

在代码中捕获异常对象后，可以查看它的信息：

<div class="py-run" data-py-run data-title="捕获异常对象：类型、消息与继承关系">
<script type="text/x-python">
try:
    score = int("九十")
except ValueError as e:
    print(type(e).__name__)
    print(e)
    print(isinstance(e, Exception))
</script>
</div>

输出三行：

```text
ValueError
invalid literal for int() with base 10: '九十'
True
```

`except ValueError as e:` 把捕获到的异常实例绑定到变量 `e`。`type(e).__name__` 是异常类名 `"ValueError"`，`str(e)`（`print(e)` 调用的就是它）是异常消息 `"invalid literal for int() with base 10: '九十'"`；`isinstance(e, Exception)` 为 `True`，说明它是 `Exception` 家族的实例。注意 `as e` 只在 `except` 块内部有效，离开 `except` 块后 `e` 会被删除，以免异常对象及其 traceback 一直占用内存。

## try / except / else / finally（🔴必考）

完整的异常处理语句可以包含四个子句：

```python
try:
    可能出错的代码
except 异常类型1 as e:
    处理异常类型1
except (异常类型2, 异常类型3) as e:
    用同一个分支处理多种异常
except Exception as e:
    兜底处理其他普通异常
else:
    try 块没有发生异常时执行
finally:
    无论是否发生异常都执行
```

`try` 后面至少要跟一个 `except` 或 `finally`（也可以两者都有）；`else` 必须出现在所有 `except` 之后、`finally` 之前，不能单独和 `try` 搭配。四个子句的执行规则可以概括为：

1. 顺序执行 `try` 块，直到正常结束，或抛出异常而中断。
2. 如果抛出异常，Python 按从上到下的顺序检查 `except` 子句，**只执行第一个匹配的分支**；没有匹配的 `except` 时，先执行 `finally`，再把异常继续向外抛出。
3. 如果执行了某个 `except` 分支，处理完后跳过 `else`，继续执行整个语句之后的内容（除非处理分支里又抛出新异常或 `return`）。
4. 如果 `try` 块**没有发生异常**，跳过所有 `except`，执行 `else`（如果有），再执行 `finally`。
5. `finally` 无论正常结束、抛出异常、执行 `return`/`break`/`continue`，都会执行；它通常用来做清理。

<figure class="doc-figure doc-figure--diagram">
  <img src="./try-except-flow.svg" alt="try / except / else / finally 控制流程图：执行 try 块后判断是否抛出异常；没有异常时执行 else，再经过 finally；抛出异常时按顺序匹配 except，匹配则执行对应 except 块，无匹配则跳过 except 并把异常继续向外传播；无论走哪条路径都会执行 finally 清理资源，最后若异常未被捕获则继续向外抛出，否则继续执行后面的代码" width="720" height="424" loading="lazy">
  <figcaption><code>else</code> 只在 <code>try</code> 没有异常时执行；<code>except</code> 只执行第一个匹配的分支；<code>finally</code> 是所有路径的汇合点。</figcaption>
</figure>

下面用字符串转整数演示四次分支的实际顺序：

<div class="py-run" data-py-run data-title="try、except、else、finally 的执行顺序">
<script type="text/x-python">
def demo(text):
    try:
        n = int(text)
    except ValueError:
        print("except：转换失败")
    else:
        print("else：转换成功", n)
    finally:
        print("finally：总会执行")
demo("95"); demo("九十")
</script>
</div>

输出四行：

```text
else：转换成功 95
finally：总会执行
except：转换失败
finally：总会执行
```

第一次 `demo("95")`：`int("95")` 成功，不发生异常，所以跳过 `except`，进入 `else` 打印`else：转换成功 95`，随后 `finally` 打印`finally：总会执行`。第二次 `demo("九十")`：`int` 抛出 `ValueError`，`try` 中后面的语句不再执行，匹配到 `except ValueError` 打印`except：转换失败`，**不执行 `else`**，最后仍执行 `finally`。可以看到 `else` 和 `except` 互斥，而 `finally` 两条路径都会走到。

### 多个 except 与匹配顺序

`except` 从上到下依次匹配，命中第一个就停止，后续分支不再检查。因此**子类异常必须写在父类异常前面**，否则父类分支会先截走它，后面的子类分支永远轮不到。下面的例子没有单独写 `KeyError`，而是依次写 `(ValueError, TypeError)`、`LookupError`、`Exception`，正好展示父类 `LookupError` 接住 `KeyError`：

<div class="py-run" data-py-run data-title="多个 except 与父类捕获子类">
<script type="text/x-python">
for exc in [ValueError("格式不对"), KeyError("name"), ZeroDivisionError()]:
    try:
        raise exc
    except (ValueError, TypeError) as e:
        print("输入问题：", type(e).__name__)
    except LookupError as e:
        print("查找失败：", type(e).__name__)
    except Exception as e:
        print("其他异常：", type(e).__name__)
</script>
</div>

输出三行：

```text
输入问题： ValueError
查找失败： KeyError
其他异常： ZeroDivisionError
```

- `ValueError` 匹配第一个分支（`except (ValueError, TypeError)` 用元组把多个异常类型合并到一个处理块）。
- `KeyError` 本身是 `LookupError` 的子类，`(ValueError, TypeError)` 不匹配，于是被 `except LookupError` 接住，打印`查找失败： KeyError`。
- `ZeroDivisionError` 不属于前两类，落到最后的 `except Exception`，打印`其他异常： ZeroDivisionError`。

如果把 `except Exception` 写在最上面，后面两个分支就永远没有机会执行。另外，`if` 判断能处理的简单情况不必都用异常；异常适合“不常见但可能发生、且当前层级无法继续”的错误，例如 `int()` 转换失败后希望提示用户重新输入。

### else 与 finally 的价值

**`else`** 的意义在于把“只有 `try` 成功后才该做的事”放在 `except` 之外：`try` 块只包住真正可能出错的语句，成功后的后续计算放进 `else`。这样在 `try` 里发生的异常不会被本级的 `except` 误捕，代码意图也更清楚。注意 `else` 中若抛出异常，**不会被前面的 `except` 捕获**，会直接向外传播。

**`finally`** 用于必须执行的收尾，比如关闭自己打开的文件、释放锁、恢复被临时修改的全局设置。即使函数在 `try` 或 `except` 里已经 `return`，`finally` 也会先执行，再真正返回：

<div class="py-run" data-py-run data-title="finally 在 return 之前执行">
<script type="text/x-python">
def f():
    try:
        return "try 的返回值"
    finally:
        print("finally 先执行")
print(f())
</script>
</div>

输出先是 `finally 先执行`，再是 `try 的返回值`。`return` 后面的表达式已经算出，但函数真正把控制权交还给调用方之前，`finally` 必须先跑完。如果在 `finally` 里又写 `return`，它的返回值会**覆盖**原来的返回值，甚至会把正在传播的异常吞掉：

```python
def bad():
    try:
        raise ValueError("这里出错了")
    finally:
        return "finally 的返回值"

print(bad())   # 输出 "finally 的返回值"，ValueError 被悄悄吃掉
```

所以除非有意如此，否则**不要在 `finally` 中写 `return`、`break` 或 `continue`**。另外，3.5 的 `with` 语句本质上是“进入时获取资源、离开时一定收尾”的封装，文件、锁等支持上下文管理器的资源优先用 `with`，比自己写 `try...finally` 更简洁，也不容易漏掉关闭。

### 不要滥用裸 except

只写 `except:`（不指定类型）会捕获**所有** `BaseException`，包括用户按 Ctrl+C 产生的 `KeyboardInterrupt` 和 `sys.exit()` 抛出的 `SystemExit`，通常会让程序无法正常中断或退出。更糟的是 `except: pass` 会静默吞掉错误，程序继续运行却产出错误结果，排查非常困难。

应该捕获具体的异常；确实需要兜底时写 `except Exception as e:`，并记录或处理错误，至少打印/记录日志；不要用裸 `except:`，不要捕获后什么都不做。`try` 块也应尽量短，只包住可能出错的那几行，范围过大可能把无关的 `NameError`、`TypeError` 一并吞掉，掩盖真正的 bug。

## raise 与异常链（⭐重点）

之前都是“等待异常发生”，更多时候需要**主动抛出异常**。`raise` 后面可以跟异常实例，也可以跟异常类（自动创建无消息实例）：

```python
raise ValueError("分数必须在 0 到 100 之间")
raise KeyError
```

执行 `raise` 后，当前语句立即停止，异常沿调用栈向上传递，直到被某个 `try...except` 捕获；若一直没有人捕获，程序就会打印 traceback 并退出。什么时候应该主动 `raise`？

- **参数校验失败**：函数被传入了无法处理的参数，如负数年龄、非法格式的配置；
- **违反函数约定或业务规则**：库存不足、余额不够、重复提交；
- **发现内部状态错误**：不可能出现的情况出现了，继续算下去只会得到错误结果；
- **转换底层错误**：把 `ValueError` 包装成带有业务含义的异常，并保留原因。

主动抛出异常比返回 `None`、`-1` 或 `False` 更清晰：返回值本身可能是合法结果，调用方还要额外判断；而异常会自动沿着调用链向上传播，不会被悄无声息地忽略。

### 重新抛出：裸 raise

在 `except` 块中处理不了或只想记录日志时，可以重新抛出当前异常。推荐直接写**裸 `raise`**，它会保留原来的异常对象和原始 traceback：

<div class="py-run" data-py-run data-title="记录日志后用裸 raise 重新抛出">
<script type="text/x-python">
def load(text):
    try:
        return int(text)
    except ValueError:
        print("记录日志：解析失败")
        raise
try:
    load("abc")
except ValueError as e:
    print("调用方仍能捕获：", type(e).__name__)
</script>
</div>

输出 `记录日志：解析失败` 和 `调用方仍能捕获： ValueError`。`load` 中只记录了日志，没有把异常吞掉，于是异常继续传播给调用方，调用方仍能捕获到 `ValueError`。如果在 `except` 里写 `raise e`，异常也能重新抛出，但 traceback 会从 `raise e` 这一行重新开始，丢失一部分原始出错位置；裸 `raise` 没有这个问题。在 `except` 之外写裸 `raise` 没有当前异常可抛，会报 `RuntimeError: No active exception to reraise`。

### 异常链：`raise ... from ...`

当在 `except` 块中抛出一个**新异常**时，Python 会自动把原来的异常设为新异常的上下文，traceback 里会出现：

```text
During handling of the above exception, another exception occurred:
```

这很长，也说明两个错误之间只是“处理旧异常时又出错”的间接关系。如果新异常是对旧异常的有意转换，应该用 `raise 新异常 from 原异常` 明确指定原因，traceback 会显示 `The above exception was the direct cause of the following exception:`，并把原异常保存在新异常的 `__cause__` 属性里：

<div class="py-run" data-py-run data-title="raise ... from：保留异常原因链">
<script type="text/x-python">
def parse(text):
    try:
        return int(text)
    except ValueError as e:
        raise ValueError("配置项必须是整数") from e
try:
    parse("abc")
except ValueError as e:
    print("外层：", e)
    print("原因：", type(e.__cause__).__name__)
</script>
</div>

输出 `外层： 配置项必须是整数` 和 `原因： ValueError`。调用方拿到的异常消息变成了更清楚的业务提示“配置项必须是整数”，同时通过 `e.__cause__` 仍能找到原来的 `ValueError`，traceback 也会完整保留两段调用信息。若底层错误属于实现细节、不想暴露给调用方，可以在 `except` 中用 `raise 新异常 from None`，把原异常上下文隐藏掉，只显示新异常；但一般调试和排错更应该保留异常链。

## 自定义异常（⭐重点）

Python 内置的异常类型覆盖了大多数通用错误，但业务代码经常需要表达更具体的错误：库存不足、余额不够、配置缺失、重复报名。虽然用 `ValueError("库存不足")` 也能工作，但调用方只能靠错误消息文本区分不同情况，既脆弱又不优雅。**自定义异常**就是继承 `Exception`（或它的某个子类）定义的异常类：

```python
class AppError(Exception):
    """应用异常基类"""

class ConfigError(AppError):
    """配置错误"""

class NetworkError(AppError):
    """网络错误"""
```

定义自定义异常通常遵循几个习惯：

- **继承 `Exception` 或更具体的子类**，不要直接继承 `BaseException`（那是留给 `SystemExit`、`KeyboardInterrupt` 这类系统级退出信号的）；如果希望它也算一种参数错误，可以继承 `ValueError`。
- **类名以 `Error` 结尾**，简短并准确描述问题，例如 `InsufficientStockError`、`InvalidScoreError`。
- 只有需要携带额外信息时才重写 `__init__`，并且调用 `super().__init__(消息)`，让 `str(e)`、`repr(e)` 和 traceback 都能显示消息。
- 保留必要属性，例如剩余库存、出错的行号、非法的字段名，让捕获方能做针对性处理，而不是去解析字符串。

<div class="py-run" data-py-run data-title="自定义异常：携带额外属性">
<script type="text/x-python">
class OutOfStockError(Exception):
    def __init__(self, item, left):
        super().__init__(f"{item} 只剩 {left} 件")
        self.item, self.left = item, left
try:
    raise OutOfStockError("笔记本", 2)
except OutOfStockError as e:
    print("下单失败：", e)
    print(e.item, e.left)
</script>
</div>

输出 `下单失败： 笔记本 只剩 2 件` 和 `笔记本 2`。`OutOfStockError.__init__` 接收商品名和剩余数量，先调用 `super().__init__(...)` 保存人类可读的消息，再保存 `self.item`、`self.left` 两个属性。`print(e)` 输出构造好的消息；捕获方还可以直接读取 `e.left` 做补货或展示，不必去切分错误文本。

实际使用时，在检查函数里 `raise` 这个异常，调用方按需捕获：

```python
def buy(item, count, stock):
    if count > stock:
        raise OutOfStockError(item, stock)
    return f"已购买 {count} 件 {item}"

try:
    print(buy("笔记本", 5, 2))
except OutOfStockError as e:
    print("库存不够，还差", 5 - e.left, "件")
```

自定义异常的价值在**分类捕获**。有了 `AppError` 基类，外层可以统一处理 `except AppError:`，也可以只处理 `except ConfigError:`；但同样要遵守“子类在前、父类在后”的顺序。注意不要滥用自定义异常：参数类型不对用 `TypeError`、取值不对用 `ValueError`、文件不存在用 `FileNotFoundError` 就够了，只有当调用方确实需要区分这种错误、或需要携带额外数据时才新建异常类。

## assert 断言与测试（⭐重点）

**断言**（assertion）是写在代码里的“我确信这里成立”的检查：

```python
assert 条件
assert 条件, "失败时的说明"
```

它等价于：

```python
if not 条件:
    raise AssertionError("失败时的说明")
```

条件为真时什么也不发生；条件为假时抛出 `AssertionError`，消息就是逗号后面的说明。下面的 `average` 用断言检查“传入的分数列表非空”，这是在检查函数的**内部前提**：

<div class="py-run" data-py-run data-title="assert 断言与 AssertionError">
<script type="text/x-python">
def average(scores):
    assert len(scores) > 0, "分数列表不能为空"
    return sum(scores) / len(scores)
print(average([80, 90, 100]))
try:
    average([])
except AssertionError as e:
    print("断言失败：", e)
</script>
</div>

输出 `90.0` 和 `断言失败： 分数列表不能为空`。第一次调用 `average([80, 90, 100])` 条件成立，断言不产生任何输出，函数返回平均值 `90.0`；第二次传入空列表，`len(scores) > 0` 为假，抛出带消息的 `AssertionError`，被外层 `except` 捕获并打印消息。

### 断言不是输入校验

使用 `assert` 要牢记几条边界：

- **不要用 `assert` 校验用户输入或外部数据**：用户填错分数应该得到清楚的提示并可以重新输入，而断言失败是程序内部错误；更关键的是，Python 用 `-O` 优化选项运行时，会**移除所有 `assert` 语句**，条件根本不会执行。所以用断言做参数校验，在 `python -O script.py` 下会完全失效。运行时必须保证的校验要用 `if ...: raise ValueError(...)`。
- **断言条件里不要写有副作用的操作**：例如 `assert save_data(data)` 在 `-O` 下连 `save_data` 都不会调用；断言只用来检查，不应改变程序状态。
- **不要写成元组**：`assert (n > 0, "必须为正")` 中的括号让条件变成了一个非空元组 `(False, "必须为正")`，而非空元组永远为真，断言永远不会失败。正确写法是 `assert n > 0, "必须为正"`，不加括号；如果条件本身复杂，可以写 `assert (n > 0 and n < 150), "..."`，注意逗号位置在括号外。
- **断言失败的消息要对开发者有用**：写清楚期望什么、实际什么，例如 `assert n >= 0, f"分数不能为负，实际为 {n}"`，而不是只写 `assert n >= 0` 让后来的人猜。

| 工具 | 用途 | 失败表现 | 是否会被 `-O` 移除 |
| --- | --- | --- | --- |
| `assert 条件, 消息` | 开发期检查内部假设、写小型测试 | 抛 `AssertionError` | 会 |
| `if 不合法: raise ValueError(...)` | 校验用户输入、外部数据、公共接口参数 | 抛对应异常，调用方可捕获处理 | 不会 |
| `try...except` | 处理可预期的运行时错误，恢复或友好提示 | 进入对应处理分支 | 不会 |

### 从断言到自动化测试

把输入、调用和期望输出固定下来，用断言检查，就是最基本的**测试**。手工运行几次只能说明“这次没看到问题”，而写成测试函数后，每次修改代码都可以重新运行，逐次确认原有功能没有被破坏（回归测试）。

下面把“分数归一化”函数的正常值、边界值和非法值写成一组快速检查：

<div class="py-run" data-py-run data-title="用 assert 做基本测试，用异常检查非法输入">
<script type="text/x-python">
def normalize(score):
    if not 0 <= score <= 100:
        raise ValueError("分数越界")
    return score
assert normalize(0) == 0
assert normalize(100) == 100
try:
    normalize(120)
except ValueError:
    print("越界检查通过")
</script>
</div>

输出 `越界检查通过`。前两行 `assert` 检查边界值 `0` 和 `100` 都能原样返回；对于非法输入 `120`，期望行为是抛出 `ValueError`，不能简单地用 `assert normalize(120) == ...` 来测，因为函数直接抛异常会让断言中断，所以用 `try...except ValueError` 确认它确实抛出，再打印通过信息。实际写测试时，正常值应该覆盖典型输入和边界值（如 `0`、`100`、小数 `59.5`），异常路径要确认抛出的类型正确；如果函数有多个分支，每个分支至少有一个测试用例。

真实的项目通常用测试框架来发现和运行测试。第三方框架 **pytest** 最常用，测试文件命名为 `test_*.py`，测试函数命名为 `test_*`，直接用普通的 `assert` 断言，由 `pytest` 自动发现和执行：

```python
# test_scores.py
import pytest
from scores import normalize

def test_normal_and_boundary():
    assert normalize(0) == 0
    assert normalize(100) == 100
    assert normalize(59.5) == 59.5

def test_out_of_range():
    with pytest.raises(ValueError):
        normalize(120)
```

在终端运行 `pip install pytest` 安装后，在项目目录执行 `pytest`，它会收集所有 `test_*.py` 里的 `test_*` 函数，逐个运行并报告通过/失败；断言失败时会显示期望值、实际值和出错行号，`pytest.raises(ValueError)` 用来检查一段代码是否抛出指定异常。标准库也内置了 **unittest** 模块，通过继承 `unittest.TestCase`、写 `test_` 开头的方法，用 `self.assertEqual`、`self.assertRaises` 等断言，并可用 `python -m unittest` 运行，不需要额外安装。初学时可以先记住三件事：

1. 测试函数**不打印结果，只用断言判断**，失败会以异常形式报告；
2. 每个测试只验证一个明确行为，测试之间相互独立、不依赖执行顺序；
3. 覆盖正常、边界和错误输入，修复 bug 后补一条对应的回归测试。

测试通过只能说明这些用例没有发现问题，不能证明程序绝对没有 bug；但它能极大降低修改代码时“改一处、坏三处”的风险，也是读懂陌生项目行为说明的最好材料。

## 常见误解

- **“用 `try...except` 把代码包起来就不会报错了”**：`try` 只能捕获它包住的语句里抛出的异常，而且必须有匹配的 `except` 类型；捕获后如果你没有正确处理（例如空 `pass` 或只打印后继续用错误的数据），程序可能不崩溃却给出错误结果，这比直接报错更危险。
- **“`except` 随便写个 Exception 就行，最好再裸写 `except:`”**：裸 `except:` 会捕获 `KeyboardInterrupt`、`SystemExit` 等 `BaseException`，导致 Ctrl+C 无法中断、`sys.exit()` 失效；`except Exception` 才是普通异常的兜底。能用具体类型就用具体类型，兜底分支放在最后并记录错误。
- **“多个 `except` 顺序无所谓”**：`except` 从上到下只执行第一个匹配的分支；父类写在子类前面会让子类分支永远不被执行。把具体异常写在前面，`Exception` 放在最后。
- **“`else` 和 `finally` 都会执行”**：`else` 只在 `try` 块**没有异常**时执行；只要进入任何 `except`（或 `try` 中抛出了未处理异常），`else` 都不执行；`finally` 才是什么情况下都执行（包括 `return`、异常传播），除非进程被强制结束等极端情况。
- **“`finally` 只是收尾，不会影响返回值”**：`try` 或 `except` 里的 `return` 会先等 `finally` 执行完；如果 `finally` 中也有 `return`/`break`/`continue`，会覆盖原来的返回值，甚至吞掉正在传播的异常，必须避免。
- **“`raise e` 和 `raise` 完全一样”**：在 `except` 块中两者都能把异常继续抛出，但裸 `raise` 保留原始 traceback，`raise e` 会把异常重新抛出并把当前位置加入栈顶，调试时可能掩盖最初出错点。记录日志后重新抛出请写裸 `raise`。
- **“在 `except` 中抛出的新异常会替代原异常，看不到原因”**：Python 会隐式保留原异常作为上下文；用 `raise 新异常 from 原异常` 可以明确声明因果关系，放在 `__cause__` 中并在 traceback 中显示；`from None` 才会隐藏原异常。
- **“自定义异常要继承 BaseException，或者直接写 `class MyError: pass` 也行”**：自定义异常必须继承 `Exception` 或它的子类，否则不会被 `except Exception` 捕获，行为像系统级退出信号；不继承异常类的普通类不能 `raise`（会报 `TypeError: exceptions must derive from BaseException`）。
- **“`assert` 可以用来检查用户输入，反正失败也会报错”**：`python -O` 会移除所有 `assert` 语句，依赖它做输入校验会在优化模式下失效；用户输入应使用 `if ...: raise ValueError(...)`，断言只用于内部假设和测试。
- **“`assert (条件, 消息)` 和 `assert 条件, 消息` 一样”**：加括号后第一项变成一个非空元组，永远为真，断言完全失效；消息在逗号后面，不要在条件两侧加一对把消息也包进去的括号。
- **“捕获后就该在 `except` 里写 `return None`，别让异常继续抛”**：如果当前层级不知道如何处理，就记录后重新 `raise` 或交给上层；随意返回 `None` 会让调用方把错误当成正常结果，引发后续更难定位的错误。

## 小结

| 主题 | 关键写法 | 要点 |
| --- | --- | --- |
| 异常体系 | `BaseException` → `Exception` → `ValueError`、`LookupError`、`OSError` 等 | 捕获父类会捕获子类；`SystemExit`、`KeyboardInterrupt` 不属于 `Exception` |
| 读 traceback | 从最后一行看起 | 最后一行是异常类型与消息；往上是调用栈，最内层最接近出错点 |
| 捕获异常 | `except 类型 as e:`、`except (类型1, 类型2) as e:` | 只执行第一个匹配分支；子类写前面；`e` 离开 `except` 后失效 |
| `else` | 跟在 `except` 之后 | 只有 `try` 没有异常时才执行；其中的异常不被本 `except` 捕获 |
| `finally` | 可单独与 `try` 搭配 | 无论正常、异常、`return`/`break` 都执行；不要在 `finally` 中 `return` |
| 主动抛出 | `raise ValueError("消息")` | 立即中断并沿调用栈传播；参数/状态不合法时主动 `raise` |
| 重新抛出与异常链 | `raise`、`raise 新异常 from e` | 裸 `raise` 保留原始 traceback；`from e` 设置 `e.__cause__`，`from None` 隐藏上下文 |
| 自定义异常 | `class OutOfStockError(Exception): ...` | 继承 `Exception` 或具体子类；调用 `super().__init__(消息)`；可保存额外属性；名字以 `Error` 结尾 |
| 断言 | `assert 条件, "消息"` | 失败抛 `AssertionError`；用于内部假设和测试，不用来校验用户输入；`-O` 会移除断言；不要写成元组 |
| 测试 | `assert` 检查结果，`pytest.raises` / `try...except` 检查异常 | 覆盖正常、边界、错误路径；用 pytest 或 unittest 自动发现运行；测试函数不打印只断言 |

文件、命令行和异常处理都写熟之后，常规的顺序执行脚本已经难不倒我们。但有一类场景顺序代码处理得很吃力：一边等网络响应、一边等文件下载、一边处理其他请求——这就是下一节 3.7 的异步架构要解决的问题。

## 【名词解释】

**1.** 异常、traceback

??? question "名词解释 1 参考答案"
    **异常（exception）**：程序运行时发生的错误事件，在 Python 中以异常对象表示，包含异常类型、消息和 traceback。异常发生时，正常流程被中断，解释器沿调用栈向上寻找能匹配的 `except`；若没有被捕获，程序打印 traceback 并终止。语法错误（`SyntaxError`）在编译阶段就会报错，通常不能用同一文件里的 `try` 捕获；运行时异常则可以被处理。

    **traceback（回溯信息）**：异常未捕获时打印的调用栈信息，列出从程序入口到出错位置的函数调用帧。阅读时先看最后一行：格式为 `异常类型: 消息`；再往上看各栈帧的文件名、行号和函数名，越靠下越接近实际出错位置。异常被重新抛出或用 `raise ... from e` 链接时，traceback 中会出现多个异常段，分别说明处理旧异常时出错或直接原因。

**2.** `try / except / else / finally`

??? question "名词解释 2 参考答案"
    `try` 语句用于捕获和处理异常，完整形式包含四个子句：

    - **`try`**：放入可能抛出异常的代码，顺序执行到结束或抛出异常。
    - **`except 异常类型 as e`**：按从上到下的顺序匹配异常；只执行第一个匹配的分支，可用元组一次匹配多种异常。若没有匹配的 `except`，执行 `finally` 后异常继续向外抛出。子类异常写在父类前面，避免父类分支先截获。
    - **`else`**：可选，必须写在所有 `except` 之后。仅当 `try` 块没有发生异常时执行；执行过 `except` 则不执行 `else`。`else` 中抛出的异常不会被前面的 `except` 捕获。
    - **`finally`**：可选，无论 `try` 正常结束、抛出异常、执行 `return`/`break`/`continue` 都会执行（在 `return` 真正返回前、异常继续传播前）。常用于清理资源。若 `finally` 中写 `return` 会覆盖原返回值，甚至吞掉异常，应避免。

    `try` 后至少要有一个 `except` 或 `finally`。应捕获具体异常，不要用裸 `except:`（会捕获 `KeyboardInterrupt`、`SystemExit` 等），不要用 `except: pass` 静默吞错。

**3.** `raise`、重新抛出、异常链

??? question "名词解释 3 参考答案"
    **`raise`**：主动抛出异常的语句。`raise ValueError("分数越界")` 抛出带消息的异常实例，`raise ValueError` 抛出新创建的异常类实例；异常抛出后当前流程立即中断，沿调用栈传播直到被匹配的 `except` 捕获，否则程序打印 traceback 并退出。用于参数校验、业务规则检查、内部状态错误，或把底层错误转换为更有意义的异常。

    **重新抛出**：在 `except` 块中处理不了或只想记录日志时继续抛出当前异常。推荐写**裸 `raise`**，它保留原来的异常对象和完整 traceback；写 `raise e` 也能抛出，但会把当前行加入 traceback 顶部，可能掩盖最初出错点。裸 `raise` 只能在 `except` 中或当前有活动异常时使用，否则报 `RuntimeError`。

    **异常链**：一个异常在传播过程中又引发了另一个异常，Python 会把两者链接起来。在 `except` 中用 `raise 新异常 from 原异常` 时，原异常保存在新异常的 `__cause__` 中，traceback 显示 “The above exception was the direct cause...”；若只写 `raise 新异常`，原异常隐式保存在 `__context__` 中，traceback 显示 “During handling of the above exception...”。`raise 新异常 from None` 隐藏原异常上下文。使用 `from e` 能保留根因，方便调试，同时把对外消息换成更贴切的业务描述。

**4.** 断言 `assert`、单元测试

??? question "名词解释 4 参考答案"
    **断言（assert）**：写成 `assert 条件, "失败说明"` 的语句，条件为假时抛出 `AssertionError`，消息为逗号后的说明。等价于 `if not 条件: raise AssertionError("失败说明")`。用于开发期检查内部假设、不变量和写轻量测试。不能用于校验用户输入或关键运行时条件，因为 `python -O` 会移除所有 `assert` 语句使其完全失效；条件里也不能带副作用。不要写成 `assert (条件, "说明")`，因为那是恒真的非空元组。

    **单元测试**：针对程序最小可测试单元（通常是函数或类）编写的自动化检查：准备输入、调用被测代码、用断言比较实际结果与期望结果，并覆盖正常情况、边界值和异常路径。测试函数之间应相互独立、结果可重复，不依赖手工观察。Python 标准库自带 `unittest`（通过继承 `unittest.TestCase`，用 `assertEqual`、`assertRaises` 等断言，`python -m unittest` 运行）；第三方库 `pytest` 更简洁，自动发现 `test_*.py` 中的 `test_*` 函数，直接用 `assert`，并用 `with pytest.raises(ValueError):` 检查异常。测试通过只能说明现有用例未发现问题，不能证明程序绝对无 bug，但能有效防止回归。

## 【选择题】

**1.** 下面代码的输出是？

```python
def calc(x):
    try:
        y = 10 // x
    except ZeroDivisionError:
        return "除零"
    else:
        return y + 1
    finally:
        print("最后", x)

print(calc(2))
print(calc(0))
```

- A. 依次为 `最后 2`、`6`、`最后 0`、`除零`
- B. 依次为 `6`、`最后 2`、`除零`、`最后 0`
- C. 依次为 `6`、`除零`、`最后 2`、`最后 0`
- D. 依次为 `最后 2`、`最后 0`、`6`、`除零`

??? question "第 1 题参考答案与解析"
    **A（`最后 2`、`6`、`最后 0`、`除零`）**。

    调用 `calc(2)`：`10 // 2 = 5`，`try` 没有异常，跳过 `except` 进入 `else`，计算 `return y + 1` 得 `6`；但返回前先执行 `finally`，打印 `最后 2`，然后函数真正返回 `6`，外层 `print` 打印 `6`。调用 `calc(0)`：`10 // 0` 抛 `ZeroDivisionError`，进入 `except`，执行 `return "除零"`；返回前仍先执行 `finally` 打印 `最后 0`，再返回 `"除零"` 并由外层 `print` 打印。注意 `finally` 在 `return` 的表达式求值之后、控制权交还之前执行，所以`最后 x`总是在对应结果之前打印；进入 `except` 时 `else` 不执行。

**2.** 下面代码的输出是？

```python
try:
    d = {"a": 1}
    print(d["b"])
except LookupError as e:
    print("查找", type(e).__name__)
except KeyError as e:
    print("键", "b" in str(e))
except Exception as e:
    print("其他")
```

- A. `键 True`
- B. `查找 KeyError`
- C. `其他`
- D. 抛出 `KeyError`，没有被捕获

??? question "第 2 题参考答案与解析"
    **B（`查找 KeyError`）**。

    `d["b"]` 中字典没有键 `"b"`，抛出 `KeyError`。`KeyError` 是 `LookupError` 的子类，`except` 按从上到下的顺序匹配，第一个 `except LookupError` 就能接住它，打印`查找 KeyError`，后面的 `except KeyError` 和 `except Exception` 都不会再执行。如果想让 `except KeyError` 生效，必须把它写在 `except LookupError` 前面。这是“子类异常写在父类前面”的典型考点；虽然第二个分支语法上没错，但属于永远执行不到的死代码。

**3.** 下面代码的输出是？

```python
def f():
    try:
        int("x")
    except ValueError as e:
        raise RuntimeError("处理失败") from e

try:
    f()
except RuntimeError as e:
    print(type(e).__name__, type(e.__cause__).__name__)
```

- A. `RuntimeError ValueError`
- B. `RuntimeError NoneType`
- C. `ValueError RuntimeError`
- D. `RuntimeError KeyError`

??? question "第 3 题参考答案与解析"
    **A（`RuntimeError ValueError`）**。

    `int("x")` 抛出 `ValueError`，进入 `except ValueError as e`；`raise RuntimeError("处理失败") from e` 抛出新异常 `RuntimeError`，并通过 `from e` 把原来的 `ValueError` 设置为其直接原因，保存在 `e.__cause__` 中。外层的 `except RuntimeError as e` 捕获到的是新的 `RuntimeError`，所以 `type(e).__name__` 是 `"RuntimeError"`，`type(e.__cause__).__name__` 是 `"ValueError"`。如果没有写 `from e`，原异常会放在 `__context__` 而非 `__cause__`，`__cause__` 为 `None`，那对应选项 B 的情况。

**4.** 下面代码的输出是？

```python
class InvalidAgeError(ValueError):
    pass

def set_age(age):
    if age < 0:
        raise InvalidAgeError("年龄不能为负")
    return age

try:
    set_age(-1)
except ValueError as e:
    print(isinstance(e, InvalidAgeError), type(e).__name__)
```

- A. `True InvalidAgeError`
- B. `True ValueError`
- C. `False InvalidAgeError`
- D. 抛出 `TypeError`，因为 `InvalidAgeError` 没有重写 `__init__`

??? question "第 4 题参考答案与解析"
    **A（`True InvalidAgeError`）**。

    `InvalidAgeError` 继承自 `ValueError`，是 `ValueError` 的子类。`set_age(-1)` 中 `age < 0` 成立，抛出 `InvalidAgeError("年龄不能为负")`。外层写的是 `except ValueError`，因为父类 `ValueError` 能捕获子类 `InvalidAgeError` 的实例，所以进入该分支；实例实际类型是 `InvalidAgeError`，`isinstance(e, ValueError)` 和 `isinstance(e, InvalidAgeError)` 都为 `True`，打印 `True InvalidAgeError`。子类没有重写 `__init__` 时会直接继承父类的构造方法，可以正常带消息创建，不会因此报 `TypeError`。

**5.** 下面代码的输出是？

```python
def f():
    try:
        return "try"
    finally:
        return "finally"

print(f())
```

- A. `try`
- B. `finally`
- C. 先输出 `try` 再输出 `finally`
- D. 抛出 `RuntimeError`

??? question "第 5 题参考答案与解析"
    **B（`finally`）**。

    `try` 中的 `return "try"` 先算出返回值 `"try"`，但在真正返回前必须执行 `finally`。`finally` 里又执行 `return "finally"`，这个新的 `return` 会直接结束函数并返回 `"finally"`，把原来的返回值 `"try"` 覆盖掉，最终 `print(f())` 输出 `finally`。这是一个反例：虽然语法合法，但会掩盖原本的返回值（如果 `try` 中是抛异常，`finally` 里的 `return` 甚至会吞掉异常）。实际编码中应避免在 `finally` 里写 `return`。

**6.** 下面代码的输出是？

```python
import sys

try:
    try:
        sys.exit(2)
    except Exception:
        print("Exception 捕获")
    finally:
        print("清理")
except SystemExit as e:
    print("退出", e.code)
```

- A. 依次为 `Exception 捕获`、`清理`、`退出 2`
- B. 依次为 `清理`、`退出 2`
- C. 依次为 `清理`，然后程序直接退出，`退出 2` 不打印
- D. `退出 2`

??? question "第 6 题参考答案与解析"
    **B（`清理`、`退出 2`）**。

    `sys.exit(2)` 抛出 `SystemExit(2)`。`SystemExit` 直接继承 `BaseException`，不是 `Exception` 的子类，所以内层的 `except Exception` 捕获不到它，不会打印`Exception 捕获`。但 `finally` 不管是否发生异常都会执行，于是打印`清理`；随后 `SystemExit` 继续向外传播，被外层的 `except SystemExit as e` 捕获，`e.code` 为 `2`，打印`退出 2`。如果内层写成裸 `except:`，就会把 `SystemExit` 也捕获，导致程序无法按预期退出——这是不要使用裸 `except` 的典型例子。

**7.** 下面代码的输出是？

```python
def check(n):
    assert (n > 0, "必须为正数")
    return n * 2

print(check(-1))
```

- A. 抛出 `AssertionError: 必须为正数`
- B. `-2`
- C. `None`
- D. 抛出 `TypeError`

??? question "第 7 题参考答案与解析"
    **B（`-2`）**。

    `assert` 的语法是 `assert 条件, 消息`，条件与消息之间用逗号分隔，不能把两者用括号包成一个元组。代码里写成了 `assert (n > 0, "必须为正数")`，括号内是一个包含 `False` 和字符串的元组；任何非空元组在布尔上下文中都为真，所以断言永远不会失败，也不会打印消息。`check(-1)` 正常返回 `-1 * 2 = -2`。正确写法是去掉把消息也包进去的括号：`assert n > 0, "必须为正数"`，这时 `n = -1` 才会抛出 `AssertionError`。较新的 Python 版本在编译这段代码时还会发出 `SyntaxWarning: assertion is always true, perhaps remove parentheses?`，也是在提醒括号让断言恒为真。

**8.** （多选）关于异常处理、断言与测试，下列说法正确的是？

- A. `except Exception as e` 可以捕获 `ValueError`、`FileNotFoundError`，但捕获不到 `KeyboardInterrupt` 和 `SystemExit`
- B. 在 `except` 块中裸写 `raise` 会重新抛出当前异常，并保留原来的 traceback
- C. 自定义异常通常应继承 `Exception` 或它的子类，并可在 `__init__` 中调用 `super().__init__(消息)`
- D. `assert` 适合在正式程序中校验用户输入，即使使用 `python -O` 运行也照样有效
- E. `try` 块中的异常被某个 `except` 处理后，`else` 子句仍然会执行

??? question "第 8 题参考答案与解析"
    **A、B、C**。

    - **A 正确**：`ValueError`、`FileNotFoundError` 都是 `Exception` 的子孙类；`KeyboardInterrupt`、`SystemExit` 直接继承 `BaseException`，`except Exception` 有意不捕获它们，从而保证 Ctrl+C 和退出请求正常生效。
    - **B 正确**：`except` 块中的裸 `raise` 重新抛出当前异常对象，保留原始 traceback；写 `raise e` 也能抛出，但会从当前行重新抛出，traceback 可能多出当前位置。
    - **C 正确**：自定义异常继承 `Exception`（或 `ValueError` 等具体子类）才能被常规异常处理机制捕获；重写 `__init__` 时调用 `super().__init__(消息)` 可以保证 `str(e)` 和默认输出包含消息。继承 `BaseException` 通常不合适，除非设计系统级退出信号。
    - **D 错误**：`assert` 用于内部假设和测试，不适合校验用户输入；`python -O` 会移除所有 `assert` 语句，依赖它做输入校验会在优化模式下失效，应改用 `if ...: raise ValueError(...)`。
    - **E 错误**：`else` 只在 `try` 块没有发生异常时执行；只要发生了异常，即使被 `except` 捕获并处理完，`else` 也不会执行（`finally` 仍会执行）。

## 【简答题】

**问题1**：什么是异常？traceback 应该怎样阅读？为什么不要使用裸 `except:`？请结合异常继承体系说明。

??? question "问题 1 参考答案"
    **异常**：程序运行时发生的错误事件，在 Python 中表示为异常对象，带有类型、消息和 traceback。异常发生时正常流程中断，解释器沿调用栈向上查找第一个匹配的 `except`；找不到则打印 traceback 并终止程序。语法错误（`SyntaxError`）在编译阶段被拒绝，通常不是同一文件内 `try` 能处理的运行时异常。

    **阅读 traceback**：先看最后一行，格式为 `异常类型: 消息`，它直接说明错误类型和原因；再往上看调用栈帧（文件路径、行号、函数名），越靠下越接近实际出错点（最内层），上面是调用入口。只需重点看属于自己项目的最后一个栈帧。若存在异常链，会看到 `During handling...` 或 `The above exception was the direct cause...`，分别对应隐式上下文 `__context__` 和 `raise ... from e` 设置的 `__cause__`。

    **异常继承体系**：顶层是 `BaseException`，其下包括 `SystemExit`、`KeyboardInterrupt`、`GeneratorExit` 和 `Exception`。绝大多数普通错误（`ValueError`、`TypeError`、`KeyError`、`IndexError`、`FileNotFoundError`、`ZeroDivisionError`、`AssertionError` 等）都继承自 `Exception`。捕获父类会同时捕获子类，例如 `except LookupError` 捕获 `KeyError` 和 `IndexError`，`except OSError` 捕获 `FileNotFoundError`。因此多个 `except` 要把子类写在父类前面，`except Exception` 放在最后兜底。

    **不要用裸 `except:` 的原因**：① `except:` 等价于捕获 `BaseException`，会把 `KeyboardInterrupt` 和 `SystemExit` 一起截住，导致 Ctrl+C 无法中断、`sys.exit()` 无法退出；② 它往往和 `pass` 一起出现，吞掉真正错误，程序带着错误数据继续运行，难以排查；③ 捕获范围过宽，会顺带隐藏 `NameError`、`TypeError` 等本应暴露的 bug。应该捕获具体异常类型；确实需要兜底时用 `except Exception as e:` 并在分支内记录、提示或重新 `raise`。

**问题2**：说明 `try / except / else / finally` 四个子句的执行顺序。`else` 和 `finally` 分别适合放什么代码？在 `finally` 中写 `return` 会有什么问题？

??? question "问题 2 参考答案"
    **执行顺序**：

    1. 按顺序执行 `try` 块；若没有异常，跳过所有 `except`，执行 `else`（若有），最后执行 `finally`（若有），然后继续后面的语句。
    2. 若 `try` 中抛出异常，立即停止 `try` 中剩余语句，按从上到下顺序检查 `except` 子句，只执行**第一个匹配**的分支，然后跳过 `else`，执行 `finally`，再继续后面的语句。
    3. 若没有匹配的 `except`，先执行 `finally`（若有），然后把异常继续向外传播；若没有 `finally` 且无匹配，直接向外传播。
    4. 无论哪条路径，`finally` 都执行，包括 `try`/`except` 中 `return`、`break`、`continue` 的情况，它在函数真正返回或循环跳转前完成。

    `try` 至少要有一个 `except` 或 `finally`；`else` 必须跟在所有 `except` 之后（如果没有 `except` 就不能写 `else`），且 `else` 里的异常不会被前面的 `except` 捕获。

    **`else` 适合的代码**：只有 `try` 成功后才应执行的后续逻辑。把可能出错的语句放在 `try` 中，成功后的计算放在 `else` 中，可以避免本级的 `except` 误捕后续代码的异常。例如：

    ```python
    try:
        n = int(text)
    except ValueError:
        print("输入无效")
    else:
        print("平方是", n * n)
    ```

    **`finally` 适合的代码**：必须执行的清理工作，如关闭手动打开的文件/连接、释放锁、恢复临时修改的设置、删除临时文件。支持上下文管理器的资源优先用 `with`，它相当于更安全的收尾封装。

    **`finally` 中 `return` 的问题**：`try` 或 `except` 里的 `return` 已经确定返回值并准备返回时，`finally` 仍会执行；如果 `finally` 里也 `return`，它会直接结束函数，用新的返回值覆盖原来的返回值；如果此时有异常正在传播，还会把异常吞掉。例如 `try: return "try"` 配 `finally: return "finally"` 最终返回 `"finally"`。所以不要在 `finally` 中使用 `return`、`break`、`continue`，让 `finally` 只做清理。

**问题3**：什么是自定义异常？定义和使用自定义异常时有哪些规范？举一个例子说明如何携带额外信息并用 `raise ... from ...` 保留原因。什么时候应该直接用内置异常？

??? question "问题 3 参考答案"
    **自定义异常**：继承 `Exception`（或它的某个子类，如 `ValueError`）定义的异常类，用来表示项目中特有的错误类型，便于调用方按类型分类捕获，而不是依赖解析错误字符串。

    **规范**：

    1. 继承 `Exception` 或更具体的子类，不要直接继承 `BaseException`（那是 `SystemExit`、`KeyboardInterrupt` 等系统级信号的层级）；如果本质上是“值不合法”，继承 `ValueError` 可以让只捕获 `ValueError` 的旧代码也能接住。
    2. 类名以 `Error` 结尾，名称准确表达错误，如 `OutOfStockError`、`InvalidScoreError`。
    3. 需要携带上下文时重写 `__init__`，先调用 `super().__init__(人类可读消息)`，再保存额外属性（如 `item`、`left`、`line_no`），让调用方读取属性而不是切分消息。
    4. 错误消息要清楚且不包含敏感信息；同一层级的业务异常可以抽一个公共基类（如 `class AppError(Exception): pass`），调用方既能捕获整个类别也能捕获具体子类，`except` 时子类在前。
    5. 在真正违反规则的位置 `raise`，不要创建了异常又忘记抛出；如果是在处理另一个异常时转换错误，用 `raise 新异常 from 原异常` 保留原因链。

    **例子**：

    ```python
    class OutOfStockError(Exception):
        def __init__(self, item, left):
            super().__init__(f"{item} 只剩 {left} 件")
            self.item = item
            self.left = left

    def buy(item, count, stock):
        if count > stock:
            raise OutOfStockError(item, stock)
        return count

    try:
        buy("笔记本", 5, 2)
    except OutOfStockError as e:
        print("下单失败：", e, "，还差", 5 - e.left, "件")
    ```

    在 `except ValueError as e:` 中把底层错误转换为业务异常时写 `raise OutOfStockError(...) from e`，原 `ValueError` 会保存在 `__cause__` 中，traceback 显示直接原因，方便排查。

    **何时用内置异常**：错误的含义已经被内置类型准确表达时直接使用，不要为每个参数检查都新建异常类。例如类型不对用 `TypeError`，值不合法用 `ValueError`，键不存在用 `KeyError`，文件不存在用 `FileNotFoundError`，下标越界用 `IndexError`。只有当调用方需要区分这种错误、或者需要携带额外数据结构时才定义自定义异常，避免异常类泛滥。

**问题4**：`assert` 的语法和作用是什么？为什么不能用 `assert` 校验用户输入？请为函数 `normalize(score)` 写出一组基本测试（可用 `assert` 和 `try...except`，或 pytest 风格），要求覆盖正常值、边界值和非法输入。

??? question "问题 4 参考答案"
    **语法与作用**：`assert 条件, "失败说明"`，条件为假时抛出带说明的 `AssertionError`；不写说明也可以。等价于 `if not 条件: raise AssertionError("失败说明")`。它用于开发期检查内部假设、不变量和编写轻量测试，例如断言分数列表非空、结果在合法范围内。断言失败说明代码逻辑或调用方式有 bug，应尽早暴露。

    **不能校验用户输入的原因**：① 用 `python -O` 或 `python -OO` 运行时会移除所有 `assert` 语句，条件不会执行，依赖它的校验会静默失效；② 断言失败的默认表现是 `AssertionError`，不是面向用户的友好提示，也不适合恢复或重新输入；③ 断言条件不应带副作用。用户输入、文件内容、网络数据等外部数据应使用 `if 条件不满足: raise ValueError("提示")` 校验，让调用方能够捕获处理。另外注意不要写成 `assert (条件, "说明")`，那会变成恒真元组。

    **测试示例**：先写被测函数：

    ```python
    # scores.py
    def normalize(score):
        if not 0 <= score <= 100:
            raise ValueError("分数必须在 0 到 100 之间")
        return score
    ```

    用普通 `assert` 和 `try...except` 做基本测试：

    ```python
    def run_tests():
        # 正常值
        assert normalize(59.5) == 59.5
        assert normalize(80) == 80
        # 边界值
        assert normalize(0) == 0
        assert normalize(100) == 100
        # 非法输入：应抛 ValueError
        for bad in (-1, 101, 120):
            try:
                normalize(bad)
            except ValueError:
                pass
            else:
                raise AssertionError(f"{bad} 应抛出 ValueError")
        print("全部测试通过")

    run_tests()
    ```

    pytest 风格：

    ```python
    import pytest
    from scores import normalize

    def test_normal_and_boundary():
        assert normalize(59.5) == 59.5
        assert normalize(0) == 0
        assert normalize(100) == 100

    def test_out_of_range():
        with pytest.raises(ValueError):
            normalize(-1)
        with pytest.raises(ValueError):
            normalize(101)
    ```

    说明：正常值检查函数保持原值；边界值 `0`、`100` 容易写错比较符号 `<`、`<=`；非法输入不能只用 `==` 断言，要确认抛出 `ValueError`。测试函数只断言不打印，每个测试聚焦一个行为，用例相互独立；修改实现后重新运行即可发现是否出现回归。

## 【代码填空】

**1.** 补全 `parse` 的异常处理，使程序输出：

```text
开始
解析成功 88
收尾
输入有误
收尾
```

需要补全 **4 处 `___`**。其余代码已锁定：

<div class="py-run" data-py-run data-title="代码填空：try、except、else、finally" data-py-answer>
<script type="text/x-python">
def parse(text):
    try:
        value = ___(text)            # ①
    except ___:                       # ②
        print("输入有误")
    else:
        print("解析成功", value)
    finally:
        print("___")                 # ③
print("开始")
parse("___")                         # ④
parse("abc")
</script>
<script type="text/x-python" data-py-answer>
def parse(text):
    try:
        value = int(text)
    except ValueError:
        print("输入有误")
    else:
        print("解析成功", value)
    finally:
        print("收尾")
print("开始")
parse("88")
parse("abc")
</script>
</div>

??? question "代码填空 1 参考答案与解析"
    **四处答案**：

    1. `value = ___(text)` 填 **`int`**：把字符串转成整数，下面 `print("解析成功", value)` 才能输出 `解析成功 88`；若填 `str`，第一组会输出 `解析成功 88` 也碰巧可以，但第二组 `str("abc")` 不会抛异常，会走到 `else` 打印“解析成功 abc”，无法得到“输入有误”，所以必须用 `int`。
    2. `except ___` 填 **`ValueError`**：`int("abc")` 因为字符串不是合法整数而抛出 `ValueError`，该分支打印`输入有误`。写 `Exception` 也能运行，但过于宽泛，不能精准表达这里处理的错误类型；写 `TypeError` 则捕获不到，程序会直接报错退出。
    3. `print("___")` 填 **`收尾`**：`finally` 在两组调用中都会执行，所以输出中两处出现`收尾`，分别紧跟在`解析成功 88`和`输入有误`之后；对应 `else`/`except` 执行后离开函数前执行。
    4. `parse("___")` 填 **`88`**（字符串 `"88"` 即可，填 `'88'` 也对，因为代码中已有引号）：第一组需要解析成功并打印 `解析成功 88`，且第二次 `parse("abc")` 的 `int` 转换会失败进入 `except`，打印`输入有误`。

    执行顺序：先打印`开始`；`parse("88")` 中 `int("88")` 成功，跳过 `except`，进入 `else` 打印`解析成功 88`，再执行 `finally` 打印`收尾`；`parse("abc")` 中 `int("abc")` 抛 `ValueError`，进入 `except` 打印`输入有误`，跳过 `else`，最后 `finally` 再打印一次`收尾`。

**2.** 补全自定义异常与断言检查，使程序输出：

```text
库存不足：A4 纸，剩余 3 件
剩余 3
断言通过
```

需要补全 **4 处 `___`**。其余代码已锁定：

<div class="py-run" data-py-run data-title="代码填空：自定义异常属性与 assert" data-py-answer>
<script type="text/x-python">
class StockError(Exception):
    def __init__(self, item, left):
        super().__init__(f"库存不足：{item}，剩余 {left} 件")
        self.left = left
def take(item, need, stock):
    if need ___ stock:                # ①
        raise StockError(item, stock)
    return need
try:
    take("A4 纸", 5, 3)
except ___ as e:                      # ②
    print(e)
    print("剩余", e.___)               # ③
assert take("A4 纸", 3, 3) == ___     # ④
print("断言通过")
</script>
<script type="text/x-python" data-py-answer>
class StockError(Exception):
    def __init__(self, item, left):
        super().__init__(f"库存不足：{item}，剩余 {left} 件")
        self.left = left
def take(item, need, stock):
    if need > stock:
        raise StockError(item, stock)
    return need
try:
    take("A4 纸", 5, 3)
except StockError as e:
    print(e)
    print("剩余", e.left)
assert take("A4 纸", 3, 3) == 3
print("断言通过")
</script>
</div>

??? question "代码填空 2 参考答案与解析"
    **四处答案**：

    1. `if need ___ stock:` 填 **`>`**：当需要的数量 `need` 大于库存 `stock` 时库存不足，抛出 `StockError`。`take("A4 纸", 5, 3)` 中 `5 > 3` 成立，触发异常；如果填 `<` 或 `>=`，第一组不会按预期抛出异常，输出会不同。
    2. `except ___ as e:` 填 **`StockError`**：捕获 `take` 抛出的自定义异常并绑定到 `e`，这样才能访问它的消息和 `left` 属性。填 `Exception` 也能接住，但写成具体的自定义异常类型更准确，也体现按错误类型分类处理的意义。
    3. `e.___` 填 **`left`**：`StockError.__init__` 在调用 `super().__init__` 后保存了 `self.left = left`，所以异常实例 `e` 上有 `left` 属性；`take("A4 纸", 5, 3)` 把 `stock = 3` 传给 `left`，打印`剩余 3`。
    4. `assert take("A4 纸", 3, 3) == ___` 填 **`3`**：库存 3 件、需要 3 件，满足 `need <= stock`，函数不抛异常并 `return need`，结果是 `3`。断言成立，不输出任何内容，继续执行 `print("断言通过")`。

    补充：第一段输出 `print(e)` 调用 `Exception.__str__`，显示 `super().__init__` 中保存的消息`库存不足：A4 纸，剩余 3 件`；随后输出异常携带的剩余数量`剩余 3`。`assert` 用来检查库存充足时 `take` 的返回值等于请求数量，属于正常路径的断言检查。
