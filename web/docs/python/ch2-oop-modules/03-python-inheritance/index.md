---
comment_id: python-oop-inheritance
---

# 2.3　Python 继承、多态与重载

2.2 学会了定义类、管理实例属性与类属性，以及用特殊方法让对象接入 Python 的语法。这一节转向**类与类之间的关系**：怎样用继承复用和扩展已有类，子类重写方法后怎样用 `super()` 调用父类实现，多继承时 Python 按什么顺序查找方法（MRO），多态在 Python 中如何通过继承与鸭子类型体现，最后彻底理清常被混淆的重写、方法重载与运算符重载。

例子接着上一节继续扩展：从最基础的 `Seq` 类出发，派生出 `DNASequence`、`CodingSeq` 等子类，观察继承、重写和多态如何让同一组接口适应不同的序列类型。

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

多继承容易让继承链变得复杂，能用单继承和组合解决的问题就不要用多继承；Java 采用单继承加接口，C++ 多继承需要用虚基类处理菱形继承的二义性，Python 用 MRO 统一解决。2.4 会讲“组合优于继承”的设计思想。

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

- **重写（override）**：发生在**子类与父类之间**。子类定义了与父类同名的方法，覆盖父类的实现，运行时根据对象的实际类型调用相应版本。Python 完全支持，本节前面 `CodingSeq.describe` 重写 `Seq.describe` 就是例子。
- **重载（overload）**：通常指**方法重载**或**函数重载**——在同一作用域内定义多个同名函数/方法，**参数个数或类型不同**，由编译器（C++、Java）在调用时根据实参挑选匹配的版本。**Python 不支持这种方法重载**：类体里写两个同名的 `def`，后一个会直接覆盖前一个，只保留最后一个。
- **运算符重载**：为自定义类型规定已有运算符的含义，例如让 `Seq + Seq` 表示序列拼接。Python 支持，通过实现 `__add__` 等特殊方法完成（2.2 已经介绍过具体写法，这里只作对比）。Java 不支持运算符重载，C++ 用 `operator+` 成员函数或友元函数实现。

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

- **父类构造要显式调用**：Java 的 `super(...)`、C++ 的初始化列表在 Python 里写成 `super().__init__(...)`；子类重写 `__init__` 后并不会自动执行父类构造方法。
- **没有编译期方法重载**：Python 的同名方法直接覆盖，要用默认参数、`*args` 或 `singledispatchmethod` 替代；运算符重载则用特殊方法（2.2 已讲）。
- **多继承的查找顺序**：Python 用 MRO 统一解决同名成员冲突，Java 只支持单继承加接口，C++ 多继承需要虚基类处理菱形二义性。
- **没有 `private`/`protected` 关键字**：`_` 开头约定内部使用，`__` 开头触发名称改写，都是约定而不是编译期强制。

## 小结

| 主题 | 关键写法 | 要点 |
| --- | --- | --- |
| 继承 | `class 子类(父类):` | 子类复用并扩展父类，表达 is-a 关系；`isinstance`/`issubclass` 沿继承链判断；支持多继承 |
| super() | `super().__init__(...)`、`super().describe()` | 按 MRO 调用下一个类；子类重写 `__init__` 时先完成父类初始化，再设置自己的属性 |
| MRO | `Cls.__mro__` | 子类到 `object` 的线性顺序，由 C3 线性化生成；多继承与 Mixin 按此顺序查找 |
| 多态 | 鸭子类型、继承 + 重写、`abc.ABC` + `@abstractmethod` | 同一方法调用在不同对象上产生不同行为；鸭子类型看方法不看类型；ABC 在实例化时强制检查接口 |
| 重写 override | 子类定义同名方法 | 运行时按对象实际类型分派；可用 `super()` 复用父类实现 |
| 重载 overload | C++/Java 同名不同参数 | Python 不支持，后定义的同名方法覆盖前者；用默认参数、`*args`、`singledispatchmethod` 替代 |
| 运算符重载 | `__add__`、`__len__`、`__eq__` 等特殊方法 | 2.2 已详述；与重写、方法重载并称“三兄弟”，注意区分发生位置与运行时机 |

继承让代码可以复用和扩展，多态让调用方只依赖接口，`super()` 与 MRO 让多层次的扩展仍然有序。理解这些之后，你就能看懂标准库和第三方库中大量基于继承与重写的类层次结构。下一节 2.4 换一个角度，看看函数式编程、响应式编程与组合式这三种同样重要的软件工程思想。

## 【名词解释】

**1.** 继承、`super()` 与 MRO

