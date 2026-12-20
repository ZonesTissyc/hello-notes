---
comment_id: python-other-paradigms
---

# 2.4　其他软件工程思想

前面三节围绕面向对象展开。但真正写 Python 项目时，你会发现代码并不全是“定义类、创建对象、调用方法”：数据清洗时更想写几个纯粹的函数串成管道，处理实时事件时希望“数据一变化就自动通知”，设计类关系时又常被提醒“优先使用组合，而不是继承”。这些属于**软件工程思想**，它们不是互相排斥的流派，Python 也不要求你只选一种——它是一门**多范式**语言，同一份代码里可以同时出现类、纯函数、数据流和组件拼装。

这一节介绍三种与面向对象并列或互补的思想：**函数式编程**、**响应式编程**和**组合式**。它们分别回答三个不同的问题：

| 思想 | 核心抽象 | 关心的问题 | Python 中的主要工具 | 典型场景 |
| --- | --- | --- | --- | --- |
| 函数式编程 | 纯函数、不可变数据、函数组合 | 数据**如何被变换** | `lambda`、`map`/`filter`/`reduce`、推导式、`functools` | 数据清洗与转换、统计计算、并发安全 |
| 响应式编程 | 数据流（Observable）、订阅者、操作符 | 数据**随时间变化**时如何传播 | 观察者模式、`Subject`、RxPY、`asyncio` 流、前端响应式框架 | 事件处理、实时监控、GUI、异步 I/O |
| 组合式 | 组件、has-a、委托、函数组合 | 如何用**小单元拼出大系统** | 对象组合、依赖注入、`compose`/管道、装饰器、中间件 | 架构设计、代码复用、可替换的流水线 |

## 声明式与命令式

在展开之前先区分一对描述方式：

- **命令式**：告诉计算机“**怎么做**”——先循环、再判断、然后给变量赋值、修改列表。C、面向过程、大部分面向对象代码都是命令式风格。
- **声明式**：告诉计算机“**做什么**”——我要“筛选出偶数并平方求和”，至于循环怎么写、下标怎么变，由语言或库负责。SQL、正则表达式、HTML 以及下面的函数式、响应式都偏声明式。

声明式的代码通常更短、更接近问题描述；命令式代码通常更灵活、更容易精确控制每一步。两者在 Python 里混合出现，没有高低之分。

## 函数式编程

课程课件里也把这一部分称为“**泛函编程**”。函数式编程（Functional Programming，FP）把计算看作**函数的求值**，用函数的组合来描述程序。它有三个关键词：**纯函数**、**不可变数据**、**函数是一等公民**。Python 不是纯函数式语言（变量默认可变、语句和副作用随处可见），但吸收了函数式的主要特性。

### 纯函数与副作用

**纯函数**（pure function）指满足两个条件的函数：

1. **相同的输入永远得到相同的输出**，函数的返回值只由参数决定；
2. **没有副作用**（side effect），即不修改任何外部状态。

**副作用**包括：修改全局变量或可变参数、打印输出、读写文件、访问网络、修改数据库，甚至依赖当前时间或随机数（导致相同输入得到不同输出，也不纯）。对比下面两段代码：

```python
# 纯函数：只看参数，只返回结果
def gc_content(seq):
    return sum(ch in "GC" for ch in seq) / len(seq)

# 不纯：修改了传入的列表，还打印了内容
def scale_in_place(scores):
    for i in range(len(scores)):
        scores[i] = scores[i] * 1.1
    print("已缩放", len(scores))
    return scores
```

纯函数的优点很直接：

- **可预测**：调用结果只取决于参数，读代码时不用追踪外部状态；
- **好测试**：给定输入断言输出即可，不需要准备全局变量或模拟环境；
- **可缓存**：同样的输入结果不变，可以缓存起来避免重复计算（`lru_cache`）；
- **可并行、可重排**：没有共享状态的修改，多个纯函数调用先后顺序无关，也可以安全地放到多线程、多进程里；
- **可组合**：纯函数的输出可以直接作为另一个纯函数的输入，像积木一样拼接。

实际程序不可能完全没有副作用——总得读文件、打印结果、写数据库。函数式的做法是**把纯函数放在核心，把副作用集中到边缘**：核心计算尽量写成纯函数，输入输出在程序边界统一处理。

<div class="py-run" data-py-run data-title="纯函数返回新数据，不修改外部状态">
<script type="text/x-python">
def add_tax(price, rate=0.1):
    return round(price * (1 + rate), 2)

prices = [100, 200, 300]
with_tax = [add_tax(p) for p in prices]
print(prices, with_tax)
</script>
</div>

输出 `[100, 200, 300] [110.0, 220.0, 330.0]`。`add_tax` 只依赖参数、只返回结果，`prices` 没有被改动。如果写成在函数里直接 `prices[i] *= 1.1`，调用一次就会永久改变原列表，第二次调用又叠加一次 10%，结果取决于调用历史，这就是副作用带来的不可预测。

### 不可变数据

**不可变**（immutability）指对象创建后其值不能被修改；需要“变化”时不是改原对象，而是**创建新对象**。Python 中常见类型的可变性如下：

| 不可变（immutable） | 可变（mutable） |
| --- | --- |
| `int`、`float`、`bool`、`complex` | `list`、`dict`、`set`、`bytearray` |
| `str`、`bytes`、`tuple` | 自定义类的实例（默认可以随意改属性） |
| `frozenset` | 大多数容器类的实例 |

所以下面这些行为在 Python 里很常见：

- `sorted(nums)` 返回**新列表**，原列表不变；`nums.sort()` 是**原地修改**，返回 `None`；
- `s.upper()`、`s.replace(...)`、`s.strip()` 都返回新字符串，原字符串不变；
- 元组不能修改元素，适合存放“一条记录”；`frozenset` 是不可变集合，可以作为字典的键；
- 要“修改”字典，可以写 `new = {**old, "GC": 0.52}` 或 `new = old | {"GC": 0.52}`（Python 3.9+），得到新字典；
- 要“修改”列表，可以写 `new = old[:] + [x]` 或 `new = [*old, x]`，得到新列表。

与 C++ 的 `const`、Java 的 `final` 相比，Python 没有在语言层面强制不可变的关键字：`final` 约束的也只是引用不再指向别的对象，对象内容仍可改。Python 靠**选择不可变类型 + 编码约定**来获得不可变的好处：数据不会被别的函数悄悄改掉，传到哪都能放心使用，还天然可以作为集合元素或字典键。代价是每次修改都要创建新对象，数据量很大、更新频繁时有额外开销。

<div class="py-run" data-py-run data-title="返回新列表而不是原地修改">
<script type="text/x-python">
def add_score(scores, extra):
    return scores + [extra]          # + 返回新列表

scores = [80, 90]
new_scores = add_score(scores, 100)
print(scores, new_scores)
print(new_scores is scores)
</script>
</div>

输出 `[80, 90] [80, 90, 100]` 和 `False`：`scores + [extra]` 创建了一个新列表，原列表保持 `[80, 90]`，两个变量指向不同对象。如果函数里写的是 `scores.append(extra); return scores`，原列表会被改掉，调用方原来的数据就“消失”了。

### 函数是一等公民与高阶函数

