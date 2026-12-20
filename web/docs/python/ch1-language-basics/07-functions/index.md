---
comment_id: python-functions
---

# 1.7　Python 函数

写程序时经常要重复同一段逻辑：计算 GC 含量、统计碱基、把序列格式化输出。把这段逻辑**起一个名字、封装成函数**，之后只要写一次定义，就能在任意位置反复调用。C++ 的函数需要写返回类型和参数类型，Python 用 `def` 定义，不用声明类型，函数本身也是一个**对象**，可以赋给变量、作为参数传递，或者在另一个函数里定义。

## 函数定义

Python 函数的定义结构是：

```python
def 函数名(参数列表):
    """文档字符串（可选）"""
    函数体
    return 返回值
```

- 以关键字 **`def`** 开头，函数名后跟圆括号和冒号，**函数体缩进**（约定 4 个空格），缩进结束函数体就结束；
- **函数名**遵循变量命名规则，习惯用小写字母和下划线（PEP 8），例如 `gc_content`、`read_fasta`；
- **参数列表**里的名字称为形参，调用时接收传入的值；没有参数时也要保留空括号 `()`；
- 第一行写字符串就是**文档字符串（docstring）**，可以通过 `help(函数名)` 或 `函数名.__doc__` 查看，不是必需的；
- `return` 把结果交回调用处并立即结束函数；没有 `return` 或只写 `return` 时，函数返回 **`None`**。

<figure class="doc-figure doc-figure--diagram">
  <img src="./function-anatomy.svg" alt="函数定义与调用示意：def gc_content(seq) 定义函数，调用 gc_content(&quot;ATGC&quot;) 时传入参数，执行函数体并得到返回值 0.5" width="720" height="300" loading="lazy">
  <figcaption>定义只是把代码封装并绑定到函数名上，函数体不会执行；调用时才会传入参数、执行函数体，并把 <code>return</code> 的结果交回调用处。</figcaption>
</figure>

下面定义 `gc_content` 计算序列中 G 和 C 所占的比例，然后调用它：

<div class="py-run" data-py-run data-title="定义并调用函数">
<script type="text/x-python">
def gc_content(seq):
    """返回序列中 G 和 C 的比例。"""
    gc = sum(ch in "GC" for ch in seq)
    return gc / len(seq)

print(gc_content("ATGC"))
print(gc_content("GGCC"))
print(gc_content.__doc__)
</script>
</div>

运行后输出 `0.5`、`1.0`，第三行打印出文档字符串。`gc_content("ATGC")` 把 `"ATGC"` 传给形参 `seq`，函数体里的 `gc` 是局部变量，`return gc / len(seq)` 计算出 `2 / 4` 并把结果返回，整个调用表达式就得到 `0.5`。

注意：**定义函数时函数体不会执行**。如果把最后的 `print(gc_content(...))` 全部删掉，程序不会输出任何内容，只有调用才会真正执行函数体。

## 调用函数

调用函数写成 **`函数名(实参列表)`**。调用发生时，Python 先把实参求值，再按顺序绑定给形参，执行函数体，遇到 `return` 时把结果带回调用处；函数内的局部变量随之销毁，**每次调用都是独立的一次执行**。

### 位置参数与关键字参数（⭐重点）

- **位置参数**：按从左到右的顺序依次对应形参，`gc_content("ATGC")` 就是位置传参；
- **关键字参数**：写成 `形参名=值`，按名字匹配，可以跳过有默认值的参数，也让调用处更易读；
- 关键字参数必须写在位置参数**后面**，同一个参数不能传两次，例如 `f(1, a=2)` 合法，`f(a=1, 2)` 会报 `SyntaxError`。

```python
def describe_gene(name, length, gc):
    return f"{name}：长度 {length} bp，GC {gc:.0%}"

print(describe_gene("geneA", 1024, 0.52))
print(describe_gene(name="geneB", gc=0.48, length=800))
```

### 返回值与多返回值

函数调用本身是一个**表达式**，返回值可以直接参与运算、赋给变量或作为另一个函数的参数。要区分 `print` 和 `return`：

| 写法 | 作用 | 调用表达式的值 |
| --- | --- | --- |
| `print(x)` | 把内容输出到屏幕 | `None` |
| `return x` | 把 `x` 交回调用方 | `x` |
| 没有 `return` | 函数执行完自动结束 | `None` |

在函数里写 `print` 只是显示，调用方拿不到结果；需要继续参与计算的数据应该用 `return` 交回去。`return` 可以一次返回多个值，写法是用逗号隔开，本质上返回的是一个**元组**，调用方可以直接解包：

<div class="py-run" data-py-run data-title="返回多个值">
<script type="text/x-python">
def min_max(nums):
    return min(nums), max(nums)

