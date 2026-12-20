---
comment_id: python-decorators
---

# 3.3　装饰器

1.7 末尾留了一句话：函数是对象、可以传递、可以嵌套，后面的装饰器就建立在这三点上。前面的章节也反复出现“把函数交给另一个函数”的写法：1.7 用 `lambda` 给 `sorted` 提供排序依据，3.1 用 `iter(lambda: ..., 哨兵值)` 按需取值，3.2 把生成器表达式交给 `sum()`、`max()` 等函数消费。这些能力都源于同一个事实——**函数在 Python 里也是对象**。

这一节把这些线索收拢到一个非常实用的语法：**装饰器**（decorator）。假设一个项目里有十几个函数，现在要求“每次调用前打印日志、调用后记录结果”，或者“统计每个函数耗时”“检查用户是否登录”“缓存重复计算的结果”。逐个修改函数体既重复，又把业务逻辑和附加功能搅在一起；装饰器允许我们在**不修改原函数代码**的前提下，给函数套上一层可复用的包装。

先复习函数作为对象和闭包，再看 `@` 语法究竟做了什么，最后掌握带参数的装饰器、多个装饰器的叠加顺序以及常见陷阱。

## 函数是对象（⭐重点）

使用 `def` 定义函数时，Python 创建了一个**函数对象**，并把这个对象绑定到函数名上。函数名只是指向该对象的一个引用，和其他变量名没有本质区别：

- **不加括号**写 `greet`，得到的是函数对象本身；
- **加括号**写 `greet("小林")`，才是调用这个函数并取得返回值；
- 函数对象有类型、有身份，可以赋值给别的变量、放进列表或字典、作为参数传递、作为返回值返回，也可以附加属性。

| 操作 | 写法示例 | 说明 |
| --- | --- | --- |
| 绑定与别名 | `say = greet` | 两个名字指向同一个函数对象，`say is greet` 为 `True`，没有复制函数 |
| 放进容器 | `ops = {"double": double}` | 之后用 `ops["double"](5)` 调用，常用来做分发表 |
| 作为参数 | `sorted(items, key=len)` | 把函数交给另一个函数，由它决定何时调用 |
| 作为返回值 | `return multiply` | 外层函数把内层函数交出去，形成闭包 |
| 附加属性 | `greet.tag = "问候"` | 函数对象也有属性字典，可在需要时保存额外信息 |

<div class="py-run" data-py-run data-title="函数对象：赋值给变量与放进字典">
<script type="text/x-python">
def greet(name):
    return f"你好，{name}"

say = greet
ops = {"double": lambda x: x * 2, "square": lambda x: x ** 2}
print(say is greet, say("小林"))
print(ops["double"](5), ops["square"](5))
</script>
</div>

输出 `True 你好，小林` 和 `10 25`。`say = greet` 只是让 `say` 也指向同一个函数对象，所以 `say is greet` 为 `True`，用哪个名字调用都一样。字典 `ops` 把字符串映射到函数对象，`ops["double"](5)` 先从字典取出函数，再立即加上 `(5)` 调用，这种“按名字选函数”的写法比一长串 `if...elif` 更整齐。

**接受函数作为参数**，或者**返回一个函数**的函数，称为**高阶函数**（higher-order function）。`sorted`、`map`、`filter` 都是高阶函数，自己写的 `apply_twice` 也是：

<div class="py-run" data-py-run data-title="高阶函数：接收函数并调用它">
<script type="text/x-python">
def apply_twice(func, value):
    return func(func(value))

def add_bang(s):
    return s + "!"

print(apply_twice(lambda x: x * 3, 2))
print(apply_twice(add_bang, "哈"))
</script>
</div>

输出 `18` 和 `哈!!`。`apply_twice` 并不关心 `func` 具体做什么，它只约定“给我一个能接收一个参数的函数”，然后把 `value` 交给它连续调用两次。这正说明了函数作为参数的灵活性：同一段调用逻辑可以搭配不同的函数，产生不同的行为。**装饰器就是“接收一个函数、返回一个新函数”的高阶函数**；而“返回的新函数还能记住原函数”，靠的则是闭包。

## 闭包：把状态装进函数（⭐重点）

1.7 已经介绍过闭包的基本写法，这里从“怎样支撑装饰器”的角度再梳理一遍。如果内层函数引用了外层函数的局部变量，并且外层函数把这个内层函数返回出去，那么外层函数调用结束后，这个变量不会消失，而是被内层函数一起带出来。这种**内层函数 + 它记住的外层变量**的组合就是**闭包**（closure）。被记住的外层变量通常叫**自由变量**（free variable）。

形成闭包要同时满足三个条件：

1. 存在**函数嵌套**：在内层函数里引用外层函数的局部变量；
2. 内层函数引用了**外层函数的变量**（不是只用自己的参数和局部变量，也不是只引用全局变量）；
3. 外层函数把内层函数**返回**出去，或者内层函数在其他地方逃逸出来，使外层函数已经结束但内层函数仍可被调用。

<div class="py-run" data-py-run data-title="闭包：内层函数记住外层变量">
<script type="text/x-python">
def make_multiplier(factor):
    def multiply(x):
        return x * factor
    return multiply

double = make_multiplier(2)
triple = make_multiplier(3)
print(double(10), triple(10))
print(double.__closure__[0].cell_contents)
</script>
</div>

输出 `20 30` 和 `2`。调用 `make_multiplier(2)` 时，局部变量 `factor` 被赋值为 `2`，随后返回内层函数 `multiply`；按理说外层函数的局部变量应该随调用结束而销毁，但 `multiply` 引用了 `factor`，Python 就把 `factor` 放进一个**闭包单元格**（cell）中随函数对象一起保存。于是 `double(10)` 计算 `10 * 2`，`triple(10)` 使用另一次调用创建的、值为 `3` 的单元格，得到 `30`。`double.__closure__[0].cell_contents` 可以直接看到这个单元格里保存的值 `2`；`double.__code__.co_freevars` 则是 `('factor',)`，列出自由变量的名字。这些属性属于了解性质，平时不需要依赖它们，但可以帮助确认闭包确实携带了外层变量。

**每次调用外层函数都会创建一套新的局部作用域和新的闭包单元格**，所以 `double` 和 `triple` 互不影响。同一个外层函数多次调用产生的闭包彼此独立，这正是装饰器能为每个被装饰函数分别保存状态的基础。

### `nonlocal`：在闭包里修改外层变量

内层函数只是**读取**外层变量时，不需要任何声明。但只要对内层函数里的同名变量**赋值**（包括 `count += 1`、`count = 0` 这类写法），Python 默认会把它当成内层函数的局部变量，读取尚未赋值的局部变量就会报 `UnboundLocalError`。要在内层函数中修改外层函数的变量，必须用 `nonlocal` 声明：

