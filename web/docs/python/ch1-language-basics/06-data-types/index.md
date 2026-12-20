---
comment_id: python-data-types
---

# 1.6　Python 数据类型

前面用到的整数、浮点数和字符串都只表示一个值。处理实际数据时，经常要把多个值组织在一起：一串基因名、一条记录的多个字段、碱基到数量的对应表、去重后的样本编号。Python 内置了 `list`、`tuple`、`dict`、`set` 四种容器，标准库又提供了 `array` 和 `collections` 里的专用结构。这篇先整体看一遍，再逐个介绍它们的特点、初始化方式和常用方法。

## 一览：Python 的数据类型

Python 是动态类型语言，变量名本身没有类型，类型由它指向的对象决定。常见的内置类型可以分成两类：

- **标量和文本**：`int`、`float`、`complex`、`bool`、`str`，以及表示“没有值”的 `None`；
- **容器**：用来装多个值的数据结构，下面这张表列出常用的几种。

| 类型 | 示例 | 有序 | 可变 | 元素 / 键的要求 | 典型用途 |
| --- | --- | --- | --- | --- | --- |
| `list` | `[1, "A"]` | 是 | 是 | 任意类型，可重复 | 有序集合，频繁增删改 |
| `tuple` | `(1, "A")` | 是 | 否 | 任意类型，可重复 | 固定记录、多返回值 |
| `dict` | `{"A": 1}` | 是（插入序） | 是 | 键必须可哈希且唯一 | 按键查找、计数、映射 |
| `set` | `{"A", "T"}` | 否 | 是 | 元素必须可哈希且唯一 | 去重、成员判断、集合运算 |
| `frozenset` | `frozenset("AT")` | 否 | 否 | 元素必须可哈希且唯一 | 不可变集合，可作字典键 |
| `array.array` | `array("i", [1, 2])` | 是 | 是 | 同一数值类型 | 紧凑的数值数组 |
| `deque` | `deque([1, 2])` | 是 | 是 | 任意类型 | 两端高效进出的队列 |

`collections` 模块还提供了 `Counter`、`defaultdict`、`namedtuple`、`OrderedDict` 等在特定场景下更好用的结构，后文单独介绍。

<figure class="doc-figure doc-figure--diagram">
  <img src="./containers-overview.svg" alt="Python 常用容器一览：序列有 list、tuple、array、deque，映射有 dict、defaultdict、Counter、OrderedDict，集合有 set、frozenset" width="720" height="240" loading="lazy">
  <figcaption>序列按位置访问，映射按键查找，集合用于去重与集合运算；不同容器的可变性决定了能不能原地修改。</figcaption>
</figure>

使用容器前，先弄清三个概念：

- **有序与无序**：`list`、`tuple`、`str`、`array` 按位置索引，支持切片；`dict` 从 Python 3.7 起保证按插入顺序遍历；`set` 不记录顺序，**不能依赖它的遍历结果**。
- **可变与不可变**：`list`、`dict`、`set`、`array`、`deque` 创建后可以原地增删改；`tuple`、`frozenset`、字符串、数字不可变，任何“修改”都会产生新对象。
- **可哈希**：能作为 `dict` 的键或 `set` 的元素，必须可哈希。数字、字符串、`tuple`（元素也必须可哈希）、`frozenset` 可以；`list`、`dict`、`set` 不能。含列表的元组 `([1, 2],)` 同样不可哈希。

另外，**把可变对象赋给另一个变量并不会复制它**，两个名字会指向同一个对象：

```python
a = [1, 2]
b = a          # 别名：a 和 b 是同一个列表
b.append(3)
print(a)       # [1, 2, 3]，a 也跟着变了
c = a.copy()   # 浅拷贝：c 是另一个列表
c.append(4)
print(a)       # [1, 2, 3]，不受 c 影响
```

`type(x)` 可以查看对象的类型，`isinstance(x, (list, tuple))` 可以一次判断是否属于多个类型之一。下面进入正题。

## tuple 元组

**特点**：元组是**有序、不可变的序列**，元素可以是任意类型，允许重复。它支持索引、切片、长度、成员判断和解包，但因为不可变，不能原地增删改元素。元组适合表示**字段固定的记录**（如一条基因信息的几个属性）和函数的多个返回值；元素都可哈希时，元组本身也可哈希，能作为字典的键或集合的元素。

注意“不可变”指的是元组保存的元素引用不能替换，如果元素本身是可变对象，它的内容仍然能改，例如 `t = ([1, 2],); t[0].append(3)` 是合法的；但这样的元组不可哈希，不能当字典键。

**初始化**：

```python
empty = ()                  # 空元组，也可以用 tuple()
single = (42,)              # 只有一个元素时，逗号不能省
point = (3, 5)
record = ("gene1", 1024, 0.8)
same = "gene1", 1024, 0.8   # 括号可以省略，逗号才是关键

from_list = tuple([1, 2, 3])       # (1, 2, 3)
from_str = tuple("ATGC")           # ('A', 'T', 'G', 'C')
from_gen = tuple(i * i for i in range(4))   # (0, 1, 4, 9)
```

`(42)` 只是加了括号的整数 `42`，不是元组；`tuple(可迭代对象)` 可以把列表、字符串、生成器等转换成元组。

**常用方法**：元组的方法很少，因为不可变，它没有 `append`、`remove`、`sort` 这些修改操作：

| 方法 / 操作 | 说明 |
| --- | --- |
| `t.count(x)` | 统计 `x` 出现的次数 |
| `t.index(x)` | 返回 `x` 第一次出现的下标，不存在时报 `ValueError` |
| `t[i]`、`t[a:b]` | 按索引或切片读取，越界规则与字符串相同 |
| `t1 + t2`、`t * n` | 拼接、重复，返回新的元组 |
| `len(t)`、`x in t` | 元素个数、成员判断 |
| `a, b = t` | 解包，支持 `first, *rest = t` 把剩余元素收集成列表 |

对元组执行 `t[0] = x` 会报 `TypeError`；`t + (3,)` 或 `t += (3,)` 得到的是新元组，原对象不变。下面两段依次演示解包、切片与查找，以及不可变带来的重新绑定：

<div class="py-run" data-py-run data-title="tuple：解包、切片与查找">
<script type="text/x-python">
record = ("gene1", 1024, 0.8)
name, length, gc = record
print(name, length, gc)
head, *rest = record
print(head, rest)
print(record[0], record[-1], record[1:])
print(record.count("gene1"), record.index(1024))
</script>
</div>

<div class="py-run" data-py-run data-title="tuple：不可变与重新绑定">
<script type="text/x-python">
a = (1, 2)
b = a
print(a is b, end=" -> ")
b = b + (3,)
print(b, a, b is a)
print(tuple("ATGC"))
</script>
</div>

`b = a` 时两个名字指向同一个元组（`a is b` 为 `True`）；`b = b + (3,)` 生成了新元组，所以 `a` 仍是 `(1, 2)`，`b is a` 变为 `False`。

## list 列表（⭐重点）

