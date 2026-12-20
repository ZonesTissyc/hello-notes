---
comment_id: python-syntax-sugar
---

# 3.4　语法糖：三目、解包与函数式工具

上一节看到，`@trace` 写在函数上方，实际只是 `函数 = trace(函数)` 的简写。像这样**不增加语言的新能力，只让常见写法更简短、更易读**的语法，就叫**语法糖**（syntactic sugar）。名字里的“糖”是说它让代码更好“入口”，去掉糖之后，程序照样能完成同样的事：`a += 1` 等价于 `a = a + 1`，`for x in nums:` 等价于 3.1 里那套 `iter`/`next` 循环，列表推导式等价于建空列表再 `append`，`@deco` 等价于一次函数赋值。

这一节整理四组常一起出现的写法：

- **三目表达式**：`a if 条件 else b`，把简单的二选一写成表达式；
- **`*` 与 `**` 解包**：把列表、元组拆成位置参数，把字典拆成关键字参数，也能反过来打包和在字面量里合并；
- **`map`、`filter`、`reduce`**：把“逐个变换、筛选、累计”写成函数调用；
- **`functools.partial` 偏函数**：给函数预先固定一部分参数，生成一个专用版本。

严格来说，前两组属于语法层面的糖；`map`、`filter`、`reduce` 和 `partial` 是标准库函数，并不是 Python 语法。把四者放在一节，是因为它们经常配合出现：`lambda` 给 `map` 提供规则，`*args` 让包装函数能转发参数，`partial` 又能替代某些 `lambda` 来固定参数。读别人的代码、做输出预测题、选择更清楚的写法，都离不开这几样工具。

## 三目表达式（⭐重点）

**三目表达式**（conditional expression，也叫条件表达式、三元表达式）把“二选一”写成一个表达式：

```python
值1 if 条件 else 值2
```

它的执行顺序是：先计算 `条件`；条件为真时，整个表达式的值为 `值1`，不会再计算 `值2`；条件为假时，整个表达式的值为 `值2`，不会计算 `值1`。它等价于下面这段 `if...else` 语句：

```python
if 条件:
    result = 值1
else:
    result = 值2
```

区别在于：`if...else` 是**语句**，而三目表达式是**表达式**，本身会产出一个值，所以可以直接写在赋值号右边、`return` 后面、函数调用的参数里、f-string 里，或者列表推导式的最前面。

<div class="py-run" data-py-run data-title="三目表达式：按条件二选一">
<script type="text/x-python">
age = 17
ticket = 60 if age >= 18 else 30
print(ticket)
score = 82
print("及格" if score >= 60 else "不及格")
print(max(8, 5) if 8 > 5 else min(8, 5))
</script>
</div>

输出依次是 `30`、`及格`、`8`。`age >= 18` 为假，`ticket` 取 `else` 后面的 `30`；`score >= 60` 为真，直接打印 `"及格"`；第三行虽然写了两边，但只执行条件为真的 `max(8, 5)`。注意三目表达式的顺序是**“值在前、条件在中间、另一个值在后”**，不是 `条件 ? 值1 : 值2`，`?` 和 `:` 在 Python 里不用于这个目的。

### 只计算被选中的分支

三目表达式是**短路**的：条件只决定执行哪一个分支，没有被选中的分支根本不会求值。这一点和 `and`、`or` 的短路求值类似：

<div class="py-run" data-py-run data-title="三目表达式只计算被选中的分支">
<script type="text/x-python">
def note(label):
    print("计算", label)
    return label

result = note("A") if True else note("B")
print("结果", result)
</script>
</div>

输出只有 `计算 A` 和 `结果 A`，并没有打印 `计算 B`。条件为真，`note("A")` 被调用；`note("B")` 整个跳过。因此可以用三目表达式避免执行开销较大的计算，或避开某个在边界情况下会出错的表达式，例如 `x / y if y != 0 else 0` 在 `y == 0` 时不会去算除法。但如果两个分支都写得很复杂、依赖副作用，就不适合硬塞进一行。

### 嵌套与可读性

三目表达式的分支本身也可以是另一个三目表达式。例如按分数分档：

```python
score = 92
grade = "优秀" if score >= 90 else "及格" if score >= 60 else "不及格"
print(grade)          # 优秀
```

嵌套时，`else` 后面的三目表达式会作为假分支整体参与，等价于：

```python
grade = "优秀" if score >= 90 else ("及格" if score >= 60 else "不及格")
```

所以 `score = 92` 先判断 `>= 90` 为真，直接得到 `优秀`；`score = 75` 时第一层为假，进入第二层 `>= 60` 为真，得到 `及格`；`score = 40` 时一路走到最后的 `不及格`。写成两层嵌套通常还能读，再深就难以一眼看清；超过两层时，用 `if...elif...else` 或查表更清楚：

```python
if score >= 90:
    grade = "优秀"
elif score >= 60:
    grade = "及格"
else:
    grade = "不及格"
```

使用三目表达式时注意几个边界：

- **`else` 不能省略**：它不是一个可以只写一半的 `if`，写 `"成年" if age >= 18` 会报 `SyntaxError`；没有假分支时就用普通 `if` 语句。
- **两个分支都必须是表达式**：可以写函数调用、算术、`lambda`，不能写 `x = 1`、`pass`、`return` 这类语句；赋值的“值”通常并不需要，所以不要用它做副作用。
- **和 3.2 末尾的 `if` 不同**：推导式末尾的 `if` 是筛选，可能减少元素个数且不能带 `else`；写在表达式里的 `a if 条件 else b` 是二选一，每个元素都会保留。
- **优先级**：条件表达式的优先级低于算术、比较、`and`、`or`；例如 `x + 1 if x > 0 else 0` 表示 `(x + 1) if (x > 0) else 0`，确实想要 `x + (1 if ...)` 时应加括号。复杂时加括号总是更稳妥。

## `*` 与 `**` 解包（🔴必考）

`*` 和 `**` 在 Python 里是“一词多义”的符号：在算术表达式里，`*` 是乘法、`**` 是乘方；在函数定义、函数调用、容器字面量和赋值语句里，它们负责**打包**或**解包**。1.7 已经用 `*args`、`**kwargs` 介绍过函数定义处的打包和调用处的解包，下面把四种场景放在一起比较。

<figure class="doc-figure doc-figure--diagram">
  <img src="./unpacking.svg" alt="* 与 ** 的四种出场方式：调用时，order(*[&quot;拿铁&quot;, &quot;大杯&quot;]) 把列表拆成位置实参，make_user(**{&quot;name&quot;: &quot;小林&quot;}) 把字典拆成关键字实参；字面量里 [*a, *b]、(*a, *b)、{*a, *b} 分别合并成列表、元组、集合，{**d1, **d2} 合并成字典且同名键后者覆盖前者；定义时 *args 把多余位置实参打包成元组，**kwargs 把多余关键字实参打包成字典；赋值时 first, *middle, last 把中间剩余元素收集成列表，同一层目标序列中的星号目标只能有一个" width="720" height="412" loading="lazy">
  <figcaption>同一个 <code>*</code> 在不同位置方向不同：调用和字面量里是“拆开”，定义和赋值里是“收起剩余项”；<code>**</code> 专门处理键值对。</figcaption>
</figure>

| 场景 | 写法 | `*` 的作用 | `**` 的作用 |
| --- | --- | --- | --- |
| 函数调用 | `f(*args, **kwargs)` | 把可迭代对象拆成位置实参 | 把映射拆成关键字实参 |
| 容器字面量 | `[*a, *b]`、`{**d1, **d2}` | 把多个可迭代对象展开合并 | 把多个字典合并，同名键覆盖 |
| 函数定义 | `def f(*args, **kwargs)` | 把多余位置实参打包成元组 | 把多余关键字实参打包成字典 |
| 赋值 | `a, *rest = seq` | 把剩余元素收集成列表 | 不能用于赋值目标 |

### 调用时解包：把容器拆成实参

调用函数时，`*可迭代对象` 会把其中的元素依次取出来，当作**位置实参**放进参数列表；`**映射对象` 会把键值对依次取出来，键作为**关键字参数名**、值作为对应实参。两者都能和普通实参、关键字参数混用：

<div class="py-run" data-py-run data-title="调用时解包：* 与 ** 混用">
<script type="text/x-python">
def order(drink, size, sugar="半糖"):
    return f"{size} {drink}（{sugar}）"
args = ["拿铁", "大杯"]
kw = {"sugar": "无糖"}
print(order(*args))
print(order(*args, **kw))
print(order("美式", "中杯", sugar="少糖"))
</script>
</div>

输出三行：

```text
大杯 拿铁（半糖）
大杯 拿铁（无糖）
中杯 美式（少糖）
```

