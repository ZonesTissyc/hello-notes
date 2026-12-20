---
comment_id: python-oop
---

# 2.2　Python 类与对象

2.1 建立了面向对象的术语体系：类是模板，对象是实例，属性保存数据，方法描述行为。这一节开始动手写代码：怎样用 `class` 定义类，构造方法 `__init__` 和 `self` 起什么作用，类属性和实例属性有什么区别，类方法、静态方法和 `@property` 怎么用，以及怎样通过特殊方法实现运算符重载。继承、`super()`、多态以及重写与重载的辨析放在下一节 2.3。

下面所有例子都围绕一条轻松的主线：做一杯奶茶、点一笔订单、拼一个歌单。它们一开始只有简单属性，随后逐步长出方法、重载的运算符和子类。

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
- 类名遵循大驼峰命名（PascalCase），如 `MilkTea`、`Playlist`；
- 类体第一行的字符串是**类的文档字符串**，可用 `MilkTea.__doc__` 或 `help(MilkTea)` 查看；
- 直接写在类体中、方法外面的赋值是**类属性**；写在方法里、以 `self.` 开头的赋值是**实例属性**；
- **`__init__`** 是构造方法（更准确地说是初始化方法），创建对象时自动调用；
- 类中的函数叫**方法**，实例方法第一个参数固定写 `self`；除此之外它和普通函数的写法完全一样。

下面定义一个最简的 `MilkTea` 类，并创建它的一个对象：

<div class="py-run" data-py-run data-title="定义类并创建对象">
<script type="text/x-python">
class MilkTea:
    """一杯奶茶。"""

    def __init__(self, name, sugar):
        self.name = name
        self.sugar = sugar

    def order(self):
        return f"{self.name}（{self.sugar}）"

tea = MilkTea("芋泥波波", "三分糖")
print(tea.name, tea.sugar, tea.order())
print(MilkTea.__doc__, isinstance(tea, MilkTea))
</script>
</div>

输出两行：`芋泥波波 三分糖 芋泥波波（三分糖）` 和 `一杯奶茶。 True`。`MilkTea("芋泥波波", "三分糖")` 创建对象后，`tea.name`、`tea.sugar` 是对象自己的属性；`tea.order()` 调用方法，`self` 自动绑定到 `tea`，所以 `self.name` 取到的是 `"芋泥波波"`。

**执行 `class` 语句时发生了什么**：Python 执行类体的语句，收集其中的属性和方法，创建一个**类对象**并绑定到类名 `MilkTea` 上。此时 `__init__`、`order` 只是类里的函数，并不会执行；只有调用 `MilkTea(...)` 创建实例时才会执行 `__init__`。可以直接查看：

```python
print(MilkTea.order)      # <function MilkTea.order at 0x...>：通过类访问是普通函数
print(tea.order)          # <bound method MilkTea.order of <__main__.MilkTea object ...>>：绑定方法
print(tea.__dict__)       # {'name': '芋泥波波', 'sugar': '三分糖'}
```

`tea.order` 不加括号时是一个**绑定方法对象**（bound method），它把函数 `MilkTea.order` 和实例 `tea` 绑在一起，调用时自动把 `tea` 作为 `self` 传入。所以 `tea.order()` 和 `MilkTea.order(tea)` 完全等价。

## 构造方法与 self

### `__init__`：创建对象时自动执行

执行 `tea = MilkTea("芋泥波波", "三分糖")` 时，Python 在背后完成三步：

1. 调用 `MilkTea.__new__(MilkTea)` 创建一个空白的实例；
2. 自动调用 `MilkTea.__init__(tea, "芋泥波波", "三分糖")`，把新实例作为 `self`，其余实参依次绑定给 `name`、`sugar`；
3. 把初始化好的实例绑定给变量 `tea`。

关于 `__init__` 有几点要记住：

- **它不能返回值**：只能隐式返回 `None`，写 `return 1` 会报 `TypeError`；
- **不需要 `new`**：调用类名 `MilkTea(...)` 就是实例化，这一点和 Java、C++ 不同；
- **属性不用提前声明**：`self.name = name` 第一次赋值就创建了实例属性，Python 不要求类型声明；
- **最好在 `__init__` 里把属性初始化完整**，即使某个属性暂时没有值也写成 `self.note = None`，避免调用其他方法时出现 `AttributeError`；
- 如果类没有定义 `__init__`，实例化时不接收参数，创建出来的对象也没有自定义属性。

### self：当前实例的引用

`self` 是实例方法的**第一个参数**，代表“调用这个方法的那个对象”，由 Python 在调用时自动传入。比如：

```python
def describe(self):
    return f"{self.name}，{self.sugar}"
```

调用 `tea.describe()` 时，`self` 就是 `tea`，因此方法里能读到 `tea.name`、`tea.sugar`。同一个方法被不同对象调用时，`self` 指向不同对象，方法就能各自操作自己的数据：

<div class="py-run" data-py-run data-title="self 绑定调用它的对象">
<script type="text/x-python">
class Counter:
    def __init__(self, label):
        self.label = label
        self.count = 0

    def click(self):
        self.count += 1
        return f"{self.label}: {self.count}"

a, b = Counter("摸鱼"), Counter("学习")
a.click()
print(a.click(), b.click(), Counter.click(b))
</script>
</div>