**特点**：列表是**有序、可变的序列**，元素类型可以各不相同、可以重复、可以嵌套。它类似 C++ 的 `vector`：按索引随机访问快，末尾追加 `append` 平均 O(1)，但在中间插入或删除需要移动后面的元素（O(n)），按值查找和删除也是 O(n)。列表是 Python 中最常用的容器，适合需要频繁增删改的有序数据。

**初始化**：

```python
empty = []                     # 空列表，也可以用 list()
mixed = [1, "A", 0.5, [2, 3]]
chars = list("ATGC")           # ['A', 'T', 'G', 'C']
nums = list(range(5))          # [0, 1, 2, 3, 4]
zeros = [0] * 5                # [0, 0, 0, 0, 0]

# 列表推导式：由已有序列生成新列表
squares = [x * x for x in range(5)]             # [0, 1, 4, 9, 16]
uppercase = [ch.upper() for ch in "atgc"]       # ['A', 'T', 'G', 'C']
even = [x for x in range(10) if x % 2 == 0]     # [0, 2, 4, 6, 8]
```

用 `*` 创建二维列表时要小心，`[[0] * 3] * 2` 得到的是**两行指向同一个列表**，改一行另一行也会变；正确写法是推导式 `[[0] * 3 for _ in range(2)]`。

**常用方法**：列表方法很多，绝大多数是**原地修改并返回 `None`**，不要写成 `nums = nums.append(5)`：

| 方法 | 作用 |
| --- | --- |
| `append(x)` | 在末尾追加**一个**元素（整个对象作为一个元素） |
| `extend(iterable)` | 把可迭代对象中的元素逐个追加到末尾 |
| `insert(i, x)` | 在索引 `i` 前插入 `x` |
| `pop([i])` | 删除并返回索引 `i` 处的元素，省略 `i` 时删最后一个 |
| `remove(x)` | 删除第一个等于 `x` 的元素，找不到报 `ValueError` |
| `clear()` | 清空列表 |
| `index(x)`、`count(x)` | 查找第一个 `x` 的下标、统计 `x` 出现的次数 |
| `sort(key=None, reverse=False)` | 原地排序，返回 `None` |
| `reverse()` | 原地反转元素顺序 |
| `copy()` | 返回浅拷贝，等价于 `lst[:]` |

其他常用操作：`del lst[i]` 按下标删除；切片赋值 `lst[1:3] = [10, 20, 30]` 可以一次替换一段（左右长度不必相等）；`+` 拼接两个列表并返回新列表；`+=`（或 `extend`）则原地扩展。`sorted(lst)` 不修改原列表，返回排好序的新列表，配合 `key=len` 或 `reverse=True` 很方便。

<div class="py-run" data-py-run data-title="list：追加、插入与删除">
<script type="text/x-python">
genes = ["geneA", "geneB"]
genes.append("geneC")
genes.extend(["geneD", "geneE"])
genes.insert(1, "geneX")
print(genes)
last = genes.pop()
genes.remove("geneB")
print(last, genes)
print(genes.index("geneC"), genes.count("geneA"))
</script>
</div>

<div class="py-run" data-py-run data-title="list：排序与切片拷贝">
<script type="text/x-python">
nums = [3, 1, 4, 1, 5]
nums.sort(reverse=True)
print(nums)
copy = nums[:]
copy.append(9)
print(nums, copy)
</script>
</div>

<div class="py-run" data-py-run data-title="list：别名与原地扩展">
<script type="text/x-python">
a = [1, 2]
b = a
b += [3]
print(a, b, a is b)
</script>
</div>

注意 `append` 和 `extend` 的区别：`genes.append(["geneF", "geneG"])` 会把整个列表当作一个元素放进去，`extend` 才是逐个添加。第三段示例说明 `b += [3]` 是**原地扩展**，因为 `a` 和 `b` 是同一个列表，所以两个名字看到的结果都变了。需要独立副本时用 `copy()` 或切片 `[:]`，但两者都只是**浅拷贝**，嵌套的子列表仍会被共享。

## dict 字典（⭐重点）

**特点**：字典是 **键值映射**，每个键对应一个值。键必须 **可哈希且唯一** ，值可以是任意类型；用键查找值的平均复杂度是 O(1)。字典可变，**从 Python 3.7 起保证按插入顺序遍历**；键不存在时用 `d[k]` 会报 `KeyError`，用 `get()` 可以安全地给出默认值。字典适合按名称、编号或碱基查数据，也是计数和分组的常用工具。

**初始化**：

```python
empty = {}                                   # 空字典
bases = {"A": 1, "T": 2, "G": 3, "C": 4}
kwargs = dict(A=1, T=2)                      # 关键字参数，键都是字符串
pairs = dict([("A", 1), ("T", 2)])           # 由键值对列表创建
zipped = dict(zip("ATGC", [1, 2, 3, 4]))     # 与 zip 配合

zeros = dict.fromkeys("ATGC", 0)             # {'A': 0, 'T': 0, 'G': 0, 'C': 0}
squares = {x: x * x for x in range(4)}       # 字典推导式
```

`{}` 是空**字典**，空集合要写 `set()`。`dict.fromkeys(keys, value)` 会给每个键设置同一个默认值，如果默认值是列表这类可变对象，**所有键会共享同一个列表**，需要各自独立时应改用推导式 `{k: [] for k in keys}`。

**常用方法**：

| 方法 / 操作 | 作用 |
| --- | --- |
| `d[k]` | 按键取值，键不存在报 `KeyError` |
| `d.get(k, default)` | 按键取值，键不存在返回 `default`（默认 `None`），**不会插入** |
| `d[k] = v` | 新增或覆盖键值 |
| `d.setdefault(k, default)` | 键存在则返回原值；不存在则插入 `default` 并返回它 |
| `k in d` | 判断键是否存在，比 `in d.keys()` 更直接 |
| `d.pop(k[, default])` | 删除并返回键 `k` 的值，不存在时可返回 `default`，否则报 `KeyError` |
| `d.popitem()` | 删除并返回最后一组键值对（后进先出） |
| `del d[k]`、`d.clear()` | 删除单个键、清空字典 |
| `keys()`、`values()`、`items()` | 返回键、值、键值对视图，可遍历，随字典变化而更新 |
| `update(other)` | 用另一个字典或键值对更新当前字典，已存在的键会被覆盖 |
| `copy()` | 返回浅拷贝 |

两个字典还可以用 **`d1 | d2`** 合并成新字典（Python 3.9+，右侧同名键覆盖左侧），`d1 |= d2` 则原地更新 `d1`；`{**d1, **d2}` 也能达到合并的效果。

<div class="py-run" data-py-run data-title="dict：统计碱基次数">
<script type="text/x-python">
seq = "ATGCGTAC"
counts = {}
for base in seq:
    counts[base] = counts.get(base, 0) + 1
print(counts)
for base, n in counts.items():
    print(base, n, end="; ")
print()
</script>
</div>

