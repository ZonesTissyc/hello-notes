---
comment_id: python-oop-basics
---

# 2.1　面向对象基本术语

第 1 单元里，数据用变量、列表和字典保存，操作数据的逻辑写成一个个函数，例如 `gc_content(seq)`。程序小的时候这样写很直接；但当我们要管理成百上千个基因，每个基因既有名字、序列、长度、注释，又要计算 GC 含量、转录、翻译时，数据散落在字典里、函数散落在文件里，读代码的人得记住“哪个字典有哪些键、该调哪个函数、传参顺序是什么”。

**面向对象编程**（Object-Oriented Programming，OOP）换了一种组织方式：把**数据**和**操作这些数据的方法**打包在一起，形成**对象**，让对象自己管理自己的数据、自己完成自己的动作，程序由一组相互协作的对象构成。生物信息学里到处都是适合建模成对象的实体：一条序列、一个基因、一个读段、一次比对结果。Biopython 里的 `Seq`、`SeqRecord` 就是典型的类。

这一节先建立**术语体系**：什么是类、对象、属性、方法、封装、继承、多态，以及 Python 的面向对象和 Java、C++ 有什么不同。具体写法（`class`、`__init__`、`super()` 等）在 2.2 和 2.3 展开。

## 从面向过程到面向对象

可以用做基因分析来体会两种思路的差别：

- **面向过程**：先想“步骤”——读入序列、统计 GC、输出报告，每一步写成一个函数；数据是独立的字典或列表，作为参数在函数之间传递。核心是**函数**。
- **面向对象**：先想“有哪些角色”——一个基因对象、一条序列对象、一个报告对象；每个对象保存自己的数据、提供自己的方法。核心是**对象**。

| 对比项 | 面向过程 | 面向对象 |
| --- | --- | --- |
| 组织中心 | 函数与步骤 | 对象（数据 + 方法） |
| 数据与操作的关系 | 分开存放，函数接收数据作为参数 | 打包进对象，对象自己操作自己的数据 |
| 复用方式 | 函数复用 | 类复用（创建多个对象、继承扩展） |
| 扩展新功能 | 增加函数、修改参数传递链 | 增加类或方法，或在子类中扩展 |
| 适合的场景 | 线性流程、小工具脚本 | 实体多、状态多、多人协作的系统 |
| 典型语言 | C、Fortran | Python、Java、C++ |

两者**不是对立的**：面向对象的方法内部，仍然用过程式的 `if`、`for` 来实现具体逻辑；Python 同时支持两种风格，小脚本不必硬套类。下面用一个最小例子直观感受“类”和“对象”的样子，具体语法 2.2 再讲：

<div class="py-run" data-py-run data-title="类、对象、属性与方法">
<script type="text/x-python">
class Gene:
    def __init__(self, name, length):      # 构造方法：创建对象时自动调用
        self.name = name                   # 实例属性
        self.length = length

    def describe(self):                    # 实例方法
        return f"{self.name}: {self.length} bp"

gene_a = Gene("TP53", 1182)                # 实例化：按类创建对象
gene_b = Gene("BRCA1", 5592)
print(gene_a.describe(), "|", gene_b.describe())
</script>
</div>

运行后输出 `TP53: 1182 bp | BRCA1: 5592 bp`。`Gene` 是类，`gene_a` 和 `gene_b` 是由它创建的两个对象；`name`、`length` 是属性，`describe` 是方法。

## 类与对象

**类（class）** 是**抽象的模板或蓝图**：它规定这一类对象**有哪些属性、能做什么动作**，但它本身不是某个具体数据。比如“基因”这个概念规定：每个基因都有名字和长度，都能给出自己的描述——这就是一个类。

**对象（object）** 是**类的实例（instance）**：按类的规定真正创建出来的个体，每个对象都有自己具体的属性值。`gene_a` 是一个对象，`gene_b` 是另一个对象。

把**类创建对象的过程**叫**实例化（instantiate）**。在 Python 里，实例化写成 `类名(参数)`，例如 `Gene("TP53", 1182)`，不需要像 Java、C++ 那样写 `new`。

<figure class="doc-figure doc-figure--diagram">
  <img src="./class-object.svg" alt="类与对象示意图：类 Gene 规定属性 name、length 和方法 describe()、gc()；实例化后得到对象 gene_a（name 为 TP53，length 为 1182）与 gene_b（name 为 BRCA1，length 为 5592）；方法定义在类里，所有实例共享" width="720" height="300" loading="lazy">
  <figcaption>类是模板，对象是按模板创建出来的实例。每个对象各自保存一份实例属性；方法定义在类里，由所有实例共享。</figcaption>
</figure>

关于类和对象，记住三句话：

