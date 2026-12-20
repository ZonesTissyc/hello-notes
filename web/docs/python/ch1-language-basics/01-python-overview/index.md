---
comment_id: python-language-overview
---

# 1.1　Python 语言概览

## Python 的由来

Python 由荷兰程序员 **Guido van Rossum**（吉多·范罗苏姆）在 **1989 年圣诞节假期**开始编写，**1991 年 2 月发布第一个公开版本 0.9.0**。

<figure class="doc-figure doc-figure--portrait">
  <img src="./guido-van-rossum.jpg" alt="Guido van Rossum 的肖像：戴眼镜、留着胡须，身穿红色上衣" width="640" height="427" loading="lazy">
  <figcaption>Guido van Rossum，Python 语言的创造者。摄影：Daniel Stroud，<a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener">CC BY-SA 4.0</a>，来自 <a href="https://commons.wikimedia.org/wiki/File:Guido-portrait-2014.jpg" target="_blank" rel="noopener">Wikimedia Commons</a>。</figcaption>
</figure>

设计上，它参考了教学语言 ABC 的简洁风格，也吸收了 Modula-3、Unix shell 和 C 的习惯。今天 Python 由 Python 软件基金会（PSF）维护，以 PSF 许可证**开源**，可以**免费**使用和分发。

## Python 2 与 Python 3（选读）

Python 2.0 发布于 2000 年，Python 3.0 发布于 2008 年 12 月。Python2 向 Python 3 经历了艰难的过渡时期：设计者借这次大版本修正了早期遗留的一些问题，代价是不少 Python 2 代码不能直接在 Python 3 里运行。常见差异有：

- **`print` 从语句变成函数**：Python 2 写 `print "hello"`，Python 3 必须写 `print("hello")`。
- **文本与字节分开**：Python 3 的 `str` 默认是 Unicode 文本，二进制数据用 `bytes`；Python 2 的 `str` 实际是字节串，编码问题长期困扰开发者。
- **除法**：Python 2 的 `7 / 2` 得 `3`，Python 3 的 `7 / 2` 得 `3.5`；要整除写 `7 // 2`，得 `3`。
- **异常捕获**：`except Exception, e` 改为 `except Exception as e`。

**Python 2 的官方支持已于 2020 年 1 月 1 日结束**，最后一个大版本是 2.7，最后一个修复版 2.7.18 在 2020 年 4 月发布。现在**新写的程序和新发布的三方库都面向 Python 3**，遇到旧资料里的 Python 2 写法时，知道它们是历史遗留即可。

<figure class="doc-figure doc-figure--diagram">
  <img src="./python-versions-timeline.svg" alt="Python 版本时间线：Python 2 于 2000 年发布 2.0、2010 年发布 2.7、2020 年 1 月停止支持；Python 3 于 2008 年 12 月发布 3.0、2026 年 10 月发布 3.15.0、2026 年 12 月发布最新稳定版 3.15.3，3.16 计划于 2027 年 10 月发布" width="720" height="248" loading="lazy">
  <figcaption>Python 2 与 Python 3 的关键版本时间线（截至 2026 年 12 月）。</figcaption>
</figure>

Python 3 采用每年 10 月发布新版本的节奏：3.15.0 于 2026 年 10 月 9 日发布，截至 2026 年 12 月，**最新稳定版是 3.15.3（2026 年 12 月 8 日发布）**，3.16 计划在 2027 年 10 月发布。

## 最受欢迎的语言