输出 `摸鱼: 2 学习: 1 学习: 2`。`a.click()` 两次，修改的是 `a.count`；`b.click()` 一次，修改的是 `b.count`；最后一行 `Counter.click(b)` 通过类名调用并手动把 `b` 传给 `self`，效果等同于 `b.click()`，所以输出 `学习: 2`。三个调用互不干扰，靠的正是 `self` 指向各自的对象。

初学时的几个高频问题：

- **`self` 不是关键字**，它只是约定俗成的参数名，改成 `this` 语法上也合法，但所有人都写 `self`，不要标新立异；
- **方法内访问属性和其他方法必须写 `self.`**：写 `name` 会去找局部变量或全局变量，报 `NameError: name 'name' is not defined`；写 `order()` 而不是 `self.order()` 也是同样的错误；
- **不要把 `self` 当成类**：`self` 是实例，`self.name = name` 只属于当前对象；类属性要写 `类名.属性`；
- Java、C++ 的 `this` 是隐式的，参数列表里看不到；Python 把 `self` 显式写出来，让方法定义看起来和普通函数一致，这是语言风格的差异，不是额外的负担。

## 实例属性与类属性（⭐重点）

2.1 已经见过两种属性，这里把规则补全。先看查找顺序：访问 `obj.attr` 时，Python 先在**实例自己的 `__dict__`** 中找，找不到再沿**类和继承链**找。因此三种操作的效果完全不同：

| 写法 | 实际动作 | 影响范围 |
| --- | --- | --- |
| `obj.attr` | 先查实例，再查类 | 只读 |
| `obj.attr = v` | 在实例上新建或修改属性 | 只影响该对象，**遮蔽**同名类属性 |
| `Cls.attr = v` | 修改类属性 | 影响所有没有自己同名属性的实例 |
| `del obj.attr` | 删除实例自己的属性 | 该对象之后重新读到类属性 |

类属性适合放**所有实例共享的值**：常量、默认配置、所有对象共同的状态。典型用法是统计创建了多少个实例：

```python
class Order:
    count = 0                 # 类属性

    def __init__(self, item):
        self.item = item
        Order.count += 1      # 修改类属性要写 类名.属性

a, b = Order("奶茶"), Order("炸鸡")
print(Order.count)            # 2
```

注意这里必须写 `Order.count += 1`，如果写成 `self.count += 1`，Python 会先读取 `self.count`（读到类属性的 `0`），再在实例上新建一个 `count = 1`，类属性根本没变，最终 `Order.count` 仍是 `0`。

<div class="py-run" data-py-run data-title="实例属性与类属性">
<script type="text/x-python">
class MilkTea:
    shop = "楼下奶茶店"                 # 类属性：所有实例共享

    def __init__(self, name, sugar):
        self.name = name                # 实例属性：每个对象一份
        self.sugar = sugar

a, b = MilkTea("芋泥波波", "三分糖"), MilkTea("杨枝甘露", "五分糖")
a.shop = "早八限定"                     # 在 a 上新建实例属性，遮蔽类属性
print(a.shop, b.shop, MilkTea.shop)
print(a.__dict__, b.__dict__)
</script>
</div>

输出依次是 `早八限定 楼下奶茶店 楼下奶茶店` 和 `{'name': '芋泥波波', 'sugar': '三分糖', 'shop': '早八限定'} {'name': '杨枝甘露', 'sugar': '五分糖'}`。`a.shop = ...` 只在 `a` 自己身上加了一个属性，`b` 仍然从类里读到 `"楼下奶茶店"`。想真正修改共享的类属性，应写 `MilkTea.shop = ...`。

### 可变类属性的陷阱

类属性只有一份，被所有实例共享。如果类属性是**列表、字典、集合等可变对象**，通过 `self.属性.append(...)`、`update(...)` 这类**原地修改**操作会直接改到共享的那一份，所有实例都会看到变化：

<div class="py-run" data-py-run data-title="可变类属性被所有实例共享">
<script type="text/x-python">
class Order:
    items = []                     # 所有订单共享同一个列表

    def __init__(self, item):
        self.item = item
        self.items.append(item)    # 原地修改类属性

a, b = Order("奶茶"), Order("炸鸡")
print(a.items, b.items, a.items is b.items)
</script>
</div>

输出 `['奶茶', '炸鸡'] ['奶茶', '炸鸡'] True`：`a.items` 和 `b.items` 指向同一个列表。正确做法是把可变属性放到 `__init__` 里，让每个实例拥有自己的一份：

```python
class Order:
    def __init__(self, item):
        self.item = item
        self.items = []            # 每个实例各自新建一个列表
        self.items.append(item)

a, b = Order("奶茶"), Order("炸鸡")
print(a.items, b.items)            # ['奶茶'] ['炸鸡']
```

这和 1.7 里“可变默认参数”的陷阱是同一个道理：**共享的可变对象被原地修改**。记住判断标准——类体中直接写 `items = []` 是共享的，写在 `__init__` 里 `self.items = []` 才是每个实例独有的。

## 方法：实例方法、类方法、静态方法、属性（🔴必考）

Python 的类里可以定义四种常见的“方法”，区别在于第一个参数和装饰器：

