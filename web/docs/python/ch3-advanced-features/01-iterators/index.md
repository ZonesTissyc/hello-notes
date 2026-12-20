---
comment_id: python-iterators
---

# 3.1　迭代器与迭代协议

在前两个单元里，`for` 循环几乎随处可见：遍历列表里的成绩、字符串里的字符、字典里的键、文件里的每一行。这些对象的内部结构完全不同，写法却都是 `for item in obj:`；`sum()`、`sorted()`、`list()`、`zip()` 等内建函数也不挑对象，只要“能一个个取出元素”就接受。

把这件共同的事情抽出来，就是 **迭代协议**（iteration protocol）。这一节讲清三件事：什么是**可迭代对象**和**迭代器**，`iter()` 与 `next()` 到底做了什么，以及怎样给自己的类加上被 `for` 遍历的能力。

## 可迭代对象与迭代器（🔴必考）

Python 把“能被遍历的东西”拆成两个角色。`for` 循环不会直接去列表里按下标取元素，它先向对象要一个**迭代器**（iterator），再由迭代器一个接一个地交出元素。

| 角色 | 英文 | 需要实现的方法 | 职责 | 典型例子 |
| --- | --- | --- | --- | --- |
| 可迭代对象 | iterable | `__iter__()`，返回迭代器 | 表示“可以被遍历”，每次调用 `iter()` 应给出一个可用的迭代器 | `list`、`tuple`、`str`、`dict`、`set`、`range`、文件对象 |
| 迭代器 | iterator | `__iter__()`（返回自身）和 `__next__()` | 记住当前遍历位置，每次交出下一个元素，取完时抛出 `StopIteration` | `iter([...])` 得到的 `list_iterator`、`enumerate`、`zip`、`map`、`filter`、生成器 |

两者的关系可以记成一句话：**迭代器一定是可迭代对象，可迭代对象不一定是迭代器**。迭代器自己实现 `__iter__()` 并返回 `self`，所以它也能直接放进 `for`；而列表只有 `__iter__()`，没有 `__next__()`，不能直接 `next([1, 2, 3])`。

<figure class="doc-figure doc-figure--diagram">
  <img src="./iteration-protocol.svg" alt="迭代协议示意图：左侧可迭代对象 list、str、dict、set、range 与文件实现 __iter__()，每次调用 iter() 都返回新的迭代器；中间迭代器实现 __iter__() 返回自身、__next__() 返回下一个值，耗尽时抛出 StopIteration，内部记录遍历位置且只能向前；右侧对同一迭代器连续调用 next() 依次得到 10、20、30，第四次抛出 StopIteration，for 循环捕获它后正常结束" width="720" height="340" loading="lazy">
  <figcaption>可迭代对象负责“能提供迭代器”，迭代器负责“记住位置并逐个产出值”；取完后抛出 <code>StopIteration</code>，由 <code>for</code> 捕获并结束循环。</figcaption>
</figure>

对列表调用 `iter()`，会得到一个 `list_iterator` 对象；用 `next()` 从它里面逐个取值：

<div class="py-run" data-py-run data-title="iter() 得到迭代器，next() 逐个取值">
<script type="text/x-python">
nums = [10, 20, 30]
it = iter(nums)

print(type(it).__name__, it is nums)
print(iter(it) is it)
print(next(it), next(it))
print(list(it))
</script>
</div>

输出依次是 `list_iterator False`、`True`、`10 20` 和 `[30]`：`iter(nums)` 返回的是另一个迭代器对象，不是 `nums` 本身；对迭代器再调用 `iter(it)` 得到的是它自己；两次 `next(it)` 取走 `10`、`20`，`list(it)` 把剩下的 `30` 也消费掉，得到 `[30]`。此时 `it` 已经耗尽，再调用 `next(it)` 就会抛出 `StopIteration`。

## 迭代协议与 for 循环的本质

**迭代协议**只有两条约定：

1. `__iter__()`：返回一个迭代器；
2. `__next__()`：返回下一个元素；没有更多元素时抛出 `StopIteration`。

内建函数 `iter(obj)` 调用 `obj.__iter__()`，`next(it)` 调用 `it.__next__()`（`next` 还允许传第二个参数作为默认值，后面会讲）。而 `for` 循环做的事情，等价于下面这几行：

```python
it = iter(seq)
while True:
    try:
        item = next(it)
    except StopIteration:
        break
    # 这里是 for 的循环体
```

这段代码说明了三件事：

