---
comment_id: python-other-paradigms
---

# 2.4　其他软件工程思想

前面三节围绕对象展开：类、属性、方法、继承与多态。但真实项目里的 Python 代码并不全是类——数据清洗时我们想写几个干净的函数，处理实时事件时希望“数据一变就自动通知”，组织代码时又常听到“优先组合，而不是继承”。这一节概览三种与面向对象互补的软件工程思想：

| 思想 | 核心想法 | 回答的问题 | 典型场景 |
| --- | --- | --- | --- |
| 函数式编程 | 用纯函数和不可变数据描述变换 | 数据**如何被变换** | 数据清洗、统计计算 |
| 响应式编程 | 面向数据流和变化传播 | 数据**随时间变化**怎么办 | 事件处理、实时监控、异步 |
| 组合式 | 用职责单一的小单元拼装系统 | 结构**如何低耦合** | 架构设计、组件复用 |

这里只讲**思想**，不展开具体工具。`map`、`filter`、`reduce`、列表推导式、生成器、装饰器等将在后面的高级语法部分系统学习。

## 函数式编程

**函数式编程**（Functional Programming，课件里也称“泛函编程”）把程序看作**函数的求值**，强调三点：**纯函数**、**不可变数据**、**函数是一等公民**。Python 不是纯函数式语言，但吸收这些思想后，代码可以更短、更可预测。

### 纯函数与副作用

**纯函数**（pure function）满足两个条件：

1. 相同的输入永远得到相同的输出，返回值只由参数决定；
2. 没有**副作用**（side effect）：不修改全局变量或可变参数，不打印、不读写文件、不访问网络。

```python
def gc_content(seq):              # 纯函数：只看参数，只返回结果
    return sum(ch in "GC" for ch in seq) / len(seq)

def scale_in_place(scores):       # 不纯：原地修改传入的列表，还打印了内容
    for i in range(len(scores)):
        scores[i] *= 1.1
    print("已缩放")
    return scores
```

纯函数的好处很直接：**可预测**（不用追踪外部状态）、**易测试**（给输入断言输出）、**可缓存**（相同输入结果不变，可以存起来避免重复计算）、**易于并行和组合**。实际程序总要读写文件、打印结果，函数式的做法是把**纯函数放在计算核心，把副作用集中到程序边界**。

<div class="py-run" data-py-run data-title="纯函数不修改外部数据">
<script type="text/x-python">
def add_tax(price, rate=0.1):
    return round(price * (1 + rate), 2)

prices = [100, 200]
with_tax = []
for p in prices:
    with_tax.append(add_tax(p))
print(with_tax, prices)
</script>
</div>

输出 `[110.0, 220.0] [100, 200]`：`add_tax` 只根据参数返回结果，`prices` 没有被改动，循环里的累加交给调用方完成。

### 不可变数据

**不可变**（immutability）指对象创建后值不能修改，需要变化时**返回新对象**，原对象保持不变。Python 中 `int`、`float`、`str`、`tuple`、`frozenset` 等是不可变的，`list`、`dict`、`set` 和大多数自定义类实例是可变的：

- `sorted(nums)` 返回排好序的**新列表**，`nums.sort()` 才是原地排序（返回 `None`）；
- `s.strip()`、`s.upper()`、`s.replace(...)` 都返回新字符串；
- 要“修改”列表可以写 `scores + [extra]`，要“修改”字典可以写 `{**old, "GC": 0.52}` 或 `old | {"GC": 0.52}`。

<div class="py-run" data-py-run data-title="返回新列表，原列表保持不变">
<script type="text/x-python">
def add_score(scores, extra):
    return scores + [extra]          # + 返回新列表

scores = [80, 90]
new_scores = add_score(scores, 100)
print(scores, new_scores, new_scores is scores)
</script>
</div>