<div class="py-run" data-py-run data-title="nonlocal：让闭包保存可变状态">
<script type="text/x-python">
def make_counter():
    count = 0
    def step():
        nonlocal count
        count += 1
        return count
    return step
c, d = make_counter(), make_counter()
print(c(), c(), d())
</script>
</div>

输出 `1 2 1`。`nonlocal count` 告诉 Python：`step` 里的 `count` 不是新局部变量，而是外层 `make_counter` 里的那个 `count`。因此每次调用 `c()` 都让它的闭包单元格加一，依次返回 `1`、`2`；`d` 来自另一次 `make_counter()`，拥有独立的 `count`，第一次调用返回 `1`，不受 `c` 影响。

三种作用域声明的区别可以一起记：

| 写法 | 指向的变量 | 使用场景 |
| --- | --- | --- |
| 不声明直接赋值 | 当前函数的局部变量 | 默认行为；想新建局部变量时使用 |
| `global x` | 模块级全局变量 | 修改少量共享的模块状态 |
| `nonlocal x` | 最近一层外层函数中的变量 | 在闭包里更新外层函数的局部状态 |

`nonlocal` 只能用在嵌套函数里，外层必须已经绑定该变量；它不能指向模块全局变量。如果不写 `nonlocal`，也可以用一个可变容器（例如 `count = [0]`，在 `step` 里写 `count[0] += 1`）绕开重新绑定，但可读性不如 `nonlocal`，考试和实际代码中都优先写 `nonlocal`。

### 闭包保存的是变量，不是当时的值

这是闭包最容易考倒人的地方：闭包捕获的是**变量绑定本身**，不是创建函数那一刻的“快照值”。在循环里创建多个函数时，它们引用的是同一个循环变量，循环结束后这个变量已经变成最后一个值：

<div class="py-run" data-py-run data-title="循环中闭包的延迟绑定">
<script type="text/x-python">
funcs = []
for i in range(3):
    funcs.append(lambda: i)
print([f() for f in funcs])
safe = [lambda i=i: i for i in range(3)]
print([f() for f in safe])
</script>
</div>

输出 `[2, 2, 2]` 和 `[0, 1, 2]`。三个 `lambda` 都没有自己的 `i`，它们引用的是模块作用域里同一个 `i`；循环结束后 `i` 是 `2`，所以调用哪个都返回 `2`。第二行用默认参数 `i=i`，默认值在**函数定义时**求值，每次循环的当前 `i` 被保存进那个函数自己的默认值里，于是得到 `[0, 1, 2]`。另一种改法是用一个工厂函数包一层：`def make(i): return lambda: i`，再写 `[make(i) for i in range(3)]`，每次调用工厂都会创建新的局部变量 `i`，也得到 `[0, 1, 2]`。

## 装饰器与 `@` 语法（🔴必考）

有了“函数是对象”和“闭包”，装饰器就很容易理解了：**装饰器是一个接收函数（或其他可调用对象）并返回一个新可调用对象的高阶函数**，通常返回的是一个在内部调用原函数的包装函数（wrapper）。`@装饰器名` 写在函数定义上方，表示“定义完这个函数后，立刻把它交给装饰器加工，并把加工后的结果重新绑定到原函数名上”。

下面写一个 `trace` 装饰器，在每次调用被装饰函数时打印它的名字、收到的参数，再把原函数的返回值原样返回：

<div class="py-run" data-py-run data-title="第一个装饰器：trace">
<script type="text/x-python">
def trace(func):
    def wrapper(*args, **kwargs):
        print("调用", func.__name__, args, kwargs)
        return func(*args, **kwargs)
    return wrapper
@trace
def intro(name, age=18): return f"{name}，{age} 岁"
print(intro("小林", age=20))
</script>
</div>

输出两行：

```text
调用 intro ('小林',) {'age': 20}
小林，20 岁
```

这段代码的执行过程可以拆成四步：

1. `def trace(func): ...` 只是定义了装饰器函数，还没有装饰任何东西。
2. 执行到 `@trace` 和 `def intro(...)` 时，Python 先创建原来的 `intro` 函数对象，然后执行 `intro = trace(intro)`。`trace` 收到原函数作为 `func`，在内部定义 `wrapper`，最后返回 `wrapper`。于是名字 `intro` 现在指向 `wrapper`，而原函数仍被 `wrapper` 的闭包引用着。
3. 调用 `intro("小林", age=20)` 时，实际调用的是 `wrapper("小林", age=20)`。`*args` 收到元组 `('小林',)`，`**kwargs` 收到字典 `{'age': 20}`，于是先打印 `调用 intro ('小林',) {'age': 20}`。
4. `wrapper` 执行 `func(*args, **kwargs)`，也就是调用原来的 `intro("小林", age=20)`，得到字符串 `"小林，20 岁"`；`return` 把它交回给最外层的 `print`，所以最后打印 `小林，20 岁`。

这里有两个关键点，正好对应闭包和 `@` 语法：`wrapper` 引用了外层的 `func`，所以它被返回后仍然记得要包装哪个原函数；`@trace` 在**定义函数时只执行一次**，之后每次调用 `intro(...)` 执行的都是同一个 `wrapper`，只是每次重新执行一遍函数体。装饰器本身不会在每次调用时重新执行 `trace(intro)`。

<figure class="doc-figure doc-figure--diagram">
  <img src="./decorator-flow.svg" alt="装饰器 @trace 的包装与调用流程：@trace 写在 def add 上方等价于 add = trace(add)，定义 add 时 trace 收到原函数并返回闭包了原函数的 wrapper，重新绑定给名字 add；调用 add(2, 3) 实际执行 wrapper(2, 3)，先打印“调用 add”，再调用闭包里的原函数算出 5，最后把 5 返回给调用方" width="720" height="372" loading="lazy">
  <figcaption><code>@trace</code> 在定义函数时执行一次：<code>trace</code> 返回闭包了原函数的 <code>wrapper</code> 并重新绑定名字；之后每次调用都先进入 <code>wrapper</code>，再由它调用原函数并返回结果。</figcaption>
</figure>

### `@` 只是赋值语句的简写

`@` 语法是 3.4 要讲的语法糖的一种，它让“定义函数并立即用装饰器包装”写起来更直观：

```python
@trace
def add(a, b):
    return a + b
```

完全等价于：

```python
def add(a, b):
    return a + b

add = trace(add)
```

也就是说，**`@装饰器` 做的事就是把被装饰的函数传给装饰器，再把返回值赋回同名变量**。这个等价写法解释了为什么装饰器可以叠加、为什么装饰器函数必须在定义函数之前就已经存在、也解释了 `@trace` 和 `@trace()` 的区别：

