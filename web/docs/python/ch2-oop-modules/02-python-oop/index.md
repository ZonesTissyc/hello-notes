---
comment_id: python-oop
---

# 2.2　Python 面向对象

2.1 建立了面向对象的术语体系：类是模板，对象是实例，属性保存数据，方法描述行为。这一节开始动手写代码：怎样用 `class` 定义类，构造方法 `__init__` 和 `self` 起什么作用，类属性和实例属性有什么区别，怎样用特殊方法实现运算符重载，怎样用继承和 `super()` 复用代码，多态在 Python 里如何体现，以及常被混淆的“重写、重载、运算符重载”。

下面所有例子都围绕一条核心线索：设计一个表示**生物序列**的类。它一开始只有名字和序列，随后逐步长出计算 GC 含量的方法、重载的运算符、子类，以及继承链。

## 类的定义

Python 用关键字 **`class`** 定义类，基本结构如下：

```python
class 类名:
    """类的文档字符串（可选）"""

    类属性 = 值

    def __init__(self, 参数列表):
        self.属性 = 参数

    def 方法名(self, 参数列表):
        方法体
        return 结果
```

- 以 **`class`** 开头，类名后跟冒号，**类体缩进**（约定 4 个空格），缩进结束类体就结束；
- 类名遵循大驼峰命名（PascalCase），如 `Gene`、`SequenceRecord`；
- 类体第一行的字符串是**类的文档字符串**，可用 `Gene.__doc__` 或 `help(Gene)` 查看；
- 直接写在类体中、方法外面的赋值是**类属性**；写在方法里、以 `self.` 开头的赋值是**实例属性**；
- **`__init__`** 是构造方法（更准确地说是初始化方法），创建对象时自动调用；
- 类中的函数叫**方法**，实例方法第一个参数固定写 `self`；除此之外它和普通函数的写法完全一样。

下面定义一个最简的 `Gene` 类，并创建它的一个对象：

<div class="py-run" data-py-run data-title="定义类并创建对象">
<script type="text/x-python">
class Gene:
    """表示一个基因记录。"""

    def __init__(self, name, seq):
        self.name = name
        self.seq = seq.upper()

    def gc(self):
        return sum(ch in "GC" for ch in self.seq) / len(self.seq)

g = Gene("tp53", "atgc")
print(g.name, g.seq, f"{g.gc():.0%}")
print(Gene.__doc__, isinstance(g, Gene))
</script>
</div>

输出两行：`tp53 ATGC 50%` 和 `表示一个基因记录。 True`。`Gene("tp53", "atgc")` 创建对象后，`g.name`、`g.seq` 是对象自己的属性；`g.gc()` 调用方法，`self` 自动绑定到 `g`，所以 `self.seq` 取到的是 `"ATGC"`。

**执行 `class` 语句时发生了什么**：Python 执行类体的语句，收集其中的属性和方法，创建一个**类对象**并绑定到类名 `Gene` 上。此时 `__init__`、`gc` 只是类里的函数，并不会执行；只有调用 `Gene(...)` 创建实例时才会执行 `__init__`。可以直接查看：

```python
print(Gene.gc)          # <function Gene.gc at 0x...>：通过类访问是普通函数
print(g.gc)             # <bound method Gene.gc of <__main__.Gene object ...>>：绑定方法
print(g.__dict__)       # {'name': 'tp53', 'seq': 'ATGC'}
```

`g.gc` 不加括号时是一个**绑定方法对象**（bound method），它把函数 `Gene.gc` 和实例 `g` 绑在一起，调用时自动把 `g` 作为 `self` 传入。所以 `g.gc()` 和 `Gene.gc(g)` 完全等价。

## 构造方法与 self

### `__init__`：创建对象时自动执行

执行 `g = Gene("tp53", "atgc")` 时，Python 在背后完成三步：

1. 调用 `Gene.__new__(Gene)` 创建一个空白的实例；
2. 自动调用 `Gene.__init__(g, "tp53", "atgc")`，把新实例作为 `self`，其余实参依次绑定给 `name`、`seq`；
3. 把初始化好的实例绑定给变量 `g`。

关于 `__init__` 有几点要记住：

- **它不能返回值**：只能隐式返回 `None`，写 `return 1` 会报 `TypeError`；
- **不需要 `new`**：调用类名 `Gene(...)` 就是实例化，这一点和 Java、C++ 不同；
- **属性不用提前声明**：`self.name = name` 第一次赋值就创建了实例属性，Python 不要求类型声明；
- **最好在 `__init__` 里把属性初始化完整**，即使某个属性暂时没有值也写成 `self.note = None`，避免调用其他方法时出现 `AttributeError`；
- 如果类没有定义 `__init__`，实例化时不接收参数，创建出来的对象也没有自定义属性。

### self：当前实例的引用

`self` 是实例方法的**第一个参数**，代表“调用这个方法的那个对象”，由 Python 在调用时自动传入。比如：

```python
def describe(self):
    return f"{self.name}: {len(self.seq)} bp"
```

调用 `g.describe()` 时，`self` 就是 `g`，因此方法里能读到 `g.name`、`g.seq`。同一个方法被不同对象调用时，`self` 指向不同对象，方法就能各自操作自己的数据：

<div class="py-run" data-py-run data-title="self 绑定调用它的对象">
<script type="text/x-python">
class Counter:
    def __init__(self, label):
        self.label = label
        self.count = 0

    def click(self):
        self.count += 1
        return f"{self.label}: {self.count}"

a, b = Counter("A"), Counter("B")
a.click()
print(a.click(), b.click(), Counter.click(b))
</script>
</div>

输出 `A: 2 B: 1 B: 2`。`a.click()` 两次，修改的是 `a.count`；`b.click()` 一次，修改的是 `b.count`；最后一行 `Counter.click(b)` 通过类名调用并手动把 `b` 传给 `self`，效果等同于 `b.click()`，所以输出 `B: 2`。三个调用互不干扰，靠的正是 `self` 指向各自的对象。

初学时的几个高频问题：

- **`self` 不是关键字**，它只是约定俗成的参数名，改成 `this` 语法上也合法，但所有人都写 `self`，不要标新立异；
- **方法内访问属性和其他方法必须写 `self.`**：写 `name` 会去找局部变量或全局变量，报 `NameError: name 'name' is not defined`；写 `gc()` 而不是 `self.gc()` 也是同样的错误；
- **不要把 `self` 当成类**：`self` 是实例，`self.name = name` 只属于当前对象；类属性要写 `类名.属性`；
- Java、C++ 的 `this` 是隐式的，参数列表里看不到；Python 把 `self` 显式写出来，让方法定义看起来和普通函数一致，这是语言风格的差异，不是额外的负担。

## 实例属性与类属性

2.1 已经见过两种属性，这里把规则补全。先看查找顺序：访问 `obj.attr` 时，Python 先在**实例自己的 `__dict__`** 中找，找不到再沿**类和继承链**找。因此三种操作的效果完全不同：

| 写法 | 实际动作 | 影响范围 |
| --- | --- | --- |
| `obj.attr` | 先查实例，再查类 | 只读 |
| `obj.attr = v` | 在实例上新建或修改属性 | 只影响该对象，**遮蔽**同名类属性 |
| `Cls.attr = v` | 修改类属性 | 影响所有没有自己同名属性的实例 |
| `del obj.attr` | 删除实例自己的属性 | 该对象之后重新读到类属性 |

类属性适合放**所有实例共享的值**：常量、默认配置、所有对象共同的状态。典型用法是统计创建了多少个实例：

```python
class Seq:
    count = 0                 # 类属性

    def __init__(self, text):
        self.text = text
        Seq.count += 1        # 修改类属性要写 类名.属性

a, b = Seq("AT"), Seq("GC")
print(Seq.count)              # 2
```

注意这里必须写 `Seq.count += 1`，如果写成 `self.count += 1`，Python 会先读取 `self.count`（读到类属性的 `0`），再在实例上新建一个 `count = 1`，类属性根本没变，最终 `Seq.count` 仍是 `0`。