- `for` 先调用 `iter(seq)` 拿到迭代器，所以任何实现了 `__iter__()` 的对象都能被 `for` 遍历；
- 每次循环调用 `next(it)`，把返回值赋给循环变量；
- 当 `next(it)` 抛出 `StopIteration` 时，`for` **静默捕获**它并正常结束循环，不会把异常抛给外面。

手工模拟一遍这个流程：

<div class="py-run" data-py-run data-title="手工模拟 for 循环">
<script type="text/x-python">
it = iter("hi")
while True:
    try:
        print(next(it), end=" ")
    except StopIteration:
        print("| 结束")
        break
</script>
</div>

输出 `h i | 结束`。`"hi"` 被逐字符取出，第三次 `next(it)` 抛出 `StopIteration`，被 `except` 捕获后跳出循环。`for` 内部正是这样做的，只不过它替我们写好了 `try...except`。

`StopIteration` 是 Python 内建的异常类，在这里它是**正常的结束信号**，不是程序错误。直接调用 `next(it)` 而不提供默认值时，迭代器耗尽后异常会抛到调用处；一旦被抛出，迭代器就保持“已耗尽”状态，之后每次调用 `next(it)` 都会再次抛出 `StopIteration`。

## 迭代器的实现（⭐重点）

按照迭代协议，写一个迭代器只需要实现两个特殊方法。下面这个 `Countdown` 从 `start` 开始倒数到 `1`：

<div class="py-run" data-py-run data-title="自定义迭代器 Countdown">
<script type="text/x-python">
class Countdown:
    def __init__(self, start):
        self.current = start
    def __iter__(self):
        return self
    def __next__(self):
        if self.current <= 0:
            raise StopIteration
        self.current -= 1
        return self.current + 1

print(list(Countdown(3)))
</script>
</div>

输出 `[3, 2, 1]`。`list(Countdown(3))` 的过程是：先调用 `iter()` 得到 `Countdown` 实例自己，再反复调用 `next()`。`__next__` 每次把 `current` 减一，返回减一前的值，依次给出 `3`、`2`、`1`；当 `current` 变成 `0` 时抛出 `StopIteration`，`list()` 捕获后停止收集。

写自定义迭代器时，三个要点缺一不可：

- **`__iter__` 必须存在且返回一个迭代器**：通常写 `return self`。如果类里没有 `__iter__`，`iter(obj)` 会报 `TypeError: 'Countdown' object is not iterable`；如果 `__iter__` 返回的对象没有 `__next__`，则报 `TypeError: iter() returned non-iterator of type ...`。
- **`__next__` 结束时必须抛出 `StopIteration`**：不要返回 `None` 当作结束，否则 `list()` 或 `for` 不知道已经结束，会一直取下去。
- **遍历状态存在实例属性里**：`self.current` 记录了当前位置，每调用一次 `next()` 就推进一次。每个 `Countdown` 实例各有一份状态；但同一个实例只能从头到尾遍历**一次**，用完后 `list(it)` 会变成 `[]`。

如果一个类希望像列表那样被**反复遍历**，要把“可迭代对象”和“迭代器”分成两个角色：对象本身只负责在每次 `__iter__()` 时造出一个新的迭代器，状态交给迭代器保存：

<div class="py-run" data-py-run data-title="可重复遍历的可迭代对象">
<script type="text/x-python">
class Playlist:
    def __init__(self, songs):
        self.songs = songs
    def __iter__(self):
        return iter(self.songs)

pl = Playlist(["晴天", "稻香"])
print(list(pl), list(pl))
</script>
</div>

输出 `['晴天', '稻香'] ['晴天', '稻香']`。`Playlist` 是可迭代对象，但它不是迭代器：每次调用 `iter(pl)` 时，`self.songs` 的 `__iter__` 都会返回一个**新的** `list_iterator`，所以两次 `list(pl)` 互不影响。容器类都采用这种写法，这也是 `Playlist` 比 `Countdown` 更适合反复遍历的原因。

## iter() 与 next() 的进阶用法（⭐重点）

### `next(it, default)`：取不到时给默认值

`next()` 的第二个参数是默认值。迭代器还有元素时返回下一个元素；已经耗尽时不抛异常，而是返回默认值：

<div class="py-run" data-py-run data-title="next() 的默认值">
<script type="text/x-python">
orders = ["奶茶", "咖啡"]
it = iter(orders)
print(next(it), next(it, "卖完了"))
print(next(it, "卖完了"), next(it, "卖完了"))
</script>
</div>