lo, hi = min_max([3, 8, 5])
print(lo, hi)
print(min_max([3, 8, 5]))
</script>
</div>

`return min(nums), max(nums)` 返回元组 `(3, 8)`；`lo, hi = ...` 把它解包给两个变量，直接打印调用结果也能看到括号。`return` 后面的语句不会再执行，所以它通常放在函数末尾或某一分支里。

### 参数传递：传的是对象引用

C++ 中有值传递和引用传递，Python 的参数传递方式可以概括为**传对象引用**：调用时把实参指向的对象交给形参，形参和实参指向同一个对象。由此产生两种不同的结果：

- 在函数里**原地修改**可变对象（`append`、`update`、给下标赋值），调用方也会看到变化；
- 在函数里对形参**重新赋值**，只是让形参指向新对象，不会改变调用方的变量。

<div class="py-run" data-py-run data-title="修改对象与重新绑定">
<script type="text/x-python">
def modify(nums, label):
    nums.append(99)      # 原地修改列表
    label = "changed"    # 重新绑定形参，不影响调用方

data = [1, 2]
name = "original"
modify(data, name)
print(data, name)
</script>
</div>

输出是 `[1, 2, 99] original`：`nums` 和 `data` 指向同一个列表，所以 `append` 对调用方可见；而 `label = "changed"` 只是把局部名字 `label` 指向了新字符串，`name` 仍指向 `"original"`。字符串、数字、元组等不可变对象无法原地修改，想让调用方得到新值，就把它 `return` 出去。

## 匿名函数 lambda（🔴必考）

有些函数非常简单，只用一次，专门为了传给 `sorted()`、`max()` 这样的函数当“排序依据”。每次都用 `def` 起一个名字显得啰嗦，这时可以用 **`lambda`** 写匿名函数：

```python
lambda 参数列表: 表达式
```

`lambda` 的冒号后面只能是**一个表达式**，表达式的值自动作为返回值，不需要写 `return`；它不支持语句块（不能写循环、赋值、多个 `return`），也不能写文档字符串。和 `def` 对比：

| 对比项 | `def` | `lambda` |
| --- | --- | --- |
| 形式 | 语句，可以多行、可以包含任意语句 | 单个表达式，通常写成一行 |
| 返回值 | 显式写 `return` | 表达式的值自动返回 |
| 名字 | 必须有名 | 可以匿名，也可以赋给变量 |
| 适用场景 | 需要复用、逻辑较复杂的函数 | 只传一次的回调，如 `key=` 参数 |

<div class="py-run" data-py-run data-title="lambda 作为排序依据">
<script type="text/x-python">
genes = [("geneA", 1024), ("geneB", 512), ("geneC", 2048)]
by_size = sorted(genes, key=lambda item: item[1])
print(by_size)
longest = max(genes, key=lambda item: item[1])
print(longest[0], longest[1])
add = lambda a, b: a + b
print(add(2, 3))
</script>
</div>

`sorted(genes, key=...)` 会把每个元组依次传给 `lambda item: item[1]`，用返回值（长度）作为排序依据；`max()` 同理得到长度最大的元组。最后一行说明 `lambda` 也可以赋给变量，但 PEP 8 不建议这样用：如果函数需要名字，就直接写 `def`，这样报错时的函数名和调用栈也更清楚。常见的内置用法还有：

- `sorted(seqs, key=len)`：直接传内置函数 `len`，比 `lambda s: len(s)` 更简洁；
- `max(rows, key=lambda r: r["score"])`、`min(...)`：按字典的某个字段取极值；
- `list(map(lambda x: x * 2, nums))` 能写，但通常用列表推导式 `[x * 2 for x in nums]` 更直观。

`lambda` 同样支持默认参数和可变长参数，例如 `lambda x, k=2: x * k`，但为了可读性，参数一多就应改回 `def`。

## 全局变量与局部变量

变量能起作用的范围叫**作用域**。在模块顶层（函数外面）定义的变量是**全局变量**，整个模块里的函数都能访问；在函数内部定义的变量是**局部变量**，只属于当前这一次函数调用，函数外面看不到。

Python 在函数里**按名字查找变量**时遵循由内到外的 **LEGB** 顺序：先找 **L**ocal（当前函数局部），再找 **E**nclosing（外层函数，嵌套时才有），再找 **G**lobal（模块全局），最后找 **B**uilt-in（内建名字，如 `len`、`print`）。