- `@trace`：把下面的函数直接作为参数传给 `trace`，即 `func = trace(func)`；
- `@trace()`：先调用 `trace()` 得到一个返回值，再用这个返回值去装饰函数，即 `func = trace()(func)`。只有当 `trace` 是一个“返回装饰器的工厂函数”时，这种写法才成立；普通的 `def trace(func):` 需要接收一个函数参数，写 `@trace()` 会先因为缺少参数而报 `TypeError`。

### wrapper 要接住所有参数和返回值

一个通用的包装函数要遵守四条规则，缺少任何一条都会出问题：

1. **用 `*args, **kwargs` 接收任意参数**。被装饰的函数可能有位置参数、关键字参数、默认参数，甚至 `*args`、`**kwargs` 本身；`wrapper` 如果只写固定参数，调用时就会丢参数或报 `TypeError`。
2. **调用 `func(*args, **kwargs)` 时把参数原样转发**，不要漏掉 `*`、`**`，也不要只传 `args` 不传 `kwargs`。
3. **把 `func` 的返回值 `return` 出去**。如果只写 `func(*args, **kwargs)` 而不写 `return`，原函数的计算结果会被丢掉，`wrapper` 返回 `None`，装饰后的函数也就“变哑”了。
4. **最后 `return wrapper`**，否则装饰器返回 `None`，函数名被重新绑定为 `None`，再调用就会报 `TypeError: 'NoneType' object is not callable`。

`wrapper` 用 `*args` 接住位置参数还有一个好处：装饰器可以直接用在实例方法上。把 `@trace` 写在类的方法上方时，通过实例调用方法，Python 会把实例作为第一个位置参数 `self` 传进 `wrapper`，`wrapper` 再通过 `func(*args, **kwargs)` 把 `self` 连同其他参数一起交给原方法，整个过程不需要特殊处理。

### `functools.wraps`：别把原函数的名字弄丢

装饰之后，函数名 `add` 指向的其实是 `wrapper`，所以默认情况下 `add.__name__` 变成了 `"wrapper"`，原函数的文档字符串也看不到了：

<div class="py-run" data-py-run data-title="没有 wraps：原函数的元信息丢失">
<script type="text/x-python">
def plain(func):
    def wrapper(*args): return func(*args)
    return wrapper
@plain
def add(a, b): return a + b
print(add(2, 3), add.__name__)
</script>
</div>

输出 `5 wrapper`。调用结果正确，但函数的名字变成了 `wrapper`；如果有多个函数都被同一个装饰器包装，调试、日志、生成文档、自省签名时会发现它们全叫 `wrapper`，很难定位问题。标准库 `functools` 提供了 `wraps` 装饰器来解决这件事：

<div class="py-run" data-py-run data-title="用 functools.wraps 保留元信息">
<script type="text/x-python">
from functools import wraps
def trace(func):
    @wraps(func)
    def wrapper(*args, **kwargs):
        print("调用", func.__name__)
        return func(*args, **kwargs)
    return wrapper
@trace
def add(a, b): return a + b
print(add(2, 3), add.__name__)
</script>
</div>

输出 `调用 add` 和 `5 add`。`@wraps(func)` 本身也是一个装饰器，它作用在 `wrapper` 上，把原函数 `func` 的 `__name__`、`__doc__`、`__module__`、`__qualname__`、`__annotations__` 等元信息复制给 `wrapper`，并设置 `wrapper.__wrapped__ = func`，方便调试器和自省工具找到被包装的原函数。例如打印 `add.__wrapped__(4, 5)` 会直接调用原函数得到 `9`。`wraps` 不改变函数的执行逻辑，但写函数装饰器时**应当始终加上**，属于工程上的标准做法。

## 带参数的装饰器（⭐重点）

有些装饰器需要接受配置项，例如“重复执行 3 次”“失败重试最多 5 次”“只允许管理员访问”“给日志加一个前缀”。这时 `@repeat(3)` 比 `@repeat` 多了一对括号：`repeat(3)` 不是装饰器本身，而是**返回装饰器的工厂函数**，真正的装饰器是它返回的 `deco`。

<div class="py-run" data-py-run data-title="带参数的装饰器：repeat(2)">
<script type="text/x-python">
def repeat(n):
    def deco(func):
        def wrapper(*args): return [func(*args) for _ in range(n)]
        return wrapper
    return deco

@repeat(2)
def hi(name): return "你好，" + name
print(hi("小林"))
</script>
</div>

输出 `['你好，小林', '你好，小林']`。`@repeat(2)` 的完整等价写法是：

```python
hi = repeat(2)(hi)
```

执行顺序是先算括号里的 `repeat(2)`：它把 `n` 设为 `2`，返回真正的装饰器 `deco`；然后再用 `deco` 去包装 `hi`：`deco(hi)` 返回 `wrapper`，这个 `wrapper` 的闭包里同时记住了 `func = 原来的 hi` 和 `n = 2`。于是每次调用 `hi("小林")`，`wrapper` 都会把原函数调用两次，把两次结果收集进列表返回。

三层结构可以这样记：

| 层次 | 名称 | 接收什么 | 何时执行 | 作用 |
| --- | --- | --- | --- | --- |
| 最外层 `repeat(n)` | 装饰器工厂 | 装饰器的配置参数 `n` | 遇到 `@repeat(2)` 时立即执行 | 记住 `n`，返回中间层 `deco` |
| 中间层 `deco(func)` | 真正的装饰器 | 被装饰的函数 `hi` | 接着执行 `deco(hi)` 时执行 | 记住 `func`，返回最内层 `wrapper` |
| 最内层 `wrapper(*args)` | 包装函数 | 将来调用 `hi(...)` 时传入的实参 | 每次调用 `hi(...)` 时执行 | 添加附加逻辑，调用 `func`，返回结果 |

由此也能看出 `@repeat` 和 `@repeat(2)` 的区别：`@repeat` 会把函数本身当成 `n` 传给 `repeat`，`range(func)` 会失败；必须写括号，把配置参数先传给工厂。反过来，如果装饰器不需要配置（如前面的 `@trace`），就不能随便加括号。**判断标准是看 `@` 后面那个表达式求值后得到的对象，是不是一个接收函数的装饰器。**

### 多个装饰器的叠加顺序

一个函数可以被多个装饰器同时装饰，按从上到下的顺序排列：

<div class="py-run" data-py-run data-title="多个装饰器的叠加顺序">
<script type="text/x-python">
def tag(name):
    def deco(func):
        def wrapper(): return f"<{name}>{func()}</{name}>"
        return wrapper
    return deco

@tag("b")
@tag("i")
def word(): return "hi"
print(word())
</script>
</div>

输出 `<b><i>hi</i></b>`。叠加时可以套用等价的赋值写法：

```python
word = tag("b")(tag("i")(word))
```