输出两行：`奶茶 咖啡` 和 `卖完了 卖完了`。前面两次取走了仅有的两杯饮料，之后每次 `next(it, "卖完了")` 都拿到默认值。如果省略默认值，后面的 `next(it)` 就会抛 `StopIteration`；用默认值的常见场景是“读到没有为止”，例如 `next(it, None)` 判断是否还有下一个。

### `iter(callable, sentinel)`：调用到哨兵为止

`iter()` 除了 `iter(可迭代对象)`，还有第二种形式 `iter(callable, sentinel)`：它把无参函数 `callable` 包装成一个迭代器，每次 `next()` 就调用一次 `callable()`；如果返回值等于 `sentinel`，就停止并抛出 `StopIteration`，**这个哨兵值本身不会产出**。

<div class="py-run" data-py-run data-title="iter(callable, sentinel)：掷到 6 就停">
<script type="text/x-python">
draws = [3, 1, 6, 2]
roll = iter(lambda: draws.pop(0), 6)
print(list(roll))
print(draws)
</script>
</div>

输出 `[3, 1]` 和 `[2]`。`roll` 每被取一个值就执行一次 `lambda: draws.pop(0)`，依次得到 `3`、`1`、`6`；拿到哨兵 `6` 时迭代结束，所以结果里没有 `6`，`draws` 里也只剩 `[2]`。实际开发中常用于“读到某个标记为止”，例如逐块读取文件直到读到空字节串：`iter(lambda: f.read(1024), b"")`，或者反复读取输入直到用户输入 `"quit"`。

## 延伸：itertools 与无限迭代器（选读）

标准库 `itertools` 里有一些会返回迭代器的工具。它们生成的迭代器可以是**无限的**——正因为迭代器是“要一个才算一个”，无限序列才能安全地存在；配合 `itertools.islice(iterable, n)` 截取前 `n` 个即可：

<div class="py-run" data-py-run data-title="itertools.count 与 cycle">
<script type="text/x-python">
import itertools

print(list(itertools.islice(itertools.count(1, 2), 4)))
print(list(itertools.islice(itertools.cycle("AB"), 5)))
</script>
</div>

输出 `[1, 3, 5, 7]` 和 `['A', 'B', 'A', 'B', 'A']`。`count(1, 2)` 从 `1` 开始每次加 `2`，`cycle("AB")` 把 `"AB"` 循环播放；`islice` 只取前 `4` 个或前 `5` 个就停手。**不要**对无限迭代器直接写 `list(itertools.count())`，那会试图把所有值装进内存，永远也跑不完。

## 常见误解

- **“能放进 `for` 的就是迭代器”**：不对。列表、字符串、字典、`range` 是可迭代对象，不是迭代器；`next([1, 2])` 会报 `TypeError: 'list' object is not an iterator`，必须先用 `iter([1, 2])` 得到迭代器。
- **“迭代器可以重新遍历”**：迭代器只能消费一次。`zip`、`enumerate`、`map`、`filter`、文件对象、生成器都是迭代器，遍历完之后再 `list()` 得到的是空结果；想再遍历一次，要么重新调用 `iter(原对象)`（如果原对象是可重复遍历的容器），要么重新构造一个。
- **“`for` 循环靠下标 `__getitem__` 工作”**：标准方式是迭代协议 `iter()` → `next()`。某个类如果没有 `__iter__` 但定义了 `__getitem__`，Python 仍会按旧式序列协议从下标 `0` 开始尝试直到 `IndexError`，但新代码应显式实现 `__iter__`，不要依赖这个回退行为。
- **“`__next__` 结束时返回 `None` 就行”**：不行，必须抛出 `StopIteration`。返回 `None` 会被当成一个合法元素继续遍历，`for` 永远不会停下来，或者列表里混进一堆 `None`。
- **“迭代器耗尽后再 `next()` 会返回 `None`”**：没有默认值时，耗尽后每次都抛 `StopIteration`；只有 `next(it, 默认值)` 才会返回默认值。
- **“`StopIteration` 是错误”**：它是迭代结束的正常信号，`for` 会捕获它并正常退出循环；只有在不适合的地方（如手动直接 `next()` 且未处理）才会看到异常。
- **“`iter(it)` 会把迭代器重置到开头”**：不会。迭代器的 `__iter__` 直接返回自身，`iter(it) is it`，位置不会改变。

## 小结