### 可变类属性的陷阱

类属性只有一份，被所有实例共享。如果类属性是**列表、字典、集合等可变对象**，通过 `self.属性.append(...)`、`update(...)` 这类**原地修改**操作会直接改到共享的那一份，所有实例都会看到变化：

<div class="py-run" data-py-run data-title="可变类属性被所有实例共享">
<script type="text/x-python">
class Gene:
    tags = []                     # 所有实例共享同一个列表

    def __init__(self, name):
        self.name = name
        self.tags.append(name)    # 原地修改类属性

a, b = Gene("TP53"), Gene("BRCA1")
print(a.tags, b.tags, a.tags is b.tags)
</script>
</div>

输出 `['TP53', 'BRCA1'] ['TP53', 'BRCA1'] True`：`a.tags` 和 `b.tags` 指向同一个列表。正确做法是把可变属性放到 `__init__` 里，让每个实例拥有自己的一份：

```python
class Gene:
    def __init__(self, name):
        self.name = name
        self.tags = []            # 每个实例各自新建一个列表
        self.tags.append(name)

a, b = Gene("TP53"), Gene("BRCA1")
print(a.tags, b.tags)             # ['TP53'] ['BRCA1']
```

这和 1.7 里“可变默认参数”的陷阱是同一个道理：**共享的可变对象被原地修改**。记住判断标准——类体中直接写 `tags = []` 是共享的，写在 `__init__` 里 `self.tags = []` 才是每个实例独有的。

## 方法：实例方法、类方法、静态方法、属性

Python 的类里可以定义四种常见的“方法”，区别在于第一个参数和装饰器：

| 类型 | 装饰器 | 第一个参数 | 绑定到 | 典型用途 |
| --- | --- | --- | --- | --- |
| 实例方法 | 无 | `self` | 实例 | 读写实例属性，实现对象的行为 |
| 类方法 | `@classmethod` | `cls` | 类 | 操作类属性；提供替代构造方法 |
| 静态方法 | `@staticmethod` | 无 | 不绑定 | 与类相关但不需要实例和类状态的工具函数 |
| 属性 | `@property` | `self` | 实例 | 把方法当作属性访问，计算派生值或做校验 |

### 类方法：替代构造方法

类方法用 `@classmethod` 装饰，第一个参数是 `cls`，调用时 Python 自动把**类**传进去。它最常见的用途是写一个**替代构造方法**：当数据不是分开的参数，而是来自一行 FASTA 记录、一个字典或一个文件对象时，用类方法负责解析，再调用 `cls(...)` 创建实例：

<div class="py-run" data-py-run data-title="类方法作为替代构造方法">
<script type="text/x-python">
class Gene:
    def __init__(self, name, seq):
        self.name = name
        self.seq = seq

    @classmethod
    def from_fasta(cls, line):
        name, seq = line.split()
        return cls(name, seq)

g = Gene.from_fasta("TP53 ATGC")
print(type(g).__name__, g.name, g.seq)
</script>
</div>

输出 `Gene TP53 ATGC`。`cls` 收到的是 `Gene` 类，`cls(name, seq)` 等价于 `Gene(name, seq)`。用 `cls` 而不是写死 `Gene` 的好处是支持继承：如果有一个子类 `CodingGene(Gene)`，调用 `CodingGene.from_fasta(...)` 时 `cls` 是 `CodingGene`，返回的也是子类实例。类方法也可以被实例调用，但通常都写成 `类名.方法名(...)`。

### 静态方法

静态方法用 `@staticmethod` 装饰，既不接收 `self` 也不接收 `cls`，本质上就是放在类命名空间里的普通函数，通过 `类名.方法名(...)` 调用。它适合放在类旁边、逻辑上属于这个类、但不需要访问实例或类状态的工具函数：

<div class="py-run" data-py-run data-title="静态方法">
<script type="text/x-python">
class Gene:
    @staticmethod
    def is_valid(seq):
        return set(seq.upper()) <= set("ATGC")

print(Gene.is_valid("ATGC"), Gene.is_valid("atxg"))
</script>
</div>

输出 `True False`。`is_valid` 只依赖传入的 `seq`，写成普通模块函数也可以；放进类里是为了在命名上归属于 `Gene`，调用时一眼能看出它和基因序列有关。

### @property：把方法当作属性

有时某个值不是直接存储的，而是由其他属性**计算出来**，例如长度由 `seq` 算出、GC 比例由序列内容算出。把它写成方法，调用处要写 `seq.length()`；用 `@property` 装饰后，可以像属性一样写 `seq.length`，不用加括号，同时外部又不能直接给它赋值，相当于只读的计算属性：

<div class="py-run" data-py-run data-title="@property 计算属性">
<script type="text/x-python">
class Seq:
    def __init__(self, seq):
        self.seq = seq

    @property
    def gc(self):
        return sum(ch in "GC" for ch in self.seq) / len(self.seq)

s = Seq("ATGC")
print(s.gc, f"{s.gc:.0%}")
print(Seq.gc)          # property 对象
</script>
</div>

输出 `0.5 50%` 和 `<property object at ...>`。`@property` 常用于：把内部属性保护起来（用 `_seq` 保存，用 `@property` 提供只读访问），或者给出派生值。需要允许赋值和校验时，还可以写 `@gc.setter`，初学阶段了解基本用法即可。

## 特殊方法与运算符重载

### 什么是特殊方法

**特殊方法**（special method）是名字以**双下划线开头和结尾**的方法，例如 `__init__`、`__len__`、`__add__`、`__str__`。它们是 Python 为语言机制预留的“钩子”：不需要直接调用 `s.__len__()`，而是写 `len(s)` 时 Python 自动去调用它。因为名字前后都是双下划线，也叫 **dunder 方法**（dunder method，即 double underscore）。

<figure class="doc-figure doc-figure--diagram">
  <img src="./dunder-methods.svg" alt="特殊方法与语法的对应关系图：len(s) 调用 s.__len__()，s1 + s2 调用 s1.__add__(s2)，print(s) 调用 s.__str__()，a == b 调用 a.__eq__(b)，s[0] 调用 s.__getitem__(0)，for x in s 调用 s.__iter__()" width="720" height="326" loading="lazy">
  <figcaption>语法是入口，特殊方法是出口：在类里实现对应的特殊方法，对象就能使用对应的语法和内置函数。</figcaption>
</figure>

常用的特殊方法：

| 特殊方法 | 触发写法 | 作用 |
| --- | --- | --- |
| `__init__` | `obj = Cls(...)` | 初始化新实例的属性 |
| `__str__` | `str(obj)`、`print(obj)` | 返回面向用户的字符串 |
| `__repr__` | `repr(obj)`、交互式回显、容器内显示 | 返回面向开发者的明确表示 |
| `__len__` | `len(obj)` | 返回长度，必须是非负整数 |
| `__eq__` | `a == b` | 相等比较，默认比较身份 |
| `__lt__` | `a < b` | 小于比较，排序时使用 |
| `__add__` | `a + b` | 加法或拼接 |
| `__radd__` | `a + b`（`a` 未实现时） | 右操作数版本的加法 |
| `__getitem__` | `obj[key]` | 下标或切片访问 |
| `__setitem__` | `obj[key] = value` | 下标赋值 |
| `__contains__` | `x in obj` | 成员判断 |
| `__iter__` | `for x in obj`、`iter(obj)` | 返回迭代器 |
| `__call__` | `obj(args)` | 让实例像函数一样可调用 |
| `__enter__` / `__exit__` | `with obj:` | 上下文管理器 |

### `__str__` 与 `__repr__`

两个方法都返回字符串，用途不同：