- `order(*args)` 等价于 `order("拿铁", "大杯")`：`args[0]` 传给 `drink`，`args[1]` 传给 `size`，`sugar` 使用默认值 `半糖`。
- `order(*args, **kw)` 等价于 `order("拿铁", "大杯", sugar="无糖")`：`**kw` 把 `{"sugar": "无糖"}` 拆成一个关键字实参 `sugar="无糖"`，覆盖默认值。
- `order("美式", "中杯", sugar="少糖")` 是普通调用，用来对照。

调用处解包有几条必须掌握的规则：

1. **`*` 接受任意可迭代对象**：列表、元组、字符串、集合、`range`、生成器都可以。`f(*"ab")` 等价于 `f("a", "b")`；如果把字典写成 `f(*d)`，拆出来的是字典的**键**（对字典迭代得到键），通常不是想要的结果。
2. **`**` 只接受映射，且键必须是字符串**：字典或自定义映射都行；键不是字符串会立即报 `TypeError: keywords must be strings`，因为它要充当关键字参数的名字。
3. **同一个调用里可以出现多个 `*` 和多个 `**`**：例如 `f(1, *a, *b, x=2, **d1, **d2)` 是允许的，`*` 按出现顺序依次展开，`**` 也按出现顺序依次展开。
4. **同一个参数不能既按位置传又按关键字传**：`def f(a, b): ...` 时，`f(1, a=2)`、`f(1, 2, **{"a": 3})`、`f(**{"a": 1}, **{"a": 2})` 都会报 `TypeError: got multiple values for argument 'a'`（或 `got multiple values for keyword argument 'a'`）。注意这和字典字面量不同：字典里的同名键是后者覆盖前者，函数调用则会因“同一形参收到两份值”而直接报错。
5. **位置参数区域与关键字参数区域要分清**：通常把位置实参（包括 `*` 解包）写在前面，关键字实参（包括 `**` 解包）写在后面；虽然语言允许一些混合写法，但把参数“位置在前、关键字在后”能避免绝大多数冲突，也最容易读。

### 字面量里解包：合并与浅拷贝

在列表、元组、集合、字典的显示写法里，也可以用 `*`、`**` 把另一个容器中的元素展开进来：

<div class="py-run" data-py-run data-title="字面量解包：合并列表、集合与字典">
<script type="text/x-python">
a = [1, 2]; b = [3, 4]
base = {"drink": "奶茶", "sugar": "半糖"}
override = {"sugar": "无糖", "ice": "少冰"}
print([*a, *b, 5])
print({**base, **override})
print(sorted({*a, *b}))
</script>
</div>

输出：

```text
[1, 2, 3, 4, 5]
{'drink': '奶茶', 'sugar': '无糖', 'ice': '少冰'}
[1, 2, 3, 4]
```

- `[*a, *b, 5]` 把 `a`、`b` 中的元素依次展开，再加上 `5`，得到新列表 `[1, 2, 3, 4, 5]`。重复元素会保留，因为列表允许重复。
- `{**base, **override}` 把两个字典合并成新字典；两个字典都有 `"sugar"`，**写在后面的 `override` 覆盖前面的 `base`**，所以 `sugar` 是 `"无糖"`，而 `drink`、`ice` 都保留。Python 3.9 起也可以写 `base | override` 得到同样效果，但 `{**base, **override}` 在更多版本中可用。
- `{*a, *b}` 是集合字面量解包，集合会自动去重，但**不保证顺序**；这里用 `sorted()` 只是为了让输出稳定为 `[1, 2, 3, 4]`。

四种字面量都支持对应写法：

| 字面量 | 写法 | 结果类型 | 说明 |
| --- | --- | --- | --- |
| 列表 | `[*a, *b]`、`[*a, 5]` | `list` | `*` 展开任意可迭代对象，保留重复与顺序 |
| 元组 | `(*a, *b)` | `tuple` | 同样需要逗号；只有一个元素并只展开一项时写 `(*a,)` |
| 集合 | `{*a, *b}` | `set` | 自动去重、无序；`{*d}` 是字典键的集合，不是字典 |
| 字典 | `{**d1, **d2, "k": 3}` | `dict` | 同名键后者覆盖；`**` 只能用于字典显示，列表里写 `[**d]` 是语法错误 |

几个容易踩的点：

- **`(*a)` 不是单元素元组**：带星号的表达式不能单独用圆括号括着就当成元组，`(*a)` 是语法错误；想得到元组要写 `(*a,)`。`(x)` 也只是普通括号，`(x,)` 才是单元素元组。
- **字面量解包做的是浅拷贝**：新列表、新字典确实创建了，但里面的可变元素（例如嵌套列表）仍是同一批对象的引用。修改新列表里嵌套的那个列表，原容器中看到的结果也会变；需要彻底独立时用 `copy.deepcopy()`（1.6 讲过）。
- **`{*d}` 与 `{**d}` 完全不同**：对字典 `d` 使用单星号，迭代得到的是键，所以 `{*d}` 是“键组成的集合”；双星号 `{**d}` 才是“字典的浅拷贝”。
- **`*` 展开的必须可迭代，`**` 展开的必须是映射**：`[*None]` 报 `TypeError: Value after * must be an iterable`；`{**None}` 报 `TypeError: 'NoneType' object is not a mapping`。

### 定义时打包与赋值时扩展解包

函数定义里的 `*args`、`**kwargs` 是打包，方向正好和调用时相反：调用时是“把容器拆成多个实参”，定义时是“把多个实参收进一个容器”。1.7 已经详细讲过，这里把方向再确认一次：

```python
def show(first, *rest, **info):
    print(first, rest, info)

show(1, 2, 3, x=4)
# 1 (2, 3) {'x': 4}
```

`first` 拿到 `1`，多出来的位置实参 `2, 3` 被打包成**元组** `rest = (2, 3)`，多出来的关键字实参 `x=4` 被打包成**字典** `info = {'x': 4}`。定义里还可以只写一个裸的 `*` 作为分隔，让后面的参数变成只能按关键字传递，例如 `def f(a, *, sep=","): ...`，这和 `*args` 不是一回事。

赋值语句里还有一种**扩展解包**（extended unpacking）：等号左边某个变量前加 `*`，它会接收“除去确定位置之外的所有剩余元素”，并且结果**总是列表**：

<div class="py-run" data-py-run data-title="赋值时的扩展解包：* 收集剩余元素">
<script type="text/x-python">
first, *middle, last = [10, 20, 30, 40]
print(first, middle, last)
*head, tail = "ABCD"
print(head, tail)
</script>
</div>

输出 `10 [20, 30] 40` 和 `['A', 'B', 'C'] D`。第一条语句把首尾分别交给 `first`、`last`，中间的 `20, 30` 收集进 `middle`，得到列表 `[20, 30]`；第二条把字符串前三个字符收集成列表 `['A', 'B', 'C']`，最后一个交给 `tail`。规则有三条：

- **同一个目标序列（同一层）里最多只能有一个带星号的目标**：`a, *b, *c = [1, 2, 3, 4]` 是 `SyntaxError: multiple starred expressions in assignment`。嵌套解包时，每个子序列各自是独立的一层，例如 `(a, *b), (c, *d) = [1, 2], [3, 4]` 是允许的，相当于两个子序列各收集各的剩余元素。
- **带星号的目标可以匹配零个或多个元素**：`a, *b = [1]` 得到 `a = 1`、`b = []`；`*a, b = [1, 2]` 得到 `a = [1]`、`b = 2`。只有一个目标时也不能直接写 `*a = [1, 2]`，要写成 `*a, = [1, 2]`，得到 `a = [1, 2]`。
- **结果总是列表，不管右边是什么可迭代对象**：右边是字符串、元组、生成器时，星号目标收集到的仍然是 `list`。

另外，日常写的 `a, b = b, a` 是“先打包成元组，再解包赋值”的结果；`for name, score in rows:`、`for k, v in d.items():` 也是每次迭代时对元素做解包，和这里的规则是同一套。

## `map`、`filter` 与 `reduce`（⭐重点）

这三者把常见的循环需求——**逐个变换**、**按条件筛选**、**两两累计**——写成函数调用。它们的区别先用一张表看清楚：

| 函数 | 所在位置 | 调用形式 | 返回结果 | 求值方式 | 典型用途 |
| --- | --- | --- | --- | --- | --- |
| `map` | 内建函数 | `map(func, iterable, ...)` | `map` 迭代器（惰性） | 取值时才计算下一个 | 把每个元素变成新值；多个序列并行处理 |
| `filter` | 内建函数 | `filter(func, iterable)` | `filter` 迭代器（惰性） | 取值时才判断下一个 | 保留使 `func(x)` 为真的元素；`func=None` 时保留真值元素 |
| `reduce` | `functools` 模块 | `reduce(func, iterable[, initial])` | 单个累计结果 | 立即消费整个可迭代对象 | 累加、连乘、求最值、合并字符串等两两累计 |