<figure class="doc-figure doc-figure--diagram">
  <img src="./scope-legb.svg" alt="作用域嵌套图：从内到外依次是 Local、Enclosing、Global、Built-in；右侧说明无声明赋值创建局部变量，global 修改全局变量，nonlocal 修改外层函数变量" width="720" height="320" loading="lazy">
  <figcaption>名字按 <code>Local → Enclosing → Global → Built-in</code> 的顺序从内向外查找；函数内赋值默认创建局部变量，要用 <code>global</code> 或 <code>nonlocal</code> 才能修改外层绑定的变量。</figcaption>
</figure>

需要特别注意的点：

- **函数内赋值就产生局部变量**：只要函数体里出现 `x = ...`，`x` 在整个函数中都被视为局部变量，哪怕函数上方还有同名的全局变量；
- 如果先用后赋值，会报 `UnboundLocalError`，而不是去读同名的全局变量：

```python
x = 10
def f():
    print(x)   # UnboundLocalError：后面有 x = 20，x 在这里被视为局部变量
    x = 20
```

- 只**读取**全局变量时可以直接读，不需要声明；要给全局变量赋值（包括 `x += 1`），必须在函数内用 **`global x`** 声明；
- 函数里确实可以重新定义一个和全局同名的局部变量（**遮蔽**），此时函数内访问的是局部变量，全局变量不变；
- Python 的作用域按**函数**划分，`if`、`for`、`while` 的代码块里赋值的变量，出了代码块仍然留在当前函数里，这和 C++ 的块级作用域不同。

<div class="py-run" data-py-run data-title="global 与局部变量">
<script type="text/x-python">
count = 0
def increase():
    global count
    count += 1
increase()
increase()
print(count)

def shadow():
    count = 100
    return count
print(shadow(), count)
</script>
</div>

`increase()` 里声明了 `global count`，两次调用都修改模块顶层的 `count`，所以第一个 `print` 输出 `2`；`shadow()` 没有声明 `global`，它的 `count = 100` 是**新的局部变量**，函数返回 `100`，外面的 `count` 仍然是 `2`。如果把 `increase()` 里的 `global count` 去掉，`count += 1` 会先读后写，直接报 `UnboundLocalError`。

需要修改全局变量时在函数开头写 `global`，例如 `global count, total`；但要清楚**全局变量会让函数依赖外部状态，难以测试和复用**。多数时候更好的做法是：把需要的值作为参数传进去，把结果 `return` 出来。`global` 只适合保存少量确需共享的模块级状态。

## 可变长参数

调用方传入的参数个数不固定时，可以用可变长参数接收。Python 提供两种写法：

| 写法 | 位置 | 接收的内容 | 在函数里的类型 |
| --- | --- | --- | --- |
| `*args` | 普通参数之后 | 多出来的**位置参数** | 元组 `tuple` |
| `**kwargs` | 参数列表最后 | 多出来的**关键字参数** | 字典 `dict` |

`args` 和 `kwargs` 只是约定俗成的名字，真正起作用的是前面的 `*` 和 `**`。没有多余参数时，`args` 是空元组 `()`，`kwargs` 是空字典 `{}`。

<figure class="doc-figure doc-figure--diagram">
  <img src="./args-kwargs.svg" alt="可变长参数示意：调用 report(&quot;期中&quot;, 80, 90, 100, student=&quot;小满&quot;, full=True) 时，title 得到 &quot;期中&quot;，*scores 得到元组 (80, 90, 100)，**info 得到字典 {&quot;student&quot;: &quot;小满&quot;, &quot;full&quot;: True}" width="720" height="300" loading="lazy">
  <figcaption>定义处的 <code>*args</code> 把多余的位置参数“打包”成元组，<code>**kwargs</code> 把多余的关键字参数“打包”成字典；调用处的 <code>*</code> 和 <code>**</code> 则反过来把序列、字典“解包”成参数。</figcaption>
</figure>

<div class="py-run" data-py-run data-title="*args 与 **kwargs 打包">
<script type="text/x-python">
def report(title, *scores, **info):
    avg = sum(scores) / len(scores) if scores else 0
    print(title, len(scores), round(avg, 1), info)

report("期中", 80, 90, 100, student="小满")
report("期末", 70, 75, student="阿禾", full=True)
</script>
</div>

第一次调用中，`title` 按位置拿到 `"期中"`，剩下三个位置参数被 `scores` 收成元组 `(80, 90, 100)`，`student="小满"` 被 `info` 收成字典 `{'student': '小满'}`；第二次调用没有传多余的位置参数之外的分数，`scores` 是 `(70, 75)`，`info` 里多了一个 `'full': True`。输出依次是：

```text
期中 3 90.0 {'student': '小满'}
期末 2 72.5 {'student': '阿禾', 'full': True}
```

反过来，**调用函数**时也可以在列表、元组或字典前面加上 `*`、`**`，把容器里的元素拆成一个个实参传进去：

<div class="py-run" data-py-run data-title="调用时解包 * 与 **">
<script type="text/x-python">
def add(a, b, c):
    return a + b + c