??? question "名词解释 1 参考答案"
    **继承**：在已有类（父类、基类）的基础上定义新类（子类），写法 `class 子类(父类):`。子类自动拥有父类的属性和方法（通过查找链访问而不是复制），可以新增成员、重写方法，表达“是一种”（is-a）关系。`isinstance(子类实例, 父类)` 和 `issubclass(子类, 父类)` 都为 `True`。Python 支持多继承。

    **`super()`**：返回 MRO 中排在当前类之后的下一个类的代理对象，用来调用父类（或 MRO 下一个类）的方法。最常见的是子类重写 `__init__` 时写 `super().__init__(...)` 初始化父类部分，或在重写方法中写 `super().方法()` 复用父类实现。Python 3 可不带参数，等价于旧写法 `super(当前类, self)`；它按 MRO 查找，不是简单地“调用父类”。

    **MRO（Method Resolution Order，方法解析顺序）**：多继承时 Python 查找属性和方法的顺序，是由子类到父类、最后到 `object` 的线性顺序，由 C3 线性化算法生成，可用 `类名.__mro__` 查看。例如 `class D(B, C)` 且 B、C 都继承 A 时，`D.__mro__` 为 `(D, B, C, A, object)`；`super()` 沿这条顺序逐级调用，保证公共基类只被初始化一次。

**2.** 方法重写与多态

??? question "名词解释 2 参考答案"
    **方法重写（override）**：子类定义与父类同名的方法，覆盖父类的实现。通过子类实例调用时优先执行子类的版本；若还需要父类逻辑，可在子类方法中用 `super().方法名(...)` 调用。重写发生在子类与父类之间，是运行时的机制，Python 直接支持。

    **多态（polymorphism）**：同一个方法调用作用在不同类型的对象上，产生不同的行为，调用方只依赖接口而不关心具体类型。例如 `for s in items: print(s.describe())`，只要每个对象实现了 `describe()`，就会执行各自类的实现。Python 中既可以通过继承并重写父类方法实现多态，也可以不要求共同父类、仅靠鸭子类型实现。

**3.** 鸭子类型与抽象基类

??? question "名词解释 3 参考答案"
    **鸭子类型（duck typing）**：Python 动态类型下的多态方式，不检查对象的类型，只关心它有没有被调用的方法和属性——“走起来像鸭子、叫起来像鸭子，就是鸭子”。例如函数里写 `obj.describe()`，任何实现了 `describe()` 的对象都可以传入，不需要继承共同的父类；`len(obj)`、`for x in obj` 也只要求对象实现 `__len__()`、`__iter__()`。优点是灵活、解耦；缺点是错误要到运行时才能发现。

    **抽象基类（ABC）**：用标准库 `abc` 的 `ABC` 作为基类、用 `@abstractmethod` 标记抽象方法所定义的类。它不能直接实例化，子类必须实现全部抽象方法，否则实例化时抛 `TypeError`，从而把接口约束放在代码里并在开发阶段就暴露问题。适合定义公共接口、框架和多人协作的库。抽象基类仍需被继承，而鸭子类型不需要，两者都能实现多态。

**4.** 方法重载与 Python 的替代方式

??? question "名词解释 4 参考答案"
    **方法重载（overload）**：在同一作用域内定义多个同名函数或方法，参数个数或类型不同，由编译器在调用时根据实参选择匹配的版本，C++、Java 支持。**Python 不支持**：它是动态类型语言，调用时不做编译期的参数类型匹配；同名方法只按名字绑定，后定义的会覆盖先定义的，只保留最后一个。

    **与重写、运算符重载的区别**：重写是子类覆盖父类同名方法（Python 支持，运行时分派）；方法重载是在同一个类里按参数列表区分多个同名方法（Python 不支持）；运算符重载是为自定义类定义 `+`、`==`、`len()` 等已有运算的含义（Python 通过 `__add__`、`__eq__`、`__len__` 等特殊方法支持）。

    **Python 的替代方式**：默认参数处理参数可省略；`*args`、`**kwargs` 处理参数个数不定；`isinstance` 或 `functools.singledispatchmethod` 按参数类型分派；仅限关键字参数区分不同选项；运算符行为通过特殊方法实现。

## 【选择题】

**1.** 下面代码的输出是？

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

??? question "第 1 题参考答案与解析"
    **B（`Lucky: woof Mimi: meow`）**。

    `intro` 只在父类 `Animal` 中定义，子类通过继承复用了它；但 `intro` 内部调用 `self.speak()` 时，`self` 分别是 `Dog` 实例和 `Cat` 实例，Python 会先在它们的类中找到各自**重写**的 `speak()`，因此分别返回 `"woof"` 和 `"meow"`。`Dog.__init__` 通过 `super().__init__(name)` 调用父类构造方法设置 `self.name`。这正是继承（复用 `intro`）与多态（同一 `self.speak()` 调用执行不同实现）的组合。