- **一个类可以创建任意多个对象**，就像一套模具可以压出很多产品；
- **每个对象有独立的实例属性**，修改 `gene_a.length` 不会影响 `gene_b.length`；
- **方法定义在类里，被所有对象共享**，同一个方法通过 `self` 区分当前操作的是哪个对象。

## 属性

**属性（attribute）** 是对象身上保存的数据，用**点号 `.`** 访问，写成 `对象.属性名`。比如 `gene_a.name` 取到 `"TP53"`，`gene_a.length` 取到 `1182`。属性分成两种：

| 种类 | 定义位置 | 归属 | 访问方式 |
| --- | --- | --- | --- |
| 实例属性 | 通常在 `__init__` 里通过 `self.属性名 = 值` 绑定 | 每个对象各自一份 | `对象.属性` |
| 类属性 | 直接写在类体中、方法外面 | 类本身一份，所有实例共享 | `类.属性` 或 `对象.属性` |

属性不仅能读，还能改：`gene_a.length = 1200` 会更新该对象的属性；给一个不存在的属性赋值 `gene_a.note = "肿瘤相关"`，会为这个对象新建一个实例属性。要注意的是：**通过对象给属性赋值，改的永远是对象自己的实例属性**，不会影响类和其他对象。

<div class="py-run" data-py-run data-title="实例属性与类属性">
<script type="text/x-python">
class Gene:
    category = "protein-coding"          # 类属性：所有实例共享

    def __init__(self, name):
        self.name = name                 # 实例属性：每个对象一份

a, b = Gene("TP53"), Gene("BRCA1")
a.category = "non-coding"                # 在 a 上新建实例属性，遮蔽类属性
print(a.category, b.category, Gene.category)
print(a.__dict__, b.__dict__)
</script>
</div>

输出依次是 `non-coding protein-coding protein-coding` 和 `{'name': 'TP53', 'category': 'non-coding'} {'name': 'BRCA1'}`。`a.category = ...` 只在 `a` 自己身上加了一个属性，`b` 仍然从类里读到 `"protein-coding"`。想真正修改共享的类属性，应写 `Gene.category = ...`。

`对象.__dict__` 可以看到对象自己的属性字典（类属性不在里面）；`dir(对象)` 列出所有能访问的名字；内置函数 `hasattr()`、`getattr()`、`setattr()` 可以在名字是变量时动态读写属性，例如 `getattr(gene_a, "name")`。

## 方法

**方法（method）** 是**定义在类里的函数**，用来操作对象的数据或实现对象的行为，调用写成 `对象.方法名(参数)`。例如 `gene_a.describe()` 返回当前对象的描述。

方法和普通函数最明显的区别是：实例方法的第一个参数固定写 **`self`**，它代表“调用这个方法的那个对象”。调用时不用手动传 `self`，Python 会自动把对象传进去，所以：

```python
gene_a.describe()          # 调用时看起来没有参数
Gene.describe(gene_a)      # 实际执行的是这个，两者等价
```

Java、C++ 里对应的是隐式的 `this` 指针，不用写在参数列表里；Python 选择把 `self` 显式写出来。同样，方法内部访问属性必须写 `self.name`，不能直接写 `name`——那样会被当成一个普通局部变量。这也是初学 Python 类时最常见的报错来源：`NameError: name 'name' is not defined`。

方法按用途和修饰方式可以分为**实例方法**（带 `self`，最常用）、**类方法**（`@classmethod`，带 `cls`）和**静态方法**（`@staticmethod`，不带 `self` 或 `cls`），2.2 会详细对比。

## 封装、继承、多态

面向对象有三大基本特征，后面两节会反复用到，这里先建立概念：

<figure class="doc-figure doc-figure--diagram">
  <img src="./oop-three-pillars.svg" alt="面向对象三大特征示意图：封装把属性和方法包进类里、只暴露 gc() 和 describe() 等接口；继承让 DNASequence 和 RNASequence 复用 Sequence 的 length()、gc() 并各自扩展；多态让 DNA 对象和 Protein 对象对同一个 describe() 调用做出不同响应" width="720" height="300" loading="lazy">
  <figcaption>封装管“藏”，继承管“复用与扩展”，多态管“同一接口、不同实现”。</figcaption>
</figure>