nums = [1, 2, 3]
options = {"a": 10, "b": 20, "c": 30}
print(add(*nums), add(**options))
</script>
</div>

`add(*nums)` 等价于 `add(1, 2, 3)`，`add(**options)` 等价于 `add(a=10, b=20, c=30)`；`**` 解包的字典键必须是字符串。两种方式可以混用，例如 `add(1, *[2, 3])`。

关于参数顺序，Python 对函数定义有这样的规定：普通位置参数 → 带默认值的参数 → `*args` → 只能按关键字传递的参数 → `**kwargs`，整体形如：

```python
def f(a, b=1, *args, sep=",", **kwargs):
    ...
```

其中 `*args` 后面的参数自动成为**仅限关键字参数**：调用时必须写 `sep=...`，不能按位置传。如果不需要收集多余的位置参数，只想把后面的参数限制为按关键字传，可以只写一个单独的 `*`：

```python
def greet(name, *, punctuation):
    return f"你好，{name}{punctuation}"

print(greet("小满", punctuation="！"))
# greet("小满", "！") 会报 TypeError：punctuation 只能按关键字传递
```

很多内置函数也用了可变长参数，例如 `print(*objects, sep=" ", end="\n")` 可以一次打印多个值，`max(3, 8, 5)` 直接接收多个位置参数，`dict(**kwargs)` 用关键字创建字典。

## 默认参数

定义函数时可以给参数指定**默认值**：`def 函数名(参数=默认值)`。调用时如果省略这个参数就使用默认值，传了就用传入的值覆盖。规则有两点：

- **没有默认值的参数必须写在有默认值的参数前面**，`def f(a=1, b):` 会报 `SyntaxError`；`*` 之后的仅限关键字参数不受这条顺序限制；
- **默认值在定义函数的那一刻求值一次**，而不是每次调用时重新计算，这一点是很多陷阱的来源。

```python
def make_tag(text, *, upper=False, sep="-"):
    body = text.upper() if upper else text
    return sep.join(["tag", body])

print(make_tag("atgc"))
print(make_tag("atgc", upper=True, sep=":"))
```

### 可变默认值的陷阱

最常见的错误是把列表、字典、集合这类**可变对象**直接写成默认值：

<div class="py-run" data-py-run data-title="可变默认参数的问题">
<script type="text/x-python">
def collect(item, bucket=[]):
    bucket.append(item)
    return bucket

print(collect("A"))
print(collect("T"))
print(collect("G", []))
</script>
</div>

输出是 `['A']`、`['A', 'T']`、`['G']`。原因正是默认值 `[]` 只在 `def` 执行时创建了**一个**列表，所有省略 `bucket` 的调用都共享它：第一次调用把 `"A"` 加进去，第二次看到的是同一个列表，于是变成 `['A', 'T']`。只有显式传入 `[]` 的那次用的是新列表。

正确写法是默认值用 `None` 作为“没传”的标记，在函数体内再创建新对象：

<div class="py-run" data-py-run data-title="用 None 作为默认值">
<script type="text/x-python">
def collect(item, bucket=None):
    if bucket is None:
        bucket = []
    bucket.append(item)
    return bucket

print(collect("A"), collect("T"))
print(collect("G", []))
</script>
</div>

每次省略 `bucket` 时都会执行 `bucket = []`，得到各自独立的列表，输出 `['A'] ['T']` 和 `['G']`。判断时用 `is None` 而不是 `if not bucket`：后者会把调用方特意传入的空列表也当成没传，从而丢掉调用方的列表引用。

同样的道理，默认值如果写成 `def log(msg, stamp=time.time())` 这样的函数调用，`time.time()` 只在定义时执行一次，之后每次调用拿到的都是同一个时间戳。需要每次自动取当前时间，应写成 `stamp=None`，在函数体内再 `stamp = time.time()`。

带默认值的参数常用关键字方式传入，含义更清楚：`collect("G", bucket=[])` 比 `collect("G", [])` 更明确。标准库里很多函数都有默认参数，比如 `sorted(iterable, key=None, reverse=False)`、`print(..., sep=" ", end="\n")`、`int(x, base=10)`，调用时只写需要改的那个参数即可。

## 函数内定义函数

Python 的 `def` 也是可执行语句，所以可以在一个函数内部再定义另一个函数。内层函数和外层函数的其他局部变量一样：**只在外层函数内部可见**，每调用一次外层函数，就会创建一个新的内层函数对象。它的常见用途有两个：把只服务于当前函数的辅助逻辑藏起来，不让它污染模块命名空间；或者把内层函数作为结果返回，形成**闭包**。