因此**离 `def` 最近的装饰器先被应用**：`@tag("i")` 先把 `word` 变成输出 `<i>hi</i>` 的函数，然后 `@tag("b")` 再包在它外面，得到输出 `<b><i>hi</i></b>`。可以记成“**装饰从下往上，调用从上往下**”：应用时先内层后外层；真正调用时先进入最外层（最上面的 `@tag("b")`），它调用自己包装的函数，层层深入到原函数，再把结果层层返回。如果两个装饰器都打印日志，最上层的“进入”日志最先出现，最上层的“退出”日志最后出现，像洋葱一样。

## 内置装饰器与常见场景

Python 里已经有很多装饰器，2.2 学过的 `@staticmethod`、`@classmethod`、`@property` 都是内置装饰器：它们接收下面定义的方法函数，返回具有特殊绑定行为的描述符对象，从而让方法在类中表现为静态方法、类方法或属性。现在回头看，`@property` 写在方法上方，本质上正是“把方法交给 `property` 加工后重新绑定为同名属性”。

日常开发中装饰器的典型用途包括：

| 场景 | 做法 | 说明 |
| --- | --- | --- |
| 日志与追踪 | 调用前后打印函数名、参数、返回值 | 如前面的 `trace`；统一记录，不改业务代码 |
| 性能计时 | 调用前记开始时间，调用后算耗时 | 用 `time.perf_counter()`；只统计被包装函数的执行时间 |
| 权限校验 | 调用前检查当前用户角色或登录状态 | 无权限时抛异常，不必在每个函数开头重复判断 |
| 缓存结果 | 把参数映射到计算结果，命中直接返回 | 标准库的 `functools.lru_cache` 就是现成实现 |
| 重试与限流 | 捕获特定异常后按策略重新调用 | 带参数的装饰器典型应用，配置重试次数和间隔 |
| 参数检查与注册 | 检查参数合法性，或把函数登记到路由表 | Web 框架的 `@app.route("/login")` 就是典型例子 |

标准库 `functools` 里，除了 `wraps`，还有 `lru_cache`（缓存函数返回值）等常用装饰器，都是“接收函数返回新函数”这一模式的直接应用。装饰器也不只能装饰普通函数：类也可以被装饰，称为类装饰器；装饰 `async def` 定义的异步函数时，如果要在 `await` 前后统计时间或记录日志，包装函数也要写成 `async def` 并 `await func(*args, **kwargs)`，这部分留到 3.7 异步架构时再展开。

## 常见误解

- **“装饰器会在每次调用函数时重新执行一遍”**：不对。`@trace` 在定义被装饰函数时执行一次 `trace(原函数)`，之后每次调用执行的是返回的 `wrapper`。计时装饰器如果返回的是“已经记录好起止时间的数值”而不是函数，才说明写错了；正常应返回 `wrapper`，让计时逻辑在每次调用时运行。
- **“`@trace` 和 `@trace()` 效果一样”**：不一样。`@trace` 直接传函数；`@trace()` 先无参调用 `trace()`，再用返回值装饰函数。普通装饰器写 `@trace()` 会因缺少 `func` 报错；带参数的工厂才写 `@repeat(3)`，而且不能写成 `@repeat`。
- **“装饰器会修改或删除原函数”**：装饰器通常不修改原函数体，而是返回一个新函数 `wrapper`，把原函数保存在闭包里；原函数只是不再被原来的名字直接指向。用了 `wraps` 后可以通过 `函数.__wrapped__` 拿到它，外层闭包里也仍然持有它。
- **“wrapper 里直接调用 `func()` 就行”**：如果只写 `func()`，原函数需要参数时会报 `TypeError`；如果只写 `func(*args, **kwargs)` 却不 `return`，原函数的返回值会丢失。通用写法必须是 `return func(*args, **kwargs)`。
- **“装饰器写成 `def trace(func): def wrapper(): ...` 就完了”**：函数体最后必须 `return wrapper`。漏掉这一行，`trace` 默认返回 `None`，装饰后的函数名就变成 `None`，调用时得到 `TypeError: 'NoneType' object is not callable`。
- **“闭包捕获的是变量当时的值”**：闭包捕获的是变量所在的单元格，变量被重新赋值后闭包里读到的也是新值。循环中创建函数要用默认参数 `lambda i=i: i` 或工厂函数固定每个函数自己的值。
- **“在闭包里修改外层变量不需要声明”**：只读可以；需要重新赋值时必须 `nonlocal`，否则 `count += 1` 会因把 `count` 当作局部变量而报 `UnboundLocalError`。
- **“`wraps` 可有可无”**：只用一次、不调试时可以暂时不写，但一旦需要看函数名、文档、签名或接入框架，丢失元信息会带来很大麻烦。写可复用的装饰器时统一加上 `@wraps(func)`。
- **“带参数的装饰器只有两层函数”**：需要三层——工厂接收参数、装饰器接收函数、wrapper 接收调用实参；少一层就会出现 `@repeat(3)` 把 `3` 当成函数或把函数当成参数的错位。

## 小结

| 主题 | 关键写法 | 要点 |
| --- | --- | --- |
| 函数是对象 | `f = func`、`func` 作为参数或返回值 | 函数名只是引用；加括号才调用；可放进容器、可附加属性 |
| 高阶函数 | 接收函数或返回函数 | `sorted`、`map`、`filter` 和自己写的 `apply_twice` 都是 |
| 闭包 | 内层函数引用外层变量，外层返回内层函数 | 外层结束后变量仍被保存；每次外层调用形成独立闭包 |
| `nonlocal` | `nonlocal count` | 在嵌套函数中修改外层函数变量；只读不用声明 |
| 延迟绑定 | `lambda i=i: i` 或工厂函数 | 闭包保存变量绑定而非快照；循环中尤其注意 |
| 装饰器 | `def deco(func): ... return wrapper` | 接收函数返回新函数；`@deco` 等价于 `func = deco(func)` |
| wrapper 四要点 | `*args, **kwargs`、转发、`return` 结果、`return wrapper` | 让任意参数的原函数都能被包装，且返回值不丢失 |
| `functools.wraps` | `@wraps(func)` 写在 wrapper 上 | 复制 `__name__`、`__doc__` 等元信息；设置 `__wrapped__` |
| 带参数装饰器 | `def factory(配置): def deco(func): def wrapper(...): ...` | 三层结构；`@factory(3)` 等价于 `func = factory(3)(func)` |
| 叠加顺序 | 多个 `@` 从上到下写 | 装饰从下往上应用，调用从外往内进入、从内往外返回 |

装饰器经常需要“记住一些配置或状态”，例如 `n = 2`、`calls = 0`、原函数 `func`，这些状态正是靠闭包保存的；而 `@` 本身又是一种语法糖。下一节 3.4 继续整理常见的语法糖和函数式工具：三目表达式、`*` 与 `**` 解包、`map`/`filter`/`reduce`，以及偏函数 `partial`。