- **封装**（encapsulation）：把数据（属性）和操作数据的方法包进类里，**只对外暴露必要的接口，隐藏内部实现细节**。使用对象的人只需知道 `seq.gc()` 能算出 GC 含量，不用关心它内部怎么统计、怎么存储。封装让对象更安全、更容易替换内部实现。Python 没有强制访问控制，靠 **命名约定** 表示“内部使用”：单个下划线开头的 `_clean()` 表示不希望外部直接调用，双下划线开头的 `__secret` 会触发名称改写，用来避免子类意外覆盖。
- **继承**（inheritance）：一个类（**子类**）在另一个类（**父类**、基类）的基础上，**复用**父类的属性和方法，并可以**扩展**新功能或**重写**已有方法。它表达的是“**是一种**”（is-a）关系：`DNASequence` 是一种 `Sequence`，所以它自动拥有计算长度、GC 含量的方法，只要再加上自己特有的反向互补方法。
- **多态**（polymorphism）：**同一个方法调用，作用在不同类的对象上，产生不同的行为**。只要不同类的对象都提供了同名的方法，调用方就可以统一写成 `for s in seqs: s.describe()`，不必用 `if` 判断具体是哪种类型。它表达的是“**同一接口，多种实现**”，让程序更容易扩展。

| 特征 | 解决的问题 | 一句话 | 对应内容 |
| --- | --- | --- | --- |
| 封装 | 数据被随意修改、实现细节外泄 | 把属性和方法包起来，只露出接口 | 2.2：实例属性、类属性、`_` 命名约定 |
| 继承 | 重复写相似代码 | 子类复用父类并扩展 | 2.3：`class 子类(父类)`、`super()`、方法重写 |
| 多态 | 调用方要不断判断具体类型 | 同一调用，在各自的对象上执行各自的实现 | 2.3：鸭子类型、抽象基类、方法重写 |

## Python 中一切皆对象

Python 语言的一个鲜明特点是 **“一切皆对象”**。不只是类创建出来的实例，**数字、字符串、列表、字典、函数、模块，连类本身都是对象**，因此它们都可以用 `type()` 查看类型、用 `dir()` 查看可用的方法和属性、作为参数传递。

<div class="py-run" data-py-run data-title="一切皆对象">
<script type="text/x-python">
class Gene:
    pass

def gc(seq):
    return sum(ch in "GC" for ch in seq) / len(seq)

print(type(42).__name__, type("ATGC").__name__)
print(type(gc).__name__, type(Gene).__name__)
print(isinstance(gc, object), callable(gc), "ATGC".lower())
</script>
</div>

依次输出 `int str`、`function type`、`True True atgc`：数字的类型是 `int`，字符串是 `str`，函数是 `function`，而**类 `Gene` 本身是 `type` 的一个实例**。这意味着 `"ATGC".lower()` 和 `gc("ATGC")` 本质上都是在“调用对象的方法”；连 `1 + 2` 也是调用 `(1).__add__(2)` 的结果，`len("ATGC")` 调用的则是字符串对象的 `__len__()`。理解了这一点，2.2 里“给自己写的类定义 `__add__` 就能支持 `+`”就非常自然了。

Python 中每个对象都带有三样东西：**身份**（identity，可用 `id()` 查看，对象存活期间不变）、**类型**（type，即所属的类，可用 `type()` 查看）和**值**（value，存在属性里）。`is` 比较的是身份（是不是同一个对象），`==` 比较的是值，比较结果取决于类如何实现。

## 与其他语言比较

同样叫面向对象，Python 和 Java、C++ 在设计取向上差别明显。下表先把结论列出来：

| 对比项 | Python | Java | C++ |
| --- | --- | --- | --- |
| 类定义 | `class Gene:` 加缩进 | `class Gene { ... }` | `class Gene { ... };` |
| 构造方法 | `__init__(self, ...)` | 与类同名的方法 | 与类同名的构造函数 |
| 创建对象 | `g = Gene()`，不用 `new` | `Gene g = new Gene();` | `Gene g;`（栈）或 `new Gene()`（堆） |
| 当前对象 | `self` 显式写在参数表 | `this` 隐式可用 | `this` 隐式可用 |
| 访问控制 | 无强制关键字，靠约定：`_x` 内部使用、`__x` 名称改写 | `private` / `protected` / `public` | `private` / `protected` / `public`，另有 `friend` |
| 继承 | `class B(A):`，支持多继承 | `extends` 单继承，多接口用 `implements` | 支持多继承，虚基类解决菱形继承 |
| 多态基础 | 鸭子类型（运行时看有没有该方法），可用 `abc` 抽象基类约束 | 名义类型（编译期检查继承/接口） | 虚函数 + 基类指针/引用 |
| 方法重载 | 不支持同名不同参数列表 | 支持，编译期按参数类型和个数选择 | 支持 |
| 运算符重载 | 支持，通过 `__add__` 等特殊方法 | 不支持（仅字符串拼接等语言特例） | 支持，`operator+` 等 |
| 内存清理 | 引用计数 + 垃圾回收，`__del__` 时机不保证，推荐 `with` | 垃圾回收，`try-with-resources` | 析构函数 `~C()`，RAII 确定性释放 |

结合表格，重点理解三处差异：