- **`__str__`**：给**用户**看的可读表示。`print(obj)`、`str(obj)`、f-string 里的 `{obj}` 都调用它；如果类没有定义 `__str__`，会退而使用 `__repr__` 的结果。
- **`__repr__`**：给**开发者**看的明确表示，最好能看出对象的类型和构造它需要的值。`repr(obj)`、交互式环境的回显、以及把对象放进列表/字典后打印容器时，调用的都是 `__repr__`。

<div class="py-run" data-py-run data-title="__str__ 与 __repr__">
<script type="text/x-python">
class Gene:
    def __init__(self, name, length):
        self.name = name
        self.length = length

    def __repr__(self):
        return f"Gene({self.name!r}, {self.length})"

    def __str__(self):
        return f"{self.name} ({self.length} bp)"

g = Gene("TP53", 1182)
print(g)
print([g])
</script>
</div>

输出两行：

```text
TP53 (1182 bp)
[Gene('TP53', 1182)]
```

第一行 `print(g)` 用 `__str__`，读起来自然；第二行打印列表，列表里的元素展示用的是 `__repr__`，一眼能看出这是 `Gene` 对象以及它的构造参数。**实践建议**：每个自定义类至少定义 `__repr__`，方便调试；需要友好的显示时再补充 `__str__`。

### 运算符重载

**运算符重载**（operator overloading）是指让自定义类的对象也能使用 `+`、`-`、`*`、`==`、`<`、`[]`、`len()` 等运算符和内置操作，做法就是实现对应的特殊方法。例如定义 `__add__` 后，`a + b` 会自动调用 `a.__add__(b)`。

<div class="py-run" data-py-run data-title="用 __len__ 和 __str__ 接入 len() 与 print()">
<script type="text/x-python">
class Seq:
    def __init__(self, text):
        self.text = text

    def __len__(self):
        return len(self.text)

    def __str__(self):
        return f"Seq({self.text})"

s = Seq("ATGC")
print(len(s), str(s), s)
</script>
</div>

输出 `4 Seq(ATGC) Seq(ATGC)`：`len(s)` 找到 `s.__len__()`，`str(s)` 和 `print(s)` 找到 `s.__str__()`。继续为 `Seq` 实现 `__add__` 和 `__eq__`，就能支持拼接和按值比较：

<div class="py-run" data-py-run data-title="用 __add__ 与 __eq__ 重载 + 和 ==">
<script type="text/x-python">
class Seq:
    def __init__(self, text):
        self.text = text

    def __add__(self, other):
        return Seq(self.text + other.text)

    def __eq__(self, other):
        return isinstance(other, Seq) and self.text == other.text

a = Seq("AT") + Seq("GC")
print(a.text, a == Seq("ATGC"), a == Seq("AT"))
</script>
</div>

输出 `ATGC True False`。`Seq("AT") + Seq("GC")` 调用左边对象的 `__add__`，返回一个**新的** `Seq` 对象，原来的两个对象没有被修改；`a == Seq("ATGC")` 调用 `__eq__` 按 `text` 比较。`__eq__` 里先用 `isinstance` 判断类型再访问 `other.text`，这样 `a == "ATGC"` 会正常得到 `False`，而不是抛出 `AttributeError`。

再补充一个细节：如果 `a` 没有实现 `__add__`（或返回 `NotImplemented`），Python 会尝试调用右操作数的**反射版本** `b.__radd__(a)`。因此字符串在左边时 `"5'-" + seq` 也能工作：

<div class="py-run" data-py-run data-title="__radd__ 处理左操作数不支持的情况">
<script type="text/x-python">
class Tag:
    def __init__(self, text):
        self.text = text
    def __radd__(self, other):
        return str(other) + self.text

print("序列: " + Tag("ATGC"))
</script>
</div>

输出 `序列: ATGC`。`"序列: "` 是 `str`，它的 `__add__` 不认识 `Tag`，于是 Python 反过来调用 `Tag.__radd__("序列: ")`，把左边的值当作 `other` 传进来。

关于运算符重载的边界：

- **只能为自定义类重载，不能修改内置类型的运算规则**，比如不能让 `int` 的 `+` 变成拼接；
- **不能发明新的运算符符号**，只能实现已有运算符对应的特殊方法；
- 常见的还有 `__sub__`、`__mul__`、`__truediv__`、`__lt__`、`__le__`、`__getitem__`、`__call__`，命令 `import operator; dir(operator)` 可以看到它们对应的函数名；
- **`__eq__` 与 `__hash__`**：类定义了 `__eq__` 却没定义 `__hash__` 时，Python 会把 `__hash__` 设为 `None`，对象不能再放进 `set` 或作为字典键；需要哈希时应当同时实现 `__hash__`；
- **重载要符合直觉**：`+` 应表示某种“相加/拼接”，比较应满足传递性，返回新对象而不是偷偷修改原对象。

## 继承与 super()

### 定义子类

**继承**的写法是在类名后的括号里写父类：`class 子类(父类):`。子类自动拥有父类的属性和方法（通过查找链访问，而不是复制一份），还可以新增方法、重写方法、增加自己的属性。子类表达的是“**是一种**”（is-a）关系：`DNASequence` 是一种 `Sequence`。

<figure class="doc-figure doc-figure--diagram">
  <img src="./inheritance-super.svg" alt="继承与 super() 示意图：父类 Seq 定义 __init__ 和 describe()；子类 DNASequence 没有写 __init__，直接沿用父类构造方法并新增 reverse_complement()；子类 CodingSeq 重写 __init__，通过 super().__init__(seq) 先初始化父类部分再设置 protein；底部给出 MRO 顺序 CodingSeq → Seq → object" width="720" height="386" loading="lazy">
  <figcaption>子类可以完全不写 <code>__init__</code>，直接沿用父类的；需要自己的属性时重写 <code>__init__</code>，并在开头用 <code>super().__init__(...)</code> 先完成父类部分的初始化。</figcaption>
</figure>

先看一个不写 `__init__` 的子类，它直接沿用父类的构造方法，只新增一个自己的方法：

<div class="py-run" data-py-run data-title="子类继承父类方法并新增方法">
<script type="text/x-python">
class Sequence:
    def __init__(self, seq):
        self.seq = seq.upper()
    def length(self):
        return len(self.seq)

class DNASequence(Sequence):
    def reverse_complement(self):
        table = str.maketrans("ATGC", "TACG")
        return self.seq.translate(table)[::-1]

d = DNASequence("atgc")
print(d.seq, d.length(), d.reverse_complement())
print(isinstance(d, Sequence), issubclass(DNASequence, Sequence))
</script>
</div>

输出 `ATGC 4 GCAT True True`。`DNASequence` 里只写了一个新方法 `reverse_complement`，但 `DNASequence("atgc")` 依然能调用父类的 `__init__` 把序列转成大写，`d.length()` 也能在父类找到。最后一行说明 `d` 既是 `DNASequence` 的实例，也是 `Sequence` 的实例；`issubclass` 用来判断类与类的继承关系。

`isinstance(obj, 类)` 会沿着继承链判断，比 `type(obj) is 类` 更常用：后者只看最具体的类型，子类实例会得到 `False`。

### 方法重写与 super()

**重写**（override）是子类定义一个与父类**同名**的方法，覆盖父类的实现。当子类实例调用这个方法时，Python 沿继承链查找，先找到子类的版本并执行。如果子类想既有自己的逻辑、又复用父类的逻辑，就用 **`super()`** 访问父类（严格说是方法解析顺序中的下一个类）的方法：

<div class="py-run" data-py-run data-title="重写方法与 super() 调用父类实现">
<script type="text/x-python">
class Seq:
    def __init__(self, seq):
        self.seq = seq.upper()
    def describe(self):
        return f"Seq({self.seq})"

class CodingSeq(Seq):
    def __init__(self, seq, protein):
        super().__init__(seq)          # 先初始化父类部分
        self.protein = protein         # 再设置自己的属性
    def describe(self):
        return super().describe() + f" -> {self.protein}"

print(CodingSeq("atg", "M").describe())
</script>
</div>

输出 `Seq(ATG) -> M`。这个例子包含两个关键点：