**一等公民**（first-class citizen）指函数和其他值一样，可以赋给变量、放进列表或字典、作为参数传给另一个函数、作为返回值返回。1.7 里已经看到过：`def` 把一个函数对象绑定到名字上，`lambda` 可以直接产生匿名函数，函数可以返回内层函数形成闭包。

**高阶函数**（higher-order function）是**接收函数作为参数，或者返回函数**的函数。内置的 `sorted(..., key=...)`、`map()`、`filter()` 以及 `functools.reduce()` 都是高阶函数；自己定义“接收一个函数并调用它”的函数，也是高阶函数：

<div class="py-run" data-py-run data-title="高阶函数：把函数作为参数和返回值">
<script type="text/x-python">
def apply_twice(func, value):
    return func(func(value))

def shout(text):
    return text.upper() + "!"

print(apply_twice(shout, "atgc"))
print(sorted(["ATGC", "A", "ATG"], key=len, reverse=True))
</script>
</div>

输出 `ATGC!!` 和 `['ATGC', 'ATG', 'A']`。`apply_twice` 不关心 `func` 具体是什么，只负责“调用它两次”；`shout` 被调用两次：第一次得到 `"ATGC!"`，第二次对结果再加感叹号得到 `"ATGC!!"`。第二行把内置函数 `len` 作为 `key` 传进去，按长度降序排序，函数名后面**不能加括号**——加括号就变成先调用再传结果了。

### map、filter、reduce

数据处理中最常用的三个函数式工具，课件里也重点介绍了它们：

| 工具 | 作用 | 返回值 | 示例 |
| --- | --- | --- | --- |
| `map(func, iterable)` | 对每个元素应用 `func`，映射成新值 | 惰性迭代器 | `map(lambda x: x * x, nums)` |
| `filter(func, iterable)` | 保留使 `func` 返回真值的元素 | 惰性迭代器 | `filter(lambda x: x % 2 == 0, nums)` |
| `functools.reduce(func, iterable, init)` | 用二元函数把元素两两累积成一个值 | 单个结果 | `reduce(lambda a, b: a + b, nums, 0)` |

`map` 和 `filter` 返回的是**迭代器**而不是列表，采用惰性求值：不遍历就不计算，可以配合 `list()` 转成列表，或直接交给 `sum()`、`for` 循环消费。`reduce` 不在内置函数里，需要 `from functools import reduce`。

<figure class="doc-figure doc-figure--diagram">
  <img src="./functional-pipeline.svg" alt="函数式管道示意图：输入 [1, 2, 3, 4, 5, 6] 经过 filter 筛选偶数得到 [2, 4, 6]，再经过 map 平方得到 [4, 16, 36]，最后经过 reduce 求和得到 56；每一步都返回新对象，原列表不变" width="720" height="268" loading="lazy">
  <figcaption>函数式管道：每个阶段接收上一阶段的结果并返回新对象，原数据始终不变；同样的事也可以用列表推导式或生成器表达式完成。</figcaption>
</figure>

<div class="py-run" data-py-run data-title="filter → map → reduce">
<script type="text/x-python">
from functools import reduce

nums = [1, 2, 3, 4, 5, 6]
evens = list(filter(lambda x: x % 2 == 0, nums))
squares = list(map(lambda x: x * x, evens))
total = reduce(lambda acc, x: acc + x, squares, 0)
print(evens, squares, total)
</script>
</div>

输出 `[2, 4, 6] [4, 16, 36] 56`。`filter` 保留偶数；`map` 把每个偶数平方；`reduce` 从初始值 `0` 开始，依次把 `acc` 和当前元素相加：`0 + 4 = 4`、`4 + 16 = 20`、`20 + 36 = 56`。注意 `list()` 这一步：直接 `print(filter(...))` 只会看到 `<filter object at ...>`，因为它是惰性迭代器。

在 Python 里，同样的逻辑用**列表推导式**往往更短、更易读，PEP 8 也更推荐：

<div class="py-run" data-py-run data-title="列表推导式写法">
<script type="text/x-python">
nums = [1, 2, 3, 4, 5, 6]
squares = [x * x for x in nums if x % 2 == 0]
print(squares, sum(squares))
</script>
</div>

输出 `[4, 16, 36] 56`。`[x * x for x in nums if x % 2 == 0]` 一行完成了 `filter` + `map`。推荐的原则是：**能写成简单的推导式就用推导式**；已经有现成函数（如 `sum`、`max`、`sorted`）可传时直接传函数名；`reduce` 因为是通用归约、含义不如专门的函数直观（求和可以直接 `sum`），只在真正需要“自定义累积规则”时使用；不要在推导式里塞进多层 `lambda` 和复杂条件，可读性比“少写几行”更重要。

### 偏函数与结果缓存

`functools` 模块提供了两个在函数式风格里很实用的工具。

**`functools.partial(func, ...)` 偏函数**：把原函数的某些参数**固定住**，返回一个新函数，之后调用只需提供剩下的参数。适合把一个通用的函数改造成符合某个接口要求的专用函数：

<div class="py-run" data-py-run data-title="partial 固定部分参数">
<script type="text/x-python">
from functools import partial

def clamp(value, low, high):
    return max(low, min(value, high))

percent = partial(clamp, low=0, high=100)
print(percent(120), percent(35))
</script>
</div>

输出 `100 35`。`percent(120)` 等价于 `clamp(120, low=0, high=100)`，结果被限制在 `[0, 100]` 之间。常用的还有 `int2 = partial(int, base=2)`，调用 `int2("10010")` 得到 `18`。

**`functools.lru_cache` 结果缓存**：装饰器会记住函数对每组参数的返回值，相同的参数再次调用时直接返回缓存结果，不再执行函数体。它只适用于**纯函数**——如果函数依赖外部状态或参数不可哈希（如列表、字典），缓存就会返回错误结果或报 `TypeError`：

<div class="py-run" data-py-run data-title="lru_cache 记忆化纯函数">
<script type="text/x-python">
from functools import lru_cache

@lru_cache(maxsize=None)
def fib(n):
    if n < 2:
        return n
    return fib(n - 1) + fib(n - 2)

print(fib(40))
</script>
</div>

输出 `102334155`。如果不加缓存，朴素递归的 `fib(40)` 要重复计算约两亿次；加上缓存后每个 `n` 只算一次，瞬间完成。`fib.cache_info()` 可以查看命中次数，`fib.cache_clear()` 清空缓存。

此外，`operator` 模块的 `itemgetter`、`attrgetter` 可以替代简单的 `lambda`，例如 `sorted(rows, key=itemgetter(1))`；`itertools` 提供 `chain`、`groupby`、`islice` 等惰性工具。内置函数 `callable(obj)` 可以判断一个对象能否被调用（函数、方法、类都是可调用对象，普通类的实例默认不可调用，除非定义了 `__call__`）。

### 函数式编程的取舍

函数式写法的优势是**短、可预测、易测试、易组合**，特别适合数据清洗、特征计算、批量转换这类“输入一批数据、输出一批新数据”的任务。但也不要走极端：

- 层层嵌套的 `lambda` 和一行流的推导式会让人看不懂，比循环更难维护；
- 不可变意味着不断创建新对象，超大数据集上可能带来内存和性能开销（此时可以考虑生成器，或使用 NumPy 等原地计算库）；
- 有 I/O 的程序必然存在副作用，应该把副作用集中在边界，而不是到处传递全局状态。

## 响应式编程

### 从“拉取”到“推送”

先看两种获取数据的方式：