- **没有 `new`，也没有强制的访问修饰符。** Python 里类也是对象，调用类名就完成了实例化；属性都是公开的，“私有”只靠 `_` 和 `__` 的约定以及名称改写实现，防君子不防小人。Java、C++ 的 `private` 由编译器强制检查，违背会直接编译失败。
- **方法重载不是 Python 的特性。** Java、C++ 可以在一个类里写多个同名但参数不同的方法，编译器根据调用时的实参挑选版本；Python 在类体里写两个同名 `def`，后一个会直接覆盖前一个，只保留最后一个（2.2 与 2.3 会详细辨析重写、重载与运算符重载）。
- **多态依赖运行时查找。** Python 不要求在编译期声明“我实现了某个接口”，只要对象有被调用的方法就能工作，这叫**鸭子类型**（duck typing）；Java、C++ 则依赖继承或接口声明，在编译期就确定类型关系。

再看一个有意思的对照：**Java 的 `int`、`double`、`char` 不是对象**，它们是基本数据类型，不能调用方法，需要装箱成 `Integer` 等类；C++ 的值类型和对象语义也有区别；而 Python 的 `42`、`"ATGC"` 全是对象，统一按引用使用。这让 Python 的面向对象更整齐，代价是运行速度比 C++ 慢、没有编译期的静态检查。

## 常见误解辨析

- **“对象就是字典”**：对象可以保存属性，`obj.__dict__` 也确实是字典，但对象还有类型、方法、继承关系，`obj.name` 还会沿类与继承链查找，不能等同于普通字典。
- **“修改类属性会影响所有实例，所以 `a.category = ...` 改了类属性”**：不是。通过实例赋值只会新建或修改该实例自己的属性，从而**遮蔽**类属性；要改共享的类属性必须写 `Gene.category = ...`。
- **“Python 没有真正的私有，所以封装没意义”**：封装的目的首先是组织代码、暴露清晰接口、便于修改内部实现，其次才是防误用；约定和文档在 Python 社区是有效的，必要时还可以用 `@property` 控制读写。
- **“实例方法可以直接用类名调用”**：`Gene.describe()` 会报错，因为缺少 `self`；必须写成 `Gene.describe(gene_a)` 把实例传进去，这恰好说明了 `self` 就是第一个普通参数。

## 小结

| 术语 | 英文 | 解释 |
| --- | --- | --- |
| 类 | class | 抽象的模板，规定一类对象的属性和方法 |
| 对象 / 实例 | object / instance | 按类创建出来的具体个体，拥有自己的实例属性 |
| 实例化 | instantiate | 用类创建对象的过程，Python 写作 `对象 = 类(...)` |
| 属性 | attribute | 对象或类上保存的数据，用 `对象.属性` 访问 |
| 实例属性 | instance attribute | 绑定在对象自己身上的属性，每个对象一份 |
| 类属性 | class attribute | 定义在类体中的属性，所有实例共享 |
| 方法 | method | 定义在类里的函数，实例方法第一个参数是 `self` |
| 构造方法 | constructor | 创建对象时自动调用的初始化方法，Python 中是 `__init__` |
| 封装 | encapsulation | 把数据和操作打包进类，只暴露必要接口 |
| 继承 | inheritance | 子类复用父类的属性和方法并扩展，表达 is-a 关系 |
| 多态 | polymorphism | 同一方法调用在不同类的对象上产生不同行为 |
| 鸭子类型 | duck typing | 不检查类型，只看对象是否具备所需的方法，是 Python 多态的基础 |

面向对象的四个核心术语可以放在一起记：**类**是模板，**对象**是模板造出的实例，**属性**是对象的数据，**方法**是对象的动作；封装、继承、多态是组织这些类和对象的三大手段。下一节就进入 Python 的具体写法。

## 【名词解释】

**1.** 类、对象、实例化

??? question "名词解释 1 参考答案"
    **类（class）**：用 `class` 定义的抽象模板，规定这一类对象拥有哪些属性、能执行哪些方法。类本身不保存某个具体对象的数据，例如 `Gene` 规定基因对象有 `name`、`length` 属性和 `describe()` 方法。类也是对象，它的类型是 `type`。

    **对象（object）**：按照类创建出来的具体个体，也叫**实例（instance）**。每个对象有独立的实例属性，共享类定义的方法。`gene_a = Gene("TP53", 1182)` 中的 `gene_a` 就是 `Gene` 类的一个对象。

    **实例化（instantiate）**：用类创建对象的过程，Python 中写作 `对象 = 类名(参数)`。执行时会先创建新对象，再自动调用构造方法 `__init__` 完成初始化。一个类可以被实例化任意多次，得到互不影响的多个对象。

**2.** 属性与方法

