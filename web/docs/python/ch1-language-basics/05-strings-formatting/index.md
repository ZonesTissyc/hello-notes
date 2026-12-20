---
comment_id: python-strings-formatting
---

# 1.5　字符串与格式化

前面的程序里，基因名、DNA 序列、提示信息都是字符串。生物信息学的日常又几乎都在和文本打交道：读 FASTA、解析表格、拼接报告，最后再把结果整齐地打印出来。字符串是 Python 中最常用的数据类型之一，这一节依次看它的写法、索引与切片、常用方法，以及几种格式化输出方式。

## 字符串字面量

Python 用成对的引号表示字符串，**单引号和双引号完全等价**，选哪一种只影响内部引号要不要转义：

```python
a = "ATGC"
b = 'ATGC'
c = "It's a gene"      # 内容含单引号，外面用双引号
d = 'It\'s a gene'     # 外面用单引号时，内部单引号要写成 \'
```

一段文字需要跨多行时，用**三引号**（`"""..."""` 或 `'''...'''`），换行会原样保留在字符串里：

```python
text = """第一条序列
第二条序列"""
```

字符串里有一些不能直接键入的字符，用**反斜杠转义**表示：

| 转义序列 | 含义 | 示例 |
| --- | --- | --- |
| `\n` | 换行 | `"AT\nGC"` 是两行 |
| `\t` | 制表符 | `"gene\tATGC"` |
| `\\` | 一个反斜杠 | `"C:\\data"` 表示 `C:\data` |
| `\'`、`\"` | 引号本身 | `"It\'s"` 或 `"It's"` |
| `\u4e2d` | Unicode 字符 | `"\u4e2d"` 是“中” |

为了在特定场景防止字符串发生转义，可以在字符串左侧加`r`，即`r""`，里面的**反斜杠不再转义**。这在书写 **windows文件路径** 和 **正则表达式** 时经常用到。`r"C:\new\table"` 就是字面上的 `C:\new\table`，不会被当成换行和制表符。原始字符串仍 **不能以奇数个反斜杠结尾** ，因为最后那个反斜杠会转义结束引号。

Python 的字符串 **不可变** ，是 **不可变对象**：创建之后，里面的字符不能就地替换。C++ 里写 `s[0] = 'C'` 是合法的；Python 中执行 `seq[0] = "C"` 会直接抛出 `TypeError`。所有看似“修改”字符串的方法，实际上都是 **返回一个新的字符串**。

## 索引（⭐重点）

字符串是**字符的序列**，可以按位置访问。Python 没有单独的“字符”类型，取出来的每个字符都是长度为 1 的字符串。

- 索引从 **0** 开始，`seq[0]` 是第一个字符；
- **负索引**从末尾数，`seq[-1]` 是最后一个字符，`seq[-2]` 是倒数第二个；
- 索引超出范围会抛出 **`IndexError`**；
- `len(seq)` 得到字符个数，空字符串 `""` 的长度是 0；
- 用 `in` 判断一个**子串**是否出现，区分大小写；`not in` 表示不出现；
- `+` 拼接两个字符串，`*` 把字符串重复若干次，`+` **不能**直接拼接数字；
- `for ch in seq:` 可以逐个遍历字符，`list(seq)` 会把字符串拆成字符列表。

<figure class="doc-figure doc-figure--diagram">
  <img src="./string-indexing.svg" alt="字符串 ATGCGTAC 的索引与切片示意：正索引 0 到 7，负索引 -8 到 -1，切片 seq[2:5] 框出索引 2、3、4 三个字符 GCG" width="720" height="236" loading="lazy">
  <figcaption>正索引从左往右从 0 开始，负索引从右往左从 -1 开始；切片在两者之间按“含起点、不含终点”取值。</figcaption>
</figure>

<div class="py-run" data-py-run data-title="索引与字符串基本操作">
<script type="text/x-python">
seq = "ATGCGTAC"
print(len(seq))
print(seq[0], seq[1], seq[-1], seq[-2])
print("GC" in seq, "gg" in seq)
print(seq + "GG")
print("AT" * 3)
print(list(seq))
</script>
</div>

输出依次是长度 `8`、正数第二个和最后一个字符、成员判断结果，以及拼接、重复和拆成列表的结果。注意 `"gg" in seq` 是 `False`：`in` 判的是**连续子串**，比较时区分大小写，`"G"` 和 `"g"` 不是同一个字符。