`map` 和 `filter` 返回的都是**迭代器**，不是列表。它们和 3.1、3.2 讲过的 `list_iterator`、生成器一样，只能从头到尾消费一次，支持 `next()`、`for`、`list()`、`sum()` 等，但不支持 `len()` 和下标；需要列表时要显式写 `list(map(...))`。`reduce` 在 Python 3 里不再是内建函数，必须写 `from functools import reduce` 导入。

### `map`：逐个变换

`map(func, iterable)` 对可迭代对象里的每个元素调用 `func`，把返回值作为新元素；`map` 还可以接收多个可迭代对象，这时 `func` 要接收同样多个参数，每次从每个对象各取一个元素一起传进去：

<div class="py-run" data-py-run data-title="map：惰性变换与多序列并行">
<script type="text/x-python">
nums = ["1", "2", "3"]
it = map(int, nums)
print(type(it).__name__, next(it))
print(list(it), list(it))
print(list(map(lambda a, b: a + b, [1, 2, 3], [10, 20])))
</script>
</div>

输出三行：

```text
map 1
[2, 3] []
[11, 22]
```

- `map(int, nums)` 只创建了一个 `map` 对象，没有立刻转换任何字符串；`next(it)` 才取出 `"1"` 调用 `int("1")` 得到 `1`。
- `list(it)` 继续消费剩下的 `"2"`、`"3"`，得到 `[2, 3]`；此时 `it` 已经耗尽，第二次 `list(it)` 只能得到 `[]`。这和生成器的一次性消费行为完全一致。
- 第三个 `map` 有两个可迭代对象：第一次取 `1` 和 `10` 得到 `11`，第二次取 `2` 和 `20` 得到 `22`；第三个参数 `3` 没有配对的元素，`map` 就停止了，不会报错。也就是说，**多个可迭代对象时，`map` 以最短的那个为准**。

`map` 的第一个参数可以是内建函数（`int`、`str.upper`、`len`）、自定义函数，也可以是 `lambda`。`map(str.upper, words)` 直接使用已有的 `str.upper` 方法，比写 `map(lambda w: w.upper(), words)` 更简洁；如果变换逻辑比较复杂、还要同时筛选，用列表推导式或生成器表达式往往更清楚（见后面的比较）。

### `filter`：按条件留下元素

`filter(func, iterable)` 对每个元素调用 `func(x)`，只保留返回值为真的元素，**返回的是原来的元素本身**，不是布尔值。如果第一个参数传 `None`，就不调用函数，直接按元素自身的真值判断，保留非零、非空、非 `None` 的元素：

<div class="py-run" data-py-run data-title="filter：真值筛选与条件函数">
<script type="text/x-python">
data = [0, "", None, [], "apple", "pear", 3]
print(list(filter(None, data)))
print(list(filter(lambda s: len(s) > 4, ["apple", "pear", "kiwi"])))
</script>
</div>

输出 `['apple', 'pear', 3]` 和 `['apple']`。第一行中 `0`、`""`、`None`、`[]` 都是假值，被过滤掉；非空字符串 `"apple"`、`"pear"` 和数字 `3` 为真，保留下来。注意 `filter(None, data)` 是按真值判断，不是“只删除 `None`”；像 `0`、空列表这些也会被删掉，而只含空格的字符串 `" "` 是非空字符串，会被保留。

第二行函数的返回值是 `len(s) > 4`，只有 `"apple"` 长度为 `5` 被保留；`"pear"` 和 `"kiwi"` 长度都是 `4`，不满足大于 `4`。`filter` 同样惰性、一次性，返回的迭代器不能在取完后重来。它不会把元素变成别的值；如果既想筛选又想变换，可以串联 `filter` 和 `map`，或者直接用推导式。

### `reduce`：两两累计成一个结果

`reduce(func, iterable[, initial])` 把“两两合并”反复做下去：先把前两个元素传给 `func`，得到的结果再和第三个元素一起传给 `func`，直到处理完所有元素，最后返回唯一的累计值。它由 `functools` 提供：

<div class="py-run" data-py-run data-title="reduce：累乘、带初始值的累加">
<script type="text/x-python">
from functools import reduce

nums = [1, 2, 3, 4]
print(reduce(lambda a, b: a * b, nums))
print(reduce(lambda a, b: a + b, nums, 100))
print(reduce(lambda a, b: a + b, [], 0))
</script>
</div>

输出 `24`、`110` 和 `0`：

- 第一行没有初始值：先算 `1 * 2 = 2`，再算 `2 * 3 = 6`，最后算 `6 * 4 = 24`；
- 第二行给了初始值 `100`：从 `100` 开始，依次加 `1、2、3、4`，得到 `110`；传入 `initial` 时第一次合并是 `func(initial, 第一个元素)`，然后继续向右；
- 第三行对空列表使用初始值 `0`，没有元素可合并，直接返回 `0`。如果省略初始值又对空列表调用 `reduce(lambda a, b: a + b, [])`，会报 `TypeError: reduce() of empty iterable with no initial value`；只有一个元素且没有初始值时，`reduce` 直接返回那个元素，不调用函数。

`reduce` 是**立即求值**的，它会把整个可迭代对象消费完得到一个结果。这个结果不一定非要是数字：`reduce(lambda a, b: a + b, ["a", "b", "c"])` 得到 `"abc"`，`reduce(lambda a, b: a if a > b else b, nums)` 得到最大值。只是 Python 对“求和、求积、求最值、拼接字符串”往往已经有更直接的写法：`sum(nums)`、`math.prod(nums)`、`max(nums)`、`"".join(words)`；`reduce` 更适合逻辑不能由这些内建函数直接表达的两两累计，例如自定义的合并规则、连续做复合运算。

### 流水线与推导式的取舍

`map` 和 `filter` 都是惰性迭代器，可以首尾相接，让元素像流水线一样逐个流过，全程不创建中间列表：

<div class="py-run" data-py-run data-title="map 与 filter 组成惰性流水线">
<script type="text/x-python">
names = ["Ann", "Bob", "Christopher", "Diana"]
scores = [80, 55, 92, 70]
passed = filter(lambda p: p[1] >= 60, zip(names, scores))
print(list(map(lambda p: p[0], passed)))
</script>
</div>

输出 `['Ann', 'Christopher', 'Diana']`。`zip(names, scores)` 把名字和成绩配成 `('Ann', 80)` 等元组；`filter` 保留成绩不低于 60 的 `Ann`、`Christopher`、`Diana`；`map` 再从中取出名字。每一步都是按需取值，没有生成中间的元组列表或姓名列表。当然，这个例子写成推导式 `[n for n, s in zip(names, scores) if s >= 60]` 更短也更直接——列表推导式同时具备筛选和变换，而 `map`/`filter` 需要各司其职再串联。

选择时可以记住下面的原则：

| 需求 | 更常见的写法 | 说明 |
| --- | --- | --- |
| 简单变换每个元素 | `[f(x) for x in xs]` 或 `map(f, xs)` | 已有函数（如 `int`、`str.upper`）时 `map` 简洁；带条件变换用推导式 |
| 简单筛选 | `[x for x in xs if cond(x)]` 或 `filter(cond, xs)` | `filter(None, xs)` 是“去掉所有假值”的经典习语，最简洁 |
| 既筛选又变换 | `[g(x) for x in xs if cond(x)]` | 一行完成，比 `map(g, filter(cond, xs))` 更易读 |
| 只消费一次、大数据或无限流 | `map`/`filter` 或用生成器表达式串联，再交给 `sum`、`any`、`max` | 惰性、省内存；不要忘记只能消费一次 |
| 多个可迭代对象逐个配对 | `map(func, a, b)` 或 `zip` 后循环 | `map` 可以接收多个序列，长度以最短为准 |
| 两两累计成一个值 | 求和用 `sum`，求积用 `math.prod`，其他用 `reduce` | `reduce` 要导入，空序列且无初始值会报错 |

一句话：`map`/`filter` 在“已有现成函数、要惰性流水线、接收多个序列”时很好用；推导式和生成器表达式在“筛选与变换混合、逻辑稍复杂”时通常更符合 Python 风格。不要为了用函数式工具而把简单的一行推导式拆成难读的多层 `map(lambda ...)`。

## 偏函数 `partial`（⭐重点）