| 主题 | 关键写法 | 要点 |
| --- | --- | --- |
| 可迭代对象 | `__iter__()` 返回迭代器 | 能被 `for` 遍历；列表、字符串、字典、`range`、文件等；每次 `iter()` 应给出新迭代器 |
| 迭代器 | `__iter__()` 返回自身 + `__next__()` | 记住遍历位置，逐个返回值；耗尽抛 `StopIteration`；只能消费一次 |
| 迭代协议 | `iter(obj)`、`next(it)` | `iter()` 调 `__iter__`，`next()` 调 `__next__`；`for` 自动处理 `StopIteration` |
| `for` 的本质 | `iter` → 循环 `next` → 捕获 `StopIteration` | 不依赖下标，所以文件、集合、生成器等都能遍历 |
| 自定义迭代器 | 实现 `__iter__` 与 `__next__` | `__iter__` 返回 `self`；结束时 `raise StopIteration`；状态存实例属性 |
| 可重复遍历 | 可迭代对象与迭代器分开写 | `__iter__` 每次返回新的迭代器，例如 `return iter(self.songs)` |
| `next` 默认值 | `next(it, default)` | 耗尽时返回默认值而不抛异常 |
| 哨兵迭代器 | `iter(callable, sentinel)` | 每次调用 `callable()`，结果等于 `sentinel` 时停止且不产出哨兵 |
| `itertools` | `count`、`cycle`、`islice` | 可产生无限迭代器，按需取值，配合 `islice` 截取有限个 |

下一节 3.2 会介绍一种更简洁的“写迭代器”的方式——**生成器**，以及与之密切相关的四种推导式写法：列表推导式、字典推导式、集合推导式和生成器表达式。

## 【名词解释】

**1.** 可迭代对象（iterable）、迭代器（iterator）

??? question "名词解释 1 参考答案"
    **可迭代对象（iterable）**：实现了 `__iter__()` 方法、能够返回一个迭代器的对象，可以出现在 `for` 循环中，也可以传给 `list()`、`sum()` 等函数。常见的可迭代对象有 `list`、`tuple`、`str`、`dict`、`set`、`range` 和文件对象。可迭代对象本身不一定记录遍历位置，每次调用 `iter()` 通常应返回一个新的迭代器，因此可以反复遍历。

    **迭代器（iterator）**：同时实现了 `__iter__()` 和 `__next__()` 的对象。`__iter__()` 返回迭代器自身，`__next__()` 返回下一个元素，没有更多元素时抛出 `StopIteration`。迭代器内部保存遍历位置，每调用一次 `next()` 就向前推进，耗尽后不能重置，只能消费一次。`iter([1, 2])` 返回的 `list_iterator`、`zip`、`enumerate`、`map`、`filter` 对象以及生成器都是迭代器。

    关系：迭代器一定是可迭代对象（它的 `__iter__` 返回自身）；可迭代对象不一定是迭代器（列表没有 `__next__`，不能直接 `next()`）。

**2.** 迭代协议、`StopIteration`

??? question "名词解释 2 参考答案"
    **迭代协议（iteration protocol）**：Python 统一的遍历约定，由两条规则组成：① `__iter__()` 返回一个迭代器；② `__next__()` 返回下一个元素，取完时抛出 `StopIteration`。内建函数 `iter()` 调用 `__iter__()`，`next()` 调用 `__next__()`；`for` 循环、推导式、`list()`、`sum()`、`sorted()`、解包、`zip()` 等都通过这套协议消费可迭代对象。

    **`StopIteration`**：内建异常类，用来表示“迭代器已经没有更多元素”。它是正常的结束信号而不是程序错误：`for` 循环捕获它后正常结束，`list()` 等函数捕获它后停止收集。直接调用不带默认值的 `next(it)` 时，如果迭代器已经耗尽，`StopIteration` 会抛到调用处；`next(it, default)` 则会返回默认值而不抛异常。迭代器一旦耗尽，后续每次 `next()` 仍会抛出 `StopIteration`。

**3.** `iter()`、`next()`

??? question "名词解释 3 参考答案"
    **`iter()`**：内建函数，有两种形式。① `iter(obj)`：调用 `obj.__iter__()` 并返回一个迭代器；如果 `obj` 已是迭代器，它的 `__iter__` 返回自身，所以 `iter(it) is it`。② `iter(callable, sentinel)`：把无参函数 `callable` 包装成迭代器，每次 `next()` 调用一次 `callable()`，当返回值等于 `sentinel` 时停止并抛出 `StopIteration`，哨兵值本身不会产出。常见用途是 `iter(lambda: f.read(1024), b"")` 一直读到文件末尾。

    **`next()`**：内建函数，调用迭代器的 `__next__()` 并返回下一个元素。`next(it)` 在迭代器耗尽时抛出 `StopIteration`；`next(it, default)` 在耗尽时返回 `default`，不抛异常。`next()` 只能作用于迭代器，不能直接作用于列表、字符串等可迭代对象，需先 `iter()`。