- **拉取（pull）**：程序主动去问数据。`for` 循环遍历列表、每次需要时调用 `get_temperature()`、轮询数据库看有没有新记录、在界面刷新前重新查询一次——都是“我要的时候去拿”。
- **推送（push）**：数据源在**有新值时主动通知**对它感兴趣的对象，程序只事先声明“值来了以后做什么”。数据源不知道谁在听、有多少人在听，订阅者也不用一遍遍追问。

生活里到处都是推送式的变化传播：Excel 里修改 B1，所有引用 B1 的公式单元格自动重算；前端框架里修改状态变量，页面上用到它的地方自动更新；温度传感器读数超过阈值，监控系统自动发出告警；鼠标点击、键盘输入触发对应的事件处理函数。

**响应式编程**（Reactive Programming）就是围绕这种思路建立的范式：**把随时间变化的数据看作数据流（stream），用操作符声明式地变换、过滤、合并这些流，再通过订阅在流发出新值时做出响应。** 它关注的不是“某一时刻的数据是什么”，而是“数据随时间怎样变化、变化如何传播”。

### 核心概念

| 概念 | 英文 | 含义 |
| --- | --- | --- |
| 可观察对象 / 数据源 | Observable / Stream | 随时间发出值的数据流：可以发出 0 个、1 个或多个值，最后可能正常结束（completed）或出错（error） |
| 观察者 / 订阅者 | Observer / Subscriber | 接收通知的回调，通常包括 `on_next(value)`、`on_error(err)`、`on_completed()`，或者简化为一个普通函数 |
| 订阅 | Subscription | 调用 `subscribe()` 建立订阅关系后开始接收值；返回的句柄可以取消订阅、释放资源 |
| 操作符 | Operator | 接收一个流并返回新流的函数：`filter`、`map`、`debounce`、`distinct`、`take`、`merge`、`combine_latest` 等，可以链式组合 |
| Subject | Subject | 既是 Observable 又能手动推送值的对象，常用于多播和事件总线 |
| 调度器 | Scheduler | 决定在哪个线程、事件循环或异步上下文中执行订阅和操作符（进阶内容） |

<figure class="doc-figure doc-figure--diagram">
  <img src="./reactive-stream.svg" alt="响应式数据流示意图：数据源 Subject 随时间推送温度值，经过 filter 只保留大于 37.5 的值，再经 map 格式化为告警文本，推送给记录日志和发热报警两个订阅者；时间线上 36.2 与 37.1 被过滤，38.8 与 39.5 到达订阅者" width="720" height="342" loading="lazy">
  <figcaption>响应式数据流：数据源推送新值，经过操作符过滤和变换，最终通知所有订阅者；被过滤的值不会继续向下游传递。</figcaption>
</figure>

响应式与设计模式里的**观察者模式**（Observer Pattern）关系密切：观察者模式解决的是对象间“一对多的依赖通知”，而响应式编程把它提升为一套完整的编程模型——把通知抽象成**流**，给流配上可组合的**操作符**，并统一处理完成、错误和取消订阅。可以理解为：观察者模式是响应式的基础构件，响应式是它在时间维度上的系统化扩展。

### 用纯 Python 写一个迷你响应式

不依赖第三方库，用一个 `Subject` 类就能体会“推送”和“订阅”：

<div class="py-run" data-py-run data-title="迷你 Subject：订阅与推送">
<script type="text/x-python">
class Subject:
    def __init__(self):
        self.subs = []
    def subscribe(self, fn):
        self.subs.append(fn)
    def next(self, value):
        for fn in list(self.subs):
            fn(value)

temps = Subject()
temps.subscribe(lambda t: print("记录", t))
temps.subscribe(lambda t: print("告警" if t > 38 else "正常"))
temps.next(36.5)
temps.next(38.8)
</script>
</div>

输出四行：

```text
记录 36.5
正常
记录 38.8
告警
```

`temps` 是数据源，`subscribe()` 把回调登记到 `subs`，`next()` 把新值推给所有订阅者。两个订阅者互不知晓，各自对同一个值做出不同反应。真实的响应式库在此基础上增加了三件事：**操作符**（过滤、映射、合并等）、**流的生命周期**（完成、错误、取消订阅）以及**异步调度**。生产环境中可以直接使用 ReactiveX 的 Python 实现 **RxPY**（`pip install reactivex`）：

```python
from reactivex import of, operators as op

of(36.5, 38.8, 37.1, 39.5).pipe(
    op.filter(lambda t: t > 37.5),
    op.map(lambda t: f"发热 {t}℃"),
).subscribe(print)
# 输出：
# 发热 38.8℃
# 发热 39.5℃
```

`of(...)` 把一组值变成流；`.pipe(...)` 把操作符依次串成管道，每个操作符接收上游的流并返回新的流，原流不受影响；`.subscribe(print)` 订阅后，最终流中每出现一个值就调用一次 `print`。`subscribe()` 返回一个订阅对象，调用它的 `dispose()` 可以取消订阅。`reactivex` 属于第三方库，需要先用 pip 安装，页面里的在线运行环境没有预装，所以这里作为静态代码展示；下面的手写 `Subject` 版本则可以当场运行。

### 响应式的典型应用

- **GUI 与前端**：按钮点击、输入框内容变化、鼠标拖动都是事件流；搜索框输入常配合 `debounce` 操作符，在用户停止输入一小段时间后才发起请求。
- **实时监控与物联网**：温度传感器、测序仪运行进度、服务器指标持续产生数值，经过阈值过滤后推送给告警模块或仪表盘。
- **异步与网络**：WebSocket 推送、消息队列消费、基于 `asyncio` 的异步数据流都适合用“流 + 订阅”建模。
- **数据管道与流处理**：日志、交易记录等持续到达的事件，用流式框架（Kafka、Spark Streaming 等）进行过滤、聚合、窗口统计。

需要把**响应式**和**异步编程**区分开：异步（`async`/`await`）解决的是“等待 I/O 时不要阻塞线程”，响应式解决的是“数据随时间变化时如何传播和变换”。它们经常一起使用（RxPY 可以把调度器设为异步事件循环），但不是同一个概念；`async for` 本身也不是响应式编程，后续讲异步架构时再展开。

### 响应式的优缺点

**优点**：用声明式管道描述数据依赖，生产者与消费者解耦；操作符可复用、可组合，过滤、防抖、合并等公共逻辑不用重复实现；同一套模型既能处理一到多个值，也能覆盖事件和异步场景。

**缺点**：调试比同步代码困难，值由框架推过来，出错时调用栈分散；订阅是有生命周期的资源，忘记取消订阅会导致内存泄漏或重复回调；简单的一次性任务用响应式属于过度设计，需要先掌握一整套操作符。

**选择建议**：当数据或事件**随时间陆续到来**、有**多个消费者**关心变化、需要**过滤/合并/防抖**等组合变换时，响应式很合适；一次性的列表处理，用函数式或普通循环更直接。

## 组合式（组合优于继承）

“组合式”有两个密切相关的层面：**对象组合**（composition，has-a 关系）和**函数 / 组件组合**（把小单元拼成大功能）。共同的核心是：**用职责单一、彼此独立的小单元拼装出复杂行为，而不是靠不断膨胀的继承层级，或把所有逻辑写进一个巨大的类。**

### 继承与组合