<div class="py-run" data-py-run data-title="内层函数作为辅助函数">
<script type="text/x-python">
def normalize(scores):
    def scale(x):
        return x / 100
    return [scale(x) for x in scores]

print(normalize([80, 95, 100]))
</script>
</div>

`scale` 只在 `normalize` 内部使用，外部调用 `scale(50)` 会报 `NameError`；它又能读取外层函数的局部变量。内层函数在**定义之后**才能被调用，所以通常把 `def` 写在真正使用它之前。

### 闭包：内层函数记住外层变量

如果外层函数把内层函数**返回**出去，内层函数并不会因为外层调用结束就失去对外层变量的访问——它会把这些变量保存在自己的闭包里一起带出来。这种“函数 + 它携带的外层变量”的组合就叫**闭包（closure）**。

<figure class="doc-figure doc-figure--diagram">
  <img src="./closure.svg" alt="闭包示意：make_multiplier(3) 设置 factor = 3 并返回内层函数 multiply，返回的函数带着 factor = 3；之后调用 times3(5) 计算 5 * 3 得到 15" width="720" height="280" loading="lazy">
  <figcaption>内层函数引用了外层函数的局部变量 <code>factor</code>；外层函数返回后，<code>factor</code> 仍随返回的函数对象一起保留，每次调用内层函数都能读取它。</figcaption>
</figure>

<div class="py-run" data-py-run data-title="闭包保存外层变量">
<script type="text/x-python">
def make_multiplier(factor):
    def multiply(x):
        return x * factor
    return multiply

times3 = make_multiplier(3)
times10 = make_multiplier(10)
print(times3(5), times10(5))
</script>
</div>

`make_multiplier(3)` 执行完后，它的局部变量 `factor` 并没有消失：返回的 `multiply` 函数记住了它。所以 `times3(5)` 计算 `5 * 3` 得 `15`；再次调用 `make_multiplier(10)` 会创建**另一个**内层函数，它记住的 `factor` 是 `10`，所以 `times10(5)` 得 `50`，两个函数互不影响。

### nonlocal：在闭包里修改外层变量

内层函数**读取**外层变量不需要任何声明；但如果要给外层变量**重新赋值**（包括 `count += 1` 这种先读后写），默认会被当成在 `step` 内新建局部变量，从而报 `UnboundLocalError`。这时要用 **`nonlocal`** 声明它指向外层函数的变量：

<div class="py-run" data-py-run data-title="nonlocal 计数器">
<script type="text/x-python">
def make_counter():
    count = 0
    def step():
        nonlocal count
        count += 1
        return count
    return step

counter = make_counter()
print(counter(), counter(), counter())
</script>
</div>

`nonlocal count` 告诉 Python：`step` 里的 `count` 不是新建的局部变量，而是外层 `make_counter` 里的那个 `count`。于是每次调用 `counter()` 都让外层的计数加 1，依次输出 `1 2 3`。如果再调用一次 `other = make_counter()`，会得到另一个独立计数的函数。三种声明的区别可以放在一起记：

| 写法 | 指向的变量 | 典型场景 |
| --- | --- | --- |
| 不声明直接赋值 | 当前函数的局部变量 | 默认行为 |
| `global x` | 模块全局变量 | 修改少量共享的全局状态 |
| `nonlocal x` | 最近一层外层函数的变量 | 闭包中更新外层状态 |

`nonlocal` 只能用于嵌套函数，而且外层必须已经定义了这个变量；它不能指向模块全局变量，也不能指向内建名字。

最后有一个关于闭包的常见困惑：闭包保存的是**变量本身**，而不是创建函数那一刻的值。在循环里创建多个函数时，它们会看到循环结束后变量的最终值：

<div class="py-run" data-py-run data-title="闭包捕获变量而非值">
<script type="text/x-python">
funcs = [lambda: i for i in range(3)]
print([f() for f in funcs])

safe = [lambda i=i: i for i in range(3)]
print([g() for g in safe])
</script>
</div>

第一行输出 `[2, 2, 2]`：三个 `lambda` 共用同一个循环变量 `i`，循环结束后 `i` 是 `2`，调用时都读到 `2`。第二行用默认参数 `i=i` 把每次循环的当前值保存到各自的默认值里，输出 `[0, 1, 2]`。需要固定当前值时，用默认参数或再包一层函数都可以。

## 小结

