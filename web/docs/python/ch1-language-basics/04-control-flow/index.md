---
comment_id: python-control-flow
---

# 1.4　流程控制

程序默认从上到下一句一句顺序执行。要让程序**按条件选择**走哪条路、**重复执行**某段代码，就需要流程控制。C++ 用 `if`、`while`、`for` 加花括号完成这件事；Python 的思路相同，但划分代码块的方式换成了**缩进**。

## 缩进：Python 的代码块

在 C++ 里，一个代码块由花括号 `{}` 围出，缩进只是让代码好看。Python 没有花括号，**一行末尾的冒号 `:` 加上缩进**就表示“下面是一个代码块”，**缩进相同的连续几行属于同一个代码块**：

<figure class="doc-figure doc-figure--diagram">
  <img src="./indent-blocks.svg" alt="C++ 用花括号划分代码块，Python 用缩进划分代码块" width="720" height="260" loading="lazy">
  <figcaption>C++ 用花括号决定代码块；Python 用冒号后的缩进决定代码块，取消缩进就回到外层。</figcaption>
</figure>

```python
score = 75
if score >= 60:
    print("及格")
    print("继续加油")
print("结束")
```

前两行 `print` 缩进相同，都属于 `if` 成立时才执行的代码块；最后一行没有缩进，回到外层，所以不管 `score` 多少都会执行。写代码时注意几条规则：

- **语句行尾的冒号不能省**：`if`、`elif`、`else`、`while`、`for` 和之后会学的函数定义都以冒号结束；
- **同一代码块缩进量必须一致**，多一个空格、少一个空格都会报 `IndentationError`；
- **约定每层缩进 4 个空格**（PEP 8），并且**不要混用 Tab 和空格**，不同编辑器对 Tab 宽度处理不同，容易报 `TabError`；
- **空行和注释不参与缩进**，但代码块里不能什么都没有，暂时不写内容就放一个 `pass`；
- 缩进在 Python 里是**语法**，复制、粘贴代码时尤其要检查缩进有没有被带歪。

## 条件语句：if / elif / else

C++ 用 `if ... else if ... else`，Python 把 `else if` 合成了一个关键字 **`elif`**：

```python
if score >= 90:
    level = "优秀"
elif score >= 60:
    level = "及格"
else:
    level = "不及格"
```

- 条件后面写冒号，Python **不需要给条件加圆括号**，代码块也不用花括号；
- `elif` 从上往下依次判断，**只执行第一个成立的分支**；前面都不成立才轮到 `else`；
- `else` 永远放在最后、最多出现一次，它没有条件。

Python 的条件最终都会被当作**真假值**来判断：`False`、`None`、数值 `0` 和 `0.0`、空字符串 `""`、空列表 `[]`、空字典 `{}` 等都算假，其余基本都是真。同时，Python 支持把比较连起来写：

| 条件 | 含义 | C++ 中的对应写法 |
| --- | --- | --- |
| `60 <= score < 90` | 两边同时满足 | `score >= 60 && score < 90` |
| `score < 60 or score > 100` | 任一成立 | <code>score &lt; 60 &#124;&#124; score &gt; 100</code> |
| `not flag` | 取反 | `!flag` |

逻辑运算符是英文单词 **`and`、`or`、`not`**，不是 `&&`、`||`、`!`。简单的一分为二还可以写成一行**条件表达式**，类似 C++ 的三目运算符 `?:`：

```python
level = "及格" if score >= 60 else "不及格"
```

<div class="py-run" data-py-run data-title="if / elif / else 与真假值">
<script type="text/x-python">
score = 82
if score >= 90:
    level = "优秀"
elif score >= 60:
    level = "及格"
else:
    level = "不及格"
print(score, level)

n = 72
print(60 <= n < 90)
print("及格" if n >= 60 else "不及格")

if "":
    print("空字符串为真")
else:
    print("空字符串为假")
</script>
</div>

## while 循环

`while` 与 C++ 一样是“先判断、后执行”：条件为真就执行一次循环体，然后回到条件再判断，直到条件为假。**循环体里要有让条件趋于假的操作**，否则会变成死循环：

<div class="py-run" data-py-run data-title="while：求各位数字之和" data-py-input="12345;908;0">
<script type="text/x-python">
n = int(input())
total = 0
while n > 0:
    total += n % 10      # 取个位
    n //= 10             # 去掉个位
print(total)
</script>
</div>