| 类型 | 装饰器 | 第一个参数 | 绑定到 | 典型用途 |
| --- | --- | --- | --- | --- |
| 实例方法 | 无 | `self` | 实例 | 读写实例属性，实现对象的行为 |
| 类方法 | `@classmethod` | `cls` | 类 | 操作类属性；提供替代构造方法 |
| 静态方法 | `@staticmethod` | 无 | 不绑定 | 与类相关但不需要实例和类状态的工具函数 |
| 属性 | `@property` | `self` | 实例 | 把方法当作属性访问，计算派生值或做校验 |

### 类方法：替代构造方法

类方法用 `@classmethod` 装饰，第一个参数是 `cls`，调用时 Python 自动把**类**传进去。它最常见的用途是写一个**替代构造方法**：当数据不是分开的参数，而是来自一行备注、一个字典或一个文件对象时，用类方法负责解析，再调用 `cls(...)` 创建实例：

<div class="py-run" data-py-run data-title="类方法作为替代构造方法">
<script type="text/x-python">
class MilkTea:
    def __init__(self, name, sugar):
        self.name = name
        self.sugar = sugar

    @classmethod
    def from_note(cls, note):
        name, sugar = note.split()
        return cls(name, sugar)

tea = MilkTea.from_note("芋泥波波 三分糖")
print(type(tea).__name__, tea.name, tea.sugar)
</script>
</div>

输出 `MilkTea 芋泥波波 三分糖`。`cls` 收到的是 `MilkTea` 类，`cls(name, sugar)` 等价于 `MilkTea(name, sugar)`。用 `cls` 而不是写死 `MilkTea` 的好处是支持继承：如果有一个子类 `SweetTea(MilkTea)`，调用 `SweetTea.from_note(...)` 时 `cls` 是 `SweetTea`，返回的也是子类实例。类方法也可以被实例调用，但通常都写成 `类名.方法名(...)`。

### 静态方法

静态方法用 `@staticmethod` 装饰，既不接收 `self` 也不接收 `cls`，本质上就是放在类命名空间里的普通函数，通过 `类名.方法名(...)` 调用。它适合放在类旁边、逻辑上属于这个类、但不需要访问实例或类状态的工具函数：

<div class="py-run" data-py-run data-title="静态方法">
<script type="text/x-python">
class MilkTea:
    @staticmethod
    def is_valid_sugar(sugar):
        return sugar in {"无糖", "三分糖", "五分糖", "七分糖", "全糖"}

print(MilkTea.is_valid_sugar("三分糖"), MilkTea.is_valid_sugar("十二分糖"))
</script>
</div>

输出 `True False`。`is_valid_sugar` 只依赖传入的 `sugar`，写成普通模块函数也可以；放进类里是为了在命名上归属于 `MilkTea`，调用时一眼能看出它和奶茶糖度有关。

### @property：把方法当作属性

有时某个值不是直接存储的，而是由其他属性**计算出来**，例如总价由商品价格列表算出、购物车件数由条目数算出。把它写成方法，调用处要写 `cart.total()`；用 `@property` 装饰后，可以像属性一样写 `cart.total`，不用加括号，同时外部又不能直接给它赋值，相当于只读的计算属性：

<div class="py-run" data-py-run data-title="@property 计算属性">
<script type="text/x-python">
class Cart:
    def __init__(self, prices):
        self.prices = prices

    @property
    def total(self):
        return sum(self.prices)

cart = Cart([20, 30, 50])
print(cart.total, f"共 {cart.total} 元")
print(Cart.total)            # property 对象
</script>
</div>

输出 `100 共 100 元` 和 `<property object at ...>`。`@property` 常用于：把内部属性保护起来（用 `_prices` 保存，用 `@property` 提供只读访问），或者给出派生值。需要允许赋值和校验时，还可以写 `@total.setter`，初学阶段了解基本用法即可。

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
class MilkTea:
    def __init__(self, name, sugar):
        self.name = name
        self.sugar = sugar

    def __repr__(self):
        return f"MilkTea({self.name!r}, {self.sugar!r})"

    def __str__(self):
        return f"{self.name}（{self.sugar}）"

tea = MilkTea("芋泥波波", "三分糖")
print(tea)
print([tea])
</script>
</div>

输出两行：

```text
芋泥波波（三分糖）
[MilkTea('芋泥波波', '三分糖')]
```

第一行 `print(tea)` 用 `__str__`，读起来自然；第二行打印列表，列表里的元素展示用的是 `__repr__`，一眼能看出这是 `MilkTea` 对象以及它的构造参数。**实践建议**：每个自定义类至少定义 `__repr__`，方便调试；需要友好的显示时再补充 `__str__`。

### 运算符重载

**运算符重载**（operator overloading）是指让自定义类的对象也能使用 `+`、`-`、`*`、`==`、`<`、`[]`、`len()` 等运算符和内置操作，做法就是实现对应的特殊方法。例如定义 `__add__` 后，`a + b` 会自动调用 `a.__add__(b)`。

<div class="py-run" data-py-run data-title="用 __len__ 和 __str__ 接入 len() 与 print()">
<script type="text/x-python">
class Playlist:
    def __init__(self, songs):
        self.songs = list(songs)

    def __len__(self):
        return len(self.songs)

    def __str__(self):
        return f"Playlist({len(self.songs)} 首)"