## 切片（🔴必考）

只取字符串的一部分，用**切片**语法：

```python
seq[start:stop:step]
```

规则可以记成三句话：**含起点、不含终点、按步长前进**。`seq[start:stop]` 从下标 `start` 开始取，到 `stop` 之前停下，`seq[2:5]` 只取索引 2、3、4 三个字符。三个部分都可以省略，也可以写负数：

| 写法 | 含义 | `seq = "ATGCGTAC"` 时的结果 |
| --- | --- | --- |
| `seq[2:5]` | 索引 2、3、4 | `"GCG"` |
| `seq[:3]` | 省略起点，从头取到索引 2 | `"ATG"` |
| `seq[3:]` | 省略终点，从索引 3 取到末尾 | `"CGTAC"` |
| `seq[-3:]` | 最后 3 个字符 | `"TAC"` |
| `seq[:-3]` | 去掉最后 3 个字符 | `"ATGCG"` |
| `seq[::2]` | 步长为 2，隔一个取一个 | `"AGGA"` |
| `seq[::-1]` | 步长为 -1，反转整个字符串 | `"CATGCGTA"` |
| `seq[2:100]` | 终点超出范围也能取 | `"GCGTAC"`，取到末尾为止 |

和索引相比，切片有两个重要区别：

- **切片越界不会报错**。`seq[2:100]` 会把能取的都取出来，`seq[100:200]` 得到空字符串 `""`；步长为 `0` 则报 `ValueError`。
- **C++ 的 `substr(pos, len)` 第二个参数是长度，Python 切片的第二个参数是终点下标且不含终点**。要取从索引 2 开始的 3 个字符，C++ 写 `seq.substr(2, 3)`，Python 写 `seq[2:5]`。

切片每次都返回**新的字符串**，原字符串不变。这个特点很适合按固定长度切分序列，比如把一段编码区每 3 个碱基切成一个密码子：

<div class="py-run" data-py-run data-title="切片：密码子与反转">
<script type="text/x-python">
seq = "ATGCGTACGTTA"

for i in range(0, len(seq), 3):
    print(seq[i:i + 3])

print(seq[:3], seq[-3:], seq[2:])
print(seq[::2], seq[1::2])
print(seq[::-1])
print(seq[100:200] == "")
</script>
</div>

`range(0, len(seq), 3)` 依次给出 0、3、6、9，配合 `seq[i:i + 3]` 就切出 `ATG`、`CGT`、`ACG`、`TTA` 四个密码子。如果序列长度不是 3 的倍数，最后一段会短一些，实际处理时要单独判断是否完整。

!!! tip "负步长：起点在右，终点在左"

    步长的正负决定遍历方向：**步长为负时从右往左走**，所以起点下标必须在终点下标的右边（或省略终点），否则一开始就越过了终点，直接得到空字符串。例如 `x = "ABCDEFG"`，想取第 2–4 位的 `BCD` 并反序得到 `DCB`：

    - `x[3:0:-1]` → `"DCB"`：从索引 3 的 `D` 往左取到索引 1 的 `B`，终点 0 不包含；
    - `x[1:4:-1]` → `""`：起点 1 在终点 4 的左边，与向左的方向相反，取不到任何字符；
    - `x[3::-1]` → `"DCBA"`：省略终点会一直走到开头，把 `A` 也取进来；
    - `x[4:1:-1]` → `"EDC"`：起点右移一位，取到的是 `EDC`。

    另外，方括号里用**冒号**分隔起点、终点和步长，写成 `x[3,0,-1]` 会被解释成元组下标，直接报 `TypeError`。

## 常用字符串对象方法（⭐重点）

字符串的“方法”就是绑定在字符串对象上的函数，用 `字符串.方法名(参数)` 调用。和 C++ 只能通过标准库函数或容器操作不同，Python 把最常用的文本处理都做成了字符串自己的方法。**这些方法都不会改变原字符串**，而是返回新的字符串、数字或列表，需要时用赋值接住结果。