根据 [TIOBE 编程语言社区指数](https://www.tiobe.com/tiobe-index/) 2026 年 12 月的榜单，**Python 以 22.49% 的评级排在第一位**，领先第二名 C（12.13%）超过 10 个百分点，Java（9.39%）和 C++（8.04%）分列第三、第四。**Python 近年来长期占据这份榜单的榜首**。

<figure class="doc-figure doc-figure--diagram">
  <img src="./tiobe-2026-12.svg" alt="2026 年 12 月 TIOBE 评级条形图：Python 22.49% 居首，C 12.13%，Java 9.39%，C++ 8.04%" width="720" height="276" loading="lazy">
  <figcaption>2026 年 12 月 TIOBE 评级前四名：Python 以 22.49% 位居第一，领先第二名 C 超过 10 个百分点。数据来源：TIOBE。</figcaption>
</figure>

高热的背后是**使用场景广**：数据分析、人工智能与机器学习、自动化脚本、Web 后端、科学计算，以及生物信息学里的序列处理和统计绘图，都有成熟的 Python 工具。**语法接近自然语言、要写的代码少**，也是很多人选它作为第一门编程语言的原因。

## 脚本语言：解释执行与动态类型 

**Python 属于脚本语言。** 脚本语言最初指用来指挥系统完成批处理任务的短小程序，例如 Shell 脚本；如今这个词更多指不需要单独编译就能直接运行、开发效率高的语言，Python、Perl、Ruby、JavaScript 都常被归入这一类。Python 也常被称为**“胶水语言”**，擅长把现成的程序、库和数据格式粘在一起。脚本语言并不意味着只能写小工具，Python 同样可以组织大型项目。

**Python 是解释型语言。** 用 C 或 C++ 写的程序，要先经过编译、链接，生成与平台相关的可执行文件，再交给操作系统运行；Python 不需要这一步，源码文件 `.py` 交给 Python 解释器就能执行。具体来说，**CPython 会先把源码编译成字节码，再由解释器逐条执行**，编译出的 `.pyc` 文件还会被缓存起来。课件里有时把 Python 称为 **“动态编译语言”** ，指的就是这种在运行时由解释器完成的编译： **没有提前的、独立的编译链接阶段** ，也不生成脱离解释器的机器码可执行文件。因此同一份源码只要目标机器装了 Python 解释器，通常不用修改就能在 Windows、Linux、macOS 上运行。

代价是速度。纯 Python 计算的运行速度通常比同等功能的 C/C++ 慢，不过大多数程序把时间花在调用底层库上；对性能敏感的部分也可以用 C/C++ 编写扩展，再供 Python 调用。

**“动态”的另一层含义是动态类型**：定义变量时不需要声明类型，**变量的类型由它当前指向的值决定，而且可以在运行过程中改变**：

<div class="py-run" data-py-run data-title="变量的类型由值决定">
<script type="text/x-python">
x = 10
print(type(x))
x = "ten"
print(type(x))
</script>
</div>

第一次 `type(x)` 是 `int`，第二次变成 `str`。写法灵活，代价是 **类型错误要到运行时才暴露** ，所以写的时候要多留意传给函数的值是什么类型。

## 与 Java、C++ 的对比

**三种语言的设计取向不同**，差别主要在执行方式、类型系统和内存管理：

| 对比项 | Python | Java | C++ |
| --- | --- | --- | --- |
| 类型检查 | 动态类型，运行时确定 | 静态类型，编译时检查 | 静态类型，编译时检查 |
| 执行方式 | 源码编译为字节码，由解释器执行 | 编译为字节码，由 JVM 执行，热点代码经 JIT 编译为机器码 | 编译链接为机器码，直接在 CPU 上执行 |
| 内存管理 | 解释器自动回收（引用计数 + 循环垃圾回收） | JVM 自动垃圾回收 | 手动管理，通常借助 RAII 与智能指针 |
| 代码量与开发效率 | 代码短，无需类型声明，迭代快 | 样板代码较多，工程规范严格 | 样板代码多，需要自己处理内存与底层细节 |
| 运行性能 | 通常较低，可用 C/C++ 扩展加速 | 较高，JIT 之后接近编译型语言 | 很高 |
| 典型场景 | 数据分析、AI、脚本、Web、生物信息 | 企业级后端、Android、大型服务端系统 | 系统软件、游戏引擎、高性能计算、嵌入式 |

<figure class="doc-figure doc-figure--diagram">
  <img src="./execution-models.svg" alt="执行方式对比图：Python 源码由解释器在运行时编译为字节码并逐条执行；Java 源码经 javac 编译为字节码，由 JVM 执行，热点代码经 JIT 编译；C++ 源码经编译器和链接器生成机器码可执行文件，由 CPU 直接执行" width="720" height="316" loading="lazy">
  <figcaption>三种语言从源码到运行的路径对比。</figcaption>
</figure>

这些差别决定了各自的适用场景，而不是谁替代谁。**Python 胜在开发效率，Java 胜在跨平台与成熟的工程体系，C++ 胜在性能与底层控制力。** Java 用虚拟机换取跨平台和成熟的工程体系，适合多人协作的大型业务系统；C++ 把性能和底层控制权交给程序员，适合对速度、内存或硬件有要求的场合；Python 把开发者的精力从繁琐的细节中解放出来，用更少的代码更快地把想法跑通。实际项目里三者经常配合： **Python 负责组织和调用，C/C++ 负责计算密集的部分** 。NumPy 的底层计算由 C 和 Fortran 完成，很多 Python 库也可以通过 C API、ctypes、Cython 或 pybind11 调用 C/C++ 代码。

## 关键字 （重点）

关键字（keyword）是 **Python 语法本身要用的词**，每个都有固定含义，例如 `if`、`for`、`class`、`return`。**它们不能被用作变量、函数或类的名字**，编辑器通常会把它们标成醒目的颜色。按用途可以把当前 Python 3 的关键字分成几组：

| 类别 | 关键字 |
| --- | --- |
| 常量 | `True` `False` `None` |
| 逻辑与比较 | `and` `or` `not` `in` `is` |
| 条件与循环 | `if` `elif` `else` `for` `while` `break` `continue` |
| 函数与类 | `def` `return` `lambda` `class` `yield` |
| 作用域 | `global` `nonlocal` |
| 异常处理 | `try` `except` `finally` `raise` `assert` |
| 模块导入 | `import` `from` `as` |
| 其它 | `pass` `del` `with` `async` `await` |

不需要死记硬背这张表，常用关键字在写代码的过程中自然就记住了。有了其他语言的基础，只需要熟记Python特有的关键词。



完整的列表可以让 Python 自己打印出来：

```python
import keyword

print(keyword.kwlist)              # 所有关键字
print(keyword.iskeyword("for"))    # True
```

另外还有几个**软关键字**：`match`、`case`（模式匹配）、`type`（类型别名语句）和 `_`（模式通配符）。**它们只在特定语法位置才被当作关键字**，平时仍可作为变量名，初学阶段了解即可。

## 变量命名规则

变量名、函数名、类名、模块名统称为 **标识符** （identifier）。Python 对标识符的硬性规则不多：

1. 只能由 **字母、数字和下划线 `_`** 组成；Python 3 的标识符支持 Unicode，中文、希腊字母等都可以。
2. **第一个字符必须是字母或下划线，不能是数字**。
3. **区分大小写** ，`age`、`Age`、`AGE` 是三个不同的名字。
4. **不能是关键字** ，例如 `for`、`class`、`True` 都不能当变量名。

下面这些写法可以直观对照：

| 写法 | 是否合法 | 说明 |
| --- | --- | --- |
| `score`、`max_score`、`_tmp` | 合法 | 常见风格 |
| `成绩` | 合法 | Python 3 支持中文标识符，但正式项目更推荐英文名 |
| `2nd` | 不合法 | 数字开头 |
| `max-score` | 不合法 | 含连字符，会被当成减法 |
| `user name` | 不合法 | 含空格 |
| `class` | 不合法 | 关键字 |
| `list`、`input` | 合法但不推荐 | 会遮住同名的内置函数或类型，之后调用它们容易出问题 |

除了合法，还要好读。**Python 社区在 PEP 8 中约定了一套命名风格**，日常代码一般遵循：

- 普通变量和函数：**小写字母加下划线**，如 `gc_content`、`read_fasta`（snake_case）。
- 常量：**全部大写加下划线**，如 `MAX_LENGTH`。
- 类名：**每个单词首字母大写**，如 `SequenceRecord`（PascalCase）。
- **以单个下划线开头**，如 `_helper`，表示内部使用，不希望外部直接访问；**以双下划线开头和结尾**，如 `__init__`，是 Python 自己使用的特殊名称，不要拿来表示普通变量。
- **变量名要能说明含义**：`n`、`i` 适合做循环变量，`data1`、`data2` 这类名字则很难看出用途。

## 语句与表达式 （必考）

要分清两个概念：语句与表达式。

**表达式** ： 由字面量、变量、运算符和函数调用组合而成，例如 `3 + 5`、`x * 2`、`len("ATGC")`、`x > 0`、`max(3, 7)`。**每个表达式都有值**，可以出现在另一个表达式里、赋值号右边或函数参数中。

**语句** ：是程序的一条指令，用来做赋值、导入模块、定义函数、控制分支和循环等动作，例如 `x = 3`、`import keyword`、`if x > 0:`、`for i in range(5):`、`def f():`、`return x`、`pass`。**语句执行动作，本身不作为值参与运算**。

最容易混淆的是赋值：**`x = 3` 是语句，不是表达式**。不能写 `y = (x = 3)`，这会被语法错误拒绝（Python 3.8 起有了赋值表达式 `:=`，可以写 `y = (x := 3)`，但它是后来的语法，初学知道有这回事即可）。反过来，**`print("hello")` 是一个函数调用表达式**，它的值是 `None`，主要作用是在执行时往屏幕上输出内容——有值的表达式也可以用来完成动作。

在交互式环境里两者的差别看得最明显：**输入一个表达式，解释器会直接显示它的值；输入一条赋值语句，什么都不显示**（你输入 `x = 3` 后不会看到 `3`）。在脚本文件里，**单独写一行 `3 + 5` 同样不会显示任何东西**，因为表达式算出的值没有被使用，需要写 `print(3 + 5)` 才能看到输出。

下面这段代码中，注释标出了哪些是语句、哪些是表达式：

<div class="py-run" data-py-run data-title="语句与表达式">
<script type="text/x-python">
total = 3 + 5       # 赋值语句，右边的 3 + 5 是表达式
print(total)        # print(...) 是函数调用表达式，输出 8
print(total > 6)    # total > 6 是表达式，结果是 True
</script>
</div>


## 【名词解释】

??? question "解释型语言、动态类型语言、脚本语言"
    **解释型语言**：源代码不提前编译成独立的机器码可执行文件，而是交给解释器在运行时转换并执行。Python 的 CPython 会先把源码编译成字节码，再由解释器逐条执行，仍属于解释型语言。

    **动态类型语言**：定义变量时不需要声明类型，变量的类型由它当前指向的值决定，并且可以在运行过程中改变；代价是类型错误要到运行时才暴露。

    **脚本语言**：最初指用来指挥系统完成批处理任务的短小程序（如 Shell 脚本），现在多指不需要单独编译就能直接运行、开发效率高的语言，Python、Perl、Ruby、JavaScript 都常被归入这一类。Python 也常被称为“胶水语言”，但脚本语言并不意味着只能写小工具。

??? question "语句与表达式"
    **表达式**由字面量、变量、运算符和函数调用组合而成，如 `3 + 5`、`x * 2`、`len("ATGC")`，**每个表达式都有值**；**语句**是程序的一条指令，如 `x = 3`、`import keyword`、`if x > 0:`、`def f():`、`return x`，用来完成赋值、导入、定义、分支和循环等动作，**本身不作为值参与运算**。

    需要注意的是：`x = 3` 是赋值**语句**，不是表达式（不能写 `y = (x = 3)`）；`print("hello")` 是函数调用**表达式**，它的值是 `None`，同时完成输出动作。在交互式环境里，输入表达式会直接显示它的值，输入赋值语句则什么都不显示。

## 【选择题】

**1.** Python 是开源的吗？

- A. 是
- B. 否

??? question "第 1 题参考答案与解析"
    **A（是）**。Python 由 Python 软件基金会（PSF）维护，以 PSF 许可证**开源**，任何人都可以**免费**使用、修改和分发。

**2.** `true` 和 `True` 在 Python 中是同一个意思吗？

- A. 是
- B. 否

??? question "第 2 题参考答案与解析"
    **B（否）**。Python **区分大小写**：`True` 是关键字，表示布尔真值；`true` 只是一个普通标识符，没有定义时使用会报 `NameError`。

**3.** 下列哪个是 Python 的关键字？

- A. `function`
- B. `def`
- C. `define`
- D. `func`

??? question "第 3 题参考答案与解析"
    **B（`def`）**。`def` 用来定义函数，是 Python 的关键字；`function`、`define`、`func` 都不是关键字，可以作为变量名。

**4.** （多选）下列哪些是合法的Python变量名？

- A. `function`
- B. `2nd`
- C. `_gugugaga`
- D. `咕咕嘎嘎`
- E. `true`
- F. `False`
- G. `Doubao`

??? question "第 4 题参考答案与解析"

    **A、C、D、E、G**。
    
    A. `function`（合法）： Python 中定义函数的关键字是 def，function 并不是关键字，可以作为变量名。

    B. `2nd`（不合法）： **变量名不能以数字开头**。

    C. `_gugugaga`（合法）： 变量名可以以下划线 _ 开头。

    D. `咕咕嘎嘎`（合法）： Python 3 支持 Unicode 字符，中文属于合法的字母类字符，可以作为变量名。

    E. `true`（合法）： Python 严格**区分大小写**。**True 是保留关键字**，但小写的 true 不是，因此合法（不过实际编程中不推荐这样命名，容易混淆）。
    
    G. `Doubao`（合法）： 纯英文字母组成，完全符合命名规则。

## 【简答题】

**问题1**：Python 为何如此受欢迎？请列举至少三点理由。

??? question "问题1 参考答案"
    1. **使用场景广**：数据分析、人工智能与机器学习、自动化脚本、Web 后端、科学计算，以及生物信息学里的序列处理和统计绘图，都有成熟的 Python 工具。
    2. **语法简洁、开发效率高**：语法接近自然语言，同样的功能要写的代码更少，迭代快，也适合作为第一门编程语言。
    3. **开源免费、生态丰富**：由 PSF 维护，以 PSF 许可证开源，可以免费使用和分发；标准库和第三方库丰富，跨平台支持好，社区活跃。
    4. **热度高**：长期位居 TIOBE 编程语言排行榜榜首，资料、教程和第三方库都很多，遇到问题容易找到现成的解决方案。

**问题2**：Python 为什么被称为“胶水语言”？请结合实际应用举例说明。

??? question "问题2 参考答案"
    **含义**：Python 擅长把现成的程序、库、数据格式和不同语言编写的模块“粘”在一起，用较少的代码组织起完整的处理流程。

    **举例**：

    - **科学计算**：NumPy 的底层计算由 C 和 Fortran 完成，Python 负责组织和调用，既保留脚本的开发效率，又获得底层代码的运行速度。
    - **扩展与嵌入**：通过 C API、ctypes、Cython、pybind11 等调用 C/C++ 代码，为 Python 程序补上计算密集的部分。
    - **生物信息与自动化**：用 Biopython 读取序列、调用 BLAST 等外部工具，或把数据库查询、文件处理和统计绘图串成一条流程。
    - **Web 与其他服务**：把数据库、Web API 和已有服务连接起来，快速搭建后端或自动化脚本。