p = Playlist(["摸鱼之歌", "早八进行曲"])
print(len(p), str(p), p)
</script>
</div>

输出 `2 Playlist(2 首) Playlist(2 首)`：`len(p)` 找到 `p.__len__()`，`str(p)` 和 `print(p)` 找到 `p.__str__()`。继续为 `Playlist` 实现 `__add__` 和 `__eq__`，就能支持拼接和按内容比较：

<div class="py-run" data-py-run data-title="用 __add__ 与 __eq__ 重载 + 和 ==">
<script type="text/x-python">
class Playlist:
    def __init__(self, songs):
        self.songs = list(songs)

    def __add__(self, other):
        return Playlist(self.songs + other.songs)

    def __eq__(self, other):
        return isinstance(other, Playlist) and self.songs == other.songs

a = Playlist(["摸鱼之歌"]) + Playlist(["早八进行曲"])
print(a.songs, a == Playlist(["摸鱼之歌", "早八进行曲"]), a == Playlist(["摸鱼之歌"]))
</script>
</div>

输出 `['摸鱼之歌', '早八进行曲'] True False`。`Playlist(["摸鱼之歌"]) + Playlist(["早八进行曲"])` 调用左边对象的 `__add__`，返回一个**新的** `Playlist` 对象，原来的两个对象没有被修改；`a == Playlist([...])` 调用 `__eq__` 按 `songs` 比较。`__eq__` 里先用 `isinstance` 判断类型再访问 `other.songs`，这样 `a == ["摸鱼之歌"]` 会正常得到 `False`，而不是抛出 `AttributeError`。

再补充一个细节：如果 `a` 没有实现 `__add__`（或返回 `NotImplemented`），Python 会尝试调用右操作数的**反射版本** `b.__radd__(a)`。因此字符串在左边时 `"今日状态：" + Status("摸鱼中")` 也能工作：

<div class="py-run" data-py-run data-title="__radd__ 处理左操作数不支持的情况">
<script type="text/x-python">
class Status:
    def __init__(self, text):
        self.text = text
    def __radd__(self, other):
        return str(other) + self.text

print("今日状态：" + Status("摸鱼中"))
</script>
</div>

输出 `今日状态：摸鱼中`。`"今日状态："` 是 `str`，它的 `__add__` 不认识 `Status`，于是 Python 反过来调用 `Status.__radd__("今日状态：")`，把左边的值当作 `other` 传进来。

关于运算符重载的边界：

- **只能为自定义类重载，不能修改内置类型的运算规则**，比如不能让 `int` 的 `+` 变成拼接；
- **不能发明新的运算符符号**，只能实现已有运算符对应的特殊方法；
- 常见的还有 `__sub__`、`__mul__`、`__truediv__`、`__lt__`、`__le__`、`__getitem__`、`__call__`，命令 `import operator; dir(operator)` 可以看到它们对应的函数名；
- **`__eq__` 与 `__hash__`**：类定义了 `__eq__` 却没定义 `__hash__` 时，Python 会把 `__hash__` 设为 `None`，对象不能再放进 `set` 或作为字典键；需要哈希时应当同时实现 `__hash__`；
- **重载要符合直觉**：`+` 应表示某种“相加/拼接”，比较应满足传递性，返回新对象而不是偷偷修改原对象。

## 小结

| 主题 | 关键写法 | 要点 |
| --- | --- | --- |
| 类定义 | `class MilkTea:` + 缩进 | 类名大驼峰；类体创建类对象；`__doc__` 存文档字符串 |
| 构造与 self | `def __init__(self, ...)`、`self.属性 = 值` | 实例化时自动调用；`__init__` 不能返回值；`self` 是调用方法的实例，必须显式写出 |
| 属性 | 实例属性 vs 类属性 | 实例属性各自一份；类属性共享，通过 `类名.属性` 修改；可变类属性不要共享 |
| 方法类型 | `@classmethod`、`@staticmethod`、`@property` | 类方法收到 `cls`，常做替代构造；静态方法无绑定；property 像属性一样访问 |
| 特殊方法 | `__str__`、`__repr__`、`__len__`、`__add__`、`__eq__` | 语法触发自动调用；`__str__` 面向用户，`__repr__` 面向开发者；`__eq__` 与 `__hash__` 联动 |
| 运算符重载 | `__add__`、`__radd__`、`__eq__`、`__len__`、`__getitem__` | 实现特殊方法即支持对应运算符；不能改内置类型、不能发明新运算符 |

学完这一节，你已经能定义类、创建对象、管理实例属性与类属性，并用特殊方法让对象接入 `len()`、`+`、`==` 等 Python 语法。有了这些基础，下一节 2.3 学习类与类之间的关系：继承、`super()`、MRO、多态，以及重写与重载的辨析。

## 【名词解释】

**1.** 构造方法、`self`