## 【名词解释】

**1.** 函数作为对象、高阶函数

??? question "名词解释 1 参考答案"
    **函数作为对象**：在 Python 中，用 `def` 或 `lambda` 创建的函数也是对象，函数名只是指向该函数对象的引用。函数对象有类型和身份，可以赋值给其他变量、放进列表或字典、作为参数传给另一个函数、作为返回值从函数中返回，也可以附加属性。例如 `say = greet` 后 `say is greet` 为 `True`，两者是同一个函数对象；`sorted(items, key=len)` 则是把函数 `len` 作为参数传给另一个函数。注意函数名不加括号表示函数对象本身，加括号才表示调用。

    **高阶函数（higher-order function）**：至少满足以下一个条件的函数：接收一个或多个函数作为参数，或者返回一个函数作为结果。例如 `sorted(iterable, key=...)`、`map(func, iterable)` 接收函数参数；装饰器函数接收被装饰函数并返回包装函数；前面写的 `apply_twice(func, value)` 同时接收和调用函数。函数作为对象是高阶函数存在的前提，闭包则让“返回的函数”能够携带外层状态。

**2.** 闭包、自由变量、`nonlocal`

??? question "名词解释 2 参考答案"
    **闭包（closure）**：在嵌套函数中，内层函数引用了外层函数的局部变量，并且外层函数把内层函数返回出去（或内层函数在其他地方继续存在），导致外层函数调用结束后，被引用的变量仍然保存在内层函数中。这个“内层函数 + 它捕获的外层变量”的整体就是闭包。形成闭包需要三个条件：① 存在函数嵌套；② 内层函数引用外层函数的局部变量（不是只引用全局变量或自己的局部变量）；③ 外层函数把内层函数返回或让其逃逸。例如 `make_multiplier(2)` 返回的 `multiply` 仍能记住 `factor = 2`；每次调用外层函数都会形成带独立变量的新闭包。

    **自由变量**：内层函数中引用、但既不是该函数参数也不是该函数局部变量的变量名，在 `multiply` 例子中就是 `factor`。它通过外层函数作用域解析，被保存在闭包单元格（cell）中，Python 中可以通过 `func.__closure__` 查看对应的单元格对象。

    **`nonlocal`**：Python 的作用域声明关键字，只能用在嵌套函数内，用于声明某个名字指向最近一层外层函数中的局部变量。内层函数只读取外层变量时不需要任何声明；但只要对外层变量赋值（如 `count += 1`），没有 `nonlocal` 就会被当成内层局部变量而报 `UnboundLocalError`。`nonlocal` 不能指向模块全局变量（那是 `global` 的职责）。

**3.** 装饰器、`@` 语法、wrapper

??? question "名词解释 3 参考答案"
    **装饰器（decorator）**：接收一个函数（或其他可调用对象）并返回一个新函数（或其他可调用对象）的高阶函数，用于在不修改原函数代码的前提下，为它增加日志、计时、权限检查、缓存、重试等功能。典型结构是三层调用关系：外层函数 `deco(func)` 接收被装饰函数，内部定义包装函数 `wrapper(*args, **kwargs)`，最后 `return wrapper`。`wrapper` 通常通过闭包记住 `func`，在调用原函数前后添加逻辑，并返回 `func(*args, **kwargs)` 的结果。

    **`@` 语法**：装饰器的语法糖。在函数定义上方写 `@deco`，等价于先定义函数、再执行 `f = deco(f)`。装饰动作在**定义函数时执行一次**，之后每次调用 `f(...)` 执行的都是包装后的函数 `wrapper`。

    **wrapper（包装函数）**：装饰器内部返回的新函数，是装饰后函数名实际指向的对象。写 wrapper 要满足四点：用 `*args, **kwargs` 接收任意参数、用 `func(*args, **kwargs)` 原样转发、用 `return` 把原函数结果返回、外层用 `return wrapper` 返回包装函数；同时通常在 wrapper 上使用 `@functools.wraps(func)` 保留原函数的 `__name__`、`__doc__` 等元信息。

**4.** 带参数的装饰器（装饰器工厂）、`functools.wraps`

??? question "名词解释 4 参考答案"
    **带参数的装饰器（装饰器工厂）**：本身接收配置参数、并返回真正装饰器的函数。因为 `@` 后面要求值是一个接收函数的装饰器，所以带参数时要用三层函数：最外层 `repeat(n)` 接收配置参数 `n` 并返回中间层 `deco`；中间层 `deco(func)` 接收被装饰函数并返回最内层 `wrapper`；最内层 `wrapper(*args, **kwargs)` 在每次调用时执行附加逻辑并调用 `func`。使用 `@repeat(3)` 时先计算 `repeat(3)` 得到 `deco`，再执行 `hi = deco(hi)`，整体等价于 `hi = repeat(3)(hi)`。例如 `repeat(n)` 可以让函数重复执行 `n` 次并返回结果列表。

    **`functools.wraps`**：标准库 `functools` 提供的装饰器，用于在定义 `wrapper` 时复制被包装函数 `func` 的元信息（`__name__`、`__doc__`、`__module__`、`__qualname__`、`__annotations__` 等），并设置 `wrapper.__wrapped__ = func`。不使用它时，`wrapper` 默认的名字是 `"wrapper"`、文档也会丢失；使用 `@wraps(func)` 后，装饰后的函数在名称、文档和自省工具中看起来仍像原函数，`__wrapped__` 还可以取回原函数。

## 【选择题】

**1.** 下面代码的输出是？

```python
def deco(func):
    def wrapper():
        print("装饰")
        return func() + 1
    return wrapper

@deco
def num():
    print("原函数")
    return 10

print(num())
```

- A. 三行依次为 `原函数`、`装饰`、`11`
- B. 三行依次为 `装饰`、`原函数`、`11`
- C. 三行依次为 `装饰`、`原函数`、`10`
- D. 只有一行 `11`

??? question "第 1 题参考答案与解析"
    **B（`装饰`、`原函数`、`11`）**。

    `@deco` 在定义 `num` 时把原函数传给 `deco`，返回的 `wrapper` 重新绑定为 `num`。调用 `num()` 时先执行 `wrapper`：第一行 `print("装饰")` 输出 `装饰`；接着执行 `func()` 调用原来的 `num`，它先输出 `原函数`，再返回 `10`；`wrapper` 把结果加一得到 `11` 并返回；最外层 `print(num())` 输出 `11`。`deco` 本身只创建并返回 `wrapper`，不打印内容，所以 `装饰` 不会在定义时出现；加一发生在 `return` 表达式中，结果是 `11` 而不是 `10`。