继承表达的是 **is-a**（是一种）：`DNASequence` 是一种 `Sequence`，所以它复用父类的属性和方法。组合表达的是 **has-a**（有一个）：一个 `Report` **持有一个**统计器对象，把统计工作委托给它完成。设计模式里有一条著名原则：**优先使用对象组合，而不是类继承**（Favor composition over inheritance）。

为什么组合常常比继承更灵活？继承的固有问题是：

- **耦合紧**：子类依赖父类的实现细节，父类一改，所有子类都可能受影响（“脆弱的基类”问题）；
- **层级膨胀**：需求稍微变化（如“既要 GC 报告又要 AT 报告”“既读文件又读网络”），继承体系就不断新增子类，组合爆炸；
- **多重继承复杂**：多个父类有同名成员时语义不清；
- **运行时不能换**：一个对象创建时属于哪个类就固定了，很难在运行时改变它“怎么统计”。

组合的做法是：把可复用的**能力**拆成独立的小类或对象，在目标类里以属性持有它们，把具体工作**委托**出去；需要不同实现时，传入另一个对象即可，这常通过构造函数的参数传入，称为**依赖注入**（dependency injection）。

<figure class="doc-figure doc-figure--diagram">
  <img src="./composition-vs-inheritance.svg" alt="继承与组合对比图：左侧 Analysis 父类定义 read、stats、report，GCReport 与 VariantReport 继承它，父类改动波及所有子类；右侧 Report 类持有 reader、stats、writer 三个对象并把工作委托给它们，替换组件即可改变行为" width="720" height="302" loading="lazy">
  <figcaption>继承让子类“是一种”父类，复用方便但耦合紧；组合让对象“有一个”协作者，在构造时注入不同实现，行为可以随时替换。</figcaption>
</figure>

<div class="py-run" data-py-run data-title="组合：持有一个协作者并委托工作">
<script type="text/x-python">
class GCStats:
    def compute(self, seq):
        return sum(ch in "GC" for ch in seq) / len(seq)

class Report:
    def __init__(self, seq, stats):
        self.seq = seq
        self.stats = stats          # 组合：持有一个统计器对象
    def show(self):
        return f"GC = {self.stats.compute(self.seq):.0%}"

print(Report("ATGC", GCStats()).show())
</script>
</div>

输出 `GC = 50%`。`Report` 没有继承 `GCStats`，而是“有一个名为 `stats` 的成员”；`self.stats.compute(self.seq)` 这一行就是**委托**。这样写的好处立即显现：

- 想让 `Report` 输出 AT 含量，不需要新建子类，只要写一个同样有 `compute()` 方法的 `ATStats` 传进去；
- 单元测试时，可以传一个返回固定值的“假统计器”，单独验证 `Report` 的格式化逻辑；
- `GCStats` 可以被别的地方复用，不必绑定在 `Report` 的继承链上。

那什么时候该用继承？**当子类确实“是一种”父类，并且希望复用父类的接口和实现时**。例如 `DNASequence` 与 `Sequence` 的关系是 is-a，且所有序列都应支持 `length()`、`describe()`，这时继承是自然的；而 `Report` 与 `GCStats` 是“报告用到一个统计器”，是 has-a，应该用组合。

| 对比项 | 继承（is-a） | 组合（has-a） |
| --- | --- | --- |
| 关系 | 子类是一种父类 | 对象持有另一个对象并委托工作 |
| 耦合程度 | 强，依赖父类实现 | 弱，只依赖协作者的公开方法 |
| 扩展方式 | 新增或修改子类 | 替换传入的组件对象 |
| 运行期替换 | 不能，类型固定 | 能，构造时或日后替换属性即可 |
| 典型场景 | 真正的分类层级、统一接口 | 复用能力、拆解复杂对象、拼装流水线 |

### 函数组合与管道

组合的另一层含义是**把函数或处理步骤像积木一样拼接**。两个函数 `f` 和 `g` 的**组合**记作 `f ∘ g`，定义是 `(f ∘ g)(x) = f(g(x))`：先算 `g`，再把结果交给 `f`。把任意多个单参数函数串成一个新函数，就是函数组合：

<div class="py-run" data-py-run data-title="compose：把多个函数串成一个新函数">
<script type="text/x-python">
def compose(*funcs):
    def run(x):
        for func in reversed(funcs):
            x = func(x)
        return x
    return run

normalize = compose(str.strip, str.upper)
print(normalize("  atgc  "))
</script>
</div>

输出 `ATGC`。`compose(str.strip, str.upper)` 得到的新函数等价于 `x -> str.strip(str.upper(x))`：`reversed(funcs)` 让列表里**最后一个**函数先执行；`compose(f, g, h)(x)` 等于 `f(g(h(x)))`。如果希望按“从左到右”的顺序写数据流动，可以改成 `pipe(x, f, g, h)` 的风格，本质一样。`compose` 也可以借助 `functools.reduce` 写成一行：

```python
from functools import reduce

def compose(*funcs):
    return lambda x: reduce(lambda v, f: f(v), reversed(funcs), x)
```

这种写法在 Unix 管道里天天出现：`cat genes.txt | grep ATGC | sort | uniq -c` 就是把几个小程序串成一条数据处理流水线。Python 里同样常见：`pandas` 的链式调用、测试框架的 fixture 叠加、Web 框架的中间件链、用 `@decorator` 一层层包装函数，本质上都是组合——**每一步只做一件事，通过统一的接口拼接起来**。

### 组合式的工程价值

- **单一职责**：每个组件只负责一件事，类和方法都小而清晰；
- **可替换**：通过参数传入不同实现（文件读取 vs 网络读取、GC 统计 vs AT 统计），调用方代码不改；
- **可组合**：小组件像积木一样拼成复杂流程，新需求通常只需新增组件并拼进管道；
- **易测试**：每个组件可以单独测试，依赖可以用简单的假对象替代；
- **运行期灵活**：组件可以延迟组装、按配置选择、在测试环境替换。

近年流行的“组合式”说法（如前端框架的“组合式 API”）也延续了同一思想：把状态和逻辑按功能拆成独立的组合式函数，再在组件里自由拼装复用，而不是把一切塞进一个庞大的类或继承树。

## 三种思想如何配合

这几种思想不是要你“选一个站队”。一个完整的生物信息学小系统可以这样分工：

| 角色 | 用到的思想 | 具体做法 |
| --- | --- | --- |
| 读取数据、保存状态 | 面向对象 | `FastaReader` 类持有文件路径，提供 `read()` 方法 |
| 计算指标、清洗转换 | 函数式 | 纯函数 `gc_content(seq)`、`filter`/`map`/推导式、`lru_cache` |
| 监控序列质量、实时报警 | 响应式 | `Subject` 推送质量指标，报警器与仪表盘通过 `subscribe()` 订阅 |
| 组装整个流程 | 组合式 | `Monitor` 在构造时注入 `reader`、`stats`、`notifier` 三个组件，各自独立可替换 |

- **面向对象**擅长建模“有哪些实体、各自持有什么状态、能做什么”；
- **函数式**擅长“一批数据怎样被干净地变换”；
- **响应式**擅长“数据随时间变化时如何传播、过滤和响应”；
- **组合式**擅长“怎样把上面这些单元低耦合地拼在一起”。

## 常见误解