??? question "名词解释 1 参考答案"
    **构造方法**：创建对象时自动调用的特殊方法，Python 中写作 `__init__(self, ...)`，负责初始化实例属性；对象本身由 `__new__` 创建，`__init__` 必须返回 `None`，不能写 `return 值`。执行 `book = Book("Python 编程", 59.0)` 时先创建空白实例，再自动调用 `Book.__init__(book, "Python 编程", 59.0)`，最后把实例绑定给 `book`。如果类没有定义 `__init__`，就沿用父类（最终是 `object`）的。

    **`self`**：实例方法的第一个参数，代表调用该方法的那个对象，由 Python 自动传入，调用时不用手动写。方法内部访问属性和调用其他方法都必须写 `self.属性`、`self.方法()`。`self` 不是关键字，只是约定名；它不是类，而是实例，因此不同对象调用同一方法时 `self` 指向各自的对象。`book.info()` 等价于 `Book.info(book)`。

**2.** 实例属性与类属性

??? question "名词解释 2 参考答案"
    **实例属性**：绑定在对象自己身上的属性，通常在 `__init__` 中通过 `self.属性名 = 值` 创建。每个实例各有一份，互不影响；访问 `obj.属性` 时先查实例自己的 `__dict__`。通过实例赋值 `obj.attr = v` 只会在该实例上新建或修改属性，若类中有同名类属性则形成遮蔽。

    **类属性**：直接定义在类体中、方法之外的属性，属于类本身，所有实例共享同一份，可用 `类名.属性` 或 `实例.属性` 访问。修改共享值要写 `类名.属性 = 新值`，通过实例赋值只会新建实例属性。类属性适合放常量和全局共享的数据；如果值是列表、字典等可变对象，会被所有实例共享并可能被原地修改，这类属性应放到 `__init__` 里为每个实例单独创建。

**3.** 类方法、静态方法与 `@property`

??? question "名词解释 3 参考答案"
    **类方法**：用 `@classmethod` 装饰的方法，第一个参数为 `cls`，调用时由 Python 自动传入类本身。既可通过类调用，也可通过实例调用，常用于操作类属性或提供**替代构造方法**，例如 `Book.from_dict(data)` 在内部用 `cls(data["title"], data["price"])` 创建实例，子类调用时返回子类对象。

    **静态方法**：用 `@staticmethod` 装饰的方法，既不接收 `self` 也不接收 `cls`，相当于放在类命名空间里的普通函数。可通过类或实例调用，适合与类逻辑相关但不需要访问实例属性或类属性的工具函数，例如 `Book.is_valid_price(price)`。

    **`@property`**：把方法变成可像属性一样（不加括号）访问的“计算属性”，例如 `cart.total` 会调用 `@property` 装饰的 `total` 方法并返回结果。它可以隐藏内部存储细节、提供只读派生值；需要允许赋值和校验时，可以再定义对应的 `@属性名.setter`。

**4.** 特殊方法（魔术方法）与运算符重载

??? question "名词解释 4 参考答案"
    **特殊方法（魔术方法、dunder 方法）**：名字以双下划线开头和结尾的方法，如 `__init__`、`__len__`、`__str__`、`__repr__`、`__add__`、`__eq__`、`__getitem__`、`__iter__`。它们由 Python 的语法和内置函数自动调用，不需要显式写 `obj.__len__()`，而是写 `len(obj)`；`v1 + v2` 调用 `v1.__add__(v2)`，`print(obj)` 调用 `obj.__str__()`，`for x in obj` 调用 `obj.__iter__()`。

    **运算符重载**：为自定义类的对象定义已有运算符或内置操作的含义，做法是实现对应的特殊方法。例如实现 `__add__` 后两个 `Vector` 对象可以用 `+` 相加并返回新对象，实现 `__eq__` 后 `==` 按内容比较，实现 `__len__` 后支持 `len()`。Python 的运算符重载有边界：不能改变内置类型（如 `int`、`str`）的运算规则，也不能创造新的运算符符号。二元运算左操作数不支持时会尝试右操作数的反射方法，如 `__radd__`；定义 `__eq__` 而未定义 `__hash__` 时实例不可哈希。

## 【选择题】

**1.** 关于 `__init__` 与 `self`，下列说法正确的是？

- A. `__init__` 负责创建对象，返回值就是新创建的对象
- B. 实例化 `book = Book()` 时，`Book.__init__` 会把新对象作为 `self` 自动传入
- C. `self` 是 Python 的关键字，不能换成别的名字
- D. 在实例方法内部可以直接写 `title` 访问 `self.title`

??? question "第 1 题参考答案与解析"
    **B**。

    - **A 错误**：创建对象的是 `__new__`，`__init__` 只负责初始化属性，而且必须返回 `None`，写 `return 对象` 会报 `TypeError`。
    - **B 正确**：执行 `book = Book()` 时先创建空白实例，再自动调用 `Book.__init__(book)`，新实例作为第一个参数 `self` 传入，最后把实例赋给 `book`。
    - **C 错误**：`self` 不是关键字，只是所有 Python 程序员共同遵守的参数命名习惯。
    - **D 错误**：方法内访问实例属性必须写 `self.title`；直接写 `title` 会被当作局部变量或全局变量查找，通常报 `NameError`。

**2.** 下面代码的输出是？

```python
class Cart:
    items = []
    def __init__(self, item):
        self.item = item
        self.items.append(item)

a = Cart("笔记本")
b = Cart("钢笔")
print(a.items, len(a.items), a.items is b.items)
```