<div class="py-run" data-py-run data-title="dict：查找、更新与合并">
<script type="text/x-python">
counts = {"A": 2, "T": 2, "G": 2, "C": 2}
print(counts.get("N", 0), "N" in counts)
counts.setdefault("A", 100)
print(counts["A"])
counts.update({"N": 1})
print(counts.pop("N"), list(counts.keys()))
print(counts | {"N": 5})
print({**counts, "C": 9}["C"])
print(counts)
</script>
</div>

`counts.get("N", 0)` 返回 `0` 但没有把 `"N"` 加进字典，所以 `"N" in counts` 是 `False`；`setdefault("A", 100)` 发现键已存在，直接返回原来的 `2`，不会覆盖；`pop` 删除 `"N"` 后，字典又回到四个碱基；`counts | {"N": 5}` 生成新字典，原 `counts` 不变。字典的变异方法也很多是原地执行，新手最容易犯的错是以为 `get()` 会顺便插入默认值——需要自动插入时用 `setdefault` 或后文的 `defaultdict`。

## set 集合

**特点**：集合是**无序、元素唯一**的可变容器，元素必须可哈希。它基于哈希表实现，**自动去重**，判断元素是否存在平均 O(1)，并支持交集、并集、差集、对称差等集合运算。集合**不支持下标和切片**，遍历顺序也不保证（字符串每次运行时的哈希值还可能不同），因此不要按 `set` 的输出顺序写逻辑。

如果需要一个不可变、可哈希的集合（例如作为字典的键），用 **`frozenset`**：它不能增删元素，可以参与集合运算，并可作为 `dict` 的键或另一个 `set` 的元素。

**初始化**：

```python
empty = set()                       # 空集合，不能写 {}（那是空字典）
bases = {"A", "T", "G"}
from_list = set([1, 2, 2, 3])      # {1, 2, 3}，重复元素被去掉
from_str = set("ATGCGTAC")         # {'A', 'T', 'G', 'C'}

# 集合推导式
gc_bases = {ch for ch in "ATGCGTAC" if ch in "GC"}   # {'G', 'C'}
frozen = frozenset([1, 2, 3])
```

**常用方法**：

| 方法 | 作用 |
| --- | --- |
| `add(x)` | 添加一个元素，已存在时不变 |
| `remove(x)` | 删除元素 `x`，不存在报 `KeyError` |
| `discard(x)` | 删除元素 `x`，不存在也不报错 |
| `pop()` | 删除并返回任意一个元素，空集合报 `KeyError` |
| `update(other)` | 添加另一个可迭代对象中的全部元素 |
| `union(other)` | 并集，返回新集合，等价于 <code>s &#124; other</code> |
| `intersection(other)` | 交集，返回新集合，等价于 `s & other` |
| `difference(other)` | 差集（在 `s` 中不在 `other` 中），等价于 `s - other` |
| `symmetric_difference(other)` | 对称差（只在其中一个集合中），等价于 `s ^ other` |
| `issubset(other)`、`issuperset(other)` | 子集、超集判断，等价于 `<=`、`>=` |
| `isdisjoint(other)` | 两个集合是否没有公共元素 |

带 `_update` 后缀的方法（如 `intersection_update`、`difference_update`）会直接修改原集合；运算符 `&`、`-`、`^` 两侧都必须是集合，而 `union()` 等方法可以接受任意可迭代对象。

<div class="py-run" data-py-run data-title="set：去重与成员判断">
<script type="text/x-python">
seq = "ATGCGTAC"
bases = set(seq)
print(len(bases), sorted(bases))
print("G" in bases, "N" in bases)
</script>
</div>

<div class="py-run" data-py-run data-title="set：交集、并集、差集与对称差">
<script type="text/x-python">
a = {"gene1", "gene2", "gene3"}
b = {"gene2", "gene3", "gene4"}
print(sorted(a & b))
print(sorted(a | b))
print(sorted(a - b))
print(sorted(a ^ b))
</script>
</div>

<div class="py-run" data-py-run data-title="set：增删元素与子集判断">
<script type="text/x-python">
genes = {"gene1", "gene2"}
genes.add("gene3")
genes.update(["gene4", "gene5"])
genes.discard("geneX")
genes.remove("gene3")
print(sorted(genes))
print({"gene1", "gene2"} <= genes)
</script>
</div>

打印集合时用 `sorted(...)` 排序，结果才稳定可复现。`"G" in bases` 是 O(1) 的成员判断；两个集合的交集 `a & b`、并集 `a | b`、差集 `a - b`、对称差 `a ^ b` 都返回新集合，原集合不变。

## array 数组（选读）

**特点**：`array` 是标准库 `array` 模块提供的**紧凑数值数组**，所有元素必须是同一种类型，类型由创建时的 **typecode** 指定。它像 C++ 的 `vector<T>`，按索引和切片访问与列表类似，也可以追加、删除、反转，但内存占用比装 Python 整数的列表小得多，适合保存大量统一类型的数值，如测序质量值、坐标、温度序列等。

需要注意，`array` 只负责“紧凑地存”，**不支持 NumPy 那样的逐元素向量化运算**：`array("i", [1, 2]) * 2` 是重复整个数组得到 `[1, 2, 1, 2]`，不是把每个数乘 2。真正要做矩阵和数值计算，还是用 NumPy 或 pandas。

常见 typecode 如下，具体字节数可以通过数组的 `itemsize` 查看，通常与 C 编译器一致：

| typecode | C 类型 | 常见说明 | 示例 |
| --- | --- | --- | --- |
| `'b'`、`'B'` | signed / unsigned char | 1 字节整数 | 小范围整数 |
| `'h'`、`'H'` | short | 通常 2 字节 | 质量值等 |
| `'i'`、`'I'` | int | 通常 4 字节 | 常用整数 |
| `'q'`、`'Q'` | long long | 8 字节 | 大整数、坐标 |
| `'f'` | float | 通常 4 字节 | 单精度浮点 |
| `'d'` | double | 通常 8 字节 | 双精度浮点，常用 |

**初始化**：

```python
from array import array

nums = array("i", [10, 20, 30])          # 整数数组
gc = array("d", [0.42, 0.58, 0.50])      # 双精度浮点数组
empty = array("i")                       # 空数组
zeros = array("d", [0.0]) * 5            # 重复得到 5 个 0.0
from_range = array("q", range(5))        # 0..4 的 64 位整数
```

第一个参数是 typecode 字符串，第二个参数是列表、可迭代对象或 bytes 等初始数据。元素类型不匹配会报错，例如往 `'i'` 数组里 `append("40")` 或 `append(3.14)` 会报 `TypeError`。

**常用方法**：

| 方法 / 属性 | 作用 |
| --- | --- |
| `append(x)`、`extend(iterable)` | 末尾追加一个 / 一批同类型元素 |
| `insert(i, x)`、`pop([i])`、`remove(x)` | 插入、删除并返回、按值删除第一个 `x` |
| `index(x)`、`count(x)` | 第一次出现的下标、出现次数 |
| `reverse()` | 原地反转 |
| `tolist()` | 转回普通 Python 列表 |
| `tobytes()`、`frombytes()` | 与字节串相互转换（注意字节序） |
| `typecode`、`itemsize` | 类型代码、每个元素占用的字节数 |
| `len(a)`、`a[i]`、`a[a:b]` | 长度、索引、切片，用法与列表相同 |