| 方法 | 作用 | 示例与结果 |
| --- | --- | --- |
| `upper()`、`lower()` | 全部转大写 / 小写 | `"atgc".upper()` → `"ATGC"` |
| `capitalize()`、`title()` | 首字母大写 / 每个单词首字母大写 | `"atgc".capitalize()` → `"Atgc"` |
| `strip()`、`lstrip()`、`rstrip()` | 去掉两端（左 / 右）空白或指定字符 | `"  ATG \n".strip()` → `"ATG"` |
| `find(sub)`、`index(sub)` | 查子串第一次出现的下标 | `"ATGC".find("GC")` → `2` |
| `count(sub)` | 子串出现的次数（不重叠） | `"ATAT".count("AT")` → `2` |
| `startswith(s)`、`endswith(s)` | 是否以某前缀开头 / 某后缀结尾 | `"ATGC".startswith("AT")` → `True` |
| `replace(old, new)` | 把子串全部替换成新内容 | `"A-T-G".replace("-", "")` → `"ATG"` |
| `split(sep)` | 按分隔符拆成列表 | `"A,T,G".split(",")` → `["A", "T", "G"]` |
| `sep.join(列表)` | 用分隔符把字符串列表合并 | `"-".join(["A", "T"])` → `"A-T"` |
| `isdigit()`、`isalpha()` | 是否全是数字 / 字母 | `"42".isdigit()` → `True` |
| `isalnum()`、`isspace()` | 是否全是字母数字 / 空白 | `" ".isspace()` → `True` |
| `center(w, c)`、`rjust(w, c)`、`ljust(w, c)` | 在宽度 `w` 内居中 / 右对齐 / 左对齐，`c` 是填充字符 | `"ha".center(6, "*")` → `"**ha**"` |

几个容易踩坑的地方：

- **`find` 找不到返回 `-1`，`index` 找不到直接抛 `ValueError`**。检查子串是否存在时，用 `in` 或 `find(...) != -1` 都可以。
- **`split()` 不带参数**时按任意连续空白拆分，并去掉首尾空白，适合处理用空格或制表符分隔的行；`split(",")` 按指定分隔符拆分，**连续的分隔符会产生空字符串**，保留原始字段数。
- **`strip("ACGT")` 只去掉两端属于这几个字符的字符**，不是去掉前缀 `"ACGT"`。要去掉某个字符串前缀，用 `removeprefix()`（Python 3.9+）或切片。
- **`join` 的元素必须全是字符串**，列表里有整数会报 `TypeError`，要先 `map(str, ...)` 转换。
- 方法可以**链式调用**：`raw.strip().upper().replace(" ", "")` 从左到右依次处理，每一步都产生新字符串。

下面的例子模拟读入一条测序结果：去掉首尾空白，统一成大写，删掉内部空格，再统计 GC 数量和定位子串。C++ 里需要手写循环和下标，Python 用几个方法串起来就行：

<div class="py-run" data-py-run data-title="字符串方法：清洗序列与统计">
<script type="text/x-python">
raw = "  atg cgt acg tta  \n"
seq = raw.strip().upper().replace(" ", "")
print(seq, len(seq))
print(seq.count("G") + seq.count("C"), seq.find("CGT"), seq.find("TTT"))
print(seq.startswith("ATG"), seq.endswith("TAA"))

print("-".join(["A", "T", "G"]))
print("A,T,G".split(","))
print("ATGC".split("T"))
print("42".isdigit(), "AT".isalpha(), " ".isspace())
print("ha".center(6, "*"))
</script>
</div>

再补充一个拆分记录的常见写法：

```python
record = "gene1\tATGCGTAC\t100"
name, seq_text, score = record.split("\t")
print(name, seq_text, int(score))    # gene1 ATGCGTAC 100
```

`split("\t")` 得到三个字符串组成的列表，再用 1.3 学过的同时赋值解包给三个变量；`score` 从文本转成整数要用 `int()`。

## 格式化输出（选读）

把变量和文字拼成一句可读的结果，初学者常写 `"GC = " + str(gc)`。这样既啰嗦，也没法控制小数位数和对齐。Python 有三种格式化方式，**新代码统一推荐 f-string**，但读旧代码时会遇到另外两种。

### % 格式化：旧写法

从 C 语言沿用过来的写法，在 `%` 左边是带占位符的字符串，右边给出值：`%s` 表示字符串，`%d` 表示整数，`%f` 表示浮点数，`%.1f` 表示保留一位小数。

```python
print("%s: %d bp, GC %.1f%%" % ("ATGC", 4, 50.0))   # ATGC: 4 bp, GC 50.0%
```