`functools.partial` 用来给一个可调用对象**预先固定一部分参数**，返回一个新可调用对象；之后调用它时，只需要提供剩下的参数。这个做法叫**部分应用**（partial application），中文常译作“偏函数”。比如 `int(x, base)` 可以按指定进制把字符串转成整数，平时用得最多的是十进制；把 `base=2` 预先固定，就得到一个专门解析二进制字符串的 `int2`：

```python
from functools import partial

int2 = partial(int, base=2)
print(int2("1010"))          # 10
print(int2("1010", base=8))  # 520，调用时覆盖预设的 base
```

`partial` 返回的是 `functools.partial` 对象，不是用 `def` 定义的新函数，也不是原函数的副本。它把预先给出的位置参数和关键字参数记在自己身上，每次调用时再把新传入的参数接在后面。先看预先固定**位置参数**的情况：

<div class="py-run" data-py-run data-title="partial：预设位置参数">
<script type="text/x-python">
from functools import partial

def add3(a, b, c):
    return a + b + c

add5 = partial(add3, 5)
print(add5(1, 2), add5(1, c=10))
print(add5.func is add3, add5.args, add5.keywords)
</script>
</div>

输出 `8 16` 和 `True (5,) {}`。`add5 = partial(add3, 5)` 把 `5` 预先固定在 `add3` 的**第一个位置参数** `a` 上；之后 `add5(1, 2)` 等价于 `add3(5, 1, 2)`，得到 `8`；`add5(1, c=10)` 等价于 `add3(5, 1, c=10)`，得到 `16`。也就是说，新传入的位置参数会依次填到预设位置参数**后面**，而不是插到前面，更不是固定最后一个参数。

`partial` 对象提供了三个常用属性：

- `p.func`：被包装的原可调用对象（这里是 `add3`）；
- `p.args`：预先固定的位置参数元组（这里是 `(5,)`）；
- `p.keywords`：预先固定的关键字参数字典（这里没有，是 `{}`）。

再看预先固定**关键字参数**的情况。预设的关键字参数可以在调用时用同名关键字覆盖，但如果用位置参数去占同一个形参，就会因为“同一参数收到两份值”而报错：

<div class="py-run" data-py-run data-title="partial：预设关键字参数与调用时覆盖">
<script type="text/x-python">
from functools import partial

def discount(price, rate):
    return round(price * rate, 1)

vip = partial(discount, rate=0.8)
print(vip(100), vip(100, rate=0.5))

int2 = partial(int, base=2)
print(int2("1010"), int2("1010", base=8))
</script>
</div>

输出 `80.0 50.0` 和 `10 520`：

- `vip = partial(discount, rate=0.8)` 只预先把 `rate` 固定为 `0.8`，`price` 仍留给调用时传入。`vip(100)` 等价于 `discount(100, rate=0.8)`，得到 `80.0`；`vip(100, rate=0.5)` 用 `rate=0.5` 覆盖预设值，得到 `50.0`。如果想用位置参数覆盖，写 `vip(100, 0.5)` 会报 `TypeError: discount() got multiple values for argument 'rate'`，因为 `0.5` 按位置落到 `rate`，而 `rate` 已被预设占据；覆盖预设关键字必须用关键字形式。
- `int2 = partial(int, base=2)` 固定了 `int` 的关键字参数 `base=2`，`int2("1010")` 把 `"1010"` 当作二进制数得到 `10`；`int2("1010", base=8)` 覆盖为八进制，`"1010"` 在八进制下是 `1×8³ + 0×8² + 1×8 + 0 = 520`。这个例子也提醒我们，**预设关键字参数可以在调用时覆盖，预设位置参数则不能靠同名关键字重复传**。

`partial` 的一个典型用途是配合 `sorted`、`max` 这类接收 `key` 函数的高阶函数。`sorted` 调用 `key` 时只会传一个元素作为位置参数；若想把“按哪个字段排序”也参数化，可以先把取字段函数的 `field` 关键字固定住：

<div class="py-run" data-py-run data-title="partial 配合 sorted 的 key 函数">
<script type="text/x-python">
from functools import partial

rows = [{"name": "数学", "score": 78}, {"name": "英语", "score": 92}, {"name": "语文", "score": 85}]
def by_field(item, field):
    return item[field]
key = partial(by_field, field="score")
print([r["name"] for r in sorted(rows, key=key, reverse=True)])
</script>
</div>

输出 `['英语', '语文', '数学']`。`sorted` 对每个字典调用 `key(r)`，也就是 `by_field(r, field="score")`，返回对应分数进行比较，降序得到英语 92、语文 85、数学 78。这里用 `lambda r: r["score"]` 也完全可以；当这个取字段逻辑要在多处复用，或者字段名本身是一个配置项时，`partial(by_field, field=...)` 不需要重复写 `lambda`，而且 `.func`、`.args`、`.keywords` 还能让调用方看清预置了什么。

`partial`、`lambda`、闭包和默认参数都能“固定一部分信息”，但适用场景不同：

| 方式 | 适合的场景 | 示例 | 注意点 |
| --- | --- | --- | --- |
| `partial(f, ...)` | 不改变计算逻辑，只预先填入 `f` 的部分参数；需要复用的回调、`key` 函数 | `partial(int, base=2)` | 位置参数只能从左边开始固定；预设关键字可被调用时覆盖；返回 `partial` 对象 |
| `lambda` | 一次性、简单的参数适配，需要自己写表达式 | `lambda x: f(x, rate=0.8)` | 表达式只能有一个，复杂了可读性差；注意循环中延迟绑定 |
| 工厂闭包 | 固定的不只是参数，还要保存状态或添加前后逻辑 | `def make_vip(): return lambda price: discount(price, 0.8)` | 要先定义一个函数，适合逻辑较多或需要 `nonlocal` 状态 |
| 默认参数 | 函数本身就是自己写的，某个参数通常取固定默认值 | `def discount(price, rate=0.8): ...` | 修改了原函数的接口；有的调用方需要强制显式传参时不适合 |

使用 `partial` 还有几点要留意：

- **`partial` 不校验参数是否匹配**：`partial(int, foo=1)` 往往能成功创建，直到真正调用它时才抛出 `TypeError: int() got an unexpected keyword argument 'foo'`；错误可能被推迟到回调执行时才暴露。
- **预设位置参数是从左往右依次占位的**：`partial(power, 2)` 把 `base` 固定为 `2`，之后调用 `p(3)` 是计算 `2 ** 3`；如果想固定指数，应该把指数作为关键字预设（若函数签名允许），例如 `partial(power, exp=2)(3)` 计算 `3 ** 2`。不要以为 `partial(f, 1)` 会把 `1` 固定到最后一个参数。
- **预设参数保存的是对象引用**：`partial(f, items=[])` 和可变默认参数一样，所有调用共享同一个列表，可能互相影响；需要每次新建时用 `None` 作标记在函数内部创建，或者不要在 `partial` 里预设可变对象。
- **`partial` 不会替你调用函数**：它只是“记住部分参数的可调用对象”，每次调用它才真正执行原函数；它也不会把你传入的函数包装成带 `.func` 以外的新函数体，需要修改逻辑时还是用闭包或装饰器。

## 常见误解