- **`CodingSeq` 重写了 `__init__`**：它比父类多一个 `protein` 参数，必须先调用 `super().__init__(seq)` 让父类把 `self.seq` 设好，再执行 `self.protein = protein`。如果忘了 `super().__init__(seq)`，`self.seq` 就不存在，后面调用 `describe()` 会报 `AttributeError: 'CodingSeq' object has no attribute 'seq'`。
- **`CodingSeq` 重写了 `describe`**：用 `super().describe()` 拿到父类拼好的前半段，再拼接自己的内容。`super()` 会直接绑定给当前对象 `self`，所以父类方法里访问的也是同一个实例。

Python 3 中的 `super()` 不需要参数，它会根据定义所在的类和当前实例自动确定要查找的位置；旧写法 `super(CodingSeq, self).__init__(seq)` 是它的等价形式，现在不必再写。注意 `super()` 不是“调用父类”那么简单——它按 **MRO** 查找下一个类，在多继承时尤其重要。

### 多继承与 MRO（选读）

Python 支持多继承：`class C(A, B):`。当多个父类有同名方法时，Python 按 **MRO**（Method Resolution Order，方法解析顺序）从左到右查找，可以用 `类名.__mro__` 或 `类名.mro()` 查看，它是一份由子类到父类、最后到 `object` 的线性顺序：

```python
class A:
    def who(self):
        return "A"

class B(A):
    pass

class C(A):
    pass

class D(B, C):
    pass

print(D.__mro__)
# (<class '__main__.D'>, <class '__main__.B'>, <class '__main__.C'>, <class '__main__.A'>, <class 'object'>)
```

MRO 由 C3 线性化算法生成，保证子类在父类之前、同一父类在多继承中只出现一次，`super()` 正是沿着 MRO 逐步调用的。多继承最常见的用途是 **Mixin（混入类）**：写一个只提供某项小功能的类，再让目标类把它混入，例如给数据类混入 `JSONMixin` 获得 `to_json()` 方法。

多继承容易让继承链变得复杂，能用单继承和组合解决的问题就不要用多继承；Java 采用单继承加接口，C++ 多继承需要用虚基类处理菱形继承的二义性，Python 用 MRO 统一解决。2.3 会讲“组合优于继承”的设计思想。

## 多态与鸭子类型

**多态**（polymorphism）是指**同一个方法调用，作用在不同类的对象上，产生不同的行为**。调用方只写一次 `obj.describe()`，不用判断对象到底是哪个类，具体执行哪个版本由对象自己决定。

<figure class="doc-figure doc-figure--diagram">
  <img src="./polymorphism-duck.svg" alt="多态的两种做法示意图：左侧鸭子类型中 show(obj) 调用 obj.describe()，Gene 与 Protein 没有共同父类也能各自实现；右侧抽象基类 Molecule(ABC) 用 @abstractmethod 声明 formula()，子类 DNA 实现后可以实例化，子类 Sugar 未实现时实例化会抛 TypeError" width="720" height="314" loading="lazy">
  <figcaption>鸭子类型“看方法不看类型”，代码灵活、无需事先约定；抽象基类把接口写进代码，由 Python 在实例化时强制检查。</figcaption>
</figure>

### 鸭子类型

Python 的多态不要求类之间有任何继承关系。**鸭子类型**（duck typing）的说法是：“如果它走起路来像鸭子、叫起来像鸭子，那它就是鸭子。”意思是调用方只关心对象**有没有需要的方法**，不关心它属于哪个类：

<div class="py-run" data-py-run data-title="鸭子类型：同一接口，不同实现">
<script type="text/x-python">
class Gene:
    def describe(self):
        return "基因：DNA 片段"

class Protein:
    def describe(self):
        return "蛋白质：氨基酸链"

def show(obj):
    print(obj.describe())

for item in (Gene(), Protein()):
    show(item)
</script>
</div>

输出：

```text
基因：DNA 片段
蛋白质：氨基酸链
```

`Gene` 和 `Protein` 没有任何共同父类，但都有 `describe()` 方法，所以都能传给 `show()`。Python 里大量内置函数都基于这种约定：`len(obj)` 只要能调用 `__len__()`，`for x in obj` 只要实现了 `__iter__()`，把自己写的类接入这些语法，就自动融入了整个语言生态。

鸭子类型的代价是**错误暴露得晚**：如果某个对象漏写了 `describe()`，要到运行时调用才报 `AttributeError`。当你希望在开发阶段就约束接口时，就该用抽象基类。

### 抽象基类（abc）

标准库的 `abc` 模块提供 **抽象基类**（Abstract Base Class，ABC）：用 `ABC` 作为基类，用 `@abstractmethod` 标记**子类必须实现**的方法。抽象基类本身不能实例化，缺少抽象方法的子类也不能实例化，问题在创建对象时立刻暴露：

<div class="py-run" data-py-run data-title="抽象基类约束子类接口">
<script type="text/x-python">
from abc import ABC, abstractmethod

class Molecule(ABC):
    @abstractmethod
    def formula(self):
        pass

class Water(Molecule):
    def formula(self):
        return "H2O"

print(Water().formula())
# Molecule() 或未实现 formula() 的子类，实例化时都会抛 TypeError
</script>
</div>

输出 `H2O`。如果尝试 `Molecule()`，会报 `TypeError: Can't instantiate abstract class Molecule...`。抽象基类适合定义公共接口、写框架和供多人协作的库；日常小代码用鸭子类型即可，不必每个类都套 ABC。

## 重写、重载与运算符重载（必考）

这三个词在中文里只差一个字，含义完全不同，是考试最常设陷阱的地方。

### 三个概念

- **重写（override）**：发生在**子类与父类之间**。子类定义了与父类同名的方法，覆盖父类的实现，运行时根据对象的实际类型调用相应版本。Python 完全支持，2.2 前面 `CodingSeq.describe` 重写 `Seq.describe` 就是例子。
- **重载（overload）**：通常指**方法重载**或**函数重载**——在同一作用域内定义多个同名函数/方法，**参数个数或类型不同**，由编译器（C++、Java）在调用时根据实参挑选匹配的版本。**Python 不支持这种方法重载**：类体里写两个同名的 `def`，后一个会直接覆盖前一个，只保留最后一个。
- **运算符重载**：为自定义类型规定已有运算符的含义，例如让 `Seq + Seq` 表示序列拼接。Python 支持，通过实现 `__add__` 等特殊方法完成。Java 不支持运算符重载，C++ 用 `operator+` 成员函数或友元函数实现。

### 为什么 Python 没有方法重载

Python 是动态类型语言，方法调用时不做编译期的参数类型匹配：同一个函数体可以对任意类型生效（例如 `add(a, b)` 里的 `+` 既能加数字也能拼字符串）。因此方法只按**名字**绑定，类体中后定义的同名方法会直接替换先定义的，调用时永远只有最后一个生效：

<div class="py-run" data-py-run data-title="同名方法只保留最后一个定义">
<script type="text/x-python">
class Tool:
    def area(self, r):
        return 3.14 * r * r
    def area(self, w, h):
        return w * h

t = Tool()
print(t.area(3, 4))
# t.area(2)  → TypeError: area() missing 1 required positional argument: 'h'
</script>
</div>

输出 `12`。类里虽然写了两个 `area`，但第一个已经被第二个覆盖；调用 `t.area(2)` 并不会“匹配到一个参数的版本”，而是报缺少 `h`。

### Python 的替代写法

需要“一个名字处理不同情况”时，Python 用下面这些方式代替方法重载：

| 需求 | 替代写法 | 示例 |
| --- | --- | --- |
| 参数可以省略 | 默认参数 | `def area(self, a, b=None)` |
| 参数个数不定 | `*args`、`**kwargs` | `def add_all(self, *nums)` |
| 按参数类型分派 | `isinstance` 判断，或 `functools.singledispatchmethod` | 见下方 |
| 关键字选项 | 仅限关键字参数 | `def fetch(self, *, verbose=False)` |
| 支持运算符 | 特殊方法 | `__add__`、`__radd__`、`__eq__`、`__lt__` |