**2.** 关于 `@deco` 写法的说法，正确的是？

- A. `@deco` 会在每次调用被装饰函数前重新执行一次 `deco(f)`
- B. 在 `def f(): ...` 上方写 `@deco`，等价于定义完 `f` 后执行 `f = deco(f)`
- C. `@deco` 等价于 `f = deco(f())`，即先把函数调用结果传给 `deco`
- D. `@deco` 会删除原函数，把 `deco` 自身的函数体直接变成 `f` 的函数体

??? question "第 2 题参考答案与解析"
    **B**。

    `@deco` 是语法糖：定义原函数 `f` 后立即执行 `f = deco(f)`，用 `deco` 返回的对象替换名字 `f` 的绑定。装饰动作在定义时**只执行一次**，不是每次调用时执行，所以 A 错；C 错在把函数对象 `f` 写成了函数调用 `f()`，装饰器接收的是函数对象而不是返回值；D 错在装饰器通常不修改原函数体，而是返回新的包装函数，原函数仍被包装函数通过闭包引用。

**3.** 下面代码的输出是？

```python
def make():
    n = 0
    def inc():
        nonlocal n
        n += 1
        return n
    return inc

a = make()
b = make()
print(a(), a(), b(), a())
```

- A. `1 2 3 4`
- B. `1 2 1 3`
- C. `1 1 1 1`
- D. `0 1 0 2`

??? question "第 3 题参考答案与解析"
    **B（`1 2 1 3`）**。

    `make()` 每次调用都会创建一个新的局部变量 `n = 0` 和一个新的闭包 `inc`。`a` 和 `b` 来自两次独立的 `make()` 调用，各自拥有独立的 `n`。调用 `a()`：`nonlocal n` 让 `n += 1` 修改外层闭包中的 `n`，第一次返回 `1`；第二次调用 `a()` 在同一个 `n` 上继续加一，返回 `2`；调用 `b()` 时它自己的 `n` 才第一次加一，返回 `1`；再调用 `a()` 返回 `3`。如果去掉 `nonlocal n`，`n += 1` 会把 `n` 当成 `inc` 的局部变量，抛出 `UnboundLocalError`。

**4.** 下面代码的输出是？

```python
funcs = [lambda: i for i in range(4)]
print([f() for f in funcs])
```

- A. `[0, 1, 2, 3]`
- B. `[3, 3, 3, 3]`
- C. `[4, 4, 4, 4]`
- D. `[0, 0, 0, 0]`

??? question "第 4 题参考答案与解析"
    **B（`[3, 3, 3, 3]`）**。

    四个 `lambda` 都没有自己的参数或局部变量 `i`，它们捕获的是同一个循环变量 `i` 的单元格，而不是循环到某一轮时的数值。列表推导式执行完毕后 `i` 的最终值是 `3`，之后调用四个函数时读到的都是这个 `3`，所以结果是 `[3, 3, 3, 3]`。如果想固定每一轮的值，可以写 `[lambda i=i: i for i in range(4)]`，默认参数在定义每个函数时求值，结果变为 `[0, 1, 2, 3]`；或者用工厂函数 `def make(i): return lambda: i` 为每轮创建独立作用域。

**5.** 下面代码的输出是？

```python
def deco(f):
    def w(*args):
        print("准备")
        f(*args)
    return w

@deco
def add(a, b):
    return a + b

print(add(2, 3))
```

- A. 两行依次为 `准备`、`5`
- B. 两行依次为 `准备`、`None`
- C. 只有一行 `5`
- D. 抛出 `TypeError`，因为 `w` 没有返回原函数

??? question "第 5 题参考答案与解析"
    **B（`准备`、`None`）**。

    `w` 里的 `f(*args)` 确实调用了原函数 `add(2, 3)` 并算出 `5`，但前面没有写 `return`，计算结果被丢弃；`w` 执行完最后一行后默认返回 `None`。于是 `add(2, 3)` 先打印 `准备`，再返回 `None`，最外层 `print` 把它打印成 `None`。正确写法是 `return f(*args)`，或者在 `w` 里先保存结果再 `return`。这也说明装饰器不报错不代表写对了：返回值丢失是静默的错误，往往更难发现。

**6.** 下面代码的输出是？

```python
def d1(f):
    def w(): return "A" + f()
    return w

def d2(f):
    def w(): return "B" + f()
    return w

@d1
@d2
def base():
    return "X"

print(base())
```

- A. `XAB`
- B. `ABX`
- C. `BAX`
- D. `AB` 后抛出异常

??? question "第 6 题参考答案与解析"
    **B（`ABX`）**。

    多个装饰器叠加按等价写法展开：`base = d1(d2(base))`。离 `def` 最近的 `@d2` 先把原函数变成返回 `"B" + 原结果` 的函数，然后 `@d1` 再把它变成返回 `"A" + 上一层结果` 的函数，所以调用 `base()` 时依次加上 `"A"`、`"B"`，最后才是原函数的 `"X"`，得到 `"ABX"`。可以记成“装饰从下往上应用，调用时最上层先进入”。如果两个 `@` 上下交换，结果才会变成 `"BAX"`。

**7.** 下面代码的输出是？

```python
from functools import wraps

def deco(f):
    @wraps(f)
    def w(*a, **k):
        """wrapper 的文档"""
        return f(*a, **k)
    return w

@deco
def greet(name):
    """问候函数"""
    return "hi " + name

print(greet.__name__, greet.__doc__)
```

- A. `w wrapper 的文档`
- B. `greet 问候函数`
- C. `greet wrapper 的文档`
- D. `w 问候函数`

??? question "第 7 题参考答案与解析"
    **B（`greet 问候函数`）**。

    `@wraps(f)` 把原函数 `f`（即 `greet`）的 `__name__`、`__doc__` 等元信息复制到包装函数 `w` 上，因此 `greet.__name__` 是 `"greet"`，`greet.__doc__` 是 `"问候函数"`，原本写在 `w` 里的 `"wrapper 的文档"` 会被覆盖。若去掉 `@wraps(f)`，`w` 的 `__name__` 是 `"w"`，文档才是 `"wrapper 的文档"`，对应选项 A。`wraps` 不改变调用逻辑，但能让调试、文档生成和框架自省看到原函数的信息。

**8.** （多选）关于装饰器、闭包与 `@` 语法，下列说法正确的是？

- A. 装饰器本质上是一个接收函数并返回新可调用对象的高阶函数；它能在不修改原函数代码的情况下增加功能
- B. `@repeat(3)` 会先调用 `repeat(3)` 得到真正的装饰器，再用这个装饰器包装下面的函数
- C. 带参数的装饰器通常要三层函数：最外层接收被装饰函数，中间层接收装饰器参数，最内层接收调用实参
- D. 如果包装函数 `wrapper` 没有写 `return` 返回原函数的结果，那么装饰后的函数调用结果会变成 `None`
- E. 一个函数被装饰后，原来的函数对象一定被销毁，无法再通过任何方式访问

