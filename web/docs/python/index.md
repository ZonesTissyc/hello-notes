---
comment_id: python-introduction
icon: fontawesome/brands/python
---

# Python 语言编程

本部分整理 Python 语言编程的课程内容，按课件顺序列出全部 16 讲，并按语言基础、软件工程、高级语法特性与高级应用四个方向梳理具体条目。后续正文将围绕这份大纲逐项展开。

## 试一试

下面这段代码可以直接修改并运行。点击「运行」或按 `Ctrl + Enter`，输出会显示在代码下方；首次运行需要联网加载 Python 运行环境，需要多等几秒。

<div class="py-run" data-py-run data-title="第一个 Python 程序">
<script type="text/x-python">
names = ["小满", "阿禾"]
for name in names:
    print(f"你好，{name}！")

scores = [3, 8, 5]
print("总和：", sum(scores))
print("平均值：", sum(scores) / len(scores))
</script>
</div>

## 课件目录

| 编号 | 名称 | 编号 | 名称 |
| --- | --- | --- | --- |
| 1 | 简介 | 9 | 动态语法、异常处理 |
| 2 | 数字与序列 | 10 | 模块与程序库 |
| 3 | 流程控制、字典与集合 | 11 | 正则表达式 |
| 4 | 文件读写 | 12 | 网络编程 |
| 5 | 函数定义 | 13 | 数据库编程 |
| 6 | 对象编程：类定义、封装与组合 | 14 | 并行程序设计 |
| 7 | 对象编程：继承、多态 | 15 | GUI 编程 |
| 8 | 泛函编程、迭代器、生成器 | 16 | 其它程序设计 |

## 内容细则

### 一、语言基础

| 序号 | 条目 | 细则 |
| --- | --- | --- |
| 1 | Python 语言概览 | 介绍由来，与其他语言对比 |
| 2 | 学习 Python 风格编程 | 回顾 C++ 期末考试题目，用 Python 完成 |
| 3 | Python 变量、数字类型 | 变量赋值、整数/浮点/复数/布尔、运算符 |
| 4 | 流程控制语句 | if/elif/else、while、for、break/continue/pass |
| 5 | Python 字符串与输入输出格式化 | 字符串操作、% 格式化、f-string、input/print |
| 6 | Python 数据类型 | tuple、list、dict、set、array、collections 里的结构体 |
| 7 | Python 函数 | 定义、全局变量、局部变量、可变长参数、默认参数、匿名函数、函数内定义函数 |

### 二、软件工程

| 序号 | 条目 | 细则 |
| --- | --- | --- |
| 1 | 面向对象基本术语 | 解释基本术语（类/对象/属性/方法），与其他语言比较 |
| 2 | 类的定义、继承、多态、重载 | 构造方法、self、super()、运算符重载 |
| 3 | 其他软件工程思想 | 函数式编程、响应式编程、组合式 |
| 4 | 模块与库的定义与导入 | import、from...import、包 package、__init__.py |

### 三、高级语法特性

| 序号 | 条目 | 细则 |
| --- | --- | --- |
| 1 | 迭代器 | `__iter__`/`__next__`、StopIteration、iter() |
| 2 | 列表推导式、生成器表达式 | 四种推导式、惰性求值 |
| 3 | 装饰器 | @ 语法、函数作为对象、闭包 |
| 4 | 语法糖 | 三目表达式、`*` / `**` 运算符解包、map/filter/reduce |
| 5 | 文件读写 | open、read/write、with 上下文管理器 |
| 6 | 异常处理 | try/except/else/finally、raise、自定义异常 |
| 7 | 异步架构 | async/await、协程 |

### 四、高级应用

| 序号 | 条目 | 细则 |
| --- | --- | --- |
| 1 | 常用通用模块 | 随机数 random、os 模块 |
| 2 | 正则表达式 | re 模块、通配符、match/search/findall/sub |
| 3 | 网络编程 | socket（TCP/UDP）、urllib、poplib/smtplib |
| 4 | 数据库编程 | sqlite3、SQL 增删改查 |
| 5 | 并行程序设计 | threading、multiprocessing、GIL |
| 6 | GUI 编程 | tkinter、turtle、事件驱动与回调 |
| 7 | 其它程序设计 | 科学计算、机器学习、图像处理、嵌入式 |