- **“函数式编程就是多写 `lambda` 和一行推导式”**：不是。函数式的核心是纯函数、不可变数据和无副作用的变换；嵌套多层 `lambda` 反而降低可读性，该写 `def` 时就写 `def`。
- **“响应式就是异步或多线程”**：不是。响应式是数据流的组织方式，强调推送与传播；异步解决的是等待 I/O 不阻塞。单线程事件循环也能实现响应式，两者经常结合但不是一回事。
- **“组合式就是不用继承”**：不是。真正的 is-a 关系（`DNASequence` 是一种 `Sequence`）仍然应该用继承；“组合优于继承”是优先考虑组合，谨慎使用继承。
- **“用了 RxPY 或某个框架才叫响应式”**：不是。库只是工具，观察者模式、订阅、数据流的思想用几十行标准库代码就能实现；反过来，只在代码里写个回调也不等于完整的响应式设计。

## 小结

| 思想 | 核心观念 | 关键工具 | 适用场景 |
| --- | --- | --- | --- |
| 函数式编程 | 纯函数、不可变数据、函数是一等公民、高阶函数与组合 | `map`/`filter`/`reduce`、推导式、`lambda`、`partial`、`lru_cache` | 数据清洗与变换、统计计算、并行安全 |
| 响应式编程 | 面向数据流和变化传播，推送代替拉取 | Observable、Observer、`subscribe`、`Subject`、操作符、RxPY | 事件处理、实时监控、GUI、异步数据流 |
| 组合式 | 优先组合而非继承；小单元拼装大系统 | has-a、委托、依赖注入、`compose`/管道、装饰器 | 架构设计、可替换组件、可复用流水线 |

函数式让“计算”变得纯粹而可预测，响应式让“变化”有章可循，组合式让“结构”保持低耦合。三者共同的目标都是**降低复杂度**：少一些隐藏状态，少一些重复代码，让每个部分都容易理解、测试和替换。

## 【名词解释】

**1.** 函数式编程、纯函数、副作用

??? question "名词解释 1 参考答案"
    **函数式编程（Functional Programming）**：把程序看作函数的组合与求值的一种编程范式，核心是纯函数、不可变数据和函数作为一等公民（可以赋给变量、作为参数传递、作为返回值）。数据变换常用 `map`、`filter`、`reduce`、列表推导式声明式地表达，而不是通过修改共享状态。Python 不是纯函数式语言（变量默认可变、存在语句和副作用），但支持其大部分特性；课程课件中也称为“泛函编程”。

    **纯函数**：满足两个条件的函数：① 相同的输入永远得到相同的输出，返回值只由参数决定；② 没有副作用，不修改任何外部状态。例如 `gc_content(seq)`、`add_tax(price)`。纯函数可预测、易测试、可缓存（如 `lru_cache`）、可安全并行、易于组合。

    **副作用**：函数在执行过程中对函数外部产生可观察的影响或依赖外部可变状态，包括修改全局变量或可变参数、打印、读写文件、访问网络或数据库、依赖当前时间或随机数等。实际程序必须有输入输出，函数式的做法是把纯函数放在核心，把副作用集中在程序边界处理。

**2.** 不可变数据、高阶函数、偏函数、记忆化

??? question "名词解释 2 参考答案"
    **不可变数据（immutability）**：对象创建后值不能被修改；需要改变时创建新对象，原对象保持不变。Python 中不可变类型有 `int`、`float`、`str`、`bytes`、`tuple`、`frozenset` 等，可变类型有 `list`、`dict`、`set` 和大多数自定义类实例。`sorted()` 返回新列表而 `list.sort()` 原地修改，字符串方法都返回新字符串，都是这一思想的体现。不可变数据可以放心共享、作为字典键或集合元素，但频繁修改会产生新对象开销。

    **高阶函数（higher-order function）**：接收函数作为参数或返回函数的函数。例如 `sorted(..., key=len)`、`map`、`filter`、`reduce`、接收并调用函数的 `apply_twice(func, x)`，以及返回内层函数的闭包工厂。高阶函数让“行为”可以像数据一样传入和组合。

    **偏函数（partial）**：`functools.partial(func, ...)` 返回一个新函数，把原函数的部分参数提前固定，调用时只需提供剩余参数，例如 `percent = partial(clamp, low=0, high=100)` 之后 `percent(120)` 得到 `100`。

    **记忆化（memoization）**：缓存函数对每组参数的返回值，相同参数再次调用时直接返回缓存结果。`functools.lru_cache` 装饰器可以实现，只适用于纯函数且参数可哈希；典型例子是递归 `fib` 加 `@lru_cache(maxsize=None)` 后从指数级降为线性。

**3.** 响应式编程、可观察对象、操作符、订阅

??? question "名词解释 3 参考答案"
    **响应式编程（Reactive Programming）**：面向数据流（stream）和变化传播的编程范式。把随时间变化的数据看作流，用操作符声明式地变换、过滤、合并这些流，再通过订阅在流发出新值时做出响应；数据源主动推送新值，而不是由程序反复拉取。常用于事件处理、实时监控、GUI、异步 I/O 和流式数据处理，代表库是 ReactiveX 的 Python 实现 RxPY。

    **可观察对象（Observable / Stream）**：会随时间发出值的数据流，可以发出 0 个、1 个或多个值，最后正常完成（completed）或出错（error）。`Subject` 是一种特殊对象，既能作为 Observable 被订阅，又能手动调用 `next()` 推送值，常用于多播和事件总线。

    **操作符（Operator）**：接收一个流并返回新流的函数，例如 `filter`（过滤）、`map`（映射）、`debounce`（防抖）、`distinct`、`merge`、`combine_latest`。操作符可以链式组合成管道（RxPY 中用 `.pipe(...)`），原流不被修改。

    **订阅（Subscription）**：调用 `subscribe()` 后建立的连接，表示订阅者开始接收流中的值；订阅时传入观察者（`on_next`、`on_error`、`on_completed`）或一个普通回调函数。`subscribe()` 返回订阅句柄，可用 `dispose()` 取消订阅，避免资源泄漏和重复回调。

**4.** 组合优于继承、委托、依赖注入

??? question "名词解释 4 参考答案"
    **组合优于继承**：面向对象设计原则（Favor composition over inheritance），指在复用代码和扩展行为时优先考虑对象组合（has-a，“有一个”）而不是类继承（is-a，“是一种”）。继承耦合紧、父类改动会波及子类、层级容易膨胀且运行时无法替换；组合把职责拆成独立的小对象，在类中持有它们并在需要时替换。真正的分类层级仍应使用继承。

    **委托（delegation）**：一个对象把某项工作交给它持有的另一个对象去完成，例如 `Report.show()` 中调用 `self.stats.compute(self.seq)`，`Report` 本身不实现统计逻辑，而是委托给 `self.stats`。委托是实现组合复用的主要手段。

    **依赖注入（dependency injection）**：对象的依赖不在内部写死创建，而是通过参数从外部传入，例如 `Report(seq, GCStats())`，把统计器作为参数传给构造函数。好处是：可以替换不同实现（`GCStats` / `ATStats`）、运行期灵活、测试时可以传入返回固定值的假对象。依赖注入是组合思想在工程上的常见落地方式。

**5.** 函数组合（compose）