切片赋值和 `+` 拼接要求两边类型一致，例如 `nums[0:2] = array("i", [28, 42])`；`a[a:b]` 切片返回新的 `array`。

<div class="py-run" data-py-run data-title="array：创建、修改与切片赋值">
<script type="text/x-python">
from array import array
scores = array("i", [30, 41, 38, 35])
scores.append(40)
scores[1] = 42
print(list(scores), len(scores), scores.typecode, scores.itemsize)
scores[0:2] = array("i", [28, 42])
print(list(scores))
</script>
</div>

<div class="py-run" data-py-run data-title="array：删除、查找与浮点数组">
<script type="text/x-python">
from array import array
scores = array("i", [28, 42, 38, 35])
scores.extend([36, 39])
print(scores.pop(), list(scores))
scores.remove(38)
print(scores.index(35), scores.count(42), list(scores))
gc = array("d", [0.42, 0.58, 0.50])
print(round(sum(gc) / len(gc), 4), gc.tolist())
print(array("i", [1, 2]) * 2)
</script>
</div>

`itemsize` 在常见平台上是 `4`，表示每个 `'i'` 元素占 4 字节；第二段示例的最后一行输出 `array('i', [1, 2, 1, 2])`，印证了 `*` 是重复而不是逐元素相乘。

## collections （选读）

`collections` 是标准库中的一个模块，提供了一批针对特定任务优化的容器，它们大多继承自内置的 `dict`、`tuple` 等类型。实际使用前先导入：

```python
from collections import Counter, defaultdict, deque, namedtuple, OrderedDict
```

下面介绍最常用的五个，每个同样按“特点、初始化、常用方法”来看。

### Counter：计数器

**特点**：`Counter` 是 `dict` 的子类，用来统计**可哈希元素出现的次数**。键是元素，值是计数；访问不存在的元素返回 `0`，不会像普通字典那样报 `KeyError`（也不会像 `defaultdict` 那样自动插入）。计数场景下比手写 `d.get(x, 0) + 1` 更简洁。

**初始化**：

```python
from collections import Counter

empty = Counter()                             # 空计数器
c = Counter("ATGCGTAC")                       # 从字符串统计每个字符
words = Counter(["gene", "rna", "gene"])      # 从列表统计
given = Counter({"A": 2, "T": 1})             # 从映射复制计数
kw = Counter(A=2, T=1)                        # 用关键字指定计数
```

**常用方法**：

| 方法 | 作用 |
| --- | --- |
| `most_common(n)` | 返回出现次数最多的前 `n` 个元素及其计数，省略 `n` 时全部按次数降序返回 |
| `elements()` | 按计数重复产出元素（顺序不保证），计数为负数的元素不会产出 |
| `total()` | 返回所有计数之和（Python 3.10+） |
| `update(iterable)` | 用新元素或另一个计数器的值**累加**计数 |
| `subtract(iterable)` | 减去元素计数，可能得到 0 或负数 |
| `clear()` | 清空所有计数 |

`Counter` 还支持 `+`、`-`、`&` 等算术运算（如 `c1 + c2` 对应位置计数相加，只保留正计数），并且像普通字典一样拥有 `keys()`、`values()`、`items()`、`get()` 等方法。

### defaultdict：带默认值的字典

**特点**：`defaultdict` 是 `dict` 的子类，构造时接收一个**默认工厂函数**。用 `d[key]` 访问不存在的键时，它会调用工厂生成一个默认值、插入该键并返回；用 `d.get(key)` 或 `key in d` 则**不会**触发自动创建。它省去了 `setdefault` 的重复写法，适合按类别分组、累加等任务。

**初始化**：

```python
from collections import defaultdict

groups = defaultdict(list)          # 缺失的键默认得到空列表
counts = defaultdict(int)           # 缺失的键默认得到 0（int() 返回 0）
custom = defaultdict(lambda: 0.0)   # 自定义工厂：缺失的键默认得到 0.0
with_data = defaultdict(list, {"kinase": ["gene1"]})
```

第一个参数必须是可调用对象（如 `int`、`list`）或 `None`；写 `defaultdict(0)` 是不行的，因为 `0` 不能调用。传入普通字典作为第二个参数可以带初始数据。

**常用方法**：`defaultdict` 继承 `dict` 的全部方法（`get`、`update`、`items`、`pop` 等），额外的成员是属性 `default_factory`（保存构造时传入的工厂）。注意用 `d[key]` 取值会**插入新键**，只想查看而不修改时用 `d.get(key)`。

### deque：双端队列

**特点**：`deque` 是双端队列，在**左右两端添加或删除元素都是 O(1)**，而按索引访问中间元素较慢（O(n)）；它支持长度上限 `maxlen`，达到上限后从另一端插入会自动挤掉旧元素。`deque` **不支持切片**，需要切片时先转成列表。它常用于广度优先搜索的队列、滑动窗口、保留最近若干条记录等场景。

**初始化**：

```python
from collections import deque

empty = deque()                     # 空双端队列
q = deque([1, 2, 3])                # 从列表创建
chars = deque("ATGC")               # deque(['A', 'T', 'G', 'C'])
window = deque(maxlen=3)            # 只保留最近 3 个元素
last = deque([1, 2, 3], maxlen=2)   # 自动只保留 [2, 3]
```

**常用方法**：

| 方法 | 作用 |
| --- | --- |
| `append(x)`、`appendleft(x)` | 在右端 / 左端添加元素 |
| `pop()`、`popleft()` | 删除并返回右端 / 左端的元素 |
| `extend(iterable)`、`extendleft(iterable)` | 在右端 / 左端批量添加，注意 `extendleft` 会让元素顺序反过来 |
| `rotate(n)` | 循环移动 `n` 步，正数向右转，负数向左转 |
| `clear()`、`copy()` | 清空、浅拷贝 |
| `count(x)`、`index(x)`、`remove(x)` | 计数、查找下标、删除第一个 `x` |
| `maxlen` | 长度上限，未设置时为 `None` |

`dq[0]`、`dq[-1]` 可以访问两端元素，`len(dq)` 和 `for x in dq` 也照常可用；超出 `maxlen` 时从另一端插入会自动丢弃最旧的元素，`dq.appendleft(x)` 会挤掉右端。

### namedtuple：带字段名的元组

**特点**：`namedtuple` 是一个**工厂函数**，调用后生成一个新的 `tuple` 子类。它的实例像元组一样不可变、可迭代、可解包、可索引，同时还能用字段名访问属性；相比自己写类，它适合表示字段固定、没有复杂行为的轻量记录。元组本身可哈希（字段值都可哈希时），所以 `namedtuple` 实例也可以作为字典的键。

**初始化**：