??? question "名词解释 2 参考答案"
    **属性（attribute）**：类或对象身上保存的数据，通过点号访问，如 `gene_a.name`。**实例属性**通常写在 `__init__` 中，用 `self.属性名 = 值` 绑定，属于每个对象自己，彼此独立；**类属性**直接写在类体中、方法之外，属于类本身，所有实例共享。通过对象给属性赋值只作用于该对象自己，会遮蔽同名的类属性；修改共享的类属性要写 `类名.属性名 = 新值`。

    **方法（method）**：定义在类里的函数，描述对象能做的动作，通过 `对象.方法名(参数)` 调用。实例方法的第一个参数必须是 `self`，调用时由 Python 自动把对象传进去，方法内部通过 `self.属性` 访问属性。按修饰器还可分为 `@classmethod` 类方法（第一个参数是 `cls`）和 `@staticmethod` 静态方法（没有 `self`、`cls`）。

**3.** 封装、继承、多态

??? question "名词解释 3 参考答案"
    **封装**：把属性（数据）和操作数据的方法打包到类中，只对外暴露必要的接口、隐藏内部实现细节。使用者只需调用公开方法，无需关心内部如何存储与计算，便于修改实现而不影响调用方。Python 没有强制的访问修饰符，用单个下划线 `_name` 约定“内部使用”，双下划线 `__name` 触发名称改写。

    **继承**：一个类（子类）基于另一个类（父类）定义，自动复用父类的属性和方法，并可添加新成员或重写已有方法，表达“是一种”（is-a）关系，如 `class DNASequence(Sequence):`。Python 支持多继承，方法查找顺序由 MRO 决定，子类可用 `super()` 调用父类实现。

    **多态**：同一个方法调用作用在不同类的对象上，表现出各自不同的行为；调用方只依赖共同的接口，不关心对象的具体类型。例如不同序列类都实现 `describe()`，循环调用 `s.describe()` 时各自执行自己的版本。Python 的多态以**鸭子类型**为基础，只要对象有被调用的方法即可，也可以用 `abc` 抽象基类做接口约束。

**4.** 面向过程与面向对象

??? question "名词解释 4 参考答案"
    **面向过程**：以“步骤和函数”为中心组织程序，数据与操作数据的函数分开存放，函数通过参数接收数据、返回结果，适合线性流程和小型工具脚本，代表语言是 C。

    **面向对象**：以“对象”为中心组织程序，把数据和操作数据的方法封装成类，再由类创建出相互协作的对象，通过封装、继承、多态来组织复杂系统，适合实体多、状态多、需要多人协作的项目，代表语言是 Python、Java、C++。

    两者并不互斥：面向对象的方法内部仍然用过程式的分支、循环完成具体逻辑，Python 同时支持两种风格。

## 【选择题】

**1.** 下列关于类和对象的说法，正确的是？

- A. 类就是对象，创建一个类就等于创建了一个实例
- B. 类规定属性和方法，对象是按类创建出来的具体实例
- C. 同一个类的两个对象共享同一份实例属性
- D. 修改一个对象的实例属性，会同时修改同类其他对象的同名属性

??? question "第 1 题参考答案与解析"
    **B**。

    - **A 错误**：类是抽象的模板，对象是类的实例；`gene_a = Gene("TP53", 1182)` 才是实例化。类本身在 Python 里也是一个对象，但这不代表“类就是实例”。
    - **B 正确**：类规定这一类对象有哪些属性和方法，对象按类的规定创建，拥有自己的一份实例属性。
    - **C 错误**：实例属性每个对象各自一份，互不共享；只有类属性和类中定义的方法由所有实例共享。
    - **D 错误**：`gene_a.length = 1200` 只修改 `gene_a` 自己的属性，`gene_b.length` 不受影响。

**2.** 下面代码的输出是？

```python
class Gene:
    category = "coding"
    def __init__(self, name):
        self.name = name

a = Gene("A")
b = Gene("B")
a.category = "non-coding"
print(a.category, b.category, Gene.category)
```

- A. `non-coding non-coding non-coding`
- B. `non-coding coding coding`
- C. `coding coding non-coding`
- D. `non-coding coding non-coding`

??? question "第 2 题参考答案与解析"
    **B（`non-coding coding coding`）**。

    `category` 是类属性，`a` 和 `b` 默认都从类里读到 `"coding"`。执行 `a.category = "non-coding"` 时，Python 会在 `a` 自己的实例属性字典里新建 `category`，它**遮蔽**了类属性，所以 `a.category` 变成 `"non-coding"`；但类属性 `Gene.category` 没有变，`b` 也没有自己的 `category`，仍从类里读到 `"coding"`。如果写的是 `Gene.category = "non-coding"`，三者才会都变成 `"non-coding"`（`a` 除外，因为它已被自身属性遮蔽）。