| 主题 | 关键写法 | 要点 |
| --- | --- | --- |
| 函数定义 | `def f(a, b):` + `return` | 冒号后缩进；不写 `return` 返回 `None`；`def` 是语句，函数名是对象引用 |
| 调用 | `f(1, 2)`、`f(b=2, a=1)` | 位置参数在前、关键字参数在后；返回值可直接参与运算 |
| 参数传递 | 传对象引用 | 原地修改可变对象对外可见；重新赋值形参不影响调用方 |
| 匿名函数 | `lambda 参数: 表达式` | 只能写单个表达式，自动返回；常见于 `sorted(..., key=...)` |
| 作用域 | Local → Enclosing → Global → Built-in | 函数内赋值默认是局部变量；读取全局不用声明，修改要用 `global` |
| 可变长参数 | `def f(*args, **kwargs)` | 定义时打包成元组和字典；调用时 `*`、`**` 解包 |
| 默认参数 | `def f(x, n=1)` | 默认值在定义时求值一次；非默认参数在前；可变默认值改用 `None` |
| 嵌套函数 | 函数内 `def` + `nonlocal` | 内层函数只在外层可见；闭包保存外层变量；`nonlocal` 修改外层绑定 |

函数让一段逻辑有了名字，也把“怎么做”封装成可以反复调用的接口。后面的类、装饰器和各种高阶用法，都是建立在“函数是对象、函数可以传递、函数可以嵌套”这三点之上的。

## 【名词解释】

**1.** 函数、参数、返回值

??? question "名词解释 1 参考答案"
    **函数**：用 `def` 定义、有名字的一段可复用代码，用来封装一项功能。定义函数只是创建一个函数对象并绑定到函数名上，函数体不会执行；调用时才传入实参、执行函数体并返回结果。函数本身也是对象，可以赋给变量、作为参数传递，或由另一个函数返回。

    **参数**：函数定义时括号里写出的名字叫**形式参数（形参）**，调用时传入的值叫**实际参数（实参）**。调用时按位置或关键字把实参绑定给形参，形参在函数内就是局部变量。参数可以有默认值，也可以用 `*args`、`**kwargs` 接收任意多个位置参数或关键字参数。

    **返回值**：函数通过 `return` 把结果交回调用处，执行到 `return` 时函数立即结束。没有 `return` 或只写 `return` 时返回 `None`；`return a, b` 用逗号分隔多个值，实际返回的是一个元组，调用方可以直接解包。还要区分 `print()`：它只向屏幕输出，调用表达式的值仍是 `None`，不能替代 `return`。

**2.** 全局变量与局部变量

??? question "名词解释 2 参考答案"
    **全局变量**：在模块顶层（函数和类之外）定义的变量，模块内的函数都可以读取。在函数内直接写 `x = ...` 不会修改全局变量，而是新建局部变量；确实要修改全局变量时，必须在函数内用 `global x` 声明。全局变量在模块加载时创建，模块结束时销毁。

    **局部变量**：在函数内部赋值创建的变量以及函数的形参，只属于当前这一次函数调用。每次调用函数都会新建一份局部变量，调用结束后销毁，函数外面无法访问。Python 的作用域按函数划分，`if`、`for`、`while` 代码块中赋值的变量仍属于当前函数；函数内赋值默认产生局部变量，会遮蔽同名的全局变量。

    函数内查找名字按 **LEGB** 顺序从内向外：Local（当前函数）→ Enclosing（外层函数，嵌套时）→ Global（模块全局）→ Built-in（内建名字）。嵌套函数要修改外层函数的变量时，用 `nonlocal x` 声明。

**3.** 匿名函数

??? question "名词解释 3 参考答案"
    **匿名函数**：用 `lambda 参数列表: 表达式` 定义的函数，不需要也不附带给函数命名。冒号后的**单个表达式**自动作为返回值，不用写 `return`；不能包含语句块、多个 `return` 或文档字符串，但可以有默认参数和 `*args`、`**kwargs`。匿名函数同样是函数对象，可以赋给变量、作为参数传递或作为返回值。

    典型用途是作为一次性的回调或排序依据，例如 `sorted(genes, key=lambda item: item[1])`、`max(rows, key=lambda r: r["score"])`。如果函数需要复用、逻辑较复杂或需要名字，按 PEP 8 应改用 `def` 定义。

## 【选择题】

**1.** （多选）关于 Python 函数的说法，正确的是？

- A. 函数定义后函数体不会立即执行，每次调用才会执行一次，并新建一份局部变量
- B. 函数没有写 `return` 时返回 `None`；`return a, b` 实际返回的是元组
- C. 在函数内对形参重新赋值，会同时改变调用方传入的变量
- D. 在函数内直接给全局变量赋值不需要声明，Python 会自动更新全局变量
- E. `lambda` 的函数体中可以写 `if` 语句和多个 `return`
- F. 函数也是对象，可以赋给变量、作为参数传给另一个函数，也可以作为返回值