输出 `[80, 90] [80, 90, 100] False`：原列表保持 `[80, 90]`，新列表是另一个对象。这样把数据传给别的函数时，不用担心它被悄悄改掉。代价是每次修改都要新建对象，数据量大、更新频繁时会有额外开销。

### 函数是一等公民与高阶函数

Python 中函数和其他值一样，可以赋给变量、放进列表或字典、作为参数传递、作为返回值返回，这叫**函数是一等公民**。**高阶函数**就是“接收函数作为参数，或者返回函数”的函数，例如前面用过的 `sorted(..., key=...)`；自己写一个也不难：

<div class="py-run" data-py-run data-title="高阶函数：接收函数作为参数">
<script type="text/x-python">
def apply_twice(func, value):
    return func(func(value))

def shout(text):
    return text.upper() + "!"

print(apply_twice(shout, "atgc"))
</script>
</div>

输出 `ATGC!!`：`apply_twice` 不关心 `func` 具体做什么，只负责调用两次；`shout` 第一次返回 `"ATGC!"`，第二次再变大写并加感叹号，得到 `"ATGC!!"`。函数作为返回值（闭包）在 1.7 已经见过，后续学习装饰器时还会继续使用这些概念。

**取舍**：函数式写法适合数据清洗、批量转换这类“输入一批数据、输出一批新数据”的任务；但嵌套过多的匿名函数、把所有代码挤成一行会降低可读性，不可变也可能带来额外开销。核心计算尽量纯，副作用放到边界。

## 响应式编程

### 从“拉取”到“推送”

先看获取数据的两种方式：

- **拉取（pull）**：程序主动去问数据——`for` 循环遍历列表、轮询数据库、界面刷新前重新查询。
- **推送（push）**：数据源在**有新值时主动通知**对它感兴趣的对象，程序提前声明“值来了做什么”。

生活里到处是推送式的变化传播：修改 Excel 单元格 B1，所有引用它的公式自动重算；前端框架里修改状态变量，用到它的界面自动更新；温度传感器读数超过阈值，监控系统自动告警。**响应式编程**（Reactive Programming）正是围绕这种思路建立的范式：**把随时间变化的数据看作流（stream），对流做变换，再订阅这些流以响应新值**。

### 核心概念

| 概念 | 英文 | 含义 |
| --- | --- | --- |
| 可观察对象 / 数据源 | Observable / Stream | 随时间发出值的数据流，可以发出多个值，最后完成或出错 |
| 观察者 / 订阅者 | Observer / Subscriber | 接收值的回调：`on_next(value)`、`on_error(err)`、`on_completed()`，常简化为一个普通函数 |
| 订阅 | Subscription | 调用 `subscribe()` 建立订阅关系，返回的句柄可取消订阅、释放资源 |
| 操作符 | Operator | 接收一个流并返回新流，例如过滤、映射、防抖、合并，可以链式组合 |
| Subject | Subject | 既能作为 Observable 被订阅，也能手动推送值的对象，常用于多播或事件总线 |

<figure class="doc-figure doc-figure--diagram">
  <img src="./reactive-stream.svg" alt="响应式数据流示意图：数据源 Subject 随时间推送温度值，经过过滤只保留大于 37.5 的值，再经映射格式化为告警文本，推送给记录日志和发热报警两个订阅者；时间线上 36.2 与 37.1 被过滤，38.8 与 39.5 到达订阅者" width="720" height="342" loading="lazy">
  <figcaption>响应式数据流：数据源推送新值，经过操作符变换后通知所有订阅者；被过滤的值不会继续向后传递。</figcaption>
</figure>

不用第三方库，用一个 `Subject` 类就能体会“订阅”和“推送”：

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

输出依次是 `记录 36.5`、`正常`、`记录 38.8`、`告警`。`temps` 是数据源，`subscribe()` 把回调登记到 `subs`，`next()` 把新值推给所有订阅者；两个订阅者互不知晓，各自对同一个值做出不同反应。实际使用的 ReactiveX 模型（Python 实现是第三方库 RxPY）在此基础上增加了操作符、完成/错误处理和异步调度。