**3.** （多选）关于 Python 中“一切皆对象”，下列说法正确的是？

- A. 字符串 `"ATGC"`、列表 `[1, 2]`、函数、模块都是对象
- B. 类本身也是对象，`type(Gene)` 的结果是 `type`
- C. `all` 是 Python 的关键字，也是对象
- D. `len("ATGC")` 本质上调用了字符串对象的 `__len__()` 方法
- E. 整数 `42` 和 Java 的 `int` 一样，都是非对象的基本数据类型

??? question "第 3 题参考答案与解析"
    **A、B、D**。

    - **A 正确**：Python 中数字、字符串、容器、函数、模块、类都是对象，都有类型，可以查看 `type()`、`dir()`，也可以作为参数传递。
    - **B 正确**：类是 `type` 的实例，`type(Gene)` 得到 `<class 'type'>`；同时 `Gene` 又继承自 `object`。
    - **C 错误**：`all` 是内置函数（built-in function），是对象，但**不是关键字**，关键字列表里没有它，它可以被重新赋值（虽然不推荐）。
    - **D 正确**：内置函数 `len(obj)` 会调用 `obj.__len__()`；自定义类实现 `__len__` 后也能用 `len()` 求长度。
    - **E 错误**：Python 的整数是 `int` 类的实例，是对象，可以调用方法，例如 `(42).bit_length()`；Java 的 `int` 等基本类型才不是对象。

**4.** 与其他语言相比，Python 面向对象的特点是？

- A. 实例化必须使用 `new` 关键字，如 `g = new Gene()`
- B. 用 `private` 关键字声明私有属性，编译器强制禁止外部访问
- C. 支持在同一个类中定义多个同名但参数不同的方法，由编译器选择
- D. 不需要 `new`，访问控制靠命名约定，多态可以通过鸭子类型实现

??? question "第 4 题参考答案与解析"
    **D**。

    - **A 错误**：Python 直接写 `g = Gene()`，调用类就完成实例化；`new` 是 Java、C++ 的写法。
    - **B 错误**：Python 没有 `private` 关键字，用 `_x` 约定内部使用、`__x` 触发名称改写，外部仍然可以访问，不是编译器强制。
    - **C 错误**：Python 不支持按参数列表重载方法，后定义的同名方法会覆盖先定义的；替代方案是默认参数、`*args`、`singledispatchmethod` 等。
    - **D 正确**：Python 不用 `new`，访问控制靠约定，多态不要求继承自共同基类，只要对象有所需方法即可（鸭子类型），也可用 `abc` 抽象基类做约束。

**5.** 下列面向对象特征与描述对应正确的是？

- A. 封装：子类复用父类的属性和方法
- B. 继承：同一方法调用在不同类对象上产生不同行为
- C. 多态：把数据和操作数据的方法包起来，只暴露必要接口
- D. 以上对应都不正确

??? question "第 5 题参考答案与解析"
    **D**。

    正确对应是：**封装**——把属性和方法包进类里，隐藏实现细节、只暴露接口；**继承**——子类复用父类的属性和方法并可扩展；**多态**——同一接口在不同类的对象上有不同实现。选项把三者两两错位了。

**6.** 下面代码运行后，输出的第二行是？

```python
class Seq:
    def __init__(self, text):
        self.text = text
    def length(self):
        return len(self.text)

s1 = Seq("ATGC")
s2 = Seq("GGCCAA")
print(s1.length(), s2.length())
print(Seq.length(s2))
```

- A. `4`
- B. `6`
- C. `10`
- D. 报错，因为通过类名调用实例方法缺少 `self`

??? question "第 6 题参考答案与解析"
    **B（`6`）**。

    第一行 `s1.length()` 输出 `4`，`s2.length()` 输出 `6`。第二行 `Seq.length(s2)` 是合法的：通过类访问函数得到的就是普通函数，只要手动把实例 `s2` 传给第一个参数 `self`，效果等价于 `s2.length()`，返回 `6`。真正会报错的是 `Seq.length()`——没有传入 `self`，会提示缺少一个必需的位置参数。

## 【简答题】

**问题1**：以生物信息学中的“基因”为例，说明类、对象、属性、方法分别对应什么，并解释类属性与实例属性的区别。