??? question "第 8 题参考答案与解析"
    **A、B、D**。

    - **A 正确**：装饰器是高阶函数，接收函数并返回新的包装函数，日志、计时、缓存等功能都通过“包一层”实现，不需要改原函数体。
    - **B 正确**：`@repeat(3)` 等价于 `f = repeat(3)(f)`，先调用工厂 `repeat(3)` 返回真正的装饰器，再用它包装 `f`。
    - **C 错误**：层次说反了。最外层接收的是配置参数 `n`，中间层 `deco(func)` 才接收被装饰函数，最内层 `wrapper(*args, **kwargs)` 接收将来调用时的实参。
    - **D 正确**：`wrapper` 的返回值就是装饰后函数的返回值；只调用 `func(*args, **kwargs)` 而不 `return`，会返回 `None`。
    - **E 错误**：原函数对象通常仍保存在 `wrapper` 的闭包里；使用 `@wraps(func)` 后还可以通过 `被装饰函数.__wrapped__` 取回原函数并调用。装饰只是把原来的名字重新绑定到新函数上。

## 【简答题】

**问题1**：Python 中“函数是对象”体现在哪些方面？什么是高阶函数？这一特性与装饰器有什么关系？

??? question "问题 1 参考答案"
    **函数是对象**：用 `def` 定义函数时创建的是一个函数对象，函数名只是绑定到该对象的名字。因此函数可以像其他对象一样：① 赋值给其他变量，如 `say = greet`，两个名字指向同一个对象；② 放进列表、元组、字典等容器，如 `ops = {"double": double}`，通过 `ops["double"](5)` 调用；③ 作为参数传给其他函数，如 `sorted(items, key=len)`、`map(int, nums)`；④ 作为另一个函数的返回值，如工厂函数返回内层函数；⑤ 拥有属性，如 `func.__name__`、`func.__doc__`，也可以动态附加属性。函数名后加括号才是调用，不加括号得到的是对象本身。

    **高阶函数**：接收函数作为参数，或者返回一个函数的函数。`sorted`、`map`、`filter` 接收函数参数；`apply_twice(func, value)` 接收并调用函数；返回内层函数的工厂函数以及装饰器都属于高阶函数。

    **与装饰器的关系**：装饰器正是“接收函数、返回新函数”的高阶函数。因为函数可以作为参数传进去，装饰器才能拿到原函数并用闭包保存它；因为函数可以作为返回值，装饰器才能返回包装函数并重新绑定到原函数名。`@deco` 只是 `f = deco(f)` 的语法糖。没有“函数是对象”这一基础，就没有高阶函数、闭包和装饰器。

**问题2**：什么是闭包？形成闭包需要哪三个条件？为什么循环中创建的多个 `lambda` 会输出相同的值，如何解决？`nonlocal` 在其中起什么作用？

??? question "问题 2 参考答案"
    **闭包**：内层函数引用了外层函数的局部变量，并且外层函数把内层函数返回出去，外层调用结束后这些变量仍被内层函数保留。这样的“内层函数 + 捕获的外层变量（自由变量）”整体就是闭包。

    **三个条件**：① 存在嵌套函数；② 内层函数引用了外层函数的局部变量；③ 外层函数把内层函数返回或让内层函数逃逸到外部。例如：

    ```python
    def make_multiplier(factor):
        def multiply(x):
            return x * factor      # 引用外层变量 factor
        return multiply            # 返回内层函数

    double = make_multiplier(2)
    triple = make_multiplier(3)
    # double(10) -> 20, triple(10) -> 30，互不影响
    ```

    **循环中 `lambda` 输出相同值的原因**：闭包保存的是变量绑定（单元格），不是创建函数那一刻的值。`funcs = [lambda: i for i in range(4)]` 中四个函数都引用同一个 `i`，循环结束后 `i` 为 `3`，所以调用结果全是 `3`。解决方法有两种：① 用默认参数在函数定义时保存当前值：`[lambda i=i: i for i in range(4)]`；② 用工厂函数为每轮创建独立作用域，如 `def make(i): return lambda: i`，再写 `[make(i) for i in range(4)]`。

    **`nonlocal` 的作用**：内层函数只读取外层变量时无需声明；若要在内层函数中对变量重新赋值（如 `count += 1`），必须写 `nonlocal count`，告诉 Python 修改的是外层函数的变量。否则该变量会被当作内层函数的局部变量，读取未赋值变量而报 `UnboundLocalError`。`nonlocal` 只能指向嵌套的外层函数变量，不能指向模块全局变量（用 `global`）。

**问题3**：写出一个通用的 `trace` 装饰器，使被装饰函数在每次调用时打印函数名、位置参数和关键字参数，并原样返回结果；说明 `@trace` 的等价写法和执行过程，以及写 wrapper 时需要注意什么。

??? question "问题 3 参考答案"
    一种实现：

    ```python
    from functools import wraps

    def trace(func):
        @wraps(func)
        def wrapper(*args, **kwargs):
            print(f"调用 {func.__name__}，位置参数={args}，关键字参数={kwargs}")
            result = func(*args, **kwargs)
            print(f"结束 {func.__name__}，结果={result}")
            return result
        return wrapper

    @trace
    def add(a, b=1):
        return a + b

    print(add(2, b=3))
    ```

    输出先打印调用信息，再打印结果 `5`。

    **等价写法**：`@trace` 写在 `def add` 上方，等价于：

    ```python
    def add(a, b=1):
        return a + b

    add = trace(add)
    ```

    **执行过程**：① 定义 `trace`；② 定义 `add` 时立即执行 `add = trace(add)`，`trace` 返回 `wrapper`，名字 `add` 指向 `wrapper`，原函数被 `wrapper` 的闭包保存；③ 之后每次调用 `add(2, b=3)` 实际执行 `wrapper(2, b=3)`，先打印日志，再把 `*args` 与 `**kwargs` 转发给原函数，拿到返回值 `5`，打印结束日志并 `return 5`。装饰动作只在定义时执行一次，wrapper 在每次调用时执行。

    **wrapper 注意点**：① 用 `*args, **kwargs` 接收任意位置和关键字参数，不能写死参数列表；② 用 `func(*args, **kwargs)` 原样转发，不能漏掉 `*` 或 `**`；③ 必须 `return` 原函数结果，否则装饰后的函数变成返回 `None`；④ 装饰器函数末尾必须 `return wrapper`；⑤ 用 `@functools.wraps(func)` 保留原函数的 `__name__`、`__doc__` 等元信息；⑥ 若原函数会抛异常，是否捕获、记录后重新抛出要明确，通常用 `finally` 确保结束日志能打印，且不要静默吞掉异常。