**典型场景**：GUI 与前端的事件和搜索框防抖、传感器与测序仪进度监控、WebSocket 推送与消息队列消费、日志和交易的流式处理。它和异步编程经常一起使用，但不是同一个概念：异步解决“等待 I/O 不阻塞”，响应式解决“数据变化如何传播和变换”。

**取舍**：响应式让生产者与消费者解耦、操作符可组合复用；但值由框架推送，调试调用栈更分散，忘掉取消订阅还会造成资源泄漏或重复回调。简单的一次性列表处理不需要响应式。

## 组合式（组合优于继承）

### 继承与组合

继承表达 **is-a**（是一种）：`DNASequence` 是一种 `Sequence`。组合表达 **has-a**（有一个）：一个报告对象**持有一个**统计器对象，把统计工作**委托**给它。设计模式里有一条原则：**优先使用对象组合，而不是类继承**。

继承的问题在于耦合紧：子类依赖父类实现，父类一改，所有子类都可能受影响（“脆弱的基类”）；需求一变就容易不断派生新子类，层级膨胀；而且对象创建后类型固定，运行时很难换掉行为。组合把可复用的能力拆成独立的小对象，在目标类里以属性持有它们，通过构造函数传入不同实现，也就是**依赖注入**：

<figure class="doc-figure doc-figure--diagram">
  <img src="./composition-vs-inheritance.svg" alt="继承与组合对比图：左侧 Analysis 父类定义 read、stats、report，GCReport 与 VariantReport 继承它，父类改动波及所有子类；右侧 Report 类持有 reader、stats、writer 三个对象并把工作委托给它们，替换组件即可改变行为" width="720" height="302" loading="lazy">
  <figcaption>继承让子类“是一种”父类，复用方便但耦合紧；组合让对象“有一个”协作者，构造时注入不同实现，行为可以替换。</figcaption>
</figure>

<div class="py-run" data-py-run data-title="组合：持有协作者并委托工作">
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

输出 `GC = 50%`。`Report` 没有继承 `GCStats`，而是持有一个有 `compute()` 方法的对象，并调用 `self.stats.compute(self.seq)`，这叫**委托**。想换一种统计方式，只要传入另一个实现了 `compute()` 的对象；单元测试时也可以传入返回固定值的“假统计器”。**什么时候仍然用继承？** 当子类确实“是一种”父类，并且需要复用父类的接口和实现时，例如 `DNASequence` 与 `Sequence`。

### 函数组合与管道

组合的另一层含义是把函数像积木一样拼接。`compose(f, g)(x)` 定义为 `f(g(x))`：先算 `g`，再把结果交给 `f`。把任意多个单参数函数串成一个新函数：

<div class="py-run" data-py-run data-title="compose：把多个函数串成一个">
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

输出 `ATGC`。`compose(str.strip, str.upper)` 得到的新函数等价于 `x -> str.strip(str.upper(x))`，`reversed(funcs)` 让列表里最后一个函数先执行。Unix 管道（`grep ... | sort | uniq`）、中间件链、`@decorator` 一层层包装函数，本质上都是组合：每一步只做一件事，通过统一接口拼接。组合的价值在于**单一职责、可替换、可拼装、易测试**。

## 三种思想如何配合

这些思想不是互斥流派，同一份代码里可以同时出现：

| 场景 | 思想 | 做法 |
| --- | --- | --- |
| 读取文件、保存状态 | 面向对象 | `FastaReader` 类持有路径，提供 `read()` |
| 计算指标、清洗数据 | 函数式 | 纯函数输入输出确定，不修改外部状态 |
| 实时推送质量指标 | 响应式 | `Subject` 推送，报警器与日志器订阅 |
| 组装整个流程 | 组合式 | `Monitor` 构造时注入 `reader`、`stats` 等组件 |