```python
from collections import namedtuple

Point = namedtuple("Point", ["x", "y"])          # 字段名列表
Gene = namedtuple("Gene", "name length gc")      # 也可以用空格分隔的字符串

p = Point(3, 5)                                  # 按位置传参
g = Gene("ATGC", 4, 0.5)                         # Gene(name='ATGC', length=4, gc=0.5)
g2 = Gene(name="ATGG", length=4, gc=0.5)         # 也可以按字段名传参
```

**常用方法 / 属性**：

| 方法 / 属性 | 作用 |
| --- | --- |
| `g.name`、`g[0]` | 按字段名或位置访问，字段名优先用于可读性 |
| `g._fields` | 字段名元组，如 `('name', 'length', 'gc')` |
| `g._asdict()` | 转换成普通字典 |
| `g._replace(**kwargs)` | 返回替换了指定字段的新实例，原实例不变 |
| `Gene._make(iterable)` | 类方法，从可迭代对象创建实例 |
| `g.count(x)`、`g.index(x)` | 继承自元组的统计与查找方法 |

因为本质是元组，`g.name = "x"` 会报 `AttributeError`；需要修改字段就用 `_replace()` 接住新实例。字段名不能以下划线开头，也不能和 Python 关键字冲突或重复。需要类型注解时，标准库 `typing.NamedTuple` 是另一种常见写法。

### OrderedDict：记录顺序的字典

**特点**：`OrderedDict` 是 `dict` 的子类，专门维护键的插入顺序。普通 `dict` 从 Python 3.7 起也保证插入顺序，因此多数时候直接用 `dict` 即可；`OrderedDict` 额外提供 `move_to_end()`、`popitem(last=False)` 等操作，并且**两个 `OrderedDict` 比较时会把顺序算进去**（而 `OrderedDict` 与普通 `dict` 比较时仍不看顺序）。需要把顺序本身当作数据语义时再考虑它。

**初始化**：

```python
from collections import OrderedDict

od = OrderedDict()                               # 空的有序字典
od = OrderedDict([("A", 1), ("T", 2), ("G", 3)]) # 由键值对序列创建
od2 = OrderedDict(A=1, T=2)                      # 关键字参数
ordered = OrderedDict(sorted({"T": 2, "A": 1}.items()))   # 按某种规则排好序再创建
```

**常用方法**：继承字典的 `keys()`、`values()`、`items()`、`get()`、`update()`、`pop()` 等；额外常用：

| 方法 | 作用 |
| --- | --- |
| `move_to_end(key, last=True)` | 把键 `key` 移到末尾，`last=False` 时移到开头 |
| `popitem(last=True)` | 删除并返回末尾的键值对，`last=False` 时删除并返回开头的键值对 |
| `reversed(od)` | 按键的逆序迭代 |

`od["A"] = 10` 修改已有键的值**不会**改变它原来的位置；只有删除后重新插入或调用 `move_to_end` 才会改变顺序。

下面按结构分成五小段，每段都可以单独运行，方便对照记忆。

<div class="py-run" data-py-run data-title="collections.Counter">
<script type="text/x-python">
from collections import Counter
counts = Counter("ATGCGTAC")
print(counts.most_common(2))
print(counts["N"], sorted(counts.elements()))
print(counts.total())
</script>
</div>

<div class="py-run" data-py-run data-title="collections.defaultdict">
<script type="text/x-python">
from collections import defaultdict
groups = defaultdict(list)
for gene, role in [("gene1", "kinase"), ("gene2", "ligase"), ("gene3", "kinase")]:
    groups[role].append(gene)
print(dict(groups))
print(groups["other"])
</script>
</div>

<div class="py-run" data-py-run data-title="collections.deque">
<script type="text/x-python">
from collections import deque
dq = deque([1, 2, 3], maxlen=3)
dq.append(4)
dq.appendleft(0)
print(list(dq), dq.popleft(), dq.pop())
dq2 = deque([1, 2, 3])
dq2.rotate(1)
print(list(dq2))
</script>
</div>

<div class="py-run" data-py-run data-title="collections.namedtuple">
<script type="text/x-python">
from collections import namedtuple
Gene = namedtuple("Gene", ["name", "length", "gc"])
g = Gene("ATGC", 4, 0.5)
print(g.name, g[1], g._asdict())
print(g._replace(gc=0.75))
</script>
</div>

<div class="py-run" data-py-run data-title="collections.OrderedDict">
<script type="text/x-python">
from collections import OrderedDict
od = OrderedDict([("A", 1), ("T", 2), ("G", 3)])
od.move_to_end("A")
print(list(od.items()), od.popitem(last=False))
</script>
</div>

对 `defaultdict` 执行 `groups["other"]` 时，它生成了 `[]` 并插入了 `"other"` 键，之后 `list(groups.keys())` 就会多出这个键——这正是它与 `get()` 的区别。`deque` 一旦超过 `maxlen=3` 就会自动挤掉另一端的元素；`namedtuple` 的 `_replace` 返回新实例；`OrderedDict.move_to_end("A")` 把 `"A"` 移到末尾后，`popitem(last=False)` 删除的是排在最前面的 `"T"`。

## 类型拷贝与转换

实际处理数据时，容器常需要换一种形式：从文件读出的每一行是 `list`，按名字查就要转成 `dict`；要去重就转成 `set`；要保存成固定记录就转成 `tuple`。这一节先看常见容器之间的转换，再讲复制容器时浅拷贝和深拷贝的区别。

### 常用类型转换

| 目标 | 写法 | 示例 | 结果与说明 |
| --- | --- | --- | --- |
| `list` | `list(x)` | `list("ATGC")` | `['A', 'T', 'G', 'C']`；字符串拆成单个字符，`dict` 取的是键 |
| `tuple` | `tuple(x)` | `tuple([3, 1, 2])` | `(3, 1, 2)`；把任意序列固定下来 |
| `set` | `set(x)` | `set([3, 1, 3, 2])` | `{1, 2, 3}`；自动去重，顺序不保证 |
| `dict` | `dict(pairs)` | `dict([("A", 3), ("T", 5)])` | `{'A': 3, 'T': 5}`；每个元素必须是长度为 2 的键值对 |
| `dict` | `dict(zip(keys, values))` | `dict(zip(["A", "T"], [3, 5]))` | 两个等长序列按位置配对，短的先结束 |
| `array` | `array("i", nums)` | `array("i", [30, 41])` | `array('i', [30, 41])`；需先 `from array import array` |
| `str` | `"分隔符".join(chars)` | `"-".join(["A", "T", "G"])` | `A-T-G`；元素必须都是字符串 |

几个容易忽略的点：

- **转换大多会新建容器**，原来的 `list`、`tuple`、`dict` 不受影响；`dict(pairs)` 和 `dict(zip(...))` 也是新建字典。
- **方向要看清**：`list(d)` 得到的是键列表，`list(d.items())` 才得到 `(键, 值)` 元组列表；`list("ATGC")` 是四个单字符，不是 `["ATGC"]`。
- **转 `set` 会丢顺序**，别把去重结果直接当有序列表用；需要排序时再套一层 `sorted()`。
- **数字列表不能直接 `join()`**，要先逐个转成字符串：`",".join(map(str, nums))`；反过来把字符串列表批量转数字写 `[int(x) for x in strs]`。键值互换常用 `{v: k for k, v in d.items()}`。