- **“三目表达式是 `条件 ? a : b`，和 C 语言一样”**：Python 的写法是 `a if 条件 else b`，值在前、条件居中，且 `else` 必须写。它的优先级低于 `or`、`and`、比较和算术运算，复杂时用括号。
- **“三目表达式和 `if...else` 语句完全等价，只是短一点”**：求值逻辑相似，但三目表达式是**表达式**，会返回值，能放进赋值、`return`、函数参数、推导式；`if...else` 是语句，不能直接出现在表达式位置。三目表达式只计算被选中的分支，且不能写语句。
- **“三目表达式和推导式末尾的 `if` 是一回事”**：末尾的 `if` 是筛选，可以去掉元素、不能写 `else`；三目表达式是二选一，两个分支都必须写、元素个数不变。例如 `[x for x in nums if x > 0]` 只保留正数，而 `[x if x > 0 else 0 for x in nums]` 会把每个非正数变成 `0` 保留下来。
- **“语法糖只是写法不同，所以随便用哪种都一样”**：语义相同不代表可读性相同。语法糖的价值在于让常见意图更清楚，但把复杂逻辑硬塞进嵌套三目表达式、多层推导式或一层 `lambda`，反而比普通循环更难懂。先保证清楚，再追求短。
- **“`*` 在函数定义和函数调用里作用一样”**：方向相反。调用时 `f(*args)` 把序列拆成多个实参；定义时 `def f(*args)` 把多个位置实参收成元组。`**` 同理：调用时拆字典成关键字实参，定义时把多余关键字实参收成字典。
- **“`**` 可以拆任意容器，`*` 也可以拆字典当关键字”**：`**` 只能拆映射，而且键必须是字符串；`*` 拆的是可迭代对象，对字典只会得到键，不会得到键值对。字面量里 `{**d}` 是字典浅拷贝，`{*d}` 却是键的集合。
- **“字典合并和函数调用里出现重复键都会后者覆盖前者”**：要区分场景。`{**d1, **d2}` 生成新字典时，同名键安静地由后者覆盖；但函数调用 `f(**d1, **d2)` 或 `f(1, a=2)` 中同一形参收到两份值会直接报 `TypeError`，不会悄悄选一个。
- **“带星号的赋值目标得到元组或原类型，而且可以随便写多个”**：`first, *middle, last = ...` 中 `middle` 总是 `list`，不管右边是字符串、元组还是生成器；同一层目标序列里最多一个带星号的目标（`a, *b, *c = ...` 报错），嵌套的各个子序列可以各自有一个。只想要单元素元组时 `(*a,)` 的逗号不能省，`(*a)` 是语法错误。
- **“`map`、`filter` 返回列表，可以反复用 `len()` 和下标”**：它们返回的是惰性迭代器，只能消费一次，取完后再次遍历为空；需要列表、长度或索引时显式转成 `list(...)`，或者一开始就写列表推导式。
- **“`filter(func, xs)` 返回的是 True/False”**：它保留的是让 `func(x)` 为真的**原元素**，不是把元素替换成布尔值；`filter(None, xs)` 按元素自身的真值筛选，`0`、`""`、`[]`、`None` 都会被去掉，而不只是去掉 `None`。
- **“`reduce` 是内建函数，空列表也能直接求和”**：Python 3 中 `reduce` 在 `functools` 里，必须导入；空序列且没有初始值会报 `TypeError`，应传入 `initial`（如 `0`），或者直接用 `sum`。另外 `reduce` 是立即求值，会把整个序列消费完，不像 `map`、`filter` 那样惰性。
- **“`partial` 固定的是后面的参数 / 调用 `partial` 会执行原函数”**：位置参数是从左往右开始固定的，`partial(f, 1)` 固定的是最左边的参数；`partial` 只是生成可调用对象，不会执行 `f`。预设关键字可以在调用时覆盖，预设位置参数不能重复传；参数不匹配的错误可能要等到调用时才出现。

## 小结

| 主题 | 关键写法 | 要点 |
| --- | --- | --- |
| 语法糖 | `+=`、`for`、`@deco`、推导式等 | 不增加新能力，只是把常用写法变短变清楚；理解等价展开才能预测行为 |
| 三目表达式 | `值1 if 条件 else 值2` | 是表达式，可用在赋值、`return`、参数、推导式中；只计算被选中的分支；`else` 必须写 |
| 三目嵌套 | `a if c1 else b if c2 else d` | 条件从前往后判；超过两层改用 `if...elif...else` 或查表 |
| 调用解包 | `f(*args, **kwargs)` | `*` 拆可迭代对象为位置实参；`**` 拆映射为关键字实参，键须为字符串；重复传同一形参报 `TypeError` |
| 字面量解包 | `[*a, *b]`、`(*a, *b)`、`{*a, *b}`、`{**d1, **d2}` | 合并成新容器，浅拷贝；字典同名键后者覆盖；单元素元组需要逗号 |
| 定义时打包 | `def f(*args, **kwargs)` | `args` 收多余位置实参为元组，`kwargs` 收多余关键字实参为字典；和调用时方向相反 |
| 扩展解包赋值 | `first, *middle, last = seq` | 带星号目标收集剩余元素为列表；同一层目标序列最多一个星号目标 |
| `map` | `map(func, iterable, ...)` | 内建、惰性迭代器、一次性；多序列时以最短为准；需要列表用 `list(...)` |
| `filter` | `filter(func, iterable)` | 内建、惰性迭代器；保留使 `func` 为真的原元素；`func=None` 按真值筛选 |
| `reduce` | `reduce(func, iterable[, initial])` | 来自 `functools`；两两累计成一个值；立即求值；空序列无初始值报 `TypeError` |
| 函数式取舍 | 变换筛选混合用推导式/生成器表达式，累计用 `sum`/`max`/`reduce`，多序列用 `map`/`zip` | 清楚优先，别为了“函数式”堆叠 `map` 和 `lambda` |
| 偏函数 `partial` | `partial(func, *args, **kwargs)` | 预先固定左侧位置参数和关键字参数；调用时追加新位置参数，关键字可覆盖预设值；`.func`、`.args`、`.keywords` |
| `partial` 注意点 | 位置参数从左固定；预设关键字不能用位置参数重复传；错误可能在调用时才报 | 返回 `partial` 对象，不执行原函数；可变预设对象会被共享 |

到这里，函数相关的常用武器已经比较完整：函数作为对象、闭包、装饰器、推导式、`lambda`、解包和 `partial`。下一节 3.5 从“函数”转向“数据进出程序”：用 `open` 与 `with` 读写文件，用 `os`、`sys` 与操作系统和解释器打交道。

## 【名词解释】

**1.** 语法糖、三目表达式

??? question "名词解释 1 参考答案"
    **语法糖（syntactic sugar）**：不增加语言的新语义或新能力，只是让代码更简短、更易读的语法形式。编译器或解释器会把语法糖转换成基本的等价写法：`a += 1` 等价于 `a = a + 1`；`for x in seq:` 等价于 `for` 循环内部调用 `iter()`、`next()` 并处理 `StopIteration`；`@deco` 等价于 `f = deco(f)`；列表推导式等价于建空列表、循环、判断后 `append`。语法糖能提高可读性和表达力，但不会改变算法复杂度；使用过度（如复杂嵌套）也会损害可读性。

    **三目表达式（条件表达式）**：形如 `值1 if 条件 else 值2` 的表达式。先计算 `条件`，为真时整个表达式的值为 `值1`，为假时值为 `值2`，并且只计算被选中的那个分支（短路）。它等价于用 `if...else` 给变量赋不同值，但它是表达式而不是语句，可以直接放在赋值号右侧、`return` 后、函数参数中、f-string 或推导式内。必须写 `else`；嵌套时右结合，超过两层通常改用 `if...elif...else`。例如 `"及格" if score >= 60 else "不及格"`。

**2.** 解包、打包、扩展解包

??? question "名词解释 2 参考答案"
    **解包（unpacking）**：把容器里的元素拆出来分别使用。常见有两类：① 在函数调用中，`*iterable` 把可迭代对象拆成多个位置实参，`**mapping` 把映射拆成多个关键字实参（键必须是字符串），例如 `order(*["拿铁", "大杯"], **{"sugar": "无糖"})`；调用里可同时出现多个 `*` 和多个 `**`，但同一形参重复收到值会报 `TypeError`。② 在赋值中，`a, b = seq` 把序列元素依次解包给变量，`a, *rest = seq` 是带星号的扩展解包，`rest` 收集剩余元素，结果总是列表，同一层目标序列最多一个星号目标（嵌套子序列可各有一个）。

    **打包（packing）**：函数定义中的 `*args` 把多余的位置实参收集成元组，`**kwargs` 把多余的关键字实参收集成字典，例如 `def show(first, *rest, **info): ...`。调用时的 `*`、`**` 是拆开，定义时的 `*args`、`**kwargs` 是收起，方向相反。

    **字面量中解包**：`[*a, *b]` 合并成列表，`(*a, *b)` 是元组（单元素展开写 `(*a,)`），`{*a, *b}` 是集合，`{**d1, **d2}` 合并成字典且同名键后者覆盖前者。它们都创建新容器，但只做浅拷贝；`{*d}` 是字典键的集合而不是字典复制，`[**d]` 是语法错误。

**3.** `map`、`filter`、`reduce`

??? question "名词解释 3 参考答案"
    **`map(func, iterable, ...)`**：Python 内建函数，把 `func` 依次作用在每个元素上，返回一个**惰性的 `map` 迭代器**，不是列表。`next(map_obj)` 才计算下一个结果；迭代器只能消费一次，取完后再次遍历为空。可以传入多个可迭代对象，此时 `func` 并行接收每个对象的一个元素，遇到最短的对象耗尽时停止。例如 `list(map(int, ["1", "2"]))` 得到 `[1, 2]`；`map(str.upper, words)` 可直接使用已有函数。

    **`filter(func, iterable)`**：Python 内建函数，对每个元素调用 `func(x)`，保留返回值为真的**原元素**，返回惰性的 `filter` 迭代器，只能消费一次。`func` 为 `None` 时按元素自身的真值筛选，保留非零、非空、非 `None` 的元素，例如 `list(filter(None, [0, 1, "", "a", None]))` 得到 `[1, 'a']`。它不是把元素变成布尔值，也不能直接索引或取长度，需要时用 `list(...)` 转换。

    **`reduce(func, iterable[, initial])`**：位于 `functools` 模块，Python 3 中必须 `from functools import reduce` 导入。它把 `func` 当作二元函数反复合并：没有 `initial` 时先取前两个元素计算，再把结果与下一个元素计算，直到只剩下一个累计值；传入 `initial` 时从 `initial` 与第一个元素开始。返回单个结果，属于立即求值，会消费整个可迭代对象。空序列且没有 `initial` 会报 `TypeError`；例如 `reduce(lambda a, b: a * b, [1, 2, 3, 4])` 得到 `24`。求和、求积、求最值通常优先用 `sum`、`math.prod`、`max`，复杂两两累计再用 `reduce`。