函数式让计算纯粹可预测，响应式让变化有章可循，组合式让结构保持低耦合；它们共同的目标是**降低复杂度**，让每个部分容易理解、测试和替换。

## 小结

| 思想 | 核心观念 | 关键概念 | 适用场景 |
| --- | --- | --- | --- |
| 函数式编程 | 纯函数、不可变、函数是一等公民 | 副作用、高阶函数、返回新对象 | 数据清洗与变换、统计计算 |
| 响应式编程 | 面向数据流和变化传播 | Observable、Observer、操作符、订阅、Subject | 事件处理、实时监控、异步数据流 |
| 组合式 | 优先组合而非继承，小单元拼装系统 | has-a、委托、依赖注入、函数组合 | 架构设计、可替换组件、可复用流水线 |

## 【名词解释】

**1.** 函数式编程、纯函数、副作用

??? question "名词解释 1 参考答案"
    **函数式编程**：把程序看作函数的求值，强调纯函数、不可变数据和函数作为一等公民，用声明式的方式描述数据变换。Python 支持多范式，不是纯函数式语言，但可以吸收这些思想。

    **纯函数**：对相同的输入永远返回相同的输出，并且没有副作用的函数。例如 `add_tax(price)`、`gc_content(seq)`；它们的结果只由参数决定，因此可预测、易测试、可缓存，也便于并行。

    **副作用**：函数执行时对外部产生的影响，包括修改全局变量或可变参数、打印、读写文件、访问网络、依赖当前时间或随机数等。实际程序需要在程序边界读写数据，函数式的做法是把纯函数放在计算核心，把副作用集中到边界处理。

**2.** 不可变数据、高阶函数

??? question "名词解释 2 参考答案"
    **不可变数据**：对象创建后值不能被修改，需要变化时创建新对象。Python 中 `int`、`float`、`str`、`tuple`、`frozenset` 不可变，`list`、`dict`、`set` 可变。`sorted()` 返回新列表而 `list.sort()` 原地修改；`scores + [extra]` 返回新列表而 `scores.append(extra)` 修改原列表。不可变数据可以放心共享，不必担心被别的函数悄悄改掉；代价是频繁修改会产生新对象。

    **高阶函数**：接收函数作为参数，或者返回函数的函数。例如 `sorted(..., key=...)`、`apply_twice(shout, "atgc")`，以及返回内层函数的闭包工厂。它的前提是函数在 Python 中是一等公民：可以赋给变量、作为参数传递、作为返回值返回。

**3.** 响应式编程、Observable、Operator、Subscription

??? question "名词解释 3 参考答案"
    **响应式编程**：面向**数据流**和**变化传播**的编程范式。把随时间变化的数据看作流，用操作符变换这些流，再通过订阅在流发出新值时做出响应；数据源主动推送，而不是由程序反复拉取。典型例子有 Excel 公式自动重算、前端状态变化驱动界面更新、传感器超阈值自动告警。

    **Observable（可观察对象 / 数据源）**：随时间发出值的数据流，可以发出多个值，最后完成或出错。`Subject` 是特殊的一种，既能被订阅，也能手动调用 `next()` 推送新值。

    **Operator（操作符）**：接收一个流并返回新流的函数，例如过滤、映射、防抖、合并；可以链式组合，原流不受影响。

    **Subscription（订阅）**：调用 `subscribe()` 后建立的连接，传入观察者回调（如 `on_next`、`on_error`、`on_completed`）或普通函数。`subscribe()` 返回订阅句柄，取消订阅（如 `dispose()`）可以释放资源，避免内存泄漏和重复回调。

**4.** 组合优于继承、委托、依赖注入