<div class="py-run" data-py-run data-title="转换：创建 list、tuple、set 与 dict">
<script type="text/x-python">
seq = "ATGCGTAC"
print(list(seq))                   # 字符串 → 字符列表
print(tuple(["geneA", 1024, 0.8])) # 列表 → 元组
print(set(seq))                    # 去重，顺序不定
print(dict([("A", 3), ("T", 5)]))  # 键值对 → 字典
bases = ["A", "T", "G"]
counts = [3, 5, 2]
print(dict(zip(bases, counts)))    # 两个列表配对
</script>
</div>

<div class="py-run" data-py-run data-title="转换：dict 与 list 互转">
<script type="text/x-python">
counts_dict = {"A": 3, "T": 5}
print(list(counts_dict))           # 只取键
print(list(counts_dict.items()))   # 键值对列表
print(dict(counts_dict.items()))   # 再转回字典
</script>
</div>

<div class="py-run" data-py-run data-title="转换：拼接字符串与 array">
<script type="text/x-python">
from array import array
bases = ["A", "T", "G"]
counts = [3, 5, 2]
print("-".join(bases))
print(",".join(map(str, counts)))
print(array("i", counts))
print(list(array("i", counts)))
</script>
</div>

### 浅拷贝与深拷贝

把一个变量赋给另一个变量只是加了别名，两个名字指向同一个对象；想得到独立容器就要**拷贝**。但拷贝有深浅之分，区别在于“容器里装的可变对象”要不要一起复制。

`a.copy()`、`a[:]`、`copy.copy(a)` 都是**浅拷贝**：它们创建新的外层容器，但新容器里的元素仍是原来那些对象。如果元素本身是 `list`、`dict`、`set` 这样的可变对象，那么两份容器就共享它们。先单独看“别名”本身的效果：

<div class="py-run" data-py-run data-title="别名：两个名字指向同一个对象">
<script type="text/x-python">
original = [["A", 1], ["T", 2]]
alias = original
original.append(["G", 3])
print(alias)
print(original is alias)
</script>
</div>

再和浅拷贝、深拷贝对比：

<div class="py-run" data-py-run data-title="浅拷贝与深拷贝">
<script type="text/x-python">
import copy
original = [["A", 1], ["T", 2]]
shallow = original.copy()
deep = copy.deepcopy(original)
original[0][1] = 99
original.append(["G", 3])
print("shallow:", shallow)
print("deep:", deep)
print(original[0] is shallow[0], original[0] is deep[0])
</script>
</div>

运行后：

- `alias` 和 `original` 是同一个列表，`original is alias` 为 `True`，追加的元素两边都看得到；
- `shallow` 看不到新追加的 `["G", 3]`，因为外层是新列表；但能看到内层的 `99`，因为 `original[0]` 和 `shallow[0]` 是同一个对象（`is` 判断输出 `True`）；
- `deep` 完全不受影响，内层也是新对象（`is` 判断输出 `False`）。

<figure class="doc-figure doc-figure--diagram">
  <img src="./copy-depth.svg" alt="浅拷贝与深拷贝对比：浅拷贝的新外层列表共享原来的内层列表，深拷贝的外层和内层都是新对象" width="720" height="340" loading="lazy">
  <figcaption>浅拷贝只复制外层容器，内层可变对象仍共享；深拷贝递归复制每一层，得到完全独立的数据。</figcaption>
</figure>

各容器常见的浅拷贝写法：

| 类型 | 浅拷贝写法 |
| --- | --- |
| `list` | `a.copy()`、`a[:]`、`list(a)` |
| `dict` | `d.copy()`、`dict(d)` |
| `set` | `s.copy()`、`set(s)` |
| `deque` | `dq.copy()`、`deque(dq)` |
| `array` | `arr[:]`、`copy.copy(arr)`（没有 `copy()` 方法） |
| 任意容器 | `copy.copy(x)`，统一接口 |

如果容器里全是不可变值（数字、字符串、不可变的元组），浅拷贝用起来就和“完全独立”差不多：改其中一个位置是**重新绑定**，不会影响另一个列表里的元素。例如 `backup = nums.copy(); backup[0] = 99; backup.append(4)`，`nums` 仍是 `[1, 2, 3]`。真正需要小心的是嵌套了可变对象的情况，字典也一样：

<div class="py-run" data-py-run data-title="字典的浅拷贝与深拷贝">
<script type="text/x-python">
import copy
cfg = {"name": "geneA", "tags": ["kinase", "human"]}
shallow = cfg.copy()
deep = copy.deepcopy(cfg)
cfg["tags"].append("reviewed")
cfg["length"] = 1024
print(cfg)
print(shallow)
print(deep)
print(cfg["tags"] is shallow["tags"], cfg["tags"] is deep["tags"])
</script>
</div>

`cfg["length"] = 1024` 只出现在 `cfg` 里，因为外层字典是新的；但 `cfg["tags"].append(...)` 会同时出现在 `cfg` 和 `shallow` 中，因为 `tags` 指向同一个列表。`deep` 则两处都看不到变化。

**深拷贝**用 `copy.deepcopy(x)`：它不只复制外层，还会递归地复制里面所有的列表、字典、集合等可变对象，因此修改副本的任何一层都不会影响原对象。代价是更慢、更占内存，而且只应在确实需要完全独立的数据时使用。几点补充：

- 深拷贝只复制可变对象；数字、字符串这类不可变对象直接共享，不会带来副作用。
- 同一次 `deepcopy` 调用内部会记住已经复制的对象：如果原结构里 `[a, a]` 两处指向同一个列表，深拷贝后两处仍指向同一个**新**列表，而不是被拆成两个。
- `deepcopy` 能处理循环引用，例如列表里装着自己；手写递归复制则容易死循环。
- 只有两层时也可以手写：二维列表用 `[row[:] for row in matrix]` 复制每一行，比 `matrix.copy()` 多复制了这一层，也比 `deepcopy` 更直观。

| 方式 | 写法 | 外层 | 内层的可变对象 | 适用场景 |
| --- | --- | --- | --- | --- |
| 别名 | `b = a` | 同一个对象 | 同一个对象 | 有意共享同一份数据 |
| 浅拷贝 | `a.copy()`、`a[:]`、`copy.copy(a)` | 新对象 | 共享 | 元素都是不可变值，或明确要共享内层 |
| 深拷贝 | `copy.deepcopy(a)` | 新对象 | 递归复制的新对象 | 嵌套可变数据，需要完全独立 |

## 怎么选

| 需求 | 推荐类型 |
| --- | --- |
| 固定字段的记录，不想定义一个类 | `namedtuple`，简单时用 `tuple` |
| 需要频繁增删改的有序序列 | `list` |
| 按键查找、计数、分组 | `dict`；计数用 `Counter`，分组用 `defaultdict` |
| 去重、成员判断、集合运算 | `set`；不可变版本用 `frozenset` |
| 两端频繁进出、滑动窗口 | `deque` |
| 大量同类型数值、在意内存 | `array.array`；数值计算用 NumPy |