## 【选择题】

**1.** 下列对象中，**是迭代器**的是？

- A. `[1, 2, 3]`
- B. `iter((1, 2, 3))`
- C. `range(3)`
- D. `"abc"`

??? question "第 1 题参考答案与解析"
    **B**。

    `iter((1, 2, 3))` 返回一个 `tuple_iterator`，它同时实现了 `__iter__()` 和 `__next__()`，是迭代器。A 的列表、C 的 `range`、D 的字符串都是可迭代对象，但本身没有 `__next__()`，只能 `iter()` 之后得到迭代器，不能直接 `next([1, 2, 3])`。

**2.** 下面代码的输出是？

```python
it = iter("Python")
print(next(it))
print(list(it))
print(next(it, "没了"))
```

- A. 第一行 `P`；第二行 `['y', 't', 'h', 'o', 'n']`；第三行 `没了`
- B. 第一行 `P`；第二行 `['ython']`；第三行 `没了`
- C. 第一行 `P`；第二行 `['y', 't', 'h', 'o', 'n']`；第三行报 `StopIteration`
- D. 第一行 `Python`；第二行 `[]`；第三行 `没了`

??? question "第 2 题参考答案与解析"
    **A**。

    `iter("Python")` 返回字符串的迭代器；第一次 `next(it)` 取走第一个字符 `P`，剩下 `y t h o n`。`list(it)` 把剩余字符全部消费掉，得到 `['y', 't', 'h', 'o', 'n']`，此时迭代器已耗尽。`next(it, "没了")` 带默认值，耗尽时返回 `没了` 而不抛异常。若写成不带默认值的 `next(it)` 才会抛 `StopIteration`。

**3.** （多选）关于可迭代对象与迭代器，下列说法正确的是？

- A. 列表是可迭代对象，但不是迭代器
- B. 迭代器一定是可迭代对象，且 `iter(it) is it`
- C. `next([1, 2, 3])` 可以直接取出 `1`
- D. `zip`、`enumerate`、`map`、`filter` 返回的对象通常是迭代器，只能遍历一次
- E. 迭代器耗尽后再调用不带默认值的 `next()` 仍会抛出 `StopIteration`

??? question "第 3 题参考答案与解析"
    **A、B、D、E**。

    - **A 正确**：列表实现了 `__iter__`，但没有 `__next__`，是可迭代对象而非迭代器。
    - **B 正确**：迭代器必须实现 `__iter__` 且返回自身，所以它自身可迭代，`iter(it)` 不会复制定位，`iter(it) is it` 为 `True`。
    - **C 错误**：`next()` 只能作用于迭代器，对列表调用会报 `TypeError: 'list' object is not an iterator`；应写 `next(iter([1, 2, 3]))`。
    - **D 正确**：这些都是按需产出元素的迭代器，状态保存在对象内部，遍历完就耗尽；想要再次遍历需重新调用 `zip(...)` 等来构造新的迭代器。
    - **E 正确**：迭代器耗尽是一种持续状态，之后每次 `next(it)` 都会再次抛出 `StopIteration`，直到重新创建迭代器；带默认值的 `next(it, default)` 则返回默认值。

**4.** 下面代码的输出是？

```python
it = iter([2, 4, 6, 8])
print(next(it), sum(it), list(it))
```

- A. `2 18 []`
- B. `2 20 [8]`
- C. `2 [4, 6, 8] 18`
- D. 报错：`sum()` 不能作用于迭代器

??? question "第 4 题参考答案与解析"
    **A（`2 18 []`）**。

    `next(it)` 先取出第一个元素 `2` 并消费掉它；`sum(it)` 会遍历迭代器剩余的全部元素求和，即 `4 + 6 + 8 = 18`，遍历结束后迭代器耗尽；随后 `list(it)` 已经取不到任何元素，得到 `[]`。`sum()` 能接收任何可迭代对象，当然也包括迭代器，D 错误。这说明迭代器是“消耗品”：一个函数完整遍历它之后，别的调用就拿不到前面已经消费过的元素了。

**5.** 下面代码的输出是？