输入 `12345` 时依次累加 `5、4、3、2、1` 得到 `15`；输入 `0` 时条件一开始就不成立，循环一次也不执行，输出 `0`。这和 C++ 的 `while` 完全对应，只是代码块靠缩进表示。Python 没有 `do...while`，需要“至少执行一次”时通常写成 `while True:` 再配合 `break` 退出。

## for 循环与 range()（⭐重点）

C++ 的 `for (int i = 0; i < n; i++)` 用计数器控制循环次数；Python 的 `for` 更接近“**逐个取出元素**”：它遍历一个可迭代对象（字符串、`range()`、列表等），每取一个元素就执行一次循环体：

```python
for ch in "Python":
    print(ch)            # 依次输出 P、y、t、h、o、n
```

要按次数循环，最常用的是内置函数 **`range()`**：

| 写法 | 依次产生的整数 | 说明 |
| --- | --- | --- |
| `range(5)` | `0, 1, 2, 3, 4` | 从 0 开始，**不包含终点 5** |
| `range(2, 6)` | `2, 3, 4, 5` | 从 2 到 5，仍不包含终点 |
| `range(1, 10, 2)` | `1, 3, 5, 7, 9` | 第三个参数是步长 |
| `range(10, 0, -3)` | `10, 7, 4, 1` | 步长为负时从大到小 |

所以 C++ 的 `for (int i = 0; i < n; i++)`，在 Python 里写成 `for i in range(n):`。`range()` 只在使用时按规则生成整数，不会一次把整段数字都放进内存。

<div class="py-run" data-py-run data-title="for 与 range：1 到 n 求和" data-py-input="10;100">
<script type="text/x-python">
n = int(input())
total = 0
for i in range(1, n + 1):
    total += i
print(total)

for i in range(10, 0, -3):
    print(i, end=" ")
</script>
</div>

## for...else：没有被 break 时才执行else

`for` 和 `while` 后面都可以跟一个 **`else`**，这是 Python 里很有特色、也容易被误解的语法：

```python
for 变量 in 可迭代对象:
    循环体
    if 满足某条件:
        break
else:
    # 循环正常结束（没有执行 break）时执行
```

它和 `if` 的 `else` 没有关系，可以理解为 **“循环没被打断，就执行这里”**：

- `else` 与 `for` 对齐，属于这个 `for`；
- 循环里执行了 `break` 提前退出，`else` **不执行**；
- 循环一次都没执行（例如 `range()` 为空），`else` **照样执行**；
- `while ... else` 的规则完全一样：条件自然变假而结束就执行，被 `break` 打断就不执行。

以判断素数为例。C++ 里通常需要一个标记变量记录“有没有找到因子”：

```cpp
bool isPrime = true;
for (int d = 2; d < n; d++) {
    if (n % d == 0) {
        isPrime = false;
        break;
    }
}
if (isPrime) cout << "是素数";
else cout << "不是素数";
```

Python 用 `for...else` 可以省掉这个标记变量：找到因子就打印并 `break`，循环自然结束时由 `else` 宣布它是素数：

<div class="py-run" data-py-run data-title="for...else：判断素数" data-py-input="7;9;2">
<script type="text/x-python">
n = int(input())
for d in range(2, n):
    if n % d == 0:
        print(n, "不是素数")
        break
else:
    print(n, "是素数")
</script>
</div>

输入 `7` 时没有因子，循环完整走完，执行 `else` 输出“是素数”；输入 `9` 时在 `d = 3` 处 `break`，`else` 被跳过；输入 `2` 时 `range(2, 2)` 为空，一次循环都没执行，仍然执行 `else`，结果是“是素数”。在“查找某个元素，找到就退出”的场景里也是同样的写法：循环中 `break` 表示找到了，`else` 里写“没有找到”。

## break、continue 与 pass（⭐重点）

三个都能改变循环或占位的语句：

| 语句 | 作用 | 说明 |
| --- | --- | --- |
| `break` | 立即结束**当前这一层**循环 | 跳到循环后面的语句；外层循环不受影响 |
| `continue` | 跳过本次剩下的语句，开始下一次 | `for` 取下一个元素，`while` 回到条件判断 |
| `pass` | 空语句，什么也不做 | 仅用于占位，避免代码块为空报语法错误 |

<div class="py-run" data-py-run data-title="continue、break 与 pass">
<script type="text/x-python">
for i in range(1, 11):
    if i % 3 == 0:
        continue        # 跳过 3 的倍数
    if i > 8:
        break           # 超过 8 就结束循环
    print(i)

if True:
    pass                # 占位，先什么都不做