**2.** （多选）关于重写与重载，下列说法正确的是？

- A. 子类定义与父类同名的方法属于重写，Python 支持
- B. 在同一个类里定义两个同名但参数不同的方法可以实现方法重载
- C. Python 中后定义的同名方法会覆盖先定义的方法，只保留最后一个
- D. 默认参数、`*args`、`singledispatchmethod` 可以用来实现类似方法重载的效果
- E. Python 支持通过实现 `__add__` 等特殊方法进行运算符重载
- F. 运算符重载可以修改 `int` 的 `+` 运算规则

??? question "第 2 题参考答案与解析"
    **A、C、D、E**。

    - **A 正确**：重写（override）是子类覆盖父类同名方法，Python 原生支持，必要时用 `super()` 复用父类实现。
    - **B 错误**：Python 不按参数列表分派；同一类中两个 `def area(...)` 后一个会直接覆盖前一个，不是重载。
    - **C 正确**：方法按名字绑定在类上，同名定义只保留最后一个，调用时也只有这一个可用。
    - **D 正确**：默认参数处理“参数可省略”，`*args`/`**kwargs` 处理可变个数，`isinstance` 或 `singledispatchmethod` 按类型分派，都能达到类似重载的效果。
    - **E 正确**：运算符重载在 Python 中就是实现 `__add__`、`__len__`、`__eq__`、`__getitem__` 等特殊方法。
    - **F 错误**：运算符重载只能作用于自定义类的对象，不能修改 `int`、`str` 等内置类型的运算规则，也不能发明新的运算符。

**3.** 关于多态、鸭子类型和抽象基类，下列说法正确的是？

- A. Python 中只有继承自同一个父类的对象才能实现多态
- B. 只要两个类都实现了 `describe()`，没有共同父类也可以传给同一个函数调用 `obj.describe()`
- C. `abc.ABC` 的抽象基类可以直接实例化，只是不能调用抽象方法
- D. 定义了 `__len__` 的自定义类对象可以传给 `len()`

??? question "第 3 题参考答案与解析"
    **B、D**。

    - **A 错误**：Python 的多态不要求共同父类，鸭子类型只要求对象有需要的方法；继承和重写只是实现多态的一种方式。
    - **B 正确**：`Gene`、`Protein` 没有共同基类，只要都有 `describe()`，函数里写 `obj.describe()` 就能对两者工作，这正是鸭子类型。
    - **C 错误**：抽象基类不能直接实例化，调用 `Molecule()` 会抛 `TypeError`；子类没有实现全部抽象方法时同样不能实例化。
    - **D 正确**：`len(obj)` 会调用 `obj.__len__()`，实现 `__len__` 后对象就能支持 `len()`，这也是特殊方法接入 Python 语法的例子。

**4.** 下面代码的输出是？

```python
class Base:
    def greet(self):
        return "base"

class Child(Base):
    def greet(self):
        return super().greet() + "-child"

class GrandChild(Child):
    def greet(self):
        return super().greet() + "-grand"

print(GrandChild().greet())
```

- A. `base`
- B. `base-child`
- C. `base-child-grand`
- D. `grand`

??? question "第 4 题参考答案与解析"
    **C（`base-child-grand`）**。

    `GrandChild().greet()` 先执行 `GrandChild.greet`，它返回 `super().greet() + "-grand"`。`GrandChild` 的 MRO 是 `GrandChild → Child → Base → object`，`super()` 在 MRO 中找到下一个实现了 `greet` 的类 `Child` 并调用它的方法；`Child.greet` 同样先调用 `super().greet()`，这次沿 MRO 找到 `Base.greet` 返回 `"base"`，拼上 `"-child"` 得到 `"base-child"`；回到最外层再拼上 `"-grand"`，得到 `"base-child-grand"`。`super()` 总是调用 MRO 中的下一个实现，而不是跳过中间层直接找 `Base`。

## 【简答题】

**问题1**：什么是继承？子类重写 `__init__` 时为什么通常要先调用 `super().__init__(...)`？什么是 MRO，它在多继承中起什么作用？