??? question "名词解释 4 参考答案"
    **组合优于继承**：面向对象设计原则，指复用与扩展行为时优先考虑对象组合（has-a，“有一个”），而不是类继承（is-a，“是一种”）。继承耦合紧、父类改动会波及子类、层级容易膨胀且运行期无法替换行为；组合把职责拆成独立小对象，在类中持有它们并在需要时替换。真正的分类层级仍应使用继承。

    **委托**：对象把工作交给它持有的另一个对象完成，例如 `Report.show()` 中调用 `self.stats.compute(self.seq)`，本身不实现统计逻辑。

    **依赖注入**：对象的依赖不在内部写死创建，而是通过构造参数等从外部传入，例如 `Report(seq, GCStats())`。这样可以替换实现（换成另一个统计器）、在运行期灵活组合，测试时也能传入假对象。

## 【选择题】

**1.** 下列函数中，属于**纯函数**的是？

- A. `print_report(name)`：把报告打印到屏幕后返回 `None`
- B. `gc_content(seq)`：只根据参数 `seq` 计算并返回 GC 比例，不修改任何外部状态
- C. `normalize_file(path)`：读取文件内容并把结果写入同目录的新文件
- D. `now()`：调用 `datetime.now()` 返回当前时间

??? question "第 1 题参考答案与解析"
    **B**。

    纯函数要求相同输入永远得到相同输出，并且没有副作用。B 只依赖参数、只返回计算结果；A 打印到屏幕是副作用；C 读写文件是副作用；D 的返回值随时间变化，不是纯函数。

**2.** 下面代码的输出是？

```python
def add_score(scores, extra):
    return scores + [extra]

scores = [80, 90]
new = add_score(scores, 100)
scores.append(70)
print(scores, new, new is scores)
```

- A. `[80, 90, 70] [80, 90, 100] False`
- B. `[80, 90, 100] [80, 90, 100] False`
- C. `[80, 90, 70] [80, 90, 70] True`
- D. `[80, 90] [80, 90, 100] False`

??? question "第 2 题参考答案与解析"
    **A（`[80, 90, 70] [80, 90, 100] False`）**。

    `add_score` 中的 `scores + [extra]` 返回一个**新列表**，所以 `new` 是 `[80, 90, 100]`，和 `scores` 不是同一个对象（`new is scores` 为 `False`）。之后 `scores.append(70)` 原地修改的是原列表，`scores` 变成 `[80, 90, 70]`，`new` 不受影响。如果函数写成 `scores.append(extra); return scores`，才会出现两个变量指向同一个列表的情况。

**3.** （多选）关于响应式编程，下列说法正确的是？

- A. 数据源产生新值时主动通知订阅者，属于推送模型
- B. 操作符（如过滤、映射、防抖）接收一个流并返回新的流，可以链式组合
- C. `subscribe()` 返回订阅句柄，不再需要接收值时可以取消订阅、释放资源
- D. 响应式编程与多线程异步编程是完全等同的概念
- E. `Subject` 既能作为可观察对象被订阅，也能手动推送新值

??? question "第 3 题参考答案与解析"
    **A、B、C、E**。

    - **A 正确**：响应式是推送模型，数据源有新值就推给订阅者。
    - **B 正确**：操作符是返回新流的函数，可以组合成管道，原流不受影响。
    - **C 正确**：`subscribe()` 建立订阅并返回句柄，取消订阅可避免资源泄漏和重复回调。
    - **D 错误**：响应式是数据流与变化传播的模型；异步解决的是等待 I/O 时不阻塞。两者概念不同，经常结合使用，响应式也可以用单线程实现。
    - **E 正确**：`Subject` 同时具备可观察对象和观察者两种角色，既能被订阅也能调用 `next()` 推送值。

**4.** 下面代码的输出是？

```python
def compose(*funcs):
    def run(x):
        for func in reversed(funcs):
            x = func(x)
        return x
    return run

step = compose(str.upper, lambda s: s + "!")
print(step("atgc"))
```