print("循环结束")
</script>
</div>

运行后输出 `1、2、4、5、7、8`：`3、6、9` 被 `continue` 跳过，`10` 触发 `break` 结束循环。嵌套循环中，`break` 和 `continue` 只作用于**最内层**那个循环；需要一次跳出多层时，常用一个标记变量配合外层的条件判断。

另外，Python 没有 `switch` 关键字，多个并列分支直接写 `if`/`elif`；Python 3.10 起提供了 `match`/`case` 做模式匹配，后面遇到再介绍。

## 小结

- Python 用**冒号加缩进**划分代码块，同一代码块缩进必须一致，约定每层 4 个空格，不要混用 Tab。
- 分支用 `if`、`elif`、`else`，条件不需要括号；`and`、`or`、`not` 代替 `&&`、`||`、`!`，`60 <= x < 90` 这类链式比较可以直接写。
- `while` 先判断再执行；`for` 遍历可迭代对象，按次数循环用 `range(start, stop, step)`，**不含终点**。
- `for...else` 和 `while...else` 的 `else` **只在循环没有被 `break` 打断时执行**，适合“找得到就退出、找不到再处理”的场景。
- `break` 结束本层循环，`continue` 跳过本次，`pass` 用来占位。

下一节进入字符串，看看 Python 如何处理文本、格式化输出，以及 1.2 和这一节里出现的 `print(..., end=" ")`、`f-string` 等写法。

## 【选择题】

**1.** （多选）下面的代码块哪些格式正确？

**A.**

```python
if yuanshen in games:
print("原神玩家")
else :
print("未检测到原神")
```

**B.**

```python
while (40<x <=60):
    x += 3
else:
    print(x)
print(x)
```

**C.**

```python
for (i=0;i<4;i+=1):
    print(i)
```

**D.**

```python
for i in range(4):
    if i == 2:
        break
else:
    print("没有 break")
```

??? question "第 1 题参考答案与解析"
    **B、D**。这道题只判断代码格式（语法）是否正确，不要求变量事先赋值或运行时不报错。

    - **A 错误**：`if` 的代码块必须缩进，`print("原神玩家")` 顶格会让解释器报 `IndentationError`。`else :` 冒号前多一个空格本身不会报错，问题出在缩进；正确写法要把两个 `print` 都缩进，`else:` 与 `if` 对齐。
    - **B 正确**：`while` 条件外层加一对圆括号合法，`40 < x <= 60` 是链式比较；循环体 `x += 3` 缩进 4 个空格，`else:` 与 `while` 对齐，`else` 里的 `print(x)` 缩进，最后一行 `print(x)` 取消缩进回到外层。`while...else` 的写法正确。
    - **C 错误**：`for (i=0;i<4;i+=1):` 是 C/C++ 的三段式写法，Python 的 `for` 必须写成 `for 变量 in 可迭代对象:`，没有分号，也不能用 `i++`、`i+=1` 更新计数；应改为 `for i in range(4):`。
    - **D 正确**：`for...else` 的格式正确，`else:` 与 `for` 对齐，`if` 和 `break` 按层级缩进；循环中一旦执行 `break`，`else` 就不会执行，但语法本身没有问题。
  
**2.** （单选）下面的代码运行后的输出如何？

```python
x = ""
y = [None]
z = "\n"

if x == False :
    print("真")
else:
    print("假")
if y[0]:
    print("真")
else:
    print("假")
if z:
    print("真")
else:
    print("假")
```

**A.**

```
真
假
真
```

**B.**

```
假
假
真
```

**C.**

```
假
真
真
```

**D.**

```
假
假
假
```

??? question "第 2 题参考答案与解析"
    **B**。三段输出依次是“假、假、真”，关键在于区分**相等比较**和**真假判断**：

    - `x = ""` 是空字符串。`if x == False:` 做的是 `==` **相等比较**，空字符串和布尔值 `False` 不是同一个值，所以 `"" == False` 的结果是 `False`，走 `else` 输出“假”。如果写成 `if x:` 或 `if not x:`，才会按空字符串为假来判断。
    - `y = [None]`，`y[0]` 的值是 `None`。`None` 在条件中当作假，所以输出“假”。
    - `z = "\n"` 是**只包含一个换行符的字符串**，长度为 1，是**非空字符串**，在条件中当作真，所以输出“真”。空字符串 `""` 为假，但 `" "`、`"\n"`、`"\t"` 这类含空白字符的字符串都是非空的，都为真。

    因此输出顺序为“假、假、真”，对应选项 **B**。