**默认参数**适合参数个数不同、语义相近的情况：

<div class="py-run" data-py-run data-title="默认参数代替重载">
<script type="text/x-python">
class Shape:
    def area(self, a, b=None):
        if b is None:              # 只传一个参数：按圆计算
            return 3.14 * a * a
        return a * b               # 传两个参数：按矩形计算

s = Shape()
print(round(s.area(2), 2), s.area(3, 4))
</script>
</div>

输出 `12.56 12`。调用者仍然写同一个方法名 `area`，区别由参数个数决定。

**`functools.singledispatchmethod`**（Python 3.8+）按**第一个参数的类型**分派到不同的实现，是最接近“按类型重载”的写法：

<div class="py-run" data-py-run data-title="singledispatchmethod 按类型分派">
<script type="text/x-python">
from functools import singledispatchmethod

class Formatter:
    @singledispatchmethod
    def show(self, value):
        return f"其他: {value}"
    @show.register
    def _(self, value: int):
        return f"整数: {value}"
    @show.register
    def _(self, value: str):
        return f"文本: {value}"

print(Formatter().show(3), Formatter().show("ATGC"), Formatter().show([1, 2]))
</script>
</div>

输出 `整数: 3 文本: ATGC 其他: [1, 2]`。`@singledispatchmethod` 修饰的 `show` 是**默认实现**，`@show.register` 把带类型注解的具体版本注册进去；调用时按第一个参数（`self` 之后的值）的实际类型选择。注意 `bool` 是 `int` 的子类，`show(True)` 会匹配 `int` 版本。

### 三者对比

| 对比项 | 重写（override） | 方法重载（overload） | 运算符重载 |
| --- | --- | --- | --- |
| 发生位置 | 子类和父类之间 | 同一类或同一作用域内多个同名成员 | 自定义类与运算符、内置函数之间 |
| 区分依据 | 对象的实际类型（运行时） | 参数的个数或类型（编译期） | 运算符与操作数的类型（运行时） |
| Python 是否支持 | 支持 | **不支持**，后定义的同名方法覆盖前者 | 支持，实现特殊方法即可 |
| 典型例子 | 子类重写 `describe()` | Java 中 `add(int, int)` 与 `add(double, double)` | `__add__`、`__len__`、`__eq__` |

## 与 Java、C++ 的几个易错差异

- **没有 `new`**：`g = Gene("TP53")` 就是实例化；Java、C++ 要写 `new`。
- **构造方法叫 `__init__`，父类构造要显式调用**：Java 的 `super(...)`、C++ 的初始化列表在 Python 里写成 `super().__init__(...)`。
- **没有编译期方法重载**：Python 的同名方法直接覆盖，要用默认参数、`*args` 或 `singledispatchmethod` 替代；运算符重载则用特殊方法。
- **没有 `private`/`protected` 关键字**：`_` 开头约定内部使用，`__` 开头触发名称改写，都是约定而不是编译期强制。
- **对象清理不靠 `__del__`**：`__del__` 的调用时机由垃圾回收决定，不适合释放文件、连接等资源；应使用 `with` 语句和上下文管理器（`__enter__`/`__exit__`），后续会细讲。

## 小结

| 主题 | 关键写法 | 要点 |
| --- | --- | --- |
| 类定义 | `class Gene:` + 缩进 | 类名大驼峰；类体创建类对象；`__doc__` 存文档字符串 |
| 构造与 self | `def __init__(self, ...)`、`self.属性 = 值` | 实例化时自动调用；`__init__` 不能返回值；`self` 是调用方法的实例，必须显式写出 |
| 属性 | 实例属性 vs 类属性 | 实例属性各自一份；类属性共享，通过 `类名.属性` 修改；可变类属性不要共享 |
| 方法类型 | `@classmethod`、`@staticmethod`、`@property` | 类方法收到 `cls`，常做替代构造；静态方法无绑定；property 像属性一样访问 |
| 特殊方法 | `__str__`、`__repr__`、`__len__`、`__add__`、`__eq__` | 语法触发自动调用；`__str__` 面向用户，`__repr__` 面向开发者；`__eq__` 与 `__hash__` 联动 |
| 继承与 super | `class 子类(父类):`、`super().__init__(...)` | 子类复用并扩展父类；重写方法后用 `super().方法()` 复用父类实现；查找顺序看 MRO |
| 多态 | 鸭子类型、`abc.ABC` + `@abstractmethod` | 同一接口不同实现；鸭子类型看方法不看类型；ABC 在实例化时强制检查接口 |
| 重写 / 重载 | `override` / `overload` / 运算符重载 | 重写是子类覆盖父类（支持）；方法重载按参数区分（Python 不支持）；运算符重载用特殊方法（支持） |

学完这一节，你已经能定义类、创建对象、通过继承复用代码、用特殊方法让对象接入 Python 的语法体系。下一节暂别“类”的细节，看看软件工程里另外几种重要思想：函数式编程、响应式编程与组合式设计。

## 【名词解释】

**1.** 构造方法、`self`、`super()`

??? question "名词解释 1 参考答案"
    **构造方法**：创建对象时自动调用的特殊方法，Python 中写作 `__init__(self, ...)`，负责初始化实例属性；对象本身由 `__new__` 创建，`__init__` 必须返回 `None`，不能写 `return 值`。执行 `g = Gene("TP53", "ATGC")` 时先创建空白实例，再自动调用 `Gene.__init__(g, "TP53", "ATGC")`，最后把实例绑定给 `g`。如果类没有定义 `__init__`，就沿用父类（最终是 `object`）的。

    **`self`**：实例方法的第一个参数，代表调用该方法的那个对象，由 Python 自动传入，调用时不用手动写。方法内部访问属性和调用其他方法都必须写 `self.属性`、`self.方法()`。`self` 不是关键字，只是约定名；它不是类，而是实例，因此不同对象调用同一方法时 `self` 指向各自的对象。`g.gc()` 等价于 `Gene.gc(g)`。

    **`super()`**：返回继承链中下一个类（MRO 中排在当前类之后的类）的代理对象，用来调用父类的方法。最常见的是子类重写 `__init__` 时写 `super().__init__(...)` 初始化父类部分，或在重写方法里用 `super().describe()` 复用父类实现。Python 3 可以写不带参数的 `super()`，等价于旧写法 `super(当前类, self)`。

**2.** 继承、方法重写、多态

??? question "名词解释 2 参考答案"
    **继承**：在已有类（父类、基类）的基础上定义新类（子类），写法 `class 子类(父类):`。子类自动拥有父类的属性和方法（通过查找链访问），可以新增成员、重写方法，表达“是一种”（is-a）关系。`isinstance(子类实例, 父类)` 和 `issubclass(子类, 父类)` 都为 `True`。Python 支持多继承，方法查找顺序由 MRO 决定。

    **方法重写（override）**：子类定义与父类同名的方法，覆盖父类的实现。通过子类实例调用时优先执行子类的版本；若仍需父类逻辑，可在子类方法中用 `super().方法名(...)` 调用。重写发生在子类与父类之间，是运行时的机制，Python 直接支持。

    **多态**：同一个方法调用作用在不同类型的对象上，产生不同的行为，调用方只依赖接口而不关心具体类型。Python 的支持方式有两种：一是鸭子类型，不要求共同父类，只要对象具备所需方法即可；二是继承并重写父类方法，或用 `abc.ABC` 加 `@abstractmethod` 声明接口并由子类实现。例如不同序列类都实现 `describe()`，循环调用 `item.describe()` 时各自输出自己的描述。

**3.** 特殊方法（魔术方法）与运算符重载