```python
class Countdown:
    def __init__(self, n):
        self.n = n
    def __iter__(self):
        return self
    def __next__(self):
        if self.n <= 0:
            raise StopIteration
        n = self.n
        self.n -= 1
        return n

it = Countdown(3)
print(list(it))
print(list(it))
```

- A. 第一行 `[3, 2, 1]`；第二行 `[3, 2, 1]`
- B. 第一行 `[3, 2, 1]`；第二行 `[]`
- C. 第一行 `[2, 1, 0]`；第二行 `[]`
- D. 第一行 `[3, 2, 1]`；第二行报 `StopIteration`

??? question "第 5 题参考答案与解析"
    **B（`[3, 2, 1]` 和 `[]`）**。

    `Countdown` 实例既是可迭代对象又是迭代器：`__iter__` 返回 `self`，遍历位置保存在自己的 `self.n` 中。第一次 `list(it)` 依次取出 `3`、`2`、`1`，然后把 `self.n` 减到 `0`；第二次 `list(it)` 再次调用 `iter(it)` 还是同一个对象、同一份状态，第一次 `next()` 就因 `self.n <= 0` 抛出 `StopIteration`，所以结果是 `[]`，`list()` 会捕获异常正常返回，不会报错。若希望每次都能完整遍历，应在 `__iter__` 中返回一个新的迭代器（如 `iter(self._items)`），而不是返回 `self`。

**6.** 下面代码的输出是？

```python
data = [4, 2, 0, 5]
it = iter(lambda: data.pop(0), 0)
print(list(it))
```

- A. `[4, 2, 0]`
- B. `[4, 2]`
- C. `[4, 2, 0, 5]`
- D. 报错：`lambda` 不能作为 `iter()` 的参数

??? question "第 6 题参考答案与解析"
    **B（`[4, 2]`）**。

    `iter(callable, sentinel)` 每次调用 `lambda: data.pop(0)` 取一个值：`4` 不等于 `0`，产出；`2` 不等于 `0`，产出；下次弹出 `0`，等于哨兵，迭代停止并抛出 `StopIteration`。哨兵值本身不会产出，`5` 也没有机会被取到。因此 `list(it)` 为 `[4, 2]`，`data` 中剩下 `[5]`。`lambda` 无参且可调用，完全符合 `iter()` 双参数形式的要求，D 错误。

**7.** 下面代码会抛出什么异常？

```python
class Bad:
    def __iter__(self):
        return self

list(Bad())
```

- A. 没有异常，结果为 `[]`
- B. `TypeError: iter() returned non-iterator of type 'Bad'`
- C. `StopIteration`
- D. `AttributeError: 'Bad' object has no attribute '__next__'`

??? question "第 7 题参考答案与解析"
    **B（`TypeError: iter() returned non-iterator of type 'Bad'`）**。

    `list(Bad())` 先调用 `iter()`，`Bad.__iter__` 返回了 `self`，但 `Bad` 没有实现 `__next__()`，返回的对象不是迭代器。`iter()` 会检查返回对象是否满足迭代器协议，不满足就抛出 `TypeError: iter() returned non-iterator of type 'Bad'`。修复方法是补上 `__next__()` 方法，或者让 `__iter__` 返回某个真正的迭代器（如 `iter(self.items)`）。对比：如果类里完全没有 `__iter__`，报错是 `TypeError: 'Bad' object is not iterable`。

## 【简答题】

**问题1**：什么是可迭代对象和迭代器？为什么说“迭代器一定是可迭代对象，可迭代对象不一定是迭代器”？请结合列表与 `list_iterator` 说明两者在能否重复遍历上的区别。

??? question "问题 1 参考答案"
    **可迭代对象**：实现了 `__iter__()`，能被 `for` 遍历的对象，例如 `list`、`str`、`dict`、`set`、`range`、文件对象。`__iter__()` 的职责是返回一个迭代器。

    **迭代器**：同时实现了 `__iter__()` 和 `__next__()` 的对象。`__next__()` 每次返回下一个元素，没有元素时抛出 `StopIteration`；`__iter__()` 返回自身。迭代器内部保存遍历位置。

    **为什么迭代器一定是可迭代对象**：迭代器实现了 `__iter__()` 并返回自身，所以可以直接放进 `for` 循环，`iter(it)` 也能工作，且有 `iter(it) is it`。

    **为什么可迭代对象不一定是迭代器**：列表 `[1, 2, 3]` 实现了 `__iter__()`，但没有 `__next__()`，不能直接 `next([1, 2, 3])`；它需要先 `iter()` 得到 `list_iterator`。

    **重复遍历的区别**：列表本身不保存遍历位置，每次 `iter([1, 2, 3])` 都创建一个新的 `list_iterator`，因此可以反复 `for`、反复 `list()`。`it = iter([1, 2, 3])` 得到的 `list_iterator` 是一个迭代器，内部记录当前位置，第一次遍历完之后就耗尽了，第二次 `list(it)` 只会得到 `[]`；要继续遍历需重新调用 `iter([1, 2, 3])` 创建新迭代器。因此容器类（如列表）适合作为可迭代对象，而把状态放在单独的迭代器里。