## 小结

- `list` 有序可变、元素类型任意；`tuple` 有序不可变，适合固定记录和解包；两者都支持索引和切片。
- `dict` 是键值映射，键必须可哈希且唯一，3.7+ 保持插入顺序；`get()` 不插入默认值，`setdefault()` 会。
- `set` 元素唯一且无序，元素必须可哈希，适合去重和交集、并集、差集运算；不可变版本是 `frozenset`。
- `array.array` 存放同类型数值，更省内存，但不支持向量化运算；`collections` 中的 `Counter`、`defaultdict`、`deque`、`namedtuple`、`OrderedDict` 分别解决计数、分组、双端操作、轻量记录和顺序敏感场景。
- 可变对象的赋值是别名不是复制；`copy()` 和切片只是浅拷贝，`sort()`、`append()`、`update()` 等原地方法返回 `None`，别把返回值赋回去。
- 容器之间常用 `list()`、`tuple()`、`set()`、`dict()`、`array()` 转换，`"".join()` 把字符串列表拼回文本；转换通常创建新容器，转 `set` 会丢失顺序。
- 浅拷贝（`copy()`、切片、`copy.copy()`）只复制外层，内层可变对象仍共享；`copy.deepcopy()` 递归复制，嵌套数据完全独立。

数据类型和容器已经就绪。下一篇 1.7 学习函数，把反复使用的逻辑封装成可调用的代码块。

## 【名词解释】

**1.** 可变对象与不可变对象

??? question "名词解释 1 参考答案"
    **可变对象**：创建后可以原地修改内容、而对象本身不变的对象，例如 `list`、`dict`、`set`、`array.array`、`deque`。对可变对象的原地修改会通过所有指向它的名字看到；可变对象通常不可哈希，不能作为 `dict` 的键或 `set` 的元素。

    **不可变对象**：创建后其保存的元素引用不能改变，任何“修改”运算都会生成新对象并重新绑定变量，例如 `int`、`float`、`str`、`tuple`、`frozenset`。元素都可哈希的不可变对象本身也可哈希，可以作为字典的键。

    需要注意的是，**元组的不可变只到“引用”这一层**：`t = ([1, 2],)` 中不能把 `t[0]` 换成别的对象，但仍可以执行 `t[0].append(3)` 修改里面的列表，只是这样的元组不再可哈希。另外，`a += b` 对列表是原地扩展，对元组和字符串则是生成新对象后重新绑定。

**2.** 浅拷贝与深拷贝

??? question "名词解释 2 参考答案"
    **浅拷贝**：只复制最外层容器，新建一个容器对象，里面的元素仍然是原容器中元素的引用。因此修改副本外层（增删元素、替换某个位置）不会影响原对象；但元素本身是可变对象（如嵌套列表、字典）时，通过副本修改内层会同时影响原对象。常见写法有 `a.copy()`、`a[:]`、`list(a)`、`dict(d)`、`set(s)`、`deque(dq)` 和通用的 `copy.copy(a)`。

    **深拷贝**：递归复制容器以及其中所有可变子对象，得到从外到内都独立的新对象，修改任何一层都不影响原对象，由 `copy.deepcopy(a)` 完成。数字、字符串等不可变对象直接共享；同一次深拷贝中原来指向同一子对象的多处引用，复制后仍指向同一个新副本；它也能处理循环引用。代价是更慢、更占内存，只在嵌套可变数据确实需要完全独立时使用；只有两层时也可以手写 `[row[:] for row in matrix]`。

**3.** 字典类型

??? question "名词解释 3 参考答案"
    **字典（`dict`）**：Python 内置的**键值映射**容器，每个键对应一个值，按键查找的平均复杂度是 O(1)。字典是可变容器，并从 Python 3.7 起保证**按插入顺序遍历**。键必须**可哈希且唯一**，通常使用数字、字符串或只含可哈希元素的元组；值可以是任意类型。

    常用操作中，`d[k]` 在键不存在时抛 `KeyError`；`d.get(k, default)` 返回默认值但**不会插入**新键；`d.setdefault(k, default)` 在键不存在时插入并返回默认值，键已存在则返回原值且不覆盖。字典适合按键查找、计数、分组和建立索引，`collections` 中的 `defaultdict`、`Counter`、`OrderedDict` 都是它的专用扩展。

## 【选择题】

**1.** （多选）关于 Python 数据类型的说法，正确的是？

- A. `list` 和 `tuple` 都是有序序列，都支持索引和切片，区别是 `list` 可变、`tuple` 不可变
- B. `dict` 的键必须可哈希，`list`、`dict`、`set` 都不能作为键
- C. `set` 中的元素唯一，可以用 `s[0]` 取出第一个元素
- D. 元组一旦创建就完全不能修改，`t = ([1, 2],); t[0].append(3)` 会报错
- E. `array.array` 和列表一样可以存放任意类型的元素
- F. `frozenset` 不可变且可哈希，可以作为字典的键

??? question "第 1 题参考答案与解析"
    **A、B、F**。

    - **A 正确**：`list` 和 `tuple` 都按位置索引、支持切片，也都可以存放任意类型、允许重复；`list` 可以原地增删改，`tuple` 不可变。
    - **B 正确**：字典的键必须可哈希，`list`、`dict`、`set` 都是可变对象，不可哈希，作为键会报 `TypeError: unhashable type`。
    - **C 错误**：`set` 无序且不支持下标和切片，`s[0]` 会报 `TypeError`；遍历用 `for x in s`，随机取一个元素用 `s.pop()`。
    - **D 错误**：`tuple` 的不可变是指不能替换元素引用，`t[0]` 这个列表本身仍可以 `append`，不会报错；但含列表的元组不可哈希，不能作字典的键。
    - **E 错误**：`array.array` 只能存放同一种数值类型（由创建时的类型码决定），例如 `array("i", [1, 2, 3])`；它的优势是内存紧凑，不是类型灵活。
    - **F 正确**：`frozenset` 是不可变集合，元素都可哈希时它本身也可哈希，可以作 `dict` 的键或另一个 `set` 的元素。

**2.** 下面代码运行后，输出 `nums[:3]` 的结果是？

```python
nums = [3, 1, 4, 1, 5]
nums.sort(reverse=True)
nums.remove(1)
nums.insert(1, 9)
print(nums[:3])
```

- A. `[5, 4, 3]`
- B. `[5, 9, 4]`
- C. `[5, 9, 4, 3]`
- D. `[9, 4, 3]`