??? question "名词解释 5 参考答案"
    **函数组合**：把多个函数串联成一个新函数的技术。`compose(f, g)(x)` 定义为 `f(g(x))`，即从右到左依次执行：先算 `g(x)`，再把结果传给 `f`。可以推广到任意多个函数：`compose(f, g, h)(x) = f(g(h(x)))`。Python 没有内置的 `compose`，可以用闭包加 `reversed(funcs)` 手写，也可以用 `functools.reduce` 实现，第三方库 `toolz`、`funcy` 也提供。与 `compose` 相对的 `pipe` 按从左到右的顺序表达数据流动。Unix 管道、pandas 链式调用、中间件和装饰器叠加都是组合思想的应用。

## 【选择题】

**1.** 下列函数中，属于**纯函数**的是？

- A. `print_report(name)`：把报告打印到屏幕后返回 `None`
- B. `gc_content(seq)`：只根据参数 `seq` 计算并返回 GC 比例，不修改任何外部状态
- C. `normalize_file(path)`：读取文件内容并把结果写入同目录的新文件
- D. `now()`：调用 `datetime.now()` 返回当前时间

??? question "第 1 题参考答案与解析"
    **B**。

    纯函数要求：相同输入永远得到相同输出，并且没有副作用。B 只依赖参数、只返回计算结果，符合；A 打印到屏幕是副作用；C 读写文件是副作用；D 的返回值随时间变化，相同参数（没有参数）得到不同结果，也不是纯函数。

**2.** 下面代码的输出是？

```python
def grow(nums, x):
    return nums + [x]

data = [2, 4]
a = grow(data, 6)
b = data
print(data, a, a is data, b is data)
```

- A. `[2, 4, 6] [2, 4, 6] False False`
- B. `[2, 4] [2, 4, 6] False True`
- C. `[2, 4, 6] [2, 4, 6] True False`
- D. `[2, 4] [2, 4, 6] True True`

??? question "第 2 题参考答案与解析"
    **B（`[2, 4] [2, 4, 6] False True`）**。

    `nums + [x]` 拼接列表时**返回一个新列表**，不会修改原列表，所以 `data` 保持 `[2, 4]`，`a` 是 `[2, 4, 6]`，两者不是同一个对象（`a is data` 为 `False`）。`b = data` 只是让两个变量指向同一个列表，`b is data` 为 `True`；它不是拷贝，修改 `b.append(...)` 同样会改变 `data`。

**3.** （多选）关于 `map`、`filter`、`reduce` 与推导式，下列说法正确的是？

- A. `map(func, iterable)` 返回的是惰性迭代器，通常需要 `list()` 或交给 `sum()` 等函数消费
- B. `filter(func, iterable)` 保留使 `func` 返回真值的元素
- C. `reduce(func, iterable, init)` 在 Python 3 中是内置函数，不需要导入
- D. `[x * x for x in nums if x % 2 == 0]` 可以同时完成筛选和映射
- E. `sorted(nums)` 会原地排序并返回 `None`

??? question "第 3 题参考答案与解析"
    **A、B、D**。

    - **A 正确**：`map` 返回迭代器，惰性计算，直接打印只能看到对象类型；用 `list()` 转成列表或用 `sum()`、`max()` 等消费。
    - **B 正确**：`filter` 保留 `func(x)` 为真的元素，返回过滤后的迭代器。
    - **C 错误**：Python 3 中 `reduce` 被移到了 `functools` 模块，必须 `from functools import reduce`。
    - **D 正确**：推导式 `[表达式 for 变量 in 可迭代对象 if 条件]` 把 `filter` 的条件写进 `if`，把 `map` 的变换写进表达式，一行完成筛选与映射。
    - **E 错误**：`sorted()` 返回排好序的**新列表**；原地排序的是 `nums.sort()`，它返回 `None`。

**4.** 下面代码的输出是？

```python
from functools import partial

def power(base, exp):
    return base ** exp

square = partial(power, exp=2)
cube = partial(power, 3)   # 注意位置参数
print(square(4), cube(2))
```

- A. `16 8`
- B. `8 16`
- C. `16 9`
- D. 报错：`partial` 不允许位置参数

??? question "第 4 题参考答案与解析"
    **C（`16 9`）**。

    `partial(power, exp=2)` 用**关键字**固定了 `exp=2`，调用 `square(4)` 时 `4` 作为位置参数绑定给 `base`，等于 `power(4, exp=2)`，结果 `4 ** 2 = 16`。`partial(power, 3)` 用**位置参数**固定了第一个参数 `base=3`，调用 `cube(2)` 时 `2` 绑定给剩下的 `exp`，实际执行的是 `power(3, 2) = 3 ** 2 = 9`——变量名叫 `cube`，算出来的却是平方，说明**固定的位置不同，效果完全不同**。若真想得到立方，应写 `partial(power, exp=3)`，再调用 `cube(2)` 才得到 `8`。这也提醒：用 `partial` 固定参数时，位置参数容易被误读，能写关键字就写关键字。

**5.** （多选）关于响应式编程，下列说法正确的是？

- A. 数据源在产生新值时会主动通知订阅者，而不是由订阅者反复查询
- B. 操作符（如 `filter`、`map`）接收一个流并返回新的流，可以链式组合
- C. `subscribe()` 返回的订阅句柄可以用来取消订阅、释放资源
- D. 响应式编程就是多线程异步编程，两者完全等同
- E. Excel 中修改一个单元格后依赖它的公式自动重算，体现了变化传播的思想

??? question "第 5 题参考答案与解析"
    **A、B、C、E**。

    - **A 正确**：响应式是推送模型，数据源有新值就推给订阅者，程序声明“值来了做什么”。
    - **B 正确**：操作符是纯函数式的流变换，返回新流；RxPY 中用 `.pipe(filter(...), map(...))` 串联。
    - **C 正确**：`subscribe()` 建立订阅并返回订阅句柄，`dispose()`（或取消订阅）可以停止接收值，避免内存泄漏。
    - **D 错误**：响应式是数据流与变化传播的编程模型，异步解决的是不阻塞地等待 I/O，两者概念不同；响应式可以用单线程实现，也可以和异步结合。
    - **E 正确**：单元格之间形成依赖流，被依赖的值变化会沿着公式自动传播重算，是典型的变化传播。

**6.** 下面代码的输出是？

```python
class JsonWriter:
    def write(self, data):
        return "<json>" + str(data)

class TsvWriter:
    def write(self, data):
        return str(data).replace(", ", "\t")

class Exporter:
    def __init__(self, writer):
        self.writer = writer
    def run(self, rows):
        return [self.writer.write(r) for r in rows]

print(Exporter(TsvWriter()).run([("A", 1), ("B", 2)]))
```

- A. `["<json>('A', 1)", "<json>('B', 2)"]`
- B. `["('A', 1)", "('B', 2)"]`
- C. `["('A',\t1)", "('B',\t2)"]`
- D. 报错：`Exporter` 没有继承任何 Writer 类

??? question "第 6 题参考答案与解析"
    **C（`["('A',\t1)", "('B',\t2)"]`）**。

    `Exporter` 没有继承 `TsvWriter` 或 `JsonWriter`，而是通过构造函数**持有**传入的 `writer` 对象（组合 / 依赖注入），在 `run()` 中调用 `self.writer.write(r)`（委托）。传入 `TsvWriter()` 就使用 TSV 的写法：`str(('A', 1))` 得到 `"('A', 1)"`，把逗号加空格替换成制表符得到 `"('A',\t1)"`。如果想输出 JSON 风格，只需传入 `JsonWriter()`，`Exporter` 的代码一行都不用改，这正是组合比继承灵活的地方。