**4.** `functools.partial`（偏函数）

??? question "名词解释 4 参考答案"
    **`functools.partial`（偏函数 / 部分应用）**：接收一个可调用对象以及若干位置参数和关键字参数，返回一个新的 `partial` 可调用对象，把预先给出的参数固定住；之后调用时只需提供剩下的参数。例如 `int2 = partial(int, base=2)` 固定了 `base=2`，`int2("1010")` 得到 `10`；`add5 = partial(add3, 5)` 把 `5` 固定到第一个位置参数 `a`，`add5(1, 2)` 等价于 `add3(5, 1, 2)`。

    **参数规则**：预先传入的位置参数占据最左边的形参，之后调用时传入的位置参数依次接在后面；预先传入的关键字参数在调用时可以被同名关键字覆盖，例如 `vip = partial(discount, rate=0.8)` 后 `vip(100, rate=0.5)` 使用 `0.5`；但不能用位置参数去占已经被预设关键字固定的形参，否则报 `TypeError: got multiple values for argument`。`partial` 不校验关键字是否必要，错误往往到调用时才抛出。

    **属性与区别**：`p.func` 是原可调用对象，`p.args` 是预设位置参数元组，`p.keywords` 是预设关键字参数字典。`partial` 只固定参数，不添加新逻辑，也不执行原函数，返回的是 `partial` 对象而不是用 `def` 定义的新函数。它适合复用回调、给 `sorted` 等准备参数已知的 `key` 函数；需要一次性简单适配可用 `lambda`，需要状态或额外逻辑用闭包，若函数接口允许也可以直接使用默认参数。

## 【选择题】

**1.** 下面代码的输出是？

```python
score = 75
result = "A" if score >= 90 else "B" if score >= 60 else "C"
print(result)
```

- A. `A`
- B. `B`
- C. `C`
- D. `"B" if score >= 60 else "C"`

??? question "第 1 题参考答案与解析"
    **B（`B`）**。

    嵌套三目表达式从前往后判断条件，等价于 `"A" if score >= 90 else ("B" if score >= 60 else "C")`。`score = 75` 不满足 `>= 90`，进入 `else` 分支；接着判断 `75 >= 60` 为真，整个表达式的值为 `"B"`，后面的 `"C"` 不会再被选中。要得到 `A` 需要分数至少 90，得到 `C` 需要低于 60。

**2.** 下面代码的输出是？

```python
def note(label):
    print("计算", label)
    return label

print(note(1) if 0 else note(2))
```

- A. 三行：`计算 1`、`计算 2`、`2`
- B. 两行：`计算 2`、`2`
- C. 两行：`计算 1`、`1`
- D. 一行：`2`

??? question "第 2 题参考答案与解析"
    **B（`计算 2`、`2`）**。

    条件表达式先计算条件 `0`，`0` 为假，所以只计算 `else` 后面的 `note(2)`，条件为真的分支 `note(1)` 根本不会执行，因此不会出现 `计算 1`。`note(2)` 先打印 `计算 2` 并返回 `2`，整个条件表达式的值为 `2`，最外层 `print` 再把它打印出来。三目表达式只计算被选中的分支，不会把两边都算一遍再挑。

**3.** 下面代码的输出是？

```python
def total(a, b, c=0, d=0):
    return a + b + c + d

print(total(*[1, 2], c=3, **{"d": 4}))
```

- A. `10`
- B. `7`
- C. `6`
- D. 报 `TypeError`，因为 `*` 和 `**` 不能同时使用

??? question "第 3 题参考答案与解析"
    **A（`10`）**。

    `*[1, 2]` 把列表拆成两个位置实参，`a = 1`、`b = 2`；`c=3` 显式传入关键字实参 `c = 3`；`**{"d": 4}` 把字典拆成关键字实参 `d = 4`。四项分别是 `1、2、3、4`，相加得 `10`。位置解包、普通关键字参数和字典解包可以在同一个调用中混用，只要同一个形参没有收到两份值即可；如果写成 `total(*[1, 2], 3, d=4)` 才会出问题，因为位置参数不能写在关键字参数 `c=3` 后面。

**4.** 下面代码的输出是？

```python
a = [1, 2]
b = [2, 3]
d1 = {"x": 1, "y": 2}
d2 = {"y": 20, "z": 3}
print([*a, *b], {**d1, **d2})
```

- A. `[1, 2, 2, 3] {'x': 1, 'y': 20, 'z': 3}`
- B. `[1, 2, 3] {'x': 1, 'y': 20, 'z': 3}`
- C. `[1, 2, 2, 3] {'x': 1, 'y': 2, 'z': 3}`
- D. `[[1, 2], [2, 3]] {'x': 1, 'y': 2, 'z': 3}`

??? question "第 4 题参考答案与解析"
    **A（`[1, 2, 2, 3] {'x': 1, 'y': 20, 'z': 3}`）**。

    `[*a, *b]` 把两个列表的元素依次展开到新列表中，列表允许重复，顺序按展开顺序保留，得到 `[1, 2, 2, 3]`，不会自动去重（自动去重的是集合 `{*a, *b}`），也不是嵌套列表。`{**d1, **d2}` 合并字典，`"y"` 同时在两个字典里，写在后面的 `d2` 覆盖前面的 `d1`，所以 `"y"` 的值是 `20`，其余键都保留；字典保持插入顺序，`"y"` 仍位于 `"x"` 与 `"z"` 之间。注意这里是字典字面量合并，同名键覆盖不报错；函数调用 `f(**d1, **d2)` 遇到重复参数名则会报错。

**5.** 下面代码的输出是？

```python
first, *middle, last = "ABCDE"
print(first, middle, last, len(middle))
```

- A. `A ['B', 'C', 'D'] E 3`
- B. `A ('B', 'C', 'D') E 3`
- C. `A 'BCD' E 3`
- D. `A ['B', 'C', 'D', 'E'] 4`

??? question "第 5 题参考答案与解析"
    **A（`A ['B', 'C', 'D'] E 3`）**。

    赋值左边有三个目标，其中 `*middle` 带星号，它收集除首尾确定元素之外的所有剩余字符。右边 `"ABCDE"` 的首字符 `'A'` 给 `first`，最后一个字符 `'E'` 给 `last`，中间的 `'B'`、`'C'`、`'D'` 收集到 `middle`。无论右边是字符串、元组还是其他可迭代对象，**带星号的目标收集结果总是列表**，所以 `middle` 是 `['B', 'C', 'D']`，长度为 `3`，不是字符串 `'BCD'`，也不是元组。如果把星号目标写在末尾，例如 `first, *rest = "ABCDE"`，则 `rest` 得到 `['B', 'C', 'D', 'E']`。

**6.** 下面代码的输出是？

```python
nums = [1, 2, 3]
it = map(lambda x: x * 10, nums)
print(next(it), list(it), list(it))
```

- A. `10 [20, 30] []`
- B. `10 [10, 20, 30] []`
- C. `10 [20, 30] [20, 30]`
- D. `[10, 20, 30] [10, 20, 30] []`

??? question "第 6 题参考答案与解析"
    **A（`10 [20, 30] []`）**。

    `map` 返回的是一个惰性迭代器，创建时没有计算任何元素。第一次 `next(it)` 从 `nums` 取第一个元素 `1`，应用函数得到 `10` 并返回；`list(it)` 继续消费剩下的 `2`、`3`，得到 `[20, 30]`，同时迭代器耗尽；第二个 `list(it)` 面对的是已经耗尽的迭代器，只能得到 `[]`。`map` 对象不能重置、不能重复遍历；若要多次使用结果，应先用 `list(map(...))` 保存成列表。

**7.** 下面代码的输出是？

```python
from functools import reduce

data = [0, 1, "", 2, None, 3]
kept = list(filter(None, data))
print(kept, reduce(lambda a, b: a + b, kept, 10))
```

- A. `[1, 2, 3] 16`
- B. `[0, 1, 2, 3] 16`
- C. `[1, 2, 3] 6`
- D. `[1, 2, 3] 13`