??? question "第 2 题参考答案与解析"
    **B（`[5, 9, 4]`）**。

    逐步跟踪：

    1. `nums.sort(reverse=True)` 原地降序排序：`[5, 4, 3, 1, 1]`；
    2. `nums.remove(1)` 只删除**第一个**等于 `1` 的元素，得到 `[5, 4, 3, 1]`；
    3. `nums.insert(1, 9)` 在索引 1 之前插入 `9`，得到 `[5, 9, 4, 3, 1]`；
    4. 切片 `[:3]` 取下标 0、1、2 三个元素（不含终点 3），即 `[5, 9, 4]`。

    常见错误：以为 `remove(1)` 会删掉所有 `1`；以为 `insert(1, 9)` 是追加到末尾或插到最前；以为切片 `[:3]` 会包含下标 3 的元素而多出 `3`。另外注意 `sort()`、`remove()`、`insert()` 都是原地方法，返回 `None`，不能写 `nums = nums.sort(...)`。

**3.** 下面代码运行后，输出的结果是？

```python
d = {"A": 1, "T": 2}
x = d.get("G", 0)
y = d.setdefault("T", 9)
d["C"] = 3
print(d, x, y)
```

- A. `{'A': 1, 'T': 2, 'G': 0, 'C': 3} 0 2`
- B. `{'A': 1, 'T': 9, 'C': 3} 0 9`
- C. `{'A': 1, 'T': 2, 'C': 3} 0 2`
- D. `{'A': 1, 'T': 2, 'C': 3} 0 9`

??? question "第 3 题参考答案与解析"
    **C（`{'A': 1, 'T': 2, 'C': 3} 0 2`）**。

    - `d.get("G", 0)`：键 `"G"` 不存在，返回默认值 `0`，但 **`get()` 不会把键插入字典**，所以字典里仍然没有 `"G"`，`x` 为 `0`。
    - `d.setdefault("T", 9)`：键 `"T"` 已存在，直接返回原来的值 `2`，**不会覆盖成 `9`**，所以 `y` 为 `2`。如果键不存在，它才会插入并返回默认值。
    - `d["C"] = 3`：新增键 `"C"`；字典从 3.7 起保持插入顺序，新键排在最后，得到 `{'A': 1, 'T': 2, 'C': 3}`。

    误以为 `get()` 会插入默认值会错选 A；误以为 `setdefault()` 会覆盖已有键会错选 B；误以为 `setdefault()` 总是返回传入的默认值会错选 D。

**4.** 下面代码运行后，三行 `print` 的输出依次是？

```python
import copy

a = [[1, 2], [3, 4]]
b = a.copy()
c = copy.deepcopy(a)
a[0].append(9)
b.append([5, 6])
print(a, b, c)
```

- A. `[[1, 2, 9], [3, 4]] [[1, 2, 9], [3, 4], [5, 6]] [[1, 2, 9], [3, 4]]`
- B. `[[1, 2, 9], [3, 4]] [[1, 2, 9], [3, 4], [5, 6]] [[1, 2], [3, 4]]`
- C. `[[1, 2, 9], [3, 4]] [[1, 2], [3, 4], [5, 6]] [[1, 2], [3, 4]]`
- D. `[[1, 2], [3, 4]] [[1, 2, 9], [3, 4], [5, 6]] [[1, 2], [3, 4]]`

??? question "第 4 题参考答案与解析"
    **B（`[[1, 2, 9], [3, 4]] [[1, 2, 9], [3, 4], [5, 6]] [[1, 2], [3, 4]]`）**。

    关键在于 `b = a.copy()` 只是**浅拷贝**，而 `c = copy.deepcopy(a)` 是**深拷贝**：

    1. `b` 的外层是新列表，但 `b[0]` 与 `a[0]` 指向**同一个内层列表**；`c` 的外层和内层都是新对象，和 `a` 完全独立。
    2. `a[0].append(9)` 修改的是那个共享的内层列表，所以 `a` 和 `b` 的第一个元素都变成 `[1, 2, 9]`；`c` 不受影响，仍是 `[[1, 2], [3, 4]]`。
    3. `b.append([5, 6])` 只修改 `b` 的外层，而 `b` 和 `a` 的外层本来就是两个列表，所以 `a` 没有多出 `[5, 6]`，`b` 变成 `[[1, 2, 9], [3, 4], [5, 6]]`。

    误以为 `copy()` 是深拷贝，会以为 `b[0]` 没被 `9` 影响而错选 C；误以为 `append` 会影响 `a` 会错选 D；误以为 `deepcopy` 也会跟着变会错选 A。可以用 `a[0] is b[0]`（`True`）和 `a[0] is c[0]`（`False`）验证内层是否共享。

## 【代码填空】

读取一个氨基酸序列，用字典统计每个氨基酸出现的次数。核心代码只有一行，只需补全 **1 处 `___`**，其余代码已锁定，补全后运行验证：

<div class="py-run" data-py-run data-title="代码填空：统计氨基酸次数" data-py-answer>
<script type="text/x-python">
seq = "MKTAYIAKQRQISFVKSHFSRQ"
counts = {}
for aa in seq:
    counts[aa] = ___
print(counts)
print(sum(counts.values()), len(counts), counts["A"])
</script>
<script type="text/x-python" data-py-answer>
seq = "MKTAYIAKQRQISFVKSHFSRQ"
counts = {}
for aa in seq:
    counts[aa] = counts.get(aa, 0) + 1
print(counts)
print(sum(counts.values()), len(counts), counts["A"])
</script>
</div>

??? question "代码填空参考答案与解析"
    **答案**：`___` 处填 **`counts.get(aa, 0) + 1`**，完整核心行是：

    ```python
    counts[aa] = counts.get(aa, 0) + 1
    ```

    **思路**：遍历序列中的每个氨基酸 `aa`，要让它的计数加 1。但第一次遇到某个氨基酸时，`counts[aa]` 还不存在，直接写 `counts[aa] = counts[aa] + 1` 会报 `KeyError`。用 `counts.get(aa, 0)` 在键不存在时先取出默认值 `0`，再加 1 写回，就同时完成了“首次出现初始化为 1”和“再次出现累加”两件事。

    **运行结果**：第一行按首次出现的顺序输出 `{'M': 1, 'K': 3, 'T': 1, 'A': 2, 'Y': 1, 'I': 2, 'Q': 3, 'R': 2, 'S': 3, 'F': 2, 'V': 1, 'H': 1}`（也可以按字母顺序输出，字典只保证保持插入顺序）；第二行 `22 12 2`，表示序列长度 22、共有 12 种氨基酸、`"A"` 出现 2 次。

    **其他写法**：

    - `counts[aa] = counts.setdefault(aa, 0) + 1` 也能得到同样结果：`setdefault` 在键不存在时先插入 `0` 并返回它，键存在时返回原值。它比 `get` 更适合后续还要继续使用新键的场景；只是计数时用 `get(key, 0)` 更直观。
    - 如果只是想计数，标准库的 `Counter(seq)` 一行就能完成，并且自带 `most_common()`、`total()` 等方法。但本题要求手写字典统计，核心是理解**“取值前先考虑键不存在怎么办”**，这也是 `dict.get()` 最常见的使用场景。
    - 容易写错的地方：把默认值写成 `counts.get(aa) + 1`（键不存在时 `get` 返回 `None`，`None + 1` 报 `TypeError`）；或直接写 `counts[aa] += 1`（首次访问报 `KeyError`）。