??? question "名词解释 3 参考答案"
    **特殊方法（魔术方法、dunder 方法）**：名字以双下划线开头和结尾的方法，如 `__init__`、`__len__`、`__str__`、`__repr__`、`__add__`、`__eq__`、`__getitem__`、`__iter__`。它们由 Python 的语法和内置函数自动调用，不需要显式写 `obj.__len__()`，而是写 `len(obj)`；`s1 + s2` 调用 `s1.__add__(s2)`，`print(s)` 调用 `s.__str__()`，`for x in s` 调用 `s.__iter__()`。

    **运算符重载**：为自定义类的对象定义已有运算符或内置操作的含义，做法是实现对应的特殊方法。例如实现 `__add__` 后两个 `Seq` 对象可以用 `+` 拼接并返回新对象，实现 `__eq__` 后 `==` 按内容比较，实现 `__len__` 后支持 `len()`。Python 的运算符重载有边界：不能改变内置类型（如 `int`、`str`）的运算规则，也不能创造新的运算符符号。二元运算左操作数不支持时会尝试右操作数的反射方法，如 `__radd__`；定义 `__eq__` 而未定义 `__hash__` 时实例不可哈希。

**4.** 鸭子类型与抽象基类

??? question "名词解释 4 参考答案"
    **鸭子类型（duck typing）**：Python 动态类型下的多态方式，不检查对象的类型，只关心它有没有被调用的方法和属性——“走起来像鸭子、叫起来像鸭子，就是鸭子”。例如函数里写 `obj.describe()`，任何实现了 `describe()` 的对象都可以传入，不需要继承共同的父类；`len(obj)`、`for x in obj` 也只要求对象实现 `__len__()`、`__iter__()`。优点是灵活、解耦；缺点是错误要到运行时才能发现。

    **抽象基类（ABC）**：用标准库 `abc` 的 `ABC` 作为基类、用 `@abstractmethod` 标记抽象方法所定义的类。它不能直接实例化，子类必须实现全部抽象方法，否则实例化时抛 `TypeError`，从而把接口约束放在代码里并在开发阶段就暴露问题。适合定义公共接口、框架和多人协作的库。抽象基类仍需被继承，而鸭子类型不需要，两者都能实现多态。

## 【选择题】

**1.** 关于 `__init__` 与 `self`，下列说法正确的是？

- A. `__init__` 负责创建对象，返回值就是新创建的对象
- B. 实例化 `g = Gene()` 时，`Gene.__init__` 会把新对象作为 `self` 自动传入
- C. `self` 是 Python 的关键字，不能换成别的名字
- D. 在实例方法内部可以直接写 `name` 访问 `self.name`

??? question "第 1 题参考答案与解析"
    **B**。

    - **A 错误**：创建对象的是 `__new__`，`__init__` 只负责初始化属性，而且必须返回 `None`，写 `return 对象` 会报 `TypeError`。
    - **B 正确**：执行 `g = Gene()` 时先创建空白实例，再自动调用 `Gene.__init__(g)`，新实例作为第一个参数 `self` 传入，最后把实例赋给 `g`。
    - **C 错误**：`self` 不是关键字，只是所有 Python 程序员共同遵守的参数命名习惯。
    - **D 错误**：方法内访问实例属性必须写 `self.name`；直接写 `name` 会被当作局部变量或全局变量查找，通常报 `NameError`。

**2.** 下面代码的输出是？

```python
class Seq:
    tags = []
    def __init__(self, name):
        self.name = name
        self.tags.append(name)

a = Seq("A")
b = Seq("B")
print(a.tags, len(a.tags), a.tags is b.tags)
```

- A. `['A'] 1 False`
- B. `['A', 'B'] 2 True`
- C. `['B'] 1 True`
- D. `['A', 'B'] 2 False`

??? question "第 2 题参考答案与解析"
    **B（`['A', 'B'] 2 True`）**。

    `tags = []` 写在类体中，是**类属性**，只有一个列表，被 `a` 和 `b` 共享。`self.tags.append(name)` 没有给 `self.tags` 赋值，而是通过 `a.tags` 找到那个共享列表后**原地修改**：第一次追加 `"A"`，第二次追加 `"B"`，最终共享列表变成 `['A', 'B']`。`a.tags` 和 `b.tags` 指向同一个列表，`is` 比较得到 `True`，长度是 `2`。正确做法是在 `__init__` 里写 `self.tags = []`，让每个实例拥有独立的列表。

**3.** （多选）关于类中的方法，下列说法正确的是？

- A. `@classmethod` 方法的第一个参数是 `cls`，调用时自动收到类本身
- B. 类方法常用来提供替代构造方法，如 `Gene.from_fasta(line)`
- C. `@staticmethod` 方法没有 `self` 和 `cls`，既可通过类调用也可通过实例调用
- D. `@property` 装饰的方法调用时必须写括号，如 `s.gc()`
- E. 类方法内部可以直接访问实例属性 `self.name`

??? question "第 3 题参考答案与解析"
    **A、B、C**。

    - **A 正确**：类方法用 `@classmethod` 装饰，第一个参数 `cls` 由 Python 自动传入，指向调用它的类。
    - **B 正确**：在类方法里写 `return cls(name, seq)`，可以封装从 FASTA 行、字典等数据构造对象的逻辑，且对子类同样适用。
    - **C 正确**：静态方法用 `@staticmethod` 装饰，没有 `self` 或 `cls`，本质上属于类命名空间的普通函数，`Gene.is_valid(...)` 和 `g.is_valid(...)` 都能调用。
    - **D 错误**：`@property` 的意义就是像属性一样访问，写 `s.gc` 而不是 `s.gc()`；加括号反而会报 `TypeError: 'float' object is not callable`（如果它返回数值）。
    - **E 错误**：类方法收到的是 `cls`，没有实例，不能直接访问实例属性；需要访问实例时必须额外接收一个实例参数。

**4.** 下面代码的输出是？

```python
class Word:
    def __init__(self, text):
        self.text = text
    def __add__(self, other):
        return Word(self.text + other.text)
    def __len__(self):
        return len(self.text)
    def __str__(self):
        return self.text

a = Word("AT") + Word("GC")
print(a, len(a))
```

- A. `ATGC 4`
- B. `ATGC 13`
- C. `Word(ATGC) 4`
- D. 报错：类对象不支持 `+` 运算

??? question "第 4 题参考答案与解析"
    **A（`ATGC 4`）**。

    `Word("AT") + Word("GC")` 调用左边对象的 `__add__`，返回一个新的 `Word("ATGC")` 并赋给 `a`；`print(a)` 调用 `__str__` 返回 `"ATGC"`，`len(a)` 调用 `__len__` 返回字符串长度 `4`。如果没有定义这些特殊方法，才会报 `TypeError: unsupported operand type(s) for +: 'Word' and 'Word'`。选项 C 是把 `__repr__` 的默认格式误当成了 `__str__`；选项 B 把对象个数当成了长度。

**5.** 下面代码的输出是？

```python
class Animal:
    def __init__(self, name):
        self.name = name
    def speak(self):
        return "..."
    def intro(self):
        return f"{self.name}: {self.speak()}"

class Dog(Animal):
    def __init__(self, name, breed):
        super().__init__(name)
        self.breed = breed
    def speak(self):
        return "woof"

class Cat(Animal):
    def speak(self):
        return "meow"

print(Dog("Lucky", "Husky").intro(), Cat("Mimi").intro())
```

- A. `Lucky: ...` 和 `Mimi: ...`
- B. `Lucky: woof` 和 `Mimi: meow`
- C. `Lucky: woof` 和 `Mimi: ...`
- D. 报错：`intro` 在子类中没有定义

??? question "第 5 题参考答案与解析"
    **B（`Lucky: woof Mimi: meow`）**。

    `intro` 只在父类 `Animal` 中定义，子类通过继承复用了它；但 `intro` 内部调用 `self.speak()` 时，`self` 分别是 `Dog` 实例和 `Cat` 实例，Python 会先在它们的类中找到各自**重写**的 `speak()`，因此分别返回 `"woof"` 和 `"meow"`。`Dog.__init__` 通过 `super().__init__(name)` 调用父类构造方法设置 `self.name`。这正是继承（复用 `intro`）与多态（同一 `self.speak()` 调用执行不同实现）的组合。