??? question "第 1 题参考答案与解析"
    **A、B、F**。

    - **A 正确**：`def` 是定义语句，执行它只创建函数对象；函数体要等到调用时才执行，每次调用都会建立独立的局部作用域，调用结束后局部变量销毁。
    - **B 正确**：函数执行完没有遇到 `return`，或只执行了不带值的 `return`，返回值都是 `None`；`return a, b` 返回元组 `(a, b)`，可以被调用方解包。
    - **C 错误**：形参只是函数内的局部名字，`label = "changed"` 只是让形参指向新对象，不会改变调用方的变量。但如果参数是可变对象，在函数内**原地修改**它（如 `append`），调用方会看到变化。
    - **D 错误**：函数内直接赋值（包括 `x += 1`）默认创建局部变量，不会更新全局变量，还会因为先读后写而报 `UnboundLocalError`；修改全局变量必须先写 `global x`。
    - **E 错误**：`lambda` 只能写一个表达式，不能写 `if` 语句、循环或多个 `return`；条件表达式 `x if cond else y` 可以写在表达式里，但它不是 `if` 语句。
    - **F 正确**：函数是对象，可以赋值给别的名字、放进列表或字典、作为参数传给高阶函数，也可以由外层函数返回，从而形成闭包。

**2.** 下面四个函数定义中，语法正确的是？

- A. `def square(x)` 换行后缩进写 `return x * x`（`def` 这一行末尾没有冒号）
- B. `def square(x):` 换行后顶格写 `return x * x`
- C. `def square(x):` 换行后缩进 4 个空格写 `return x * x`
- D. `def 2_square(x):` 换行后缩进写 `return x * x`

??? question "第 2 题参考答案与解析"
    **C**。

    函数定义的基本结构是 `def 函数名(参数列表):` 加缩进的函数体：

    - **A 错误**：`def` 语句行末尾必须有冒号 `:`，缺少冒号会报 `SyntaxError`。
    - **B 错误**：冒号后面必须跟一个缩进的代码块，顶格写 `return` 没有形成函数体，会报 `IndentationError: expected an indented block`。
    - **C 正确**：`def square(x):` 以冒号结尾，下一行缩进 4 个空格写 `return x * x`，函数名合法，调用 `square(3)` 返回 `9`。
    - **D 错误**：函数名 `2_square` 以数字开头，不符合标识符命名规则，会报 `SyntaxError`；函数名应遵循与变量相同的规则，且不能是关键字。

    另外，函数名后括号里的参数列表不能省略，没有参数时也要写空括号 `def f():`。

**3.** 下面代码运行后，三行 `print` 的输出依次是？

```python
def add_item(item, bag=[]):
    bag.append(item)
    return bag

print(add_item("A"))
print(add_item("B"))
print(add_item("C", []))
```

- A. `['A']`、`['B']`、`['C']`
- B. `['A']`、`['A', 'B']`、`['C']`
- C. `['A', 'B']`、`['A', 'B']`、`['A', 'B', 'C']`
- D. `['A']`、`['A', 'B']`、`['C', 'A', 'B']`

??? question "第 3 题参考答案与解析"
    **B（`['A']`、`['A', 'B']`、`['C']`）**。

    默认参数 `bag=[]` 在**定义函数时求值一次**，所有省略 `bag` 的调用共享这同一个列表：

    1. 第一次调用 `add_item("A")` 省略 `bag`，向默认列表中追加 `"A"`，返回 `['A']`；
    2. 第二次调用 `add_item("B")` 仍使用同一个默认列表，此时里面已有 `"A"`，追加后变成 `['A', 'B']`；
    3. 第三次调用 `add_item("C", [])` 显式传入了一个**新的空列表**，只修改这个新列表，得到 `['C']`，与默认列表无关。

    选项 A 是改用 `bag=None` 并在函数内新建列表时的结果；选项 C 误以为第三次调用也使用默认列表；选项 D 误以为显式传入的列表仍会和默认列表共享。

    正确写法是用 `None` 作为“没有传入”的标记：

    ```python
    def add_item(item, bag=None):
        if bag is None:
            bag = []
        bag.append(item)
        return bag
    ```

    这样每次省略 `bag` 都会创建新列表，输出 `['A']`、`['B']`、`['C']`。判断时要写 `is None`，不要写 `if not bag`，否则调用方传入的空列表也会被替换掉。

## 【代码填空】

**1.** 补全一个带默认参数的函数定义和调用。代码已锁定，只需补全 **2 处 `___`**，使三次调用依次输出 `geneA: 1024 bp, GC=50%`、`geneB: 800 bp, GC=60%`、`geneC: 500 bp, GC=45%`：

<div class="py-run" data-py-run data-title="代码填空：默认参数与调用" data-py-answer>
<script type="text/x-python">
def describe_gene(name, length, gc=___):
    return f"{name}: {length} bp, GC={gc:.0%}"