??? question "问题 1 参考答案"
    以基因为例：

    - **类**：`Gene`，抽象规定基因对象都有名字、序列、长度等属性，都能计算 GC 含量、给出描述等方法；类本身不是某一个具体的基因。
    - **对象**：`gene_a = Gene("TP53", "ATGC")`、`gene_b = Gene("BRCA1", "GGCC")` 是按 `Gene` 创建出的两个实例，各自保存具体基因的数据。
    - **属性**：`gene_a.name`、`gene_a.seq`、`gene_a.length` 是对象保存的数据；它们通常写在 `__init__` 里，通过 `self.属性 = 值` 绑定到对象身上。
    - **方法**：`gene_a.gc()`、`gene_a.describe()` 是定义在类里、用来操作属性的函数；实例方法的第一个参数 `self` 代表调用它的那个对象，方法内部通过 `self.seq` 读取当前对象的序列。

    **类属性与实例属性的区别**：

    - 类属性直接定义在类体中、方法之外，属于类本身，所有实例共享同一份；适合保存所有对象都一样的默认值或常量，例如 `category = "protein-coding"`。
    - 实例属性通常在 `__init__` 里通过 `self.xxx = ...` 创建，每个对象各自一份，互不影响。
    - 通过实例读取属性时，会先找实例自己的 `__dict__`，找不到再找类；通过实例赋值 `a.category = ...` 会在 `a` 上新建实例属性并遮蔽类属性，不会修改类属性；要修改共享值必须写 `Gene.category = ...`。
    - 注意可变类属性（如列表）被多个实例共享时，一个实例原地修改会影响所有实例，这类值应放到 `__init__` 里为每个实例单独创建。

**问题2**：面向过程与面向对象有什么区别？各自适合什么场景？

??? question "问题 2 参考答案"
    **组织中心不同**：面向过程以“步骤和函数”为中心，数据和操作数据的函数分开存放，函数通过参数接收数据、返回结果；面向对象以“对象”为中心，把数据和操作数据的方法封装进类，由类创建对象，对象之间通过调用方法协作。

**封装方式不同**：面向过程靠函数封装逻辑，数据往往是全局的或作为参数在函数间传递；面向对象把属性和方法绑定在对象上，对外只暴露必要的方法作为接口。

**复用与扩展方式不同**：面向过程复用函数，扩展新需求时常常要增加参数或修改调用链；面向对象通过创建多个对象复用类，通过继承和方法重写扩展已有类，通过多态统一调用不同类的实现。

**适用场景不同**：面向过程适合步骤清晰、状态较少的线性任务，例如一次性的数据清洗脚本、简单的格式转换、小规模的计算流程；面向对象适合实体多、每个实体有独立状态、需要长期维护和多人协作的系统，例如带序列对象的生物信息分析库、GUI 程序、Web 后端。

**两者不是对立的**：面向对象的方法内部仍然用顺序、分支、循环等过程式代码实现，Python 两种风格都支持。实际写代码时，小工具用函数就很好，需要维护复杂状态和实体关系时再引入类。

**问题3**：与其他语言（Java、C++）相比，Python 的面向对象有哪些主要不同？请至少列出四点。

??? question "问题 3 参考答案"
    1. **实例化不需要 `new`**：Python 直接写 `g = Gene("TP53", 1182)`，调用类名就完成对象创建并自动调用 `__init__`；Java、C++ 要写 `new`。
    2. **构造方法与访问控制不同**：Python 用 `__init__(self, ...)` 初始化对象，没有强制的 `private`/`protected`/`public`，靠约定 `_x`（内部使用）和 `__x`（名称改写）表示访问意图；Java、C++ 有编译器强制检查的访问修饰符。
    3. **`self` 必须显式写出**：Python 的实例方法第一个参数必须是 `self`，方法内部访问属性也要写 `self.name`；Java、C++ 的 `this` 可以省略。
    4. **不支持方法重载**：Python 不能在同一个类里定义多个同名但参数不同的方法，后定义的会覆盖先定义的；需要类似效果时用默认参数、`*args`、类型判断或 `functools.singledispatchmethod`。
    5. **支持运算符重载与多继承**：Python 通过 `__add__`、`__lt__`、`__eq__` 等特殊方法支持运算符重载（Java 不支持），并且支持多继承，方法查找顺序由 MRO 确定。
    6. **多态基础是鸭子类型**：Python 不要求在编译期声明接口，运行时只看对象有没有对应方法；Java、C++ 依赖继承、接口或虚函数在编译期确定类型关系。类本身也是对象，类型为 `type`。
    7. **一切皆对象**：Java 的基本类型 `int` 等不是对象，而 Python 的数字、字符串、函数、模块、类都是对象，统一按引用传递。

## 【代码填空】

**1.** 补全类定义与实例化部分。需要补全 **3 处 `___`**，使程序输出：

```text
TP53: 4 bp, GC = 50%
```

其余代码已锁定：

<div class="py-run" data-py-run data-title="代码填空：类、属性与方法" data-py-answer>
<script type="text/x-python">
class Gene:
    def ___ (self, name, seq):
        self.name = name
        self.seq = seq

    def gc(self):
        return sum(ch in "GC" for ch in self.seq) / len(self.seq)