**问题2**：写出 `for` 循环遍历可迭代对象的等价过程，说明 `iter()`、`next()`、`StopIteration` 各自的作用。为什么 `list(it)` 之后不能用同一个 `it` 再遍历一次？

??? question "问题 2 参考答案"
    `for` 循环的等价过程：

    ```python
    it = iter(seq)
    while True:
        try:
            item = next(it)
        except StopIteration:
            break
        # 循环体
    ```

    各自的作用：

    - **`iter(seq)`**：调用 `seq.__iter__()`，得到迭代器 `it`；
    - **`next(it)`**：调用 `it.__next__()`，返回下一个元素，并推进迭代器的内部位置；
    - **`StopIteration`**：迭代器没有更多元素时抛出的正常结束信号；`for` 捕获它后跳出循环，不会把异常传给外部。

    `list(it)` 之后不能再用同一个 `it` 的原因：`list(it)` 会完整遍历这个迭代器，每一次 `next()` 都把位置向前推进并消费掉对应元素，直到抛出 `StopIteration`。遍历结束后的 `it` 保持在“已耗尽”状态，之后再调用 `next(it)` 仍会立即抛出 `StopIteration`，所以第二次 `list(it)` 只能得到 `[]`。想要重新遍历，应保留最初的可迭代对象（如列表）并再次 `iter(原对象)`，或者重新构造一个迭代器。

**问题3**：自定义迭代器需要实现哪些方法？各有什么要求？如果希望一个类能被反复 `for` 循环，应该怎样设计？

??? question "问题 3 参考答案"
    自定义迭代器需要实现两个特殊方法：

    1. **`__iter__(self)`**：返回一个迭代器。对于迭代器自身，约定写 `return self`。
    2. **`__next__(self)`**：返回下一个元素；没有更多元素时必须执行 `raise StopIteration`，不能用返回 `None` 代替。

    典型写法：

    ```python
    class Countdown:
        def __init__(self, start):
            self.current = start
        def __iter__(self):
            return self
        def __next__(self):
            if self.current <= 0:
                raise StopIteration
            self.current -= 1
            return self.current + 1
    ```

    常见错误：没写 `__iter__` 报 `TypeError: 'X' object is not iterable`；`__iter__` 返回的对象没有 `__next__` 报 `TypeError: iter() returned non-iterator of type ...`；`__next__` 结束时不抛 `StopIteration` 会导致 `list()` / `for` 永不停止。

    **要让类能反复遍历**，把可迭代对象与迭代器分开：类本身只实现 `__iter__`，每次调用都返回一个**全新的迭代器**，遍历状态交给这个新迭代器保存。例如：

    ```python
    class Playlist:
        def __init__(self, songs):
            self.songs = songs
        def __iter__(self):
            return iter(self.songs)   # 每次调用都得到新的 list_iterator
    ```

    这样两次 `list(Playlist([...]))` 或多次 `for` 都会从头开始。反过来，如果 `__iter__` 直接 `return self`，且状态存在实例自身，那么这个对象既是可迭代对象又是迭代器，只能消费一次。

**问题4**：`iter(callable, sentinel)` 如何工作？请举一个使用场景。`next(it, default)` 与 `next(it)` 有什么区别？

??? question "问题 4 参考答案"
    **`iter(callable, sentinel)`**：传入一个无参可调用对象 `callable` 和一个哨兵值 `sentinel`，返回一个迭代器。每调用一次 `next()`，迭代器就调用一次 `callable()`：如果返回值等于 `sentinel`，就抛出 `StopIteration` 结束；否则把这个返回值作为下一个元素产出。哨兵值本身不会被产出。

    典型场景：逐块读取文件直到读完，`iter(lambda: f.read(1024), b"")`，每次取 1024 字节，读到空字节串 `b""` 时停止；也可以用它循环调用某个函数直到出现结束标志，例如上面例题中“掷骰子掷到 6 就停”：`iter(lambda: draws.pop(0), 6)`。

    **`next(it)` 与 `next(it, default)`**：两者都在迭代器还有元素时返回下一个元素。区别在耗尽时：`next(it)` 抛出 `StopIteration`，调用方需要用 `try...except` 或让 `for` 处理；`next(it, default)` 不抛异常，而是返回 `default`，适合“还有吗？没有就给我一个默认值”的场景，例如 `next(it, None)` 判断迭代器是否结束。