**7.** 下面代码的输出是？

```python
def compose(*funcs):
    def run(x):
        for func in reversed(funcs):
            x = func(x)
        return x
    return run

step = compose(str.strip, str.upper, lambda s: s + "!")
print(step("  atgc  "))
```

- A. `ATGC!`
- B. `ATGC  !`
- C. `  ATGC  !`
- D. `!ATGC`

??? question "第 7 题参考答案与解析"
    **B（`ATGC  !`）**。

    `compose(str.strip, str.upper, lambda s: s + "!")` 的语义是 `f(g(h(x)))`，因为用了 `reversed(funcs)`，实际按**从右到左**执行：

    1. 先执行最后一个 `lambda s: s + "!"`：`"  atgc  "` 变成 `"  atgc  !"`；
    2. 再执行 `str.upper`：变成 `"  ATGC  !"`；
    3. 最后执行 `str.strip`：去掉开头和结尾的**空白字符**。此时字符串最后一个字符是 `!` 而不是空格，所以 `strip()` 只去掉开头的两个空格，`!` 前面的两个空格会保留，结果是 `"ATGC  !"`。

    若想得到 `ATGC!`，需要把 `str.strip` 放到最先执行的位置，即写成 `compose(str.upper, lambda s: s + "!", str.strip)`：`strip` 先把输入清理成 `"atgc"`，再加 `!` 变成 `"atgc!"`，最后转大写得到 `"ATGC!"`。这道题有两个考点：函数组合的执行顺序与书写顺序相反；`strip()` 只去掉两端连续的空白，不会删除字符串内部或 `!` 前的空格。

## 【简答题】

**问题1**：什么是纯函数？副作用有哪些？为什么说纯函数更容易测试，也适合缓存？

??? question "问题 1 参考答案"
    **纯函数**指同时满足两个条件的函数：① 相同的输入永远返回相同的输出，返回值只由参数决定；② 没有副作用，不修改任何外部状态或与外部交互。

    **副作用的常见形式**：修改全局变量或可变参数（如 `scores[i] *= 1.1`、`lst.append(x)`）、打印输出、读写文件、访问网络或数据库、依赖当前时间或随机数等。

    **为什么容易测试**：纯函数的输出完全由输入决定，不需要构造全局变量、准备测试文件或模拟网络，只要“给定输入、断言输出”；测试之间互不影响，可以任意顺序、重复运行、并行执行。

    **为什么适合缓存**：既然相同参数的返回永远相同，就可以把每组参数的第一次结果存起来，再次调用直接返回，例如 `@lru_cache` 装饰的递归 `fib` 从指数级降为线性；如果函数依赖外部状态或返回随机值，缓存就会返回错误结果。

    **工程做法**：核心计算写成纯函数，I/O、打印、写库等副作用集中到程序边界（读到内存后交给纯函数处理，再把结果写出去），这样主体逻辑可预测、可测试、可组合。

**问题2**：阐述响应式编程的核心概念（Observable、Observer、Operator、Subscription），并与传统“拉取”方式对比，举一个应用场景。

??? question "问题 2 参考答案"
    **核心概念**：

    - **Observable / 数据源**：随时间发出值的数据流，可发出 0 个或多个值，最后正常完成或出错；`Subject` 是既能被订阅又能手动推送值的特殊数据源。
    - **Observer / 订阅者**：接收通知的回调，可以是 `on_next`、`on_error`、`on_completed` 三个回调，也可以简化为一个普通函数。
    - **Operator / 操作符**：接收一个流并返回新流的函数，如 `filter`、`map`、`debounce`、`merge`，可以链式组合成管道，原流不变。
    - **Subscription / 订阅**：调用 `subscribe()` 建立连接并开始接收值，返回订阅句柄，可用 `dispose()` 取消订阅、释放资源。

    **与拉取方式的对比**：拉取是程序主动去要数据——`for` 循环遍历列表、轮询数据库、界面每次重绘前重新查询；响应式是数据源有新值时主动推送给订阅者，程序只声明“值来了如何变换、如何响应”，不用反复询问，生产者和消费者解耦。

    **应用场景举例**：测序仪或温度传感器的实时监控——数据源不断推送读数，经过 `filter` 只保留超过阈值的值，`map` 生成告警文本，再推送给“记录日志”和“发送告警”两个订阅者；或者前端搜索框，用 `debounce` 在用户停止输入几百毫秒后才发起搜索请求。还可以用于 WebSocket 推送、消息队列消费等。

**问题3**：什么是“组合优于继承”？给一个生物信息学或日常编程中的例子，说明什么时候该用继承、什么时候该用组合。

??? question "问题 3 参考答案"
    **含义**：设计类之间的关系时，优先考虑**对象组合**（has-a，一个对象持有另一个对象并把工作委托给它）而不是**类继承**（is-a，子类继承父类）。继承虽然能复用代码，但子类依赖父类实现，父类一改会波及所有子类（脆弱的基类），需求变化容易导致子类数量膨胀，而且对象创建后难以在运行期替换行为；组合只依赖协作者的公开方法，耦合低、可替换、易测试。

    **例子**：分析报告 `Report` 需要读取序列、统计 GC 含量并输出。继承写法会定义 `class GCReport(Analysis)`，想要 AT 报告、想换数据来源（文件或网络）就要继续派生 `ATReport`、`NetworkGCReport` 等子类。组合写法把 `reader`、`stats`、`writer` 拆成独立对象，在 `Report.__init__(self, reader, stats, writer)` 中注入；`show()` 里调用 `self.stats.compute(self.seq)`（委托）。换统计方式只需传入新的 `stats` 对象，`Report` 代码不变；测试时也能传入假的统计器。

    **何时用继承**：子类确实是父类的一种（is-a），并且希望复用父类的接口和实现，例如 `DNASequence` 是一种 `Sequence`，`CodingSequence` 是一种 `Sequence`，所有子类都遵循同样的接口时。**何时用组合**：二者是“使用/拥有”关系（Report 用到一个统计器、汽车有一个发动机），或者需要复用某项能力、运行期替换实现、方便单元测试时。

**问题4**：函数式编程、响应式编程、组合式与面向对象分别擅长解决什么问题？它们能否在同一个 Python 项目里配合？举例说明。

??? question "问题 4 参考答案"
    - **面向对象**：擅长对现实实体建模，把状态和行为封装成类，通过继承和多态组织复杂对象关系；适合表示基因、序列、报告、数据库连接等实体。
    - **函数式编程**：擅长数据的变换和计算。用纯函数、不可变数据、高阶函数、`map`/`filter`/`reduce`、推导式和缓存把输入批量转换成输出，代码短、可预测、易测试、易并行。
    - **响应式编程**：擅长处理随时间到达的数据与事件，把数据源、操作符、订阅者组织成流，适合实时监控、异步事件、GUI 和前端状态更新。
    - **组合式**：擅长组织系统结构，把单一职责的小对象、小函数拼装成大流程，优先用 has-a 组合与依赖注入代替庞大的继承树，便于替换和扩展。

    **可以配合**：它们不是互斥的流派，Python 支持多范式，一个项目通常同时使用。例如一个测序质量监控程序：`FastaReader` 类负责读取文件并保存路径状态（面向对象）；`gc_content(seq)` 等纯函数负责计算指标和清洗数据，用推导式处理批量记录（函数式）；`Subject` 作为数据源推送每条序列的质量指标，`filter` 只保留低质量结果，报警器和日志记录器通过 `subscribe()` 订阅（响应式）；`QualityMonitor` 在构造时注入 `reader`、`stats`、`notifier` 三个组件，把具体工作委托给它们（组合式）。这样每个部分职责清晰、都能独立测试和替换。