- A. `['笔记本'] 1 False`
- B. `['笔记本', '钢笔'] 2 True`
- C. `['钢笔'] 1 True`
- D. `['笔记本', '钢笔'] 2 False`

??? question "第 2 题参考答案与解析"
    **B（`['笔记本', '钢笔'] 2 True`）**。

    `items = []` 写在类体中，是**类属性**，只有一个列表，被 `a` 和 `b` 共享。`self.items.append(item)` 没有给 `self.items` 赋值，而是通过 `a.items` 找到那个共享列表后**原地修改**：第一次追加 `"笔记本"`，第二次追加 `"钢笔"`，最终共享列表变成 `['笔记本', '钢笔']`。`a.items` 和 `b.items` 指向同一个列表，`is` 比较得到 `True`，长度是 `2`。正确做法是在 `__init__` 里写 `self.items = []`，让每个购物车拥有独立的列表。

**3.** （多选）关于类中的方法，下列说法正确的是？

- A. `@classmethod` 方法的第一个参数是 `cls`，调用时自动收到类本身
- B. 类方法常用来提供替代构造方法，如 `Book.from_dict({"title": "算法导论", "price": 128.0})`
- C. `@staticmethod` 方法没有 `self` 和 `cls`，既可通过类调用也可通过实例调用
- D. `@property` 装饰的方法调用时必须写括号，如 `cart.total()`
- E. 类方法内部可以直接访问实例属性 `self.name`

??? question "第 3 题参考答案与解析"
    **A、B、C**。

    - **A 正确**：类方法用 `@classmethod` 装饰，第一个参数 `cls` 由 Python 自动传入，指向调用它的类。
    - **B 正确**：在类方法里写 `return cls(title, price)`，可以封装从字典、字符串等数据构造对象的逻辑，且对子类同样适用。
    - **C 正确**：静态方法用 `@staticmethod` 装饰，没有 `self` 或 `cls`，本质上属于类命名空间的普通函数，`Book.is_valid_price(59.0)` 和 `book.is_valid_price(59.0)` 都能调用。
    - **D 错误**：`@property` 的意义就是像属性一样访问，写 `cart.total` 而不是 `cart.total()`；加括号反而会报 `TypeError: 'float' object is not callable`（如果它返回数值）。
    - **E 错误**：类方法收到的是 `cls`，没有实例，不能直接访问实例属性；需要访问实例时必须额外接收一个实例参数。

**4.** 下面代码的输出是？

```python
class Vector:
    def __init__(self, x, y):
        self.x = x
        self.y = y
    def __add__(self, other):
        return Vector(self.x + other.x, self.y + other.y)
    def __eq__(self, other):
        return self.x == other.x and self.y == other.y
    def __str__(self):
        return f"({self.x}, {self.y})"

a = Vector(1, 2) + Vector(3, 4)
print(a, a == Vector(4, 6), a == Vector(4, 5))
```

- A. `(4, 6) True False`
- B. `(4, 6) False True`
- C. `Vector(4, 6) True False`
- D. 报错：`Vector` 对象不支持 `+` 运算

??? question "第 4 题参考答案与解析"
    **A（`(4, 6) True False`）**。

    `Vector(1, 2) + Vector(3, 4)` 调用左边对象的 `__add__`，返回一个新的 `Vector(4, 6)` 并赋给 `a`；`print(a)` 调用 `__str__` 输出 `(4, 6)`；`a == Vector(4, 6)` 调用 `__eq__` 逐分量比较，两个坐标都相等得到 `True`；`a == Vector(4, 5)` 的纵坐标不同，返回 `False`。这三个结果分别来自 `__add__`、`__str__`、`__eq__` 三个特殊方法；如果没有定义 `__add__`，才会报 `TypeError: unsupported operand type(s) for +`，如果没定义 `__str__`，`print(a)` 会退回显示 `<__main__.Vector object at ...>`。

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

