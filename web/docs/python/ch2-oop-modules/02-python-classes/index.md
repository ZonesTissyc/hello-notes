---
comment_id: python-oop
---

# 2.2　Python 类与对象

2.1 建立了面向对象的术语体系：类是模板，对象是实例，属性保存数据，方法描述行为。这一节开始动手写代码：怎样用 `class` 定义类，构造方法 `__init__` 和 `self` 起什么作用，类属性和实例属性有什么区别，类方法、静态方法和 `@property` 怎么用，以及怎样通过特殊方法实现运算符重载。继承、`super()`、多态以及重写与重载的辨析放在下一节 2.3。

下面所有例子都围绕一条核心线索：设计一个表示**生物序列**的类，从定义类、初始化属性，到让它支持 `len()`、`+`、`==` 等运算。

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

## 小结

| 主题 | 关键写法 | 要点 |
| --- | --- | --- |
| 类定义 | `class Gene:` + 缩进 | 类名大驼峰；类体创建类对象；`__doc__` 存文档字符串 |
| 构造与 self | `def __init__(self, ...)`、`self.属性 = 值` | 实例化时自动调用；`__init__` 不能返回值；`self` 是调用方法的实例，必须显式写出 |
| 属性 | 实例属性 vs 类属性 | 实例属性各自一份；类属性共享，通过 `类名.属性` 修改；可变类属性不要共享 |
| 方法类型 | `@classmethod`、`@staticmethod`、`@property` | 类方法收到 `cls`，常做替代构造；静态方法无绑定；property 像属性一样访问 |
| 特殊方法 | `__str__`、`__repr__`、`__len__`、`__add__`、`__eq__` | 语法触发自动调用；`__str__` 面向用户，`__repr__` 面向开发者；`__eq__` 与 `__hash__` 联动 |
| 运算符重载 | `__add__`、`__radd__`、`__eq__`、`__len__`、`__getitem__` | 实现特殊方法即支持对应运算符；不能改内置类型、不能发明新运算符 |

学完这一节，你已经能定义类、创建对象、管理实例属性与类属性，并用特殊方法让对象接入 `len()`、`+`、`==` 等 Python 语法。有了这些基础，下一节 2.3 学习类与类之间的关系：继承、`super()`、MRO、多态，以及重写与重载的辨析。

## 【名词解释】

**1.** 构造方法、`self`

??? question "名词解释 1 参考答案"
    **构造方法**：创建对象时自动调用的特殊方法，Python 中写作 `__init__(self, ...)`，负责初始化实例属性；对象本身由 `__new__` 创建，`__init__` 必须返回 `None`，不能写 `return 值`。执行 `g = Gene("TP53", "ATGC")` 时先创建空白实例，再自动调用 `Gene.__init__(g, "TP53", "ATGC")`，最后把实例绑定给 `g`。如果类没有定义 `__init__`，就沿用父类（最终是 `object`）的。

    **`self`**：实例方法的第一个参数，代表调用该方法的那个对象，由 Python 自动传入，调用时不用手动写。方法内部访问属性和调用其他方法都必须写 `self.属性`、`self.方法()`。`self` 不是关键字，只是约定名；它不是类，而是实例，因此不同对象调用同一方法时 `self` 指向各自的对象。`g.gc()` 等价于 `Gene.gc(g)`。

**2.** 实例属性与类属性

??? question "名词解释 2 参考答案"
    **实例属性**：绑定在对象自己身上的属性，通常在 `__init__` 中通过 `self.属性名 = 值` 创建。每个实例各有一份，互不影响；访问 `obj.属性` 时先查实例自己的 `__dict__`。通过实例赋值 `obj.attr = v` 只会在该实例上新建或修改属性，若类中有同名类属性则形成遮蔽。

    **类属性**：直接定义在类体中、方法之外的属性，属于类本身，所有实例共享同一份，可用 `类名.属性` 或 `实例.属性` 访问。修改共享值要写 `类名.属性 = 新值`，通过实例赋值只会新建实例属性。类属性适合放常量和全局共享的数据；如果值是列表、字典等可变对象，会被所有实例共享并可能被原地修改，这类属性应放到 `__init__` 里为每个实例单独创建。

**3.** 类方法、静态方法与 `@property`

??? question "名词解释 3 参考答案"
    **类方法**：用 `@classmethod` 装饰的方法，第一个参数为 `cls`，调用时由 Python 自动传入类本身。既可通过类调用，也可通过实例调用，常用于操作类属性或提供**替代构造方法**，例如 `Gene.from_fasta(line)` 在内部用 `cls(name, seq)` 创建实例，子类调用时返回子类对象。

    **静态方法**：用 `@staticmethod` 装饰的方法，既不接收 `self` 也不接收 `cls`，相当于放在类命名空间里的普通函数。可通过类或实例调用，适合与类逻辑相关但不需要访问实例属性或类属性的工具函数，例如 `Gene.is_valid(seq)`。

    **`@property`**：把方法变成可像属性一样（不加括号）访问的“计算属性”，例如 `seq.gc` 会调用 `@property` 装饰的 `gc` 方法并返回结果。它可以隐藏内部存储细节、提供只读派生值；需要允许赋值和校验时，可以再定义对应的 `@属性名.setter`。