要输出百分号本身得写 `%%`。这种写法现在主要出现在旧教程和遗留脚本里，新代码不建议再用。

### str.format()：按位置或名字填占位符

在字符串里写 `{}`，再调用 `.format()` 把值填进去。`{}` 自动按顺序匹配；`{0}`、`{1}` 按位置匹配，**同一个编号可以重复使用**；`{name}` 按关键字匹配：

```python
print("基因 {0}：长度 {1} bp，GC 含量 {2:.1%}".format("ATGCGTACGTTA", 12, 41.7))
print("{name} 的 GC 是 {gc:.2%}".format(name="GFP", gc=0.4823))
print("GC={0:.1%}，原始值 {0}".format(0.4823))
```

占位符里冒号后面是**格式说明符**，`{2:.1%}` 表示把第三个数按百分比格式、保留一位小数。字符串里要显示真正的花括号时写 `{{` 和 `}}`，例如 `"{{literal}}".format()` 得到 `"{literal}"`。

### f-string：直接在字符串里写表达式

Python 3.6 起支持在字符串前加 `f` 或 `F`，花括号里可以直接写**变量或任意表达式**，运行时就地求值，可读性最好：

```python
name = "GFP"
gc = 0.4823
print(f"{name}: GC = {gc:.1%}")       # GFP: GC = 48.2%
print(f"{name!r} 长度 {len(name)}")    # 'GFP' 长度 3
print(f"{name=}")                      # name='GFP'（3.8+，调试用）
print(f"{7} 的平方是 {7 ** 2}")        # 7 的平方是 49
```

几个常用细节：

- 冒号后面同样跟**格式说明符**：`f"{gc:.1%}"`、`f"{name:>10}"`；
- 表达式后面加 **`!r`** 会先调用 `repr()`，字符串会带引号，调试时可区分空字符串和空格；`!s` 等价于 `str()`；
- 在变量名后直接写 `=`（如 `f"{name=}"`）会原样输出“`name=` 加值”，省去手写标签；
- 想在结果里输出花括号本身，写 `{{` 和 `}}`；
- **f-string 里的花括号里必须有表达式**，不能为空；Python 3.12 之前，表达式里不能出现和外层相同的引号，嵌套引号时改用另一种引号或提前把值存进变量。

常见的格式说明符如下，`x`、`n`、`s` 分别代表浮点数、整数和字符串：

| 格式说明符 | 含义 | 示例与结果 |
| --- | --- | --- |
| `{x:.2f}` | 保留两位小数 | `3.14159` → `3.14` |
| `{x:8.2f}` | 宽度 8、右对齐，不足补空格 | `3.14` → `"    3.14"` |
| `{x:<8}`、`{x:^8}` | 宽度 8 左对齐 / 居中 | `"GC"` → `"GC      "` / `"   GC   "` |
| `{n:05d}` | 整数宽度 5，左边补 0 | `42` → `00042` |
| `{n:,}` | 千位用逗号分隔 | `1234567` → `1,234,567` |
| `{x:.1%}` | 百分比，保留一位小数 | `0.4823` → `48.2%` |
| `{x:.3e}` | 科学计数法，保留三位小数 | `0.00012345` → `1.234e-04` |
| `{n:b}`、`{n:x}`、`{n:o}` | 二、十六、八进制 | `255` → `11111111`、`ff`、`377` |
| `{x!r}` | 用 `repr` 显示 | `"GFP"` → `'GFP'` |

宽度和对齐也可以写成 `str.rjust()`、`str.center()` 等方法的调用，结果一样；f-string 的优势是把格式和内容写在一起，一眼能看出最终长什么样。内置函数 `format(值, "格式说明")` 则适合在格式说明符来自变量、动态决定时使用。

把 GC 含量的计算和格式化合在一起，就能直接生成一条规范的报告：

<div class="py-run" data-py-run data-title="格式化：GC 含量报告">
<script type="text/x-python">
gene = "ATGCGTACGTTA"
gc = (gene.count("G") + gene.count("C")) / len(gene)

print(f"基因 {gene}：长度 {len(gene)} bp，GC 含量 {gc:.1%}")
print("基因 {0}：长度 {1} bp，GC 含量 {2:.1%}".format(gene, len(gene), gc))

for name, s in [("geneA", "ATGC"), ("geneB", "GGCCAA")]:
    ratio = (s.count("G") + s.count("C")) / len(s)
    print(f"{name:<6}{len(s):>4} bp  GC={ratio:>6.1%}")