??? question "第 7 题参考答案与解析"
    **A（`[1, 2, 3] 16`）**。

    `filter(None, data)` 的第一个参数为 `None`，表示按元素自身的真值筛选：`0`、`""`、`None` 为假被去掉，`1`、`2`、`3` 为真被保留，结果是 `[1, 2, 3]`。`reduce(lambda a, b: a + b, kept, 10)` 的初始值是 `10`，计算过程为 `((10 + 1) + 2) + 3 = 16`；没有初始值时才会得到 `6`。`filter` 返回迭代器，用 `list(...)` 转成列表后才能直接打印并得到列表形式。

**8.** 下面代码的输出是？

```python
from functools import partial

def power(base, exp):
    return base ** exp

square = partial(power, exp=2)
print(square(5), square(2, exp=3))
```

- A. `25 8`
- B. `25 9`
- C. `32 8`
- D. 第二行报 `TypeError: got multiple values for argument 'exp'`

??? question "第 8 题参考答案与解析"
    **A（`25 8`）**。

    `square = partial(power, exp=2)` 把关键字参数 `exp` 预设为 `2`，调用 `square(5)` 等价于 `power(5, exp=2)`，计算 `5 ** 2 = 25`。第二次 `square(2, exp=3)` 传入的关键字 `exp=3` 会**覆盖**预设值，等价于 `power(2, exp=3)`，计算 `2 ** 3 = 8`。预设关键字参数允许在调用时用同名关键字覆盖，不会报重复值；而如果预设的是位置参数，再用位置或同名关键字占同一个形参，就会报 `multiple values`。变量名 `square` 只是人为命名，覆盖 `exp` 后它完全可以计算立方。

## 【简答题】

**问题1**：什么是语法糖？三目表达式的语法、求值顺序是什么？它和 `if...else` 语句、推导式末尾的 `if` 有什么区别？使用时要注意什么？

??? question "问题 1 参考答案"
    **语法糖**：不增加语言新能力、只让常见写法更简洁易读的语法。例如 `a += 1` 是 `a = a + 1` 的糖，`for` 循环是迭代协议的糖，`@deco` 是 `f = deco(f)` 的糖，列表推导式是循环加 `append` 的糖。语法糖不改变算法复杂度，但会影响可读性；去掉糖后语义不变。

    **三目表达式的语法与求值**：`值1 if 条件 else 值2`。先计算条件；条件为真时计算并返回 `值1`，条件为假时计算并返回 `值2`，只会计算被选中的分支（短路）。例如：

    ```python
    score = 82
    label = "及格" if score >= 60 else "不及格"   # "及格"
    ```

    它等价于 `if score >= 60: label = "及格" else: label = "不及格"`，但三目表达式是表达式，有返回值，能写在赋值号右边、`return` 后、函数调用参数、f-string 和推导式里；`if...else` 是语句，不能直接放在表达式位置。

    **与推导式末尾 `if` 的区别**：`[x for x in nums if x > 0]` 末尾的 `if` 是筛选条件，只保留满足条件的元素，元素个数可能减少，且不能带 `else`；`[x if x > 0 else 0 for x in nums]` 最前面的 `x if x > 0 else 0` 是三目表达式，每个元素都有结果，只是非正数被变换成 `0`，元素个数不变。两者位置和用途都不同。

    **注意事项**：`else` 必须写；值在前、条件在中、另一个值在后，不是 `条件 ? a : b`；嵌套时右结合，超过两层用 `if...elif...else` 更清楚；条件表达式优先级低于算术、比较和布尔运算，必要时加括号；只计算一个分支，因此不要在分支里依赖另一边也执行副作用，也不要用它写复杂的赋值或语句。

**问题2**：说明 `*` 与 `**` 在函数调用、字面量、函数定义和赋值四种场景中的作用，各举一例。调用时解包有哪些常见错误？

??? question "问题 2 参考答案"
    **四种场景**：

    1. **函数调用（解包）**：`*可迭代对象` 把元素拆成位置实参，`**映射` 把键值对拆成关键字实参。例：

       ```python
       def order(drink, size, sugar="半糖"):
           return f"{size} {drink}（{sugar}）"

       args = ["拿铁", "大杯"]
       kw = {"sugar": "无糖"}
       order(*args, **kw)   # 等价于 order("拿铁", "大杯", sugar="无糖")
       ```

    2. **容器字面量（合并）**：`[*a, *b]` 合并列表，`(*a, *b)` 合并元组（单元素展开写 `(*a,)`），`{*a, *b}` 合并成集合（去重、无序），`{**d1, **d2}` 合并成字典（同名键后者覆盖前者）。例：`{**{"drink": "奶茶", "sugar": "半糖"}, **{"sugar": "无糖"}}` 得到 `{'drink': '奶茶', 'sugar': '无糖'}`。它们都创建新容器，但只做浅拷贝。

    3. **函数定义（打包）**：`def f(*args, **kwargs)` 中，`args` 把多余的位置实参收集成元组，`kwargs` 把多余的关键字实参收集成字典。例：调用 `f(1, 2, 3, x=4)` 后 `args = (2, 3)`（若第一个参数名为 `first` 则 `first = 1`）、`kwargs = {'x': 4}`。方向与调用解包相反。

    4. **赋值（扩展解包）**：`first, *middle, last = [10, 20, 30, 40]` 中 `first = 10`、`middle = [20, 30]`、`last = 40`；带星号的目标收集剩余元素为**列表**，同一层目标序列里最多只能有一个星号目标（`a, *b, *c = ...` 报错），可以匹配零个元素；嵌套解包的每个子序列可各自带一个。`a, b = b, a` 的交换也利用了元组打包与解包。

    **调用时常见错误**：

    - `**` 只能用于映射且键必须为字符串，`f(**["a", "b"])` 或键为数字会报 `TypeError`；`*` 可拆任意可迭代对象，但 `f(*d)` 对字典拆出的是键而不是键值对。
    - 同一形参不能既按位置传又按关键字传，例如 `def f(a, b): ...` 时 `f(1, a=2)`、`f(1, 2, **{"a": 3})`、`f(**{"a": 1}, **{"a": 2})` 都会报 `TypeError`；字典字面量 `{**d1, **d2}` 的同名键覆盖与函数调用的重复参数不同。
    - 参数个数不匹配仍会报 `TypeError`，解包不会自动截断或补默认值（多序列 `map` 以最短为准是 `map` 的行为，不是函数调用解包的规则）。
    - 位置实参和关键字实参通常按“位置在前、关键字在后”排列；`*` 展开的若不是可迭代对象会报 `TypeError: Value after * must be an iterable`，`**` 展开的若不是映射会报 `not a mapping`。

**问题3**：比较 `map`、`filter`、`reduce` 的功能、返回值、求值方式和导入方式，并写一段代码把 `["80", "55", "92", "70", "45"]` 转成整数，筛选出不低于 60 的分数并求和。说明何时更适合用推导式或生成器表达式。

??? question "问题 3 参考答案"
    **对比**：

    | 函数 | 功能 | 返回 | 求值方式 | 导入 |
    | --- | --- | --- | --- | --- |
    | `map(func, iterable, ...)` | 对每个元素应用 `func` 得到新值；多序列时按位置并行传参，最短序列结束即停 | `map` 迭代器 | 惰性，取值时才计算 | 内建，无需导入 |
    | `filter(func, iterable)` | 保留使 `func(x)` 为真的原元素；`func=None` 按元素真值筛选 | `filter` 迭代器 | 惰性，取值时才判断 | 内建，无需导入 |
    | `reduce(func, iterable[, initial])` | 用二元函数把元素从左到右两两累计成一个值；有 `initial` 时从它开始 | 单个累计结果 | 立即消费整个可迭代对象 | `from functools import reduce` |

    `map`、`filter` 返回的迭代器只能消费一次，不支持 `len()` 和下标；`reduce` 在空序列且没有 `initial` 时抛 `TypeError`。

    **示例代码**：

    ```python
    from functools import reduce

    raw = ["80", "55", "92", "70", "45"]
    scores = map(int, raw)
    passed = filter(lambda x: x >= 60, scores)
    chosen = list(passed)                       # [80, 92, 70]
    total = reduce(lambda a, b: a + b, chosen, 0)
    print(chosen, total)                        # [80, 92, 70] 242
    ```

    也可以把 `scores`、`passed` 保持为迭代器直接交给 `reduce`，例如 `total = reduce(lambda a, b: a + b, filter(lambda x: x >= 60, map(int, raw)), 0)`；这里求和用 `sum` 会比 `reduce` 更直接：`sum(x for x in map(int, raw) if x >= 60)` 同样得到 `242`。

    **推导式 / 生成器表达式的取舍**：既筛选又变换、或需要条件表达式变换时，用列表推导式 `[x for x in ... if ...]` 或生成器表达式 `(x for x in ... if ...)` 更直观；结果需要多次访问、排序、索引或 `len` 时用列表推导式；数据量大、只需消费一次或要传给 `sum`/`any`/`max` 时用生成器表达式；已有现成函数、需要惰性流水线或要并行处理多个序列时，`map`/`filter` 更简洁。复杂逻辑不要硬塞进 `map(lambda ...)`，普通循环或推导式更好读；简单求和、求积、求最值优先用 `sum`、`math.prod`、`max`，而不是 `reduce`。