??? question "问题 1 参考答案"
    **继承**：在已有类（父类）的基础上定义新类（子类），写法 `class 子类(父类):`。子类自动拥有父类的属性和方法（通过查找链访问，不是复制一份），可新增方法或重写方法，表达“是一种”（is-a）关系：`DNASequence` 是一种 `Sequence`。`isinstance(子类实例, 父类)` 和 `issubclass(子类, 父类)` 都为 `True`。如果子类不写 `__init__`，实例化时会沿用父类的构造方法。

    **为什么调用 `super().__init__(...)`**：子类定义了自己的 `__init__` 后，父类的 `__init__` 不会自动执行。父类通常负责初始化它自己的属性（如 `self.seq`、`self.name`），子类新增的方法或继承来的父类方法之后都可能访问这些属性。因此子类 `__init__` 应先调用 `super().__init__(...)` 完成父类部分的初始化，再设置自己的属性（如 `self.protein`）。忘记调用时，访问父类属性会抛 `AttributeError`。同理，重写普通方法时可以用 `super().方法()` 复用父类实现再扩展。

    **MRO**：方法解析顺序（Method Resolution Order），多继承时 Python 查找属性和方法的顺序，是由 C3 线性化算法生成的线性列表，可用 `Cls.__mro__` 查看，以子类开头、`object` 结尾。例如 `D(B, C)`（B、C 都继承 A）的 MRO 为 `(D, B, C, A, object)`。MRO 保证子类优先于父类、同一个类只出现一次；`super()` 不是简单地“调用父类”，而是按 MRO 调用下一个类，从而在菱形继承中让公共基类只被初始化一次。

**问题2**：重写、重载、运算符重载分别是什么？Python 为什么没有方法重载，通常怎样替代？

??? question "问题 2 参考答案"
    **重写（override）**：子类定义与父类同名的方法，覆盖父类的实现。运行时根据对象的实际类型决定调用哪一版，子类可用 `super().方法()` 复用父类逻辑。发生在子类与父类之间，Python 支持。

    **方法重载（overload）**：在同一作用域内定义多个同名函数或方法，参数个数或类型不同，编译期根据实参选择匹配的版本。C++、Java 支持；Python **不支持**，因为 Python 是动态类型语言，调用时不做编译期的参数类型匹配，同名方法只按名字绑定，后定义的会覆盖先定义的，只保留最后一个。

    **运算符重载**：让自定义类的对象支持已有运算符和内置操作，通过实现特殊方法完成（`__add__` 对应 `+`、`__eq__` 对应 `==`、`__len__` 对应 `len()`、`__getitem__` 对应 `[]` 等）。Python 支持，且不能修改内置类型的运算规则、不能发明新运算符。

    **Python 的替代写法**：

    - 参数可以省略：默认参数，`def area(self, a, b=None)`；
    - 参数个数不定：`*args`、`**kwargs`；
    - 按参数类型区分：`isinstance` 判断，或 `functools.singledispatchmethod` 按第一个参数的类型注册不同实现；
    - 不同选项：仅限关键字参数；
    - 运算符行为：实现对应的特殊方法，左操作数不支持时 Python 会尝试右操作数的反射方法 `__radd__` 等。

**问题3**：什么是多态？鸭子类型和抽象基类分别怎样实现多态，各有什么优缺点？

??? question "问题 3 参考答案"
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

**2.** 补全抽象基类的定义与实现。需要补全 **3 处 `___`**，使程序输出：

```text
H2O
```

其余代码已锁定：

<div class="py-run" data-py-run data-title="代码填空：抽象基类与抽象方法" data-py-answer>
<script type="text/x-python">
from abc import ABC, ___            # ① 导入抽象方法装饰器

class Molecule(___):                # ② 让 Molecule 成为抽象基类
    @abstractmethod
    def formula(self):
        pass

class Water(Molecule):
    def ___(self):                  # ③ 实现父类要求的抽象方法
        return "H2O"

print(Water().formula())
</script>
<script type="text/x-python" data-py-answer>
from abc import ABC, abstractmethod

class Molecule(ABC):
    @abstractmethod
    def formula(self):
        pass

class Water(Molecule):
    def formula(self):
        return "H2O"

print(Water().formula())
</script>
</div>

??? question "代码填空 2 参考答案与解析"
    **三处答案**：

    1. `from abc import ABC, ___` 填 **`abstractmethod`**：后面用 `@abstractmethod` 装饰 `formula`，必须先把这个名字导入当前命名空间；
    2. `class Molecule(___):` 填 **`ABC`**：让 `Molecule` 继承抽象基类 `ABC`，它就成为不能直接实例化的抽象基类；
    3. `def ___(self):` 填 **`formula`**：子类必须实现与抽象方法同名的方法，签名与父类一致。若写成其他名字（如 `get_formula`），`Water` 仍然缺少抽象方法 `formula`，实例化 `Water()` 时会抛 `TypeError: Can't instantiate abstract class Water with abstract method formula`。

    输出 `H2O`。补充：`Molecule()` 本身不能实例化，同样会抛 `TypeError`；抽象基类的作用正是把这些错误从运行到 `formula()` 时才出现，提前到创建对象时就暴露。