</script>
</div>

第二行用 `format` 得到和第一行相同的文字；循环里的 `{name:<6}` 让基因名左对齐占 6 个字符，`{len(s):>4}` 让长度右对齐占 4 位，`{ratio:>6.1%}` 让百分比右对齐占 6 位，三列上下对齐。

## 小结

- 字符串用单引号、双引号或三引号表示，等价字符用反斜杠转义，路径和正则可以用原始字符串 `r"..."`；**字符串不可变**，任何“修改”都会返回新字符串。
- 索引从 0 开始、负数从末尾数，越界报 `IndexError`；`len()`、`in`、`+`、`*` 是基本操作。
- 切片 `s[start:stop:step]` **含起点、不含终点**，越界不报错，`s[::-1]` 反转字符串；它和 C++ 的 `substr` 参数含义不同。
- 常用方法集中在大小写转换、去空白、查找统计、替换、`split`/`join`、内容判断和对齐填充；方法不修改原字符串，可以链式调用。
- 格式化有 `%`、`str.format()` 和 **f-string** 三种，首选 f-string；冒号后的格式说明符控制小数位、宽度、对齐、千位分隔和进制，`!r` 输出 `repr`，`{x=}` 方便调试。

字符串解决的是“文本”问题；下一篇 1.6 把多个值组织在一起，看 Python 的列表、元组、字典和集合。

## 【选择题】

**1.** 已知 `seq = "ATGCGTAC"`，切片 `seq[2:6]` 的结果是？

- A. `"GCG"`
- B. `"GCGT"`
- C. `"TGCG"`
- D. `"GCGTA"`

??? question "第 1 题参考答案与解析"
    **B**。切片含起点、不含终点，`seq[2:6]` 取索引 2、3、4、5 四个字符，依次是 `G`、`C`、`G`、`T`，结果为 `"GCGT"`。

    - 选项 A 是 `seq[2:5]` 的结果；
    - 选项 C 从索引 1 开始取了 4 个字符；
    - 选项 D 是 `seq[2:7]` 的结果，多取了终点之外的字符。

**2.** 已知 `s = "atgc"`，下面哪一行执行后，`s` 的值变成 `"ATGC"`？

- A. `s.upper()`
- B. `s[0] = "A"`
- C. `s = s.upper()`
- D. `s.append("ATGC")`

??? question "第 2 题参考答案与解析"
    **C**。字符串**不可变**，`s.upper()` 会返回一个新的字符串 `"ATGC"`，但原变量 `s` 仍指向 `"atgc"`，必须用 `s = s.upper()` 把返回值重新绑定给 `s`。

    - 选项 A 只是调用了方法，返回值没有接住，`s` 不变；
    - 选项 B 会报 `TypeError`，字符串不支持通过下标赋值；
    - 选项 D 会报 `AttributeError`，字符串没有 `append` 方法（这是列表的方法）。

**3.** `"A,T,,G".split(",")` 的结果是？

- A. `["A", "T", "G"]`
- B. `["A", "T", "", "G"]`
- C. `["A,T,,G"]`
- D. `["A", "T", "", "", "G"]`

??? question "第 3 题参考答案与解析"
    **B**。`split(",")` 每遇到一个逗号就切一刀，`T` 和 `G` 之间有两个连续的逗号，中间会切出一个空字符串 `""`，所以得到 `["A", "T", "", "G"]`。

    - 选项 A 是忽略了空字段的结果，`split(",")` 不会自动丢弃空字符串；
    - 选项 C 是没有传入分隔符、`split()` 按空白拆分时的情形，但原字符串里没有空白，整串不会被拆开；
    - 选项 D 多算了一个空字符串，两个逗号之间只有一个空字段。

**4.** 已知 `gc = 0.4823`，下列哪个 f-string 输出 `48.2%`？

- A. `f"{gc:.1%}"`
- B. `f"{gc:.1f}%"`
- C. `f"{gc:%}"`
- D. `f"{gc:.2%}"`

??? question "第 4 题参考答案与解析"
    **A**。`%` 格式说明符会先**乘以 100 并加上百分号**，`.1` 表示保留一位小数，所以 `0.4823` 输出 `48.2%`。

    - 选项 B 的 `.1f` 只是把 `0.4823` 保留一位小数得到 `0.5`，再手动拼上 `%`，输出 `0.5%`；
    - 选项 C 的 `%` 省略精度时默认保留 6 位小数，输出 `48.230000%`；
    - 选项 D 保留两位小数，输出 `48.23%`。