**问题4**：什么是 `functools.partial`？预设位置参数和关键字参数的规则是什么？举一个配合 `sorted` 使用的例子，并比较它与 `lambda`、闭包和默认参数的适用场景。

??? question "问题 4 参考答案"
    **定义**：`functools.partial(func, *args, **kwargs)` 接收一个可调用对象以及若干预置参数，返回一个可调用的 `partial` 对象；调用它时只需传入剩余参数。例如 `int2 = partial(int, base=2)`，`int2("1010")` 得到 `10`，`add5 = partial(add3, 5)`，`add5(1, 2)` 等价于 `add3(5, 1, 2)`。

    **参数规则**：① 预设的位置参数按从左到右的顺序占据最左边的形参，之后调用时传入的位置参数接在它们后面，不能固定末尾参数而留下前面的；② 预设的关键字参数按名字绑定，调用时可以用同名关键字覆盖，例如 `vip = partial(discount, rate=0.8)` 后 `vip(100, rate=0.5)` 使用 `0.5`；③ 不能用位置参数再传给已经被预设关键字占用的形参，否则报 `TypeError: got multiple values for argument`；④ 预设参数保存的是对象引用；⑤ `partial` 不会在创建时校验所有关键字是否匹配，错误常到调用时以 `TypeError` 暴露。属性 `p.func`、`p.args`、`p.keywords` 分别给出原函数、预设位置参数元组和预设关键字字典。

    **配合 `sorted` 的例子**：

    ```python
    from functools import partial

    rows = [{"name": "数学", "score": 78}, {"name": "英语", "score": 92}]

    def by_field(item, field):
        return item[field]

    key = partial(by_field, field="score")
    result = sorted(rows, key=key, reverse=True)   # 英语在前
    ```

    `sorted` 对每个元素调用 `key(item)`，即 `by_field(item, field="score")`，因此按 `score` 排序。若只需要一次，可写 `sorted(rows, key=lambda r: r["score"], reverse=True)`。

    **与 `lambda`、闭包、默认参数的比较**：`partial` 不写新逻辑，只固定已有函数的参数，适合复用已有函数、给回调或 `key` 函数配置参数，且 `.func/.args/.keywords` 可自省；`lambda` 适合一次性的简单参数适配或表达式，逻辑复杂可读性差且要注意循环延迟绑定；工厂闭包适合需要保存状态、添加前后逻辑或 `nonlocal` 的场合，例如计数器装饰器或需要多步准备的专用函数；默认参数最直接，但前提是你自己定义这个函数并且接口改变不会影响调用方，若调用方必须显式传某个参数，或固定规则属于使用场景而非函数本身，就不适合改成默认参数。

## 【代码填空】

**1.** 补全参数解包与字典合并，使程序输出：

```text
大杯 拿铁（无糖）
{'drink': '奶茶', 'sugar': '无糖', 'ice': '少冰'}
```

需要补全 **4 处 `___`**。其余代码已锁定：

<div class="py-run" data-py-run data-title="代码填空：调用解包与字典合并" data-py-answer>
<script type="text/x-python">
def order(drink, size, sugar="半糖"):
    return f"{size} {drink}（{sugar}）"

args = ["拿铁", "大杯"]
opts = {"sugar": "无糖"}
print(order(___args, ___opts))

base = {"drink": "奶茶", "sugar": "半糖"}
extra = {"sugar": "无糖", "ice": "少冰"}
print({___base, ___extra})
</script>
<script type="text/x-python" data-py-answer>
def order(drink, size, sugar="半糖"):
    return f"{size} {drink}（{sugar}）"

args = ["拿铁", "大杯"]
opts = {"sugar": "无糖"}
print(order(*args, **opts))

base = {"drink": "奶茶", "sugar": "半糖"}
extra = {"sugar": "无糖", "ice": "少冰"}
print({**base, **extra})
</script>
</div>

??? question "代码填空 1 参考答案与解析"
    **四处答案**：

    1. `order(___args, ...)` 填 **`*`**：把列表 `args` 拆成位置实参 `"拿铁"`、`"大杯"`，按顺序传给 `drink`、`size`。如果漏掉 `*`，整个列表会被当成一个参数传给 `drink`，`size` 缺少实参而报 `TypeError`。
    2. `order(..., ___opts)` 填 **`**`**：把字典 `opts` 拆成关键字实参 `sugar="无糖"`，覆盖默认值 `"半糖"`。写成 `*opts` 会只把键 `"sugar"` 当作位置参数传给 `sugar`，结果变成 `大杯 拿铁（sugar）`，不符合要求。
    3. 字典字面量 `{___base, ...}` 填 **`**`**：`**base` 把 `base` 的键值对展开进新字典，得到 `"drink": "奶茶"`、`"sugar": "半糖"`。写成 `*base` 会把字典的键展开，形成集合而不是字典，输出会变成键的集合且缺少值。
    4. `{..., ___extra}` 同样填 **`**`**：`**extra` 展开 `"sugar": "无糖"` 和 `"ice": "少冰"`；`"sugar"` 与前面重复，写在后面的 `extra` 覆盖前面的 `"半糖"`，最终字典按插入顺序显示为 `{'drink': '奶茶', 'sugar': '无糖', 'ice': '少冰'}`。

    完整写法为 `print(order(*args, **opts))` 与 `print({**base, **extra})`。记住方向：调用时 `*`、`**` 是拆开，字典字面量里 `**` 是合并，同名键后者覆盖前者。

**2.** 补全 `partial`、`map`、`filter` 与 `reduce` 的综合用法，使程序输出：

```text
[64.0, 96.0]
160.0
```

需要补全 **3 处 `___`**。其余代码已锁定：

<div class="py-run" data-py-run data-title="代码填空：partial 与 map、filter、reduce" data-py-answer>
<script type="text/x-python">
from functools import partial, ___
def discount(price, rate): return round(price * rate, 1)
vip = partial(discount, rate=___)
picked = list(map(vip, filter(lambda p: p >= 50, [30, 80, 120])))
print(picked)
total = reduce(lambda a, b: a + b, picked, ___)
print(total)
</script>
<script type="text/x-python" data-py-answer>
from functools import partial, reduce
def discount(price, rate): return round(price * rate, 1)
vip = partial(discount, rate=0.8)
picked = list(map(vip, filter(lambda p: p >= 50, [30, 80, 120])))
print(picked)
total = reduce(lambda a, b: a + b, picked, 0)
print(total)
</script>
</div>

??? question "代码填空 2 参考答案与解析"
    **三处答案**：

    1. `from functools import partial, ___` 填 **`reduce`**：`reduce` 在标准库 `functools` 中，不是内建函数，必须导入后才能调用。如果只导入 `partial`，最后一行的 `reduce` 会报 `NameError: name 'reduce' is not defined`。
    2. `partial(discount, rate=___)` 填 **`0.8`**：把折扣率预设为 `0.8`（八折）。`vip(80)` 等价于 `discount(80, rate=0.8)`，返回 `round(64.0, 1)` 即 `64.0`；`vip(120)` 返回 `96.0`。如果填 `8` 折扣率会大于 1，结果变成 `640.0`、`960.0`；填 `0.5` 则得到 `[40.0, 60.0]`，都不符合输出。
    3. `reduce(lambda a, b: a + b, picked, ___)` 填 **`0`**：指定初始值为 `0`，`reduce` 从 `0` 开始依次加上 `64.0`、`96.0`，得到 `160.0`。如果填 `100`，结果会变成 `260.0`；如果不给初始值（去掉该参数），结果碰巧也是 `160.0`，但题目固定了第三个参数位置，填 `0` 是最自然的累加起点，也保证 `picked` 为空时返回 `0` 而不是抛异常。

    程序流程：`filter` 先筛掉 `30`，保留 `80`、`120`；`map` 用预设了 `rate=0.8` 的 `vip` 逐个计算，经过 `list(...)` 得到 `[64.0, 96.0]`；`reduce` 从初始值 `0` 开始累加，打印 `160.0`。注意如果最后用 `sum(picked)` 也可以得到 `160.0`，但本题要演示 `reduce` 的 `initial` 参数。