- A. `ATGC!`
- B. `atgc!`
- C. `ATGC`
- D. `!ATGC`

??? question "第 4 题参考答案与解析"
    **A（`ATGC!`）**。

    `compose(f, g)` 的语义是 `f(g(x))`，所以 `compose(str.upper, lambda s: s + "!")` 先执行最后一个函数“末尾加 `!`”，再执行 `str.upper`：`"atgc"` → `"atgc!"` → `"ATGC!"`。代码里的 `reversed(funcs)` 正是为了让列表最后一个函数最先执行；若写成正序，含义会变成 `str.upper` 先算再加 `!`，在这两个函数上碰巧结果相同，但换成 `str.strip` 与“末尾加 `!`”这类不能交换的函数就会得到不同结果。

**5.** （多选）关于组合式与“组合优于继承”，下列说法正确的是？

- A. 继承表达 is-a（是一种）关系，组合表达 has-a（有一个）关系
- B. `Report("ATGC", GCStats())` 把统计器作为参数传入，换成一个同样有 `compute()` 方法的对象就能改变行为
- C. 子类确实是父类的一种时应优先考虑继承，其他复用能力的情况优先考虑组合
- D. “组合优于继承”意味着应该彻底禁止使用继承
- E. 委托是组合的常见手段，例如 `Report.show()` 中调用 `self.stats.compute(self.seq)`

??? question "第 5 题参考答案与解析"
    **A、B、C、E**。

    - **A 正确**：继承表达“是一种”，组合表达“有一个”。
    - **B 正确**：这是构造函数注入（依赖注入），替换传入的对象即可改变行为，`Report` 的代码不用改。
    - **C 正确**：真正的 is-a 关系仍应使用继承，例如 `DNASequence` 是一种 `Sequence`。
    - **D 错误**：组合优于继承是“优先考虑组合、慎用继承”，不是禁止继承。
    - **E 正确**：`self.stats.compute(self.seq)` 把计算工作交给持有的对象完成，就是委托。

## 【简答题】

**问题1**：什么是纯函数？副作用有哪些？为什么说纯函数更容易测试，也适合和不可变数据一起使用？

??? question "问题 1 参考答案"
    **纯函数**满足两个条件：① 相同的输入永远返回相同的输出；② 没有副作用。

    **副作用**包括：修改全局变量或可变参数（如 `scores[i] *= 1.1`）、打印输出、读写文件、访问网络或数据库、依赖当前时间或随机数等。

    **为什么容易测试**：输出完全由输入决定，不需要构造全局状态或准备外部文件，只要“给定输入、断言输出”；不同测试之间互不影响，可以重复运行、并行执行。

    **与不可变数据的关系**：如果函数不修改传入的列表、字典，而是返回新对象，那么调用方原来的数据不会被悄悄改掉，函数的输出也只取决于参数；解释器或开发者也能安全地缓存纯函数的结果。实际项目中把核心计算写成纯函数，把读写文件和打印集中到程序边界，主体逻辑就更容易理解和维护。

**问题2**：什么是响应式编程？它和传统的“拉取”方式有什么不同？请说出 Observable、Operator、Subscription 各是什么，并举例说明应用场景。

??? question "问题 2 参考答案"
    **响应式编程**：面向数据流（stream）和变化传播的编程范式。把随时间变化的数据看作流，用操作符声明式地变换、过滤和组合这些流，再通过订阅在流发出新值时做出响应。

    **与拉取方式的不同**：拉取是程序主动去要数据——`for` 循环遍历列表、轮询数据库、界面刷新前重新查询；响应式是数据源在产生新值时**主动推送**给订阅者，程序事先声明“值来了做什么”，生产者和消费者解耦。

    **三个概念**：

    - **Observable**：随时间发出值的数据流（可观察对象），可以发出多个值，最后完成或出错；`Subject` 是能被订阅也能手动推送值的一种。
    - **Operator**：接收一个流并返回新流的函数，如过滤、映射、防抖、合并，可以链式组合，原流不变。
    - **Subscription**：调用 `subscribe()` 后建立的订阅关系，传入回调或观察者以接收值；返回的订阅句柄可用于取消订阅、释放资源。

    **应用场景**：例如温度传感器实时监控——数据源不断推送温度读数，经过“只保留超过 37.5 的值”的过滤和“格式化为告警文本”的映射后，推送给记录日志和发送告警两个订阅者；又如前端搜索框配合防抖操作符，在用户停止输入几百毫秒后才发起搜索。