gene = ___(___)
print(f"{gene.name}: {len(gene.seq)} bp, GC = {gene.gc():.0%}")
</script>
<script type="text/x-python" data-py-answer>
class Gene:
    def __init__(self, name, seq):
        self.name = name
        self.seq = seq

    def gc(self):
        return sum(ch in "GC" for ch in self.seq) / len(self.seq)

gene = Gene("TP53", "ATGC")
print(f"{gene.name}: {len(gene.seq)} bp, GC = {gene.gc():.0%}")
</script>
</div>

??? question "代码填空 1 参考答案与解析"
    **三处答案**：

    1. `def ___ (self, name, seq):` 填 **`__init__`**：创建对象时自动调用的**构造方法**，它的名字是双下划线开头和结尾的 `__init__`。
    2. `gene = ___(___)` 的第一个空填 **`Gene`**：用**类名**创建对象（实例化）。
    3. 第二个空填 **`"TP53", "ATGC"`**：传给构造方法的实参，依次绑定到 `name`、`seq`。

    完整代码：

    ```python
    class Gene:
        def __init__(self, name, seq):
            self.name = name
            self.seq = seq

        def gc(self):
            return sum(ch in "GC" for ch in self.seq) / len(self.seq)

    gene = Gene("TP53", "ATGC")
    print(f"{gene.name}: {len(gene.seq)} bp, GC = {gene.gc():.0%}")
    ```

    **要点**：

    - `__init__` 前后各是两个下划线，写成一个或三个都会导致实例化时不调用初始化，属性不存在；
    - 实例属性 `self.name`、`self.seq` 属于 `gene` 这个对象，通过 `gene.name`、`gene.seq` 读取；
    - `gene.gc()` 是**方法调用**，`self` 自动绑定到 `gene`，`"ATGC"` 中 G、C 各一个，`2 / 4 = 0.5`，`{:.0%}` 输出 `50%`。

**2.** 补全程序，体验“对象各自独立”的特点。需要补全 **2 处 `___`**，使程序输出：

```text
a: 4, b: 7
a: 12, b: 7
```

<div class="py-run" data-py-run data-title="代码填空：实例属性互不影响" data-py-answer>
<script type="text/x-python">
class SeqRecord:
    def __init__(self, name, seq):
        self.name = ___
        self.seq = seq

    def length(self):
        return len(self.seq)

a = SeqRecord("a", "ATGC")
b = SeqRecord("b", "GGCCAAA")
print(f"{a.name}: {a.length()}, {b.name}: {b.length()}")
___.seq = "ATGCGGCCATGA"
print(f"a: {___.length()}, b: {b.length()}")
</script>
<script type="text/x-python" data-py-answer>
class SeqRecord:
    def __init__(self, name, seq):
        self.name = name
        self.seq = seq

    def length(self):
        return len(self.seq)

a = SeqRecord("a", "ATGC")
b = SeqRecord("b", "GGCCAAA")
print(f"{a.name}: {a.length()}, {b.name}: {b.length()}")
a.seq = "ATGCGGCCATGA"
print(f"a: {a.length()}, b: {b.length()}")
</script>
</div>

??? question "代码填空 2 参考答案与解析"
    **两处答案**：

    1. `self.name = ___` 填 **`name`**：把构造方法的形参 `name` 赋给实例属性；如果写成 `self.name = self.name`，此时右边的 `self.name` 还不存在，会报 `AttributeError`。
    2. `___.seq = "ATGCGGCCATGA"` 填 **`a`**：只给对象 `a` 的 `seq` 属性重新赋值，长度变为 12；`b.seq` 仍是 `"GGCCAAA"`，长度保持 7。注意右侧 print 中的空也填 `a`。

    完整代码与输出：

    ```python
    class SeqRecord:
        def __init__(self, name, seq):
            self.name = name
            self.seq = seq

        def length(self):
            return len(self.seq)

    a = SeqRecord("a", "ATGC")
    b = SeqRecord("b", "GGCCAAA")
    print(f"{a.name}: {a.length()}, {b.name}: {b.length()}")
    a.seq = "ATGCGGCCATGA"
    print(f"a: {a.length()}, b: {b.length()}")
    ```

    ```text
    a: 4, b: 7
    a: 12, b: 7
    ```

    **思路**：`__init__` 中的 `self` 指向正在创建的那个对象，每个对象调用一次就得到一份独立的实例属性。`a.seq = ...` 只修改 `a` 的属性，`b` 不受影响，最后一行 `b.length()` 仍然是 `7`。

    **常见错误**：把第二个空写成 `SeqRecord` 或 `self`：前者会出错（类对象没有 `seq` 实例属性，直接赋值只会污染类），后者在模块顶层没有定义。赋值语句的左边必须是具体的对象名 `a`。