**6.** （多选）关于重写与重载，下列说法正确的是？

- A. 子类定义与父类同名的方法属于重写，Python 支持
- B. 在同一个类里定义两个同名但参数不同的方法可以实现方法重载
- C. Python 中后定义的同名方法会覆盖先定义的方法，只保留最后一个
- D. 默认参数、`*args`、`singledispatchmethod` 可以用来实现类似方法重载的效果
- E. Python 支持通过实现 `__add__` 等特殊方法进行运算符重载
- F. 运算符重载可以修改 `int` 的 `+` 运算规则

??? question "第 6 题参考答案与解析"
    **A、C、D、E**。

    - **A 正确**：重写（override）是子类覆盖父类同名方法，Python 原生支持，必要时用 `super()` 复用父类实现。
    - **B 错误**：Python 不按参数列表分派；同一类中两个 `def area(...)` 后一个会直接覆盖前一个，不是重载。
    - **C 正确**：方法按名字绑定在类上，同名定义只保留最后一个，调用时也只有这一个可用。
    - **D 正确**：默认参数处理“参数可省略”，`*args`/`**kwargs` 处理可变个数，`isinstance` 或 `singledispatchmethod` 按类型分派，都能达到类似重载的效果。
    - **E 正确**：运算符重载在 Python 中就是实现 `__add__`、`__len__`、`__eq__`、`__getitem__` 等特殊方法。
    - **F 错误**：运算符重载只能作用于自定义类的对象，不能修改 `int`、`str` 等内置类型的运算规则，也不能发明新的运算符。

**7.** 关于多态、鸭子类型和抽象基类，下列说法正确的是？

- A. Python 中只有继承自同一个父类的对象才能实现多态
- B. 只要两个类都实现了 `describe()`，没有共同父类也可以传给同一个函数调用 `obj.describe()`
- C. `abc.ABC` 的抽象基类可以直接实例化，只是不能调用抽象方法
- D. 定义了 `__len__` 的自定义类对象可以传给 `len()`

??? question "第 7 题参考答案与解析"
    **B、D**。

    - **A 错误**：Python 的多态不要求共同父类，鸭子类型只要求对象有需要的方法；继承和重写只是实现多态的一种方式。
    - **B 正确**：`Gene`、`Protein` 没有共同基类，只要都有 `describe()`，函数里写 `obj.describe()` 就能对两者工作，这正是鸭子类型。
    - **C 错误**：抽象基类不能直接实例化，调用 `Molecule()` 会抛 `TypeError`；子类没有实现全部抽象方法时同样不能实例化。
    - **D 正确**：`len(obj)` 会调用 `obj.__len__()`，实现 `__len__` 后对象就能支持 `len()`，这也是特殊方法接入 Python 语法的例子。

## 【简答题】

**问题1**：说明 `__init__` 与 `self` 的作用，并描述执行 `g = Gene("TP53", "ATGC")` 时发生了什么。

??? question "问题 1 参考答案"
    **`__init__` 的作用**：构造方法（初始化方法），在对象创建完成后自动调用，负责把传入的参数绑定到实例属性上，建立对象的初始状态。它不能返回值，只能隐式返回 `None`。真正的对象创建由 `__new__` 完成，一般不需要重写。

    **`self` 的作用**：实例方法的第一个参数，代表调用该方法的那个对象，由 Python 自动传入。方法内部必须通过 `self.属性` 访问实例属性、通过 `self.方法()` 调用其他方法；同一个方法被不同对象调用时，`self` 指向不同对象，从而各自操作自己的数据。`self` 是约定名而不是关键字。

    **执行 `g = Gene("TP53", "ATGC")` 的过程**：

    1. 调用 `Gene.__new__` 创建一个新的 `Gene` 实例（还没有自定义属性）；
    2. 自动调用 `Gene.__init__(新实例, "TP53", "ATGC")`，把新实例作为 `self`，`"TP53"` 绑定给 `name`，`"ATGC"` 绑定给 `seq`；
    3. 函数体内执行 `self.name = name`、`self.seq = seq.upper()`，在实例的 `__dict__` 中建立 `name`、`seq` 属性；
    4. `__init__` 返回 `None` 后，把初始化好的实例绑定给变量 `g`。

    之后访问 `g.name` 得到 `"TP53"`，调用 `g.gc()` 时 `self` 就是 `g`。

**问题2**：实例属性和类属性有什么区别？什么是可变类属性的陷阱，如何避免？

??? question "问题 2 参考答案"
    **定义位置与归属不同**：

    - 实例属性通常写在 `__init__` 中，用 `self.属性 = 值` 绑定，属于每个对象自己，每个实例一份，互不影响；
    - 类属性直接写在类体中、方法之外，属于类本身，所有实例共享同一份，适合放常量、默认值、共享状态。

    **访问规则不同**：访问 `obj.attr` 时先查实例自己的 `__dict__`，找不到再查类及继承链。`obj.attr = v` 会在实例上新建或修改属性，从而遮蔽同名的类属性，不影响类和别的实例；只有 `Cls.attr = v` 才修改类属性（如计数器要写 `Cls.count += 1`，写 `self.count += 1` 只会新建实例属性）。

    **可变类属性的陷阱**：如果类属性是列表、字典等可变对象，如 `class Gene: tags = []`，所有实例共享同一个列表；通过 `self.tags.append(x)` 这类原地修改会改动共享列表，所有实例都会看到变化，数据相互“串号”。

    **避免方法**：把可变属性放到 `__init__` 中初始化，写成 `self.tags = []`，让每个实例拥有独立的容器；确实需要共享的不可变常量（数字、字符串、元组）才放在类属性中。这与“可变默认参数”的陷阱本质相同：不要在多个调用或实例之间共享会被原地修改的可变对象。

**问题3**：重写、重载、运算符重载分别是什么？Python 为什么没有方法重载，通常怎样替代？

??? question "问题 3 参考答案"
    **重写（override）**：子类定义与父类同名的方法，覆盖父类的实现。运行时根据对象的实际类型决定调用哪一版，子类可用 `super().方法()` 复用父类逻辑。发生在子类与父类之间，Python 支持。

    **方法重载（overload）**：在同一作用域内定义多个同名函数或方法，参数个数或类型不同，编译期根据实参选择匹配的版本。C++、Java 支持；Python **不支持**，因为 Python 是动态类型语言，调用时不做编译期的参数类型匹配，同名方法只按名字绑定，后定义的会覆盖先定义的，只保留最后一个。

    **运算符重载**：让自定义类的对象支持已有运算符和内置操作，通过实现特殊方法完成（`__add__` 对应 `+`、`__eq__` 对应 `==`、`__len__` 对应 `len()`、`__getitem__` 对应 `[]` 等）。Python 支持，且不能修改内置类型的运算规则、不能发明新运算符。

    **Python 的替代写法**：

    - 参数可以省略：默认参数，`def area(self, a, b=None)`；
    - 参数个数不定：`*args`、`**kwargs`；
    - 按参数类型区分：`isinstance` 判断，或 `functools.singledispatchmethod` 按第一个参数的类型注册不同实现；
    - 不同选项：仅限关键字参数；
    - 运算符行为：实现对应的特殊方法，左操作数不支持时 Python 会尝试右操作数的反射方法 `__radd__` 等。

**问题4**：什么是多态？鸭子类型和抽象基类分别怎样实现多态，各有什么优缺点？