## 【代码填空】

**1.** 补全自定义迭代器。需要补全 **3 处 `___`**，使程序输出：

```text
[3, 2, 1]
```

其余代码已锁定：

<div class="py-run" data-py-run data-title="代码填空：补全 Countdown 迭代器" data-py-answer>
<script type="text/x-python">
class Countdown:
    def __init__(self, start):
        self.current = start
    def ___(self):                   # ① 让对象可迭代，返回迭代器
        return ___                   # ② 迭代器就是自身
    def __next__(self):
        if self.current <= 0:
            raise ___                # ③ 遍历结束时抛出的信号
        self.current -= 1
        return self.current + 1

print(list(Countdown(3)))
</script>
<script type="text/x-python" data-py-answer>
class Countdown:
    def __init__(self, start):
        self.current = start
    def __iter__(self):
        return self
    def __next__(self):
        if self.current <= 0:
            raise StopIteration
        self.current -= 1
        return self.current + 1

print(list(Countdown(3)))
</script>
</div>

??? question "代码填空 1 参考答案与解析"
    **三处答案**：

    1. `def ___(self):` 填 **`__iter__`**：`for`、`list()` 等会先调用 `__iter__()` 获取迭代器；方法名拼错或漏写都会导致对象不可迭代。
    2. `return ___` 填 **`self`**：把当前实例作为迭代器返回；配合下面的 `__next__()`，这个对象同时实现了迭代器的两个方法。
    3. `raise ___` 填 **`StopIteration`**：遍历到 `0` 时抛出结束信号，`list()` 捕获它后停止收集，返回前面得到的 `[3, 2, 1]`。

    执行过程：`list(Countdown(3))` 先调用 `iter()` 拿到实例，再连续调用 `next()`：`3`、`2`、`1`；`current` 减到 `0` 后再次调用 `__next__` 抛出 `StopIteration`，循环结束。如果第 ③ 处写成 `return None`，`list()` 会继续不断收集 `None`，程序不会正常结束。

**2.** 补全哨兵迭代与默认值。需要补全 **3 处 `___`**，使程序输出：

```text
[3, 1]
True
没有更多了
```

其余代码已锁定：

<div class="py-run" data-py-run data-title="代码填空：哨兵迭代与 next 默认值" data-py-answer>
<script type="text/x-python">
draws = [3, 1, 6, 2]
roll = iter(___ , 6)              # ① 每次调用取一个值，结果等于 6 时停止
print(list(roll))                  # [3, 1]
print(___ (roll) is roll)          # ② 迭代器调用 iter() 返回自身
print(next(roll, ___ ))            # ③ 已经取完，返回默认提示
</script>
<script type="text/x-python" data-py-answer>
draws = [3, 1, 6, 2]
roll = iter(lambda: draws.pop(0), 6)
print(list(roll))
print(iter(roll) is roll)
print(next(roll, "没有更多了"))
</script>
</div>

??? question "代码填空 2 参考答案与解析"
    **三处答案**：

    1. `iter(___ , 6)` 填 **`lambda: draws.pop(0)`**：`iter(callable, sentinel)` 要求第一个参数是无参可调用对象；每取一个值就调用一次，从 `draws` 头部弹出 `3`、`1`、`6`，遇到哨兵 `6` 时抛出 `StopIteration`，所以只产出 `[3, 1]`。
    2. `___(roll) is roll` 填 **`iter`**：`roll` 是迭代器，迭代器的 `__iter__` 返回自身，因此 `iter(roll) is roll` 为 `True`，输出 `True`。
    3. `next(roll, ___)` 填 **`"没有更多了"`**：`roll` 在 `list(roll)` 中已经耗尽，带默认值的 `next()` 不再抛 `StopIteration`，而是返回该字符串，输出 `没有更多了`。

    运行前两行时 `draws` 先被弹成 `[2]`；`roll` 因 `list(roll)` 彻底耗尽，后面 `next` 才走默认值分支。注意 `iter(callable, sentinel)` 中哨兵值本身不会出现在结果里。