print(describe_gene("geneA", 1024))
print(describe_gene("geneB", 800, ___=0.6))
print(describe_gene("geneC", 500, 0.45))
</script>
<script type="text/x-python" data-py-answer>
def describe_gene(name, length, gc=0.5):
    return f"{name}: {length} bp, GC={gc:.0%}"

print(describe_gene("geneA", 1024))
print(describe_gene("geneB", 800, gc=0.6))
print(describe_gene("geneC", 500, 0.45))
</script>
</div>

??? question "代码填空 1 参考答案与解析"
    **两处答案**：

    1. `def describe_gene(name, length, gc=___):` 填 **`0.5`**：给 `gc` 一个默认值 `0.5`，第一次调用只传 `name` 和 `length`，`gc` 取默认值，`{gc:.0%}` 把 `0.5` 格式化成 `50%`。
    2. `print(describe_gene("geneB", 800, ___=0.6))` 填 **`gc`**：这里要用关键字参数覆盖默认值，`=` 左边必须是函数定义里的形参名 `gc`，写成 `0.6=...` 或其他名字都会报错。

    完整代码：

    ```python
    def describe_gene(name, length, gc=0.5):
        return f"{name}: {length} bp, GC={gc:.0%}"

    print(describe_gene("geneA", 1024))          # gc 用默认值 0.5 → 50%
    print(describe_gene("geneB", 800, gc=0.6))   # 关键字参数覆盖为 0.6 → 60%
    print(describe_gene("geneC", 500, 0.45))     # 按位置传入 0.45 → 45%
    ```

    **要点**：

    - 带默认值的参数必须写在没有默认值的参数后面，`def describe_gene(name, gc=0.5, length)` 会报 `SyntaxError`。
    - 默认参数在定义函数时求值一次；这里默认值是数字 `0.5`（不可变对象），不会像 `bag=[]` 那样被多次调用共享修改。
    - 第三次调用说明默认参数也可以按位置覆盖；如果只用关键字传参，顺序还可以打乱，例如 `describe_gene(gc=0.45, length=500, name="geneC")` 同样合法。

**2.** 按要求补充一个匿名函数：下面的代码按基因长度从大到小排序，并输出排好序的列表和最长的基因名。请补全 `key=___`，使程序输出：

```text
[('geneC', 2048), ('geneA', 1024), ('geneB', 512)]
最长: geneC
```

只需补全 **1 处 `___`**，其余代码已锁定：

<div class="py-run" data-py-run data-title="代码填空：lambda 作为排序依据" data-py-answer>
<script type="text/x-python">
genes = [("geneA", 1024), ("geneB", 512), ("geneC", 2048)]
ordered = sorted(genes, key=___, reverse=True)
print(ordered)
print("最长:", ordered[0][0])
</script>
<script type="text/x-python" data-py-answer>
genes = [("geneA", 1024), ("geneB", 512), ("geneC", 2048)]
ordered = sorted(genes, key=lambda item: item[1], reverse=True)
print(ordered)
print("最长:", ordered[0][0])
</script>
</div>

??? question "代码填空 2 参考答案与解析"
    **答案**：`___` 处填 **`lambda item: item[1]`**，完整写法是：

    ```python
    ordered = sorted(genes, key=lambda item: item[1], reverse=True)
    ```

    **思路**：`sorted()` 的 `key` 参数需要一个函数，它会依次把列表里的每个元素传进去，用函数的返回值作为比较依据。这里的元素是 `("geneA", 1024)` 这样的元组，长度在索引 `1` 的位置，所以用匿名函数 `lambda item: item[1]` 取出第二个元素作为排序键；`reverse=True` 表示降序。排序结果依次为长度 2048、1024、512 的三条记录，第一条是 `('geneC', 2048)`，因此 `ordered[0][0]` 是 `"geneC"`。

    等价写法：

    ```python
    def second(item):
        return item[1]

    ordered = sorted(genes, key=second, reverse=True)
    ```

    也可以使用标准库的 `operator.itemgetter(1)`，它返回一个专门取第 2 个元素的函数，效果与 `lambda item: item[1]` 相同。

    **常见错误**：

    - 写成 `lambda item: item[0]`：按基因名排序，降序结果是 `geneC`、`geneB`、`geneA`，虽然第一行 `"最长"` 碰巧仍是 `geneC`，但其余顺序不对；
    - 写成 `key=item[1]`：`item` 没有定义，而且 `key` 需要的是函数，不是某个具体值；
    - 在 `lambda` 里写 `return` 或 `if` 语句：`lambda` 后面只能跟一个表达式，`return` 会报 `SyntaxError`；
    - 忘记 `reverse=True`：得到从小到大的排序，`ordered[0]` 会是最短的 `geneB`。