print(Dog("Buddy", "Husky").intro(), Cat("Kitty").intro())
```

- A. `Buddy: ... Kitty: ...`
- B. `Buddy: woof Kitty: meow`
- C. `Buddy: woof Kitty: ...`
- D. 报错：`intro` 在子类中没有定义

??? question "第 5 题参考答案与解析"
    **B（`Buddy: woof Kitty: meow`）**。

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
- B. 只要两个类都实现了 `speak()`，没有共同父类也可以传给同一个函数调用 `obj.speak()`
- C. `abc.ABC` 的抽象基类可以直接实例化，只是不能调用抽象方法
- D. 定义了 `__len__` 的自定义类对象可以传给 `len()`

??? question "第 7 题参考答案与解析"
    **B、D**。

    - **A 错误**：Python 的多态不要求共同父类，鸭子类型只要求对象有需要的方法；继承和重写只是实现多态的一种方式。
    - **B 正确**：两个没有共同基类的类，只要都实现了 `speak()`，函数里写 `obj.speak()` 就能对两者工作，这正是鸭子类型。
    - **C 错误**：抽象基类不能直接实例化，调用 `Animal()` 会抛 `TypeError`；子类没有实现全部抽象方法时同样不能实例化。
    - **D 正确**：`len(obj)` 会调用 `obj.__len__()`，实现 `__len__` 后对象就能支持 `len()`，这也是特殊方法接入 Python 语法的例子。

## 【简答题】

**问题1**：说明 `__init__` 与 `self` 的作用，并描述执行 `book = Book("Python 编程", 59.0)` 时发生了什么。

??? question "问题 1 参考答案"
    **`__init__` 的作用**：构造方法（初始化方法），在对象创建完成后自动调用，负责把传入的参数绑定到实例属性上，建立对象的初始状态。它不能返回值，只能隐式返回 `None`。真正的对象创建由 `__new__` 完成，一般不需要重写。

    **`self` 的作用**：实例方法的第一个参数，代表调用该方法的那个对象，由 Python 自动传入。方法内部必须通过 `self.属性` 访问实例属性、通过 `self.方法()` 调用其他方法；同一个方法被不同对象调用时，`self` 指向不同对象，从而各自操作自己的数据。`self` 是约定名而不是关键字。

    **执行 `book = Book("Python 编程", 59.0)` 的过程**：

    1. 调用 `Book.__new__` 创建一个新的 `Book` 实例（还没有自定义属性）；
    2. 自动调用 `Book.__init__(新实例, "Python 编程", 59.0)`，把新实例作为 `self`，`"Python 编程"` 绑定给 `title`，`59.0` 绑定给 `price`；
    3. 函数体内执行 `self.title = title`、`self.price = price`，在实例的 `__dict__` 中建立 `title`、`price` 属性；
    4. `__init__` 返回 `None` 后，把初始化好的实例绑定给变量 `book`。

    之后访问 `book.title` 得到 `"Python 编程"`，调用 `book.info()` 时 `self` 就是 `book`。

**问题2**：实例属性和类属性有什么区别？什么是可变类属性的陷阱，如何避免？

??? question "问题 2 参考答案"
    **定义位置与归属不同**：

    - 实例属性通常写在 `__init__` 中，用 `self.属性 = 值` 绑定，属于每个对象自己，每个实例一份，互不影响；
    - 类属性直接写在类体中、方法之外，属于类本身，所有实例共享同一份，适合放常量、默认值、共享状态。

    **访问规则不同**：访问 `obj.attr` 时先查实例自己的 `__dict__`，找不到再查类及继承链。`obj.attr = v` 会在实例上新建或修改属性，从而遮蔽同名的类属性，不影响类和别的实例；只有 `Cls.attr = v` 才修改类属性（如计数器要写 `Cls.count += 1`，写 `self.count += 1` 只会新建实例属性）。

    **可变类属性的陷阱**：如果类属性是列表、字典等可变对象，如 `class Cart: items = []`，所有实例共享同一个列表；通过 `self.items.append(x)` 这类原地修改会改动共享列表，所有实例都会看到变化，数据相互“串号”。

    **避免方法**：把可变属性放到 `__init__` 中初始化，写成 `self.items = []`，让每个实例拥有独立的容器；确实需要共享的不可变常量（数字、字符串、元组）才放在类属性中。这与“可变默认参数”的陷阱本质相同：不要在多个调用或实例之间共享会被原地修改的可变对象。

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
    **多态**：同一方法调用作用在不同类的对象上产生不同行为，调用方只依赖共同的接口（方法名和参数），不关心对象的具体类型。例如循环 `for animal in animals: print(animal.speak())`，只要每个 `animal` 都有 `speak()`，就会执行各自类中的实现。

    **鸭子类型**：不要求类之间有继承关系，也不检查类型，只看对象有没有被调用的方法和属性。`Dog`、`Cat` 都实现 `speak()`，就能传给同一个函数。优点是灵活、解耦、代码简洁，内置的 `len()`、迭代等都基于这种约定；缺点是接口没有写进代码，缺少方法时要在运行时才抛 `AttributeError`。

    **抽象基类**：用 `abc.ABC` 作为基类，用 `@abstractmethod` 声明子类必须实现的方法。抽象基类自身不能实例化，子类没有实现全部抽象方法时实例化会抛 `TypeError`，接口约束由解释器在创建对象时强制检查。优点是接口明确、错误提前暴露，适合框架和多人协作的库；缺点是需要事先继承，增加了一层类型约束，灵活性不如鸭子类型。

    两者都能实现多态：需要灵活、解耦的小型代码用鸭子类型；需要强制接口规范、尽早报错时用抽象基类。

## 【代码填空】

**1.** 补全类定义、实例化与方法调用。需要补全 **3 处 `___`**，使程序输出：

```text
《Python 编程》 59.00 元
```

其余代码已锁定：

<div class="py-run" data-py-run data-title="代码填空：类、属性与实例方法" data-py-answer>
<script type="text/x-python">
class Book:
    def __init__(self, title, price):
        ___.title = title            # ① 绑定当前实例的属性
        self.price = price

    def info(self):
        return f"《{self.title}》 {___.price:.2f} 元"   # ② 访问当前实例的属性

print(Book(___).info())                    # ③ 实例化时传入的实参
</script>
<script type="text/x-python" data-py-answer>
class Book:
    def __init__(self, title, price):
        self.title = title
        self.price = price

    def info(self):
        return f"《{self.title}》 {self.price:.2f} 元"

print(Book("Python 编程", 59.0).info())
</script>
</div>

??? question "代码填空 1 参考答案与解析"
    **三处答案**：

    1. `___.title = title` 填 **`self`**：在 `__init__` 中把形参 `title` 绑定为当前实例的属性；
    2. `{___.price:.2f}` 填 **`self`**：`info` 是实例方法，通过 `self.price` 读取调用它的那个对象的属性；
    3. `Book(___).info()` 填 **`"Python 编程", 59.0`**：这是传给 `Book(...)` 的两个实参，依次绑定给 `title` 和 `price`；写成关键字参数 `title="Python 编程", price=59.0` 也正确。

    完整代码：

    ```python
    class Book:
        def __init__(self, title, price):
            self.title = title
            self.price = price

        def info(self):
            return f"《{self.title}》 {self.price:.2f} 元"

    print(Book("Python 编程", 59.0).info())
    ```

    **要点**：`__init__` 的第一个参数 `self` 指向正在创建的实例，`self.title = title` 左边是实例属性、右边是形参；`info` 中访问属性也要写 `self.`；类名后加括号就是实例化，`Book("Python 编程", 59.0)` 创建的对象可以直接调用 `.info()`。第三空如果只填 `"Python 编程"` 会报缺少 `price`，漏掉引号或逗号则是 `SyntaxError`。

**2.** 补全运算符重载。需要补全 **2 处 `___`**，使程序输出：

```text
Vector(4, 6)
```

其余代码已锁定：

<div class="py-run" data-py-run data-title="代码填空：运算符重载" data-py-answer>
<script type="text/x-python">
class Vector:
    def __init__(self, x, y):
        self.x = x
        self.y = y

    def ___ (self, other):                     # ① 让 + 可用
        return ___(self.x + other.x, self.y + other.y)   # ② 返回相加后的新对象

    def __str__(self):
        return f"Vector({self.x}, {self.y})"

v = Vector(1, 2) + Vector(3, 4)
print(v)
</script>
<script type="text/x-python" data-py-answer>
class Vector:
    def __init__(self, x, y):
        self.x = x
        self.y = y

    def __add__(self, other):
        return Vector(self.x + other.x, self.y + other.y)

    def __str__(self):
        return f"Vector({self.x}, {self.y})"

v = Vector(1, 2) + Vector(3, 4)
print(v)
</script>
</div>

??? question "代码填空 2 参考答案与解析"
    **两处答案**：

    1. `def ___ (self, other):` 填 **`__add__`**：`+` 运算符会调用左边对象的 `__add__` 方法；
    2. `return ___(self.x + other.x, self.y + other.y)` 填 **`Vector`**：用相加后的坐标创建一个新的 `Vector` 对象返回，而不是修改原对象。

    完整代码见上方参考答案，输出 `Vector(4, 6)`。

    **要点**：

    - 特殊方法名前后各有**两个**下划线，写成一个或漏掉都会让 `+` 找不到方法，报 `TypeError: unsupported operand type(s)`；
    - 第二空不能写 `self` 或 `other`：`self.x + other.x` 的结果是数字，需要再包成 `Vector`，否则 `print(v)` 输出的会是一个数字而不是 `Vector(4, 6)`；
    - `__add__` 应返回新对象、不修改 `self.x`、`self.y`，保持 `+` 的直觉语义；
    - `print(v)` 调用 `v.__str__()`，与 `__add__` 配合让自定义对象用起来和内置类型一样自然。

**3.** 补全类方法与类属性。需要补全 **3 处 `___`**，使程序输出：

```text
2 算法导论 编译原理
```

其余代码已锁定：

<div class="py-run" data-py-run data-title="代码填空：类属性与类方法" data-py-answer>
<script type="text/x-python">
class Book:
    count = 0

    def __init__(self, title):
        self.title = title
        ___.count += 1            # ① 修改共享的类属性

    @___                          # ② 声明类方法
    def from_title(cls, title):
        return ___(title)          # ③ 用类创建实例

a = Book("算法导论")
b = Book.from_title("编译原理")
print(Book.count, a.title, b.title)
</script>
<script type="text/x-python" data-py-answer>
class Book:
    count = 0

    def __init__(self, title):
        self.title = title
        Book.count += 1

    @classmethod
    def from_title(cls, title):
        return cls(title)

a = Book("算法导论")
b = Book.from_title("编译原理")
print(Book.count, a.title, b.title)
</script>
</div>

??? question "代码填空 3 参考答案与解析"
    **三处答案**：

    1. `___.count += 1` 填 **`Book`**：`count` 是类属性，要通过类名修改；写成 `self.count += 1` 会在 `a`、`b` 上各自新建实例属性，`Book.count` 始终为 `0`；
    2. `@___` 填 **`classmethod`**：把 `from_title` 声明为类方法，第一个参数 `cls` 才会自动收到类；
    3. `return ___(title)` 填 **`cls`**：用当前类创建实例并返回；不要把类名写死成 `Book`，这样在子类上调用 `from_title` 时也能返回子类实例。

    完整代码（同上），输出 `2 算法导论 编译原理`：创建 `a` 时 `__init__` 把 `Book.count` 加 1，`Book.from_title("编译原理")` 内部调用 `cls(title)` 触发 `__init__` 再加 1。若把类方法写成普通实例方法，`Book.from_title("编译原理")` 会把 `"编译原理"` 传给 `self`，缺少 `title` 参数而报 `TypeError`。