## 【代码填空】

**1.** 补全函数式管道。需要补全 **3 处 `___`**，使程序计算 `[1, 2, 3, 4, 5]` 中所有奇数的平方和并输出：

```text
35
```

其余代码已锁定：

<div class="py-run" data-py-run data-title="代码填空：filter + map + reduce" data-py-answer>
<script type="text/x-python">
from functools import reduce

nums = [1, 2, 3, 4, 5]
odds = filter(lambda x: ___, nums)                  # ① 保留奇数
squares = map(lambda x: ___, odds)                  # ② 计算平方
total = reduce(lambda acc, x: ___, squares, 0)      # ③ 累加
print(total)
</script>
<script type="text/x-python" data-py-answer>
from functools import reduce

nums = [1, 2, 3, 4, 5]
odds = filter(lambda x: x % 2 == 1, nums)
squares = map(lambda x: x * x, odds)
total = reduce(lambda acc, x: acc + x, squares, 0)
print(total)
</script>
</div>

??? question "代码填空 1 参考答案与解析"
    **三处答案**：

    1. `lambda x: ___` 填 **`x % 2 == 1`**（写 `x % 2 != 0` 也可以）：`filter` 保留使函数返回真值的元素，即奇数 `1、3、5`；
    2. `lambda x: ___` 填 **`x * x`**：`map` 把每个奇数映射成它的平方，得到 `1、9、25`；
    3. `lambda acc, x: ___` 填 **`acc + x`**：`reduce` 从初始值 `0` 开始累积，`0+1=1`、`1+9=10`、`10+25=35`。

    输出 `35`。

    **要点**：

    - `filter` 和 `map` 返回的是**迭代器**，它们可以继续传给下游函数，最终由 `reduce` 消费；不需要每一步都套 `list()`。
    - `reduce` 的第三个参数 `0` 是初始值，省略时以第一个元素作为初始累积值，但显式给出初始值语义更清晰，也能处理空序列。
    - 同样的逻辑也可以写成 `sum(x * x for x in nums if x % 2 == 1)`，生成器表达式没有创建中间列表，可读性也更好。

**2.** 补全函数组合。需要补全 **3 处 `___`**，使程序输出：

```text
ATGC!
```

其余代码已锁定：

<div class="py-run" data-py-run data-title="代码填空：compose 函数组合" data-py-answer>
<script type="text/x-python">
def compose(*funcs):
    def run(x):
        for func in ___ :           # ① 按组合定义的顺序执行
            x = ___(x)              # ② 把上一步的结果交给当前函数
        return x
    return ___                      # ③ 返回组装好的函数

shout = compose(str.upper, lambda s: s + "!")
print(shout("atgc"))
</script>
<script type="text/x-python" data-py-answer>
def compose(*funcs):
    def run(x):
        for func in reversed(funcs):
            x = func(x)
        return x
    return run

shout = compose(str.upper, lambda s: s + "!")
print(shout("atgc"))
</script>
</div>

??? question "代码填空 2 参考答案与解析"
    **三处答案**：

    1. `for func in ___ :` 填 **`reversed(funcs)`**：`compose(f, g)(x)` 定义为 `f(g(x))`，列表里最后面的函数 `g` 要最先执行，所以要把参数逆序遍历；
    2. `x = ___(x)` 填 **`func`**：把当前累积值传入当前函数，结果再赋回 `x` 交给下一轮；
    3. `return ___` 填 **`run`**：`compose` 的返回值是一个新函数（闭包，记住了 `funcs`），调用它时才真正执行；不要写 `run(x)`，那会在 `compose` 时就用未定义的 `x` 调用而报错。

    完整代码见上方参考答案。`compose(str.upper, lambda s: s + "!")` 的执行顺序是：先 `lambda` 把 `"atgc"` 变成 `"atgc!"`，再 `str.upper` 变成 `"ATGC!"`。

    **常见错误**：把第一空写成 `funcs`，变成从左到右执行，含义就成了 `g(f(x))` 而不是 `f(g(x))`。本题中 `str.upper` 和“末尾加 `!`”碰巧可以交换顺序，所以结果仍是 `"ATGC!"`；换成不能交换的函数就能看出差别，例如 `compose(lambda s: s + "!", str.strip)("  atgc  ")`：正确执行（从右到左）是先去空白再加 `!`，得 `"atgc!"`；若按正序执行，先加 `!` 得到 `"  atgc  !"`，再 `strip` 得 `"atgc  !"`，多出两个空格。另外不要漏写第三空的 `run`：`compose` 必须**返回函数**本身，而不是立刻调用它。

**3.** 补全组合式设计。需要补全 **3 处 `___`**，使程序输出：

```text
GC = 50%
AT = 50%
```

其余代码已锁定：

<div class="py-run" data-py-run data-title="代码填空：对象组合与委托" data-py-answer>
<script type="text/x-python">
class GCStats:
    def compute(self, seq):
        return sum(ch in "GC" for ch in seq) / len(seq)

class ATStats:
    def compute(self, seq):
        return sum(ch in "AT" for ch in seq) / len(seq)

class Report:
    def __init__(self, seq, stats):
        self.seq = seq
        ___.stats = stats                 # ① 把协作者保存为实例属性
    def show(self, label):
        value = ___.stats.compute(___ )   # ② 委托；③ 把自己持有的序列传进去
        return f"{label} = {value:.0%}"

print(Report("ATGC", GCStats()).show("GC"))
print(Report("ATGC", ATStats()).show("AT"))
</script>
<script type="text/x-python" data-py-answer>
class GCStats:
    def compute(self, seq):
        return sum(ch in "GC" for ch in seq) / len(seq)

class ATStats:
    def compute(self, seq):
        return sum(ch in "AT" for ch in seq) / len(seq)

class Report:
    def __init__(self, seq, stats):
        self.seq = seq
        self.stats = stats

    def show(self, label):
        value = self.stats.compute(self.seq)
        return f"{label} = {value:.0%}"

print(Report("ATGC", GCStats()).show("GC"))
print(Report("ATGC", ATStats()).show("AT"))
</script>
</div>

??? question "代码填空 3 参考答案与解析"
    **三处答案**：

    1. `___.stats = stats` 填 **`self`**：把传入的统计器对象保存为实例属性，这就是组合——`Report` 持有 `stats`；
    2. `value = ___.stats.compute(...)` 填 **`self`**：通过自己持有的协作者调用它的方法，即委托；
    3. `compute(___ )` 填 **`self.seq`**：把 `Report` 保存的序列传给统计器。统计器只负责计算，不自己保存序列，所以必须由调用方传进去。

    完整代码见上方参考答案。两次调用分别传入 `GCStats()` 和 `ATStats()`，`Report` 的代码没有任何改动，只是持有的对象不同，结果分别是 `GC = 50%` 和 `AT = 50%`。如果改用继承，就需要写 `GCReport`、`ATReport` 两个子类；组合让行为在**构造时**就可以替换，这也是测试时能注入假对象的原因。