**问题3**：什么是“组合优于继承”？以 `Report` 与统计器为例说明组合的做法和好处，并说明什么时候仍应使用继承。

??? question "问题 3 参考答案"
    **含义**：设计类关系时优先考虑**对象组合**（has-a，一个对象持有另一个对象并把工作委托给它），而不是使用**类继承**（is-a，子类继承父类）。继承耦合紧，父类一改会波及所有子类，需求变化容易导致子类膨胀，而且对象创建后难以在运行期替换行为。

    **例子**：把统计逻辑拆成 `GCStats` 类，提供 `compute(seq)` 方法；`Report` 在 `__init__(self, seq, stats)` 中保存传入的 `stats`，`show()` 调用 `self.stats.compute(self.seq)`（委托）。要换用 AT 含量统计，只需传入另一个有 `compute()` 方法的对象；测试时可以传入返回固定值的假对象，`Report` 的代码一行都不用改。

    **好处**：单一职责、耦合低、可替换、可组合、易测试。

    **何时用继承**：子类确实“是一种”父类，并且需要复用父类的接口和实现时，例如 `DNASequence` 是一种 `Sequence`，拥有 `length()`、`describe()` 等共同接口。

## 【代码填空】

**1.** 补全函数组合。需要补全 **3 处 `___`**，使程序输出：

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

??? question "代码填空 1 参考答案与解析"
    **三处答案**：

    1. `for func in ___ :` 填 **`reversed(funcs)`**：`compose(f, g)(x)` 定义为 `f(g(x))`，列表最后面的函数要最先执行，所以逆序遍历；
    2. `x = ___(x)` 填 **`func`**：把当前累积结果传给当前函数，结果再交给下一轮；
    3. `return ___` 填 **`run`**：`compose` 返回的是一个记住 `funcs` 的新函数，调用它时才真正执行；写 `run(x)` 会在 `compose` 时就用未定义的 `x` 调用而报错。

    执行过程：`reversed(funcs)` 先取到 `lambda s: s + "!"`，`"atgc"` 变成 `"atgc!"`；再取 `str.upper`，变成 `"ATGC!"`。若误写成 `for func in funcs`，顺序就变成先变大写再加 `!`，对这两个函数碰巧结果相同；换成 `compose(lambda s: s + "!", str.strip)("  atgc  ")` 就能看出顺序差别。

**2.** 补全组合式设计。需要补全 **3 处 `___`**，使程序输出：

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
        value = ___.stats.compute(___ )   # ② 委托；③ 传入持有的序列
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

??? question "代码填空 2 参考答案与解析"
    **三处答案**：

    1. `___.stats = stats` 填 **`self`**：把传入的统计器保存为当前实例的属性，这就是组合；
    2. `value = ___.stats.compute(...)` 填 **`self`**：通过持有的协作者调用方法，即委托；
    3. `compute(___ )` 填 **`self.seq`**：统计器只负责计算，不保存序列，需要调用方把序列传进去。

    两次调用分别注入 `GCStats()` 和 `ATStats()`，`Report` 的代码没有改动，只是持有的对象不同，于是分别输出 `GC = 50%` 和 `AT = 50%`。如果改用继承，就需要为两种统计各写一个 `Report` 子类；组合让行为在构造时就可以替换，也方便测试时传入假对象。