??? question "问题 4 参考答案"
    **多态**：同一方法调用作用在不同类的对象上产生不同行为，调用方只依赖共同的接口（方法名和参数），不关心对象的具体类型。例如循环 `for s in items: print(s.describe())`，只要每个 `s` 都有 `describe()`，就会执行各自类中的实现。

    **鸭子类型**：不要求类之间有继承关系，也不检查类型，只看对象有没有被调用的方法和属性。`Gene`、`Protein` 都实现 `describe()`，就能传给同一个函数。优点是灵活、解耦、代码简洁，内置的 `len()`、迭代等都基于这种约定；缺点是接口没有写进代码，缺少方法时要在运行时才抛 `AttributeError`。

    **抽象基类**：用 `abc.ABC` 作为基类，用 `@abstractmethod` 声明子类必须实现的方法。抽象基类自身不能实例化，子类没有实现全部抽象方法时实例化会抛 `TypeError`，接口约束由解释器在创建对象时强制检查。优点是接口明确、错误提前暴露，适合框架和多人协作的库；缺点是需要事先继承，增加了一层类型约束，灵活性不如鸭子类型。

    两者都能实现多态：需要灵活、解耦的小型代码用鸭子类型；需要强制接口规范、尽早报错时用抽象基类。

## 【代码填空】

**1.** 补全子类构造方法与父类方法调用。需要补全 **2 处 `___`**，使程序输出：

```text
Seq(ATG) -> M
```

其余代码已锁定：

<div class="py-run" data-py-run data-title="代码填空：继承、重写与 super()" data-py-answer>
<script type="text/x-python">
class Seq:
    def __init__(self, seq):
        self.seq = seq.upper()

    def describe(self):
        return f"Seq({self.seq})"

class CodingSeq(Seq):
    def __init__(self, seq, protein):
        ___.__init__(seq)                    # ① 调用父类构造方法
        self.protein = protein

    def describe(self):
        return ___ + f" -> {self.protein}"   # ② 复用父类描述

print(CodingSeq("atg", "M").describe())
</script>
<script type="text/x-python" data-py-answer>
class Seq:
    def __init__(self, seq):
        self.seq = seq.upper()

    def describe(self):
        return f"Seq({self.seq})"

class CodingSeq(Seq):
    def __init__(self, seq, protein):
        super().__init__(seq)
        self.protein = protein

    def describe(self):
        return super().describe() + f" -> {self.protein}"

print(CodingSeq("atg", "M").describe())
</script>
</div>

??? question "代码填空 1 参考答案与解析"
    **两处答案**：

    1. `___.__init__(seq)` 填 **`super()`**：调用父类 `Seq` 的构造方法初始化 `self.seq`，再执行 `self.protein = protein`；
    2. `return ___ + f" -> {self.protein}"` 填 **`super().describe()`**：调用被重写的父类 `describe()`，得到 `"Seq(ATG)"`，再拼接 `" -> M"`。

    完整代码：

    ```python
    class Seq:
        def __init__(self, seq):
            self.seq = seq.upper()

        def describe(self):
            return f"Seq({self.seq})"

    class CodingSeq(Seq):
        def __init__(self, seq, protein):
            super().__init__(seq)
            self.protein = protein

        def describe(self):
            return super().describe() + f" -> {self.protein}"

    print(CodingSeq("atg", "M").describe())
    ```

    **要点**：

    - `cls`/`self` 别混：`super().__init__(seq)` 里不要再手动写 `self`，`super()` 会自动绑定当前对象；写成 `Seq.__init__(self, seq)` 也能工作，但 `super()` 更符合多继承的 MRO 规则。
    - 第一空如果写成 `Seq.__init__(seq)`，会把 `seq` 误当成 `self`，报错；正确是 `super().__init__(seq)` 或 `Seq.__init__(self, seq)`。
    - 第二空如果只写 `self.describe()` 会无限递归，报 `RecursionError`；要复用父类实现必须用 `super().describe()`。
    - `CodingSeq("atg", "M")` 构造时 `seq.upper()` 得到 `"ATG"`，所以输出 `Seq(ATG) -> M`。

**2.** 补全运算符重载。需要补全 **2 处 `___`**，使程序输出：

```text
Seq(ATGC) 4
```

其余代码已锁定：

<div class="py-run" data-py-run data-title="代码填空：运算符重载" data-py-answer>
<script type="text/x-python">
class Seq:
    def __init__(self, text):
        self.text = text

    def __len__(self):
        return len(self.text)

    def ___ (self, other):                     # ① 让 + 可用
        return ___(self.text + other.text)     # ② 返回拼接后的新对象

    def __str__(self):
        return f"Seq({self.text})"

a = Seq("AT") + Seq("GC")
print(a, len(a))
</script>
<script type="text/x-python" data-py-answer>
class Seq:
    def __init__(self, text):
        self.text = text

    def __len__(self):
        return len(self.text)

    def __add__(self, other):
        return Seq(self.text + other.text)

    def __str__(self):
        return f"Seq({self.text})"

a = Seq("AT") + Seq("GC")
print(a, len(a))
</script>
</div>

??? question "代码填空 2 参考答案与解析"
    **两处答案**：

    1. `def ___ (self, other):` 填 **`__add__`**：`+` 运算符会调用左边对象的 `__add__` 方法；
    2. `return ___(self.text + other.text)` 填 **`Seq`**：用拼接后的文本创建一个新的 `Seq` 对象返回，而不是修改原对象。

    完整代码见上方参考答案，输出 `Seq(ATGC) 4`。

    **要点**：

    - 特殊方法名前后各有**两个**下划线，写成一个或漏掉都会让 `+` 找不到方法，报 `TypeError: unsupported operand type(s)`；
    - 第二空不能写 `self` 或 `other`：`self.text + other.text` 是字符串，需要再包成 `Seq`，否则 `a` 只是字符串，`len(a)` 虽仍为 4，但 `print(a)` 输出的是 `ATGC` 而不是 `Seq(ATGC)`；
    - `__add__` 应返回新对象、不修改 `self.text`，保持 `+` 的直觉语义；
    - `len(a)` 调用 `a.__len__()`，`print(a)` 调用 `a.__str__()`，三者配合让自定义对象用起来和内置类型一样自然。

**3.** 补全类方法与类属性。需要补全 **3 处 `___`**，使程序输出：

```text
2 TP53 BRCA1
```

其余代码已锁定：

<div class="py-run" data-py-run data-title="代码填空：类属性与类方法" data-py-answer>
<script type="text/x-python">
class Gene:
    count = 0

    def __init__(self, name):
        self.name = name
        ___.count += 1            # ① 修改共享的类属性

    @___                          # ② 声明类方法
    def from_name(cls, name):
        return ___(name)          # ③ 用类创建实例

a = Gene("TP53")
b = Gene.from_name("BRCA1")
print(Gene.count, a.name, b.name)
</script>
<script type="text/x-python" data-py-answer>
class Gene:
    count = 0

    def __init__(self, name):
        self.name = name
        Gene.count += 1

    @classmethod
    def from_name(cls, name):
        return cls(name)

a = Gene("TP53")
b = Gene.from_name("BRCA1")
print(Gene.count, a.name, b.name)
</script>
</div>

??? question "代码填空 3 参考答案与解析"
    **三处答案**：

    1. `___.count += 1` 填 **`Gene`**：`count` 是类属性，要通过类名修改；写成 `self.count += 1` 会在 `a`、`b` 上各自新建实例属性，`Gene.count` 始终为 `0`；
    2. `@___` 填 **`classmethod`**：把 `from_name` 声明为类方法，第一个参数 `cls` 才会自动收到类；
    3. `return ___(name)` 填 **`cls`**：用当前类创建实例并返回；不要把类名写死成 `Gene`，这样在子类上调用 `from_name` 时也能返回子类实例。

    完整代码（同上），输出 `2 TP53 BRCA1`：创建 `a` 时 `__init__` 把 `Gene.count` 加 1，`Gene.from_name("BRCA1")` 内部调用 `cls(name)` 触发 `__init__` 再加 1；`a.name` 为 `"TP53"`，`b.name` 为 `"BRCA1"`。若把类方法写成普通实例方法，`Gene.from_name("BRCA1")` 会把 `"BRCA1"` 传给 `self`，缺少 `name` 参数而报 `TypeError`。