**问题4**：什么是带参数的装饰器？以 `@repeat(3)` 为例说明三层结构、等价写法和应用场景；多个装饰器叠加时顺序如何？装饰器有哪些常见应用？

??? question "问题 4 参考答案"
    **带参数的装饰器**：当装饰器需要配置项（如重复次数、重试次数、日志前缀、权限角色）时，用三层函数实现：最外层是接收配置参数的**装饰器工厂**，返回中间层；中间层是真正的装饰器，接收被装饰函数并返回最内层 `wrapper`；最内层 `wrapper` 接收每次调用时的实参，在调用原函数前后加入逻辑。

    **示例 `repeat`**：

    ```python
    def repeat(n):
        def deco(func):
            def wrapper(*args, **kwargs):
                return [func(*args, **kwargs) for _ in range(n)]
            return wrapper
        return deco

    @repeat(3)
    def hi(name):
        return "你好，" + name

    print(hi("小林"))
    # ['你好，小林', '你好，小林', '你好，小林']
    ```

    **等价写法与执行过程**：`@repeat(3)` 等价于 `hi = repeat(3)(hi)`。先执行 `repeat(3)`，得到记住 `n = 3` 的装饰器 `deco`；再执行 `deco(hi)`，得到闭包同时记住 `func = 原来的 hi` 和 `n = 3` 的 `wrapper`，并重新绑定给 `hi`。每次调用 `hi("小林")` 都执行 `wrapper`，把原函数调用 3 次的结果放进列表返回。注意必须写括号：`@repeat` 会把函数本身当作 `n` 传入。

    **多个装饰器叠加**：按从上到下写时，等价于 `f = 外层(内层(f))`。离 `def` 最近的装饰器先应用，最上面的装饰器最后应用、包在最外面；调用时最外层先进入、最外层最后退出。例如 `@tag("b")` 在上面、`@tag("i")` 在下面，输出 `<b><i>hi</i></b>`。

    **常见应用**：日志记录与调用追踪、函数耗时统计、登录与权限校验、缓存结果（如 `functools.lru_cache`）、失败重试、限流、参数校验、把函数注册到路由表或事件表；类装饰器还能统一修改类的行为。带参数的版本特别适合重试次数、缓存过期时间、日志标签等需要配置的场景。

## 【代码填空】

**1.** 补全 `trace` 装饰器，使程序输出：

```text
调用 add
5
```

需要补全 **4 处 `___`**。其余代码已锁定：

<div class="py-run" data-py-run data-title="代码填空：补全通用装饰器" data-py-answer>
<script type="text/x-python">
def trace(func):
    def wrapper(___):
        print("调用", func.__name__)
        return ___(*args, **kwargs)
    return ___

@___
def add(a, b): return a + b
print(add(2, 3))
</script>
<script type="text/x-python" data-py-answer>
def trace(func):
    def wrapper(*args, **kwargs):
        print("调用", func.__name__)
        return func(*args, **kwargs)
    return wrapper

@trace
def add(a, b): return a + b
print(add(2, 3))
</script>
</div>

??? question "代码填空 1 参考答案与解析"
    **四处答案**：

    1. `def wrapper(___):` 填 **`*args, **kwargs`**：让包装函数能接收任意位置参数和关键字参数。如果写成固定的 `a, b`，虽然本题的 `add(2, 3)` 能运行，但装饰其他参数个数或关键字参数不同的函数时就会失败，失去通用性。
    2. `return ___(*args, **kwargs)` 填 **`func`**：调用闭包中保存的原函数，并把参数原样拆开传进去；`func.__name__` 在原函数上，调用原函数必须通过 `func(...)`。前面没有 `return` 的写出会丢掉结果。
    3. `return ___` 填 **`wrapper`**：装饰器必须返回包装后的函数，`@trace` 会把它重新绑定到 `add`。若漏写，`trace` 返回 `None`，调用 `add` 时报 `'NoneType' object is not callable`。
    4. `@___` 填 **`trace`**：把下面的 `add` 传给 `trace` 装饰，即 `add = trace(add)`。不要写成 `@trace()`，因为 `trace` 只接收一个函数参数，`trace()` 会先因缺少参数报 `TypeError`。

    补全后：定义 `add` 时执行 `trace(add)`，`add` 变成 `wrapper`；调用 `add(2, 3)` 时先打印 `调用 add`，再调用原函数得到 `5` 并返回，最后打印 `5`。

**2.** 补全带参数的装饰器 `repeat`，使 `hi("小林")` 输出：

```text
['你好，小林', '你好，小林', '你好，小林']
```

需要补全 **4 处 `___`**。其余代码已锁定：

<div class="py-run" data-py-run data-title="代码填空：带参数的装饰器 repeat" data-py-answer>
<script type="text/x-python">
def repeat(n):
    def deco(func):
        def wrapper(*args):
            return [func(*args) ___]
        return ___
    return ___

@repeat(___)
def hi(name): return "你好，" + name
print(hi("小林"))
</script>
<script type="text/x-python" data-py-answer>
def repeat(n):
    def deco(func):
        def wrapper(*args):
            return [func(*args) for _ in range(n)]
        return wrapper
    return deco

@repeat(3)
def hi(name): return "你好，" + name
print(hi("小林"))
</script>
</div>

??? question "代码填空 2 参考答案与解析"
    **四处答案**：

    1. `[func(*args) ___]` 填 **`for _ in range(n)`**：用列表推导式把原函数调用重复 `n` 次，每次调用结果收集进列表。循环变量用 `_` 表示“不需要用到它的值”；必须使用 `range(n)`，不能写死 `range(3)`，否则装饰器就失去参数化的意义。
    2. 内层 `return ___` 填 **`wrapper`**：`deco(func)` 是真正的装饰器，要返回包装函数 `wrapper`，这样被装饰的 `hi` 才指向 `wrapper`。
    3. 外层 `return ___` 填 **`deco`**：`repeat(n)` 是装饰器工厂，要返回中间层装饰器 `deco`。`@repeat(3)` 执行时先得到 `deco`，再用它去包装 `hi`，即 `hi = repeat(3)(hi)`。
    4. `@repeat(___)` 填 **`3`**：配置重复次数为 3，和期望输出中的三个字符串对应。

    补全后 `wrapper` 的闭包里同时记住 `func = 原来的 hi` 和 `n = 3`，每次调用 `hi("小林")` 都会执行三次原函数，返回 `['你好，小林', '你好，小林', '你好，小林']`。如果第 3 处误填 `wrapper`，`repeat(3)` 执行到 `return wrapper` 时会报 `NameError`，因为 `wrapper` 是 `deco` 内部的局部函数，在 `repeat` 的作用域里并不存在。