**4.** 特殊方法（魔术方法）与运算符重载

??? question "名词解释 4 参考答案"
    **特殊方法（魔术方法、dunder 方法）**：名字以双下划线开头和结尾的方法，如 `__init__`、`__len__`、`__str__`、`__repr__`、`__add__`、`__eq__`、`__getitem__`、`__iter__`。它们由 Python 的语法和内置函数自动调用，不需要显式写 `obj.__len__()`，而是写 `len(obj)`；`s1 + s2` 调用 `s1.__add__(s2)`，`print(s)` 调用 `s.__str__()`，`for x in s` 调用 `s.__iter__()`。

    **运算符重载**：为自定义类的对象定义已有运算符或内置操作的含义，做法是实现对应的特殊方法。例如实现 `__add__` 后两个 `Seq` 对象可以用 `+` 拼接并返回新对象，实现 `__eq__` 后 `==` 按内容比较，实现 `__len__` 后支持 `len()`。Python 的运算符重载有边界：不能改变内置类型（如 `int`、`str`）的运算规则，也不能创造新的运算符符号。二元运算左操作数不支持时会尝试右操作数的反射方法，如 `__radd__`；定义 `__eq__` 而未定义 `__hash__` 时实例不可哈希。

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

**问题3**：什么是特殊方法（魔术方法）？运算符重载是如何通过特殊方法实现的？请举例说明并指出其边界。

??? question "问题 3 参考答案"
    **特殊方法**：名字以双下划线开头和结尾的方法，如 `__init__`、`__len__`、`__str__`、`__repr__`、`__add__`、`__eq__`、`__getitem__`、`__iter__`。它们由 Python 的语法和内置函数自动调用，不需要写 `obj.__len__()`，而是写 `len(obj)`；`a + b` 调用 `a.__add__(b)`，`print(obj)` 调用 `__str__()`，`for x in obj` 调用 `__iter__()`。

    **运算符重载**：为自定义类定义已有运算符或内置操作的含义，做法是实现对应的特殊方法。例如实现 `__add__` 后两个 `Seq` 对象可以用 `+` 拼接，实现 `__len__` 后可以用 `len()` 求长度，实现 `__eq__` 后 `==` 按自定义规则比较：

    ```python
    class Seq:
        def __init__(self, text):
            self.text = text
        def __add__(self, other):
            return Seq(self.text + other.text)
        def __len__(self):
            return len(self.text)

    a = Seq("AT") + Seq("GC")
    print(a.text, len(a))     # ATGC 4
    ```

    **边界**：① 只能为自定义类实现，不能修改 `int`、`str` 等内置类型的运算规则；② 不能发明新的运算符符号，只能实现已有运算符对应的特殊方法，常用清单可用 `import operator; dir(operator)` 查看；③ `+`、`*` 等二元运算左侧对象未实现时会尝试右侧的反射方法，如 `__radd__`；④ 类定义了 `__eq__` 却没有定义 `__hash__` 时，实例不可哈希，不能放入集合或作为字典键；⑤ 重载语义应符合直觉，通常返回新对象而不是暗中修改原对象。

## 【代码填空】

**1.** 补全类定义、实例化与方法调用。需要补全 **3 处 `___`**，使程序输出：

```text
TP53: 1182 bp
```

其余代码已锁定：

<div class="py-run" data-py-run data-title="代码填空：类、属性与实例方法" data-py-answer>
<script type="text/x-python">
class Gene:
    def __init__(self, name, length):
        ___.name = name            # ① 绑定当前实例的属性
        self.length = length

    def describe(self):
        return f"{self.name}: {___.length} bp"   # ② 访问当前实例的属性

print(Gene(___).describe())                    # ③ 实例化时传入的实参
</script>
<script type="text/x-python" data-py-answer>
class Gene:
    def __init__(self, name, length):
        self.name = name
        self.length = length

    def describe(self):
        return f"{self.name}: {self.length} bp"

print(Gene("TP53", 1182).describe())
</script>
</div>

??? question "代码填空 1 参考答案与解析"
    **三处答案**：

    1. `___.name = name` 填 **`self`**：在 `__init__` 中把形参 `name` 绑定为当前实例的属性；
    2. `{___.length} bp` 填 **`self`**：`describe` 是实例方法，通过 `self.length` 读取调用它的那个对象的属性；
    3. `Gene(___).describe()` 填 **`"TP53", 1182`**：这是传给 `Gene(...)` 的两个实参，依次绑定给 `name` 和 `length`；写成关键字参数 `name="TP53", length=1182` 也正确。

    完整代码：

    ```python
    class Gene:
        def __init__(self, name, length):
            self.name = name
            self.length = length

        def describe(self):
            return f"{self.name}: {self.length} bp"

    print(Gene("TP53", 1182).describe())
    ```

    **要点**：`__init__` 的第一个参数 `self` 指向正在创建的实例，`self.name = name` 左边是实例属性、右边是形参；`describe` 中访问属性也要写 `self.`；类名后加括号就是实例化，`Gene("TP53", 1182)` 创建的对象可以直接调用 `.describe()`。第三空如果只填 `"TP53"` 会报缺少 `length`，漏掉引号或逗号则是 `SyntaxError`。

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