**5.** （多选）下列说法正确的是？

- A. `"ATGC".find("TT")` 返回 `-1`
- B. `"ATGC".strip("AC")` 的结果是 `"TG"`
- C. `"A-T-G".replace("-", "")` 返回 `"ATG"`
- D. 执行 `s = "atgc"` 后，调用 `s.upper()` 会使 `s` 本身变成 `"ATGC"`

??? question "第 5 题参考答案与解析"
    **A、B、C**。

    - **A 正确**：`find()` 找不到子串时返回 `-1`，不会报错；如果是 `index("TT")` 才会抛出 `ValueError`。
    - **B 正确**：`strip("AC")` 从字符串**两端**去掉属于 `A`、`C` 的字符。左端的 `A` 被去掉，右端的 `C` 被去掉，遇到 `T` 和 `G` 就停下，结果是 `"TG"`。它去掉的是字符集合，不是前缀或子串。
    - **C 正确**：`replace("-", "")` 把所有的 `-` 替换成空字符串，返回新的字符串 `"ATG"`。
    - **D 错误**：字符串不可变，`s.upper()` 只返回新字符串，不会修改 `s` 本身；要写成 `s = s.upper()` 才会改变 `s` 的值。

## 【代码填空】

**1.** 字符串“精准手术”：设计函数 `transform_slice(s, start, end)`，接收字符串 `s` 和两个合法索引 `start`、`end`（满足 `0 <= start <= end <= len(s)`），将索引区间 `[start, end)` 内的子串**逆序并全部转为大写**，其余部分保持原样，返回修改后的新字符串。

例如 `transform_slice("python_is_awesome", 7, 13)`：区间 `[7, 13)` 是 `"is_awe"`，逆序得到 `"ewa_si"`，转大写后是 `"EWA_SI"`，拼接回去应输出 `"python_EWA_SIsome"`。

下面的代码已锁定，只需补全 **4 处 `___`**，然后运行验证：

<div class="py-run" data-py-run data-title="代码填空：局部逆序并转大写" data-py-answer>
<script type="text/x-python">
def transform_slice(s, start, end):
    if 0 <= start <= end <= len(s):
        middle = s[___:___]
        return s[:start] + middle[___].upper() + s[___:]

print(transform_slice("python_is_awesome", 7, 13))
print(transform_slice("ATGCGTAC", 0, 4))
print(transform_slice("abcdef", 2, 2))
</script>
<script type="text/x-python" data-py-answer>
def transform_slice(s, start, end):
    if 0 <= start <= end <= len(s):
        middle = s[start:end]
        return s[:start] + middle[::-1].upper() + s[end:]

print(transform_slice("python_is_awesome", 7, 13))
print(transform_slice("ATGCGTAC", 0, 4))
print(transform_slice("abcdef", 2, 2))
</script>
</div>

??? question "代码填空参考答案与解析"
    **四处答案**：

    1. `s[___:___]` 填 **`start`** 和 **`end`**：切片 `s[start:end]` 取出左闭右开区间 `[start, end)` 的子串，不含终点 `end`。
    2. `middle[___].upper()` 填 **`::-1`**：步长为 `-1` 时从右往左取，省略起点和终点就表示整个字符串反转，再调用 `.upper()` 转成大写。
    3. `s[___:]` 填 **`end`**：从索引 `end` 取到结尾，保留区间后面的部分；前缀 `s[:start]` 已写好，保留区间前面的部分。

    参考写法：`middle = s[start:end]`，`return s[:start] + middle[::-1].upper() + s[end:]`。

    运行后三行依次输出 `python_EWA_SIsome`、`CGTAGTAC`、`abcdef`：第二次调用 `start = 0` 检验从开头开始的情况；第三次调用 `start == end`，区间为空串，函数原样返回 `s`。

    两个容易写错的边界：

    - 反转若写成 `s[end - 1:start - 1:-1]`，当 `start = 0` 时 `start - 1` 变成 `-1`，会被当成末尾索引而取错内容；
    - 后缀若写成 `s[end + 1:]`，会多跳过一个字符，漏掉本应保留的内容。
