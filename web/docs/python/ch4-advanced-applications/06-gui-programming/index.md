---
comment_id: python-gui-programming
---

# 4.6　GUI 编程

前面写的程序大多在终端里运行：输入靠 `input()`，输出靠 `print()`。终端程序适合脚本和工具，但对普通用户不够友好——他们更习惯点击按钮、在输入框里填内容、在窗口里看到结果。**GUI**（Graphical User Interface，图形用户界面）就是用窗口、按钮、文本框等控件和用户交互的程序界面。

Python 做桌面 GUI 有很多第三方库（PyQt、wxPython、Kivy 等），标准库自带的是 **`tkinter`**：它基于 Tcl/Tk，随 Python 一起安装，不需要额外依赖，适合做小工具、教学演示和简单的桌面应用。另一个常一起学习的是 **`turtle`**（海龟绘图）：它本身建立在 tkinter 之上，用一只会听从命令前进、转向的“海龟”画出图形，常用于讲循环、函数和递归的入门练习。

GUI 程序的运行方式和之前的程序有一个根本区别：**控制权在用户手里**。用户可能先点按钮、也可能先改输入框，程序无法像 `input()` 那样按固定顺序向下执行。理解这种**事件驱动**（event-driven）模型，是读懂一切 GUI 代码的钥匙。

> 本页的 `tkinter`、`turtle` 示例需要在本机带桌面的 Python 环境中运行（Windows/macOS 安装包自带的 Python 即可），无法在网页的在线运行器里执行；部分精简版 Linux 需要额外安装 `python3-tk`。

## 事件驱动与回调（🔴必考）

### 从顺序执行到事件驱动

用 `input()` 的控制台程序是**顺序驱动**的：程序从上往下执行，停在 `input()` 等用户输入，输入完成后继续下一行。GUI 程序不能这样——窗口显示后，用户可能先点“转换”按钮，也可能先修改输入框，还可能拖动窗口、按键盘、关闭窗口；程序只能**先等待**，等某个动作发生后再执行对应的处理代码。

这套机制有几个核心概念：

| 概念 | 含义 | tkinter 中的例子 |
| --- | --- | --- |
| **事件**（event） | 用户操作或系统产生的动作 | 鼠标点击、键盘按键、窗口重绘、定时器到期、窗口关闭 |
| **事件源** | 产生事件的控件或窗口 | 按钮、输入框、画布、主窗口 |
| **事件队列** | 存放尚未处理的事件，按发生顺序排队 | tkinter 内部的 Tcl/Tk 事件队列 |
| **事件循环** | 不断从队列取出事件并分发的循环 | `root.mainloop()` |
| **回调函数**（callback） | 预先登记、事件发生时由事件循环调用的函数 | `command=convert` 里的 `convert`、`bind` 绑定的处理函数 |
| **绑定**（bind） | 把事件与回调函数关联起来 | `button = tk.Button(..., command=convert)`、`root.bind("<KeyPress>", on_key)` |

程序先创建控件并**登记**好回调，然后调用 `root.mainloop()` 进入事件循环。之后程序不再按代码顺序往下走，而是由 `mainloop` 不断做三件事：**等待事件 → 找到该事件绑定的回调 → 调用回调**。回调里通常会读取输入、计算、修改控件文字或颜色，然后返回；事件循环继续等待下一个事件。直到用户关闭窗口，`mainloop()` 才返回，`mainloop()` 后面的代码才会执行。

### 两种绑定方式：command 与 bind

tkinter 提供两种常用的绑定方式：

- **`command=函数名`**：用于按钮等控件的“默认动作”，只对按钮点击这类简单事件有效，回调函数**不接收参数**。
- **`widget.bind("事件描述", 函数名)`**：更通用，可以绑定鼠标、键盘、窗口大小变化等事件；回调函数**接收一个 `event` 对象**，里面保存了事件的相关信息。

```python
def on_key(event):
    print("按下了", event.keysym)        # 例如 a、Return、space

root.bind("<KeyPress>", on_key)          # 窗口内按下任意键时触发
```

常见的 `bind` 事件描述有：`<Button-1>`（鼠标左键单击）、`<Button-3>`（右键）、`<Double-Button-1>`（双击）、`<KeyPress>`（按下键盘）、`<Motion>`（鼠标移动）、`<Enter>`/`<Leave>`（鼠标移入/移出控件）、`<FocusIn>`（控件获得焦点）。`event` 对象常用属性：`event.widget`（触发事件的控件）、`event.x`、`event.y`（鼠标坐标）、`event.char`（按下的字符）、`event.keysym`（按键名）。

**最常犯的错误是给 `command` 加括号**：

```python
button = tk.Button(root, text="转换", command=convert)    # 正确：传函数对象
button = tk.Button(root, text="转换", command=convert())  # 错误：创建按钮时就立即调用
```

`command=convert` 只是把函数**登记**下来，等点击时由事件循环调用；写成 `convert()` 则在创建按钮的瞬间就执行了函数，把返回值（通常是 `None`）赋给 `command`，按钮点击时反而什么都不做。

### 回调要短，别阻塞事件循环

事件循环是单线程的：它调用回调时，**必须等回调返回才能去处理下一个事件**。如果回调里执行耗时操作（`time.sleep(5)`、下载大文件、死循环），事件循环就被卡住，窗口无法重绘、无法响应点击和拖动，用户看到的就是“程序未响应”。

处理耗时操作的正确方式：

- 只想延迟或周期执行，用 **`root.after(毫秒, 函数)`**：例如 `root.after(1000, tick)` 表示 1 秒后调用一次 `tick`，在 `tick` 里再次调用 `root.after(1000, tick)` 就能变成每秒刷新一次的定时器；
- 确实需要网络请求、文件处理等阻塞任务时，把它放到**后台线程**里执行，完成后通过 `queue.Queue` 把结果交给主线程；tkinter 不允许子线程直接操作控件，可以在主线程用 `root.after(100, 检查队列)` 轮询取结果再更新界面。牢记：**控件只能在主线程中更新**。

<figure class="doc-figure doc-figure--diagram">
  <img src="./event-driven.svg" alt="GUI 事件驱动与回调流程示意图：先创建 Tk 窗口和控件，给按钮设置 command 回调或用 bind 绑定鼠标、键盘事件，然后调用 mainloop() 进入事件循环；mainloop 不断从事件队列取出事件，找到对应回调并调用，回调更新控件后回到等待状态，窗口关闭时 mainloop 返回。按钮 command 应写函数名不带括号；常见事件来源有按钮 command、bind 通用事件、键盘鼠标和 root.after 定时器；回调在主线程执行，耗时操作会冻结界面，应使用 after 或后台线程" width="720" height="392" loading="lazy">
  <figcaption>事件驱动程序 = 创建控件 + 登记回调 + <code>mainloop()</code> 事件循环；事件发生时由事件循环调用回调，回调在 GUI 主线程中执行，必须保持简短。</figcaption>
</figure>

## tkinter 基础：窗口、控件与布局（⭐重点）

用 tkinter 写界面分四步：**创建主窗口 → 创建控件 → 用布局管理器摆放控件 → 绑定事件并进入 `mainloop()`**。

### 主窗口与常用控件

`root = tk.Tk()` 创建主窗口（根窗口），常用设置：

| 写法 | 作用 |
| --- | --- |
| `root.title("标题")` | 设置窗口标题 |
| `root.geometry("宽x高")` | 设置窗口大小，例如 `"320x150"`；还可以加坐标 `"320x150+100+100"` |
| `root.resizable(False, False)` | 禁止调整窗口宽高 |
| `root.mainloop()` | 进入事件循环，阻塞直到关闭窗口 |
| `root.destroy()` | 销毁窗口，结束程序 |

每个控件都是某个父容器（通常是 `root` 或 `Frame`）的子对象，创建时的第一个参数就是父容器。常用的控件：

| 控件 | 作用 | 常用参数 / 方法 |
| --- | --- | --- |
| `tk.Label` | 显示文本或图片 | `text="..."`、`textvariable=var` |
| `tk.Button` | 按钮 | `text="..."`、`command=函数` |
| `tk.Entry` | 单行文本输入框 | `.get()` 取内容、`.insert(0, "默认值")`、`.delete(0, tk.END)` |
| `tk.Text` | 多行文本框 | `.insert("1.0", 文本)`、`.get("1.0", tk.END)` |
| `tk.Frame` | 容器，用来分组和布局 | 把一组控件放进 Frame 再整体摆放 |
| `tk.Checkbutton` / `tk.Radiobutton` | 复选框 / 单选框 | `variable`、`onvalue`、`value` |
| `tk.Listbox` | 列表框 | `.insert(tk.END, 项)`、`.get(tk.ACTIVE)` |
| `tk.Canvas` | 画布，可画线、矩形、图形 | `.create_line()`、`.create_oval()` |
| `ttk.Combobox` | 下拉选择框（`from tkinter import ttk`） | `values=(...)`、`.get()` |

需要随变量自动更新的控件，可以用 tkinter 的**变量类**：`tk.StringVar()`、`tk.IntVar()`、`tk.DoubleVar()`、`tk.BooleanVar()`。调用 `var.get()` 读值、`var.set(新值)` 写值；把 `textvariable=var` 传给 Label，或把 `variable=var` 传给 Entry/Checkbutton 后，变量改变时控件会**自动更新显示**，不需要手动刷新。

### 布局管理器：pack、grid、place

控件创建后不会自动显示，必须用布局管理器指定位置。三种布局各有适用场景：

| 布局 | 排列方式 | 适用场景 | 常用参数 |
| --- | --- | --- | --- |
| `pack()` | 按添加顺序依次贴边排列（默认从上到下） | 简单的竖向或横向排列 | `side=tk.TOP/LEFT`、`fill=tk.X`、`expand=True`、`padx/pady` |
| `grid()` | 按行、列组成的**网格**摆放 | 表单、计算器按键、对齐的标签与输入框 | `row=`、`column=`、`sticky="w"/"ew"`、`columnspan=`、`padx/pady` |
| `place()` | 用绝对坐标 `x`、`y` 定位 | 需要精确定位或叠加的小组件 | `x=`、`y=`、`width=`、`height=`、`relx/rely` |

**同一个父容器里不要混用 `pack()` 和 `grid()`**，否则 tkinter 会报 `TclError`，界面布局也会混乱；需要混用时，把不同布局的控件放进不同的 `Frame` 再分别布局。

表格式表单用 `grid()` 最整齐：

```python
tk.Label(root, text="用户名：").grid(row=0, column=0, padx=6, pady=6, sticky="e")
tk.Entry(root).grid(row=0, column=1, padx=6, pady=6)

tk.Label(root, text="密码：").grid(row=1, column=0, padx=6, pady=6, sticky="e")
tk.Entry(root, show="*").grid(row=1, column=1, padx=6, pady=6)
```

`sticky="e"` 让标签靠单元格右侧对齐，`show="*"` 让密码输入框显示星号。

### 完整例子：摄氏转华氏

下面是一个可以运行的小工具：输入摄氏度，点击“转换”按钮，在标签上显示华氏温度。

```python
import tkinter as tk


def convert():
    try:
        celsius = float(entry.get())
        result_var.set(f"{celsius:.1f} °C = {celsius * 9 / 5 + 32:.1f} °F")
    except ValueError:
        result_var.set("请输入一个数字")


root = tk.Tk()
root.title("摄氏转华氏")
root.geometry("320x150")

entry = tk.Entry(root)
entry.pack(pady=8)
entry.insert(0, "25")

button = tk.Button(root, text="转换", command=convert)
button.pack(pady=4)

result_var = tk.StringVar(value="输入摄氏度，点击转换")
label = tk.Label(root, textvariable=result_var)
label.pack(pady=8)

root.mainloop()
```

运行后窗口里有输入框（默认填着 `25`）、转换按钮和结果标签；点击“转换”，`convert()` 被调用：`entry.get()` 取到字符串 `"25"`，`float()` 转成数字，按公式 `摄氏度 × 9 / 5 + 32` 算出华氏温度，`result_var.set(...)` 更新内容，标签自动显示 `25.0 °C = 77.0 °F`。如果输入的不是数字，`float()` 抛出 `ValueError`，被 `except` 捕获后提示“请输入一个数字”。最后一行 `root.mainloop()` 启动事件循环，只要窗口还开着，程序就停在这里等待事件；关闭窗口后 `mainloop()` 返回，程序结束。

这个例子串起了 GUI 程序的全部要素：**窗口**（`Tk`、`title`、`geometry`）、**控件**（`Entry`、`Button`、`Label`）、**布局**（`pack`）、**变量**（`StringVar` 自动更新标签）、**回调**（`convert` 注册到按钮的 `command`）和**事件循环**（`mainloop`）。

## turtle：海龟绘图（⭐重点）

`turtle` 是标准库自带的绘图模块，它提供了一个“海龟”画笔：初始位于画布中心 `(0, 0)`，朝向右侧（x 轴正方向）。给海龟下达前进、后退、左转、右转等命令，它就会在身后留下轨迹。turtle 建立在 tkinter 之上，适合练习循环、函数、坐标和递归，也常用来做一些有趣的图形。

| 命令 | 作用 |
| --- | --- |
| `t.forward(d)` / `t.backward(d)` | 沿当前方向前进 / 后退 `d` 像素 |
| `t.left(a)` / `t.right(a)` | 左转 / 右转 `a` 度（不移动） |
| `t.goto(x, y)` | 移动到坐标 `(x, y)` |
| `t.penup()` / `t.pendown()` | 抬起画笔（移动不留痕迹）/ 放下画笔 |
| `t.color("red")`、`t.pensize(3)` | 设置画笔颜色、粗细 |
| `t.circle(r)` / `t.dot(10)` | 画半径为 `r` 的圆 / 实心圆点 |
| `t.begin_fill()` / `t.end_fill()` | 在两条命令之间填充封闭图形 |
| `t.speed(0)`、`t.hideturtle()` | 绘图速度（0 最快）、隐藏海龟箭头 |
| `turtle.done()` | 保持窗口不关闭，等待用户关闭窗口（放在脚本最后） |

画一个边长为 120 的正方形：

```python
import turtle

t = turtle.Turtle()
t.speed(0)
t.pensize(3)
t.color("teal")

for _ in range(4):
    t.forward(120)
    t.left(90)

t.hideturtle()
turtle.done()
```

海龟从中心出发，重复 4 次“前进 120 像素 → 左转 90 度”：第一次画出上边（向右），第二次画出右边（向下），第三次画出下边（向左），第四次画出左边（向上），回到起点正好是一个正方形。`for _ in range(4)` 循环让代码非常简洁；如果想画正六边形，只需把 `range(4)` 改成 `range(6)`、`left(90)` 改成 `left(60)`（外角 = 360 ÷ 边数）。

turtle 还可以做填充图形和函数封装：

```python
import turtle


def polygon(t, n, length):
    for _ in range(n):
        t.forward(length)
        t.left(360 / n)


t = turtle.Turtle()
t.color("orange", "lightyellow")
t.begin_fill()
polygon(t, 5, 100)          # 正五边形
t.end_fill()
t.hideturtle()
turtle.done()
```

- `t.color("orange", "lightyellow")` 两个参数分别是画笔颜色和填充颜色；`begin_fill()` 与 `end_fill()` 之间的封闭区域会被填充。
- 把画正多边形的逻辑封装成 `polygon(t, n, length)`，改变 `n` 就能画三角形、五边形、六边形，体现了用函数消除重复的思想。
- turtle 的每条命令都会更新界面，画复杂图形时比较慢；教学时可以用 `turtle.tracer(0)` 关闭动画、画完后 `turtle.getscreen().update()` 一次性显示。它适合教学和趣味绘图，不适合做正式桌面软件界面。

## 常见误解

- **“`Button(root, text="确定", command=on_click())` 写法和不加括号一样”**：不一样。`command=on_click` 传的是**函数对象**，点击时才调用；`command=on_click()` 在创建按钮时就立即执行了函数，`command` 拿到的是返回值（多为 `None`），点击按钮反而没有反应。`bind` 的第二个参数同理也传函数名，不加括号。
- **“`mainloop()` 只是刷新一下界面，后面代码还会接着执行”**：`mainloop()` 会**阻塞**，进入事件循环，直到窗口被关闭才返回。它后面的代码要等窗口关闭后才执行；界面创建和布局应在调用 `mainloop()` 之前完成。`mainloop()` 只需调用一次，不要放在按钮回调里重复调用。
- **“回调函数可以随便耗时，反正有事件循环”**：事件循环是单线程的，回调不返回，事件循环就无法处理其他事件，窗口会冻结、无法重绘。耗时任务应使用 `root.after()` 分片调度，或放到后台线程执行，再通过队列通知主线程更新界面；不要在回调里直接 `time.sleep()` 或写死循环。
- **“`pack()` 和 `grid()` 可以随意混用”**：在同一个父容器里同时使用 `pack()` 和 `grid()` 会抛出 `TclError`，布局也会错乱；同一个容器内只用一种布局管理器，想混用就分别放进不同的 `Frame`。另外忘了调用 `pack()`/`grid()`/`place()` 的控件不会显示，这是新手常见的“窗口一片空白”的原因。
- **“`entry.get()` 拿到的就是数字”**：`Entry` 的 `get()` 返回字符串，参与数学运算前要 `float()` 或 `int()` 转换，并处理 `ValueError`；`Text.get("1.0", tk.END)` 返回的文本末尾通常带一个额外的换行符，需要 `.strip()`。修改输入框内容用 `delete()` + `insert()`，而不是赋值。
- **“`turtle.done()` 可有可无”**：脚本运行结束时，如果事件循环已经退出，绘图窗口可能一闪而过直接关闭；`turtle.done()` 会让窗口保持打开直到手动关闭，应放在脚本最后（它内部会启动主循环）。另外 `turtle` 需要图形环境，在无桌面的服务器或网页在线运行器里无法打开窗口。
- **“用 `time.sleep()` 就能做定时刷新”**：在 tkinter 回调里调用 `time.sleep()` 会卡住整个界面，窗口假死；周期任务应使用 `root.after(毫秒, 函数)`，让定时回调由事件循环调度。
- **“子线程里可以直接改 Label 的文字”**：tkinter 不是线程安全的，所有控件操作都应在主线程执行；后台线程把结果放进 `queue.Queue`，主线程用 `root.after()` 定期取出并更新界面。

## 小结

| 主题 | 关键写法 | 要点 |
| --- | --- | --- |
| 事件驱动 | 事件、事件源、事件队列、事件循环、回调 | 程序先登记回调，再由 `mainloop()` 等待事件并调用回调；控制权在用户手里 |
| 两种绑定 | `Button(..., command=func)`、`widget.bind("<KeyPress>", handler)` | `command` 回调不带参数、不加括号；`bind` 回调接收 `event` 对象 |
| 回调原则 | 回调只做轻量工作；`root.after(ms, func)` | 回调阻塞会冻结界面；耗时任务放后台线程，控件只能在主线程更新 |
| 主窗口 | `root = tk.Tk()`、`title()`、`geometry("宽x高")`、`mainloop()` | `mainloop()` 阻塞直到窗口关闭，只调用一次，放在最后 |
| 常用控件 | `Label`、`Button`、`Entry`、`Text`、`Frame`、`Listbox`、`Canvas`、`ttk.Combobox` | 创建时第一个参数是父容器；`Entry.get()` 返回字符串 |
| 变量类 | `StringVar`、`IntVar`、`DoubleVar`、`BooleanVar` | `get()`/`set()`；`textvariable`、`variable` 让控件自动更新 |
| 布局 | `pack()`、`grid(row, column, sticky)`、`place(x, y)` | 同一父容器不能混用 `pack` 和 `grid`；不布局不显示 |
| turtle | `Turtle()`、`forward/backward`、`left/right`、`goto`、`circle`、`penup/pendown`、`color`、`begin_fill/end_fill`、`done()` | 基于 tkinter；从中心出发朝右；适合教学绘图；`turtle.done()` 放最后 |

下一节 4.7 走出标准库，概览 Python 在**科学计算、机器学习、图像处理、嵌入式**等多个领域的应用与常用库。

## 【选择题】

**1.** 关于 GUI 程序的“事件驱动”，下列说法正确的是？

- A. 程序按代码从上到下顺序执行，每执行一行就等待用户输入
- B. 程序先创建控件并登记回调，由 `mainloop()` 不断等待事件并调用对应的回调
- C. 回调函数由程序员在代码里按顺序手动调用
- D. 事件循环会为每个事件新建一个进程来执行回调

??? question "第 1 题参考答案与解析"
    **B**。

    GUI 程序是事件驱动的：先创建窗口、控件，给按钮等控件登记好回调函数，然后调用 `root.mainloop()` 进入事件循环；事件循环负责等待事件（点击、按键、定时器等）、找到对应的回调并调用它，处理完继续等待下一个事件，直到窗口关闭。回调不是程序员按顺序手动调用的，也不像控制台程序那样按固定顺序阻塞在 `input()`；事件循环运行在 GUI 主线程中，不会为每个事件开新进程。

**2.** 要在 tkinter 中创建一个按钮，点击时执行函数 `on_click`，下列写法正确的是？

- A. `tk.Button(root, text="确定", command=on_click())`
- B. `tk.Button(root, text="确定", command=on_click)`
- C. `tk.Button(root, text="确定", command="on_click")`
- D. `tk.Button(root, text="确定", onclick=on_click)`

??? question "第 2 题参考答案与解析"
    **B（`command=on_click`）**。

    `command` 参数要传**函数对象本身**（函数名，不加括号），tkinter 会在按钮被点击时调用它。A 中 `on_click()` 会在**创建按钮时立即调用函数**，把返回值（通常是 `None`）传给 `command`，点击按钮时没有可调用的回调；C 传的是字符串 `"on_click"`，不是函数对象，点击时无法调用；D 中 `onclick` 不是 `Button` 的参数名，应写 `command`。注意函数对象后面不加括号是 tkinter 回调绑定的常见考点。

**3.** 要做一个登录表单，让“用户名：”标签和输入框在第一行、“密码：”标签和输入框在第二行并且各列对齐，最适合使用的布局管理器是？

- A. `pack()`
- B. `grid()`
- C. `place()` 配合固定像素坐标
- D. `mainloop()`

??? question "第 3 题参考答案与解析"
    **B（`grid()`）**。

    `grid()` 把控件按 `row`（行）和 `column`（列）排成网格，标签放第 0 列、输入框放第 1 列，第一行用 `row=0`、第二行用 `row=1`，配合 `sticky` 和 `padx/pady` 就能让标签与输入框整齐对齐，最适合表单布局。`pack()` 按添加顺序贴边排列，做严格的行列对齐比较麻烦；`place()` 用绝对坐标定位，窗口缩放或不同系统字体下容易错位，不推荐用于表单；`mainloop()` 是启动事件循环的方法，不是布局管理器。

**4.** 下列哪个按钮回调最可能导致窗口在点击后“卡死”、无法响应拖动和点击？

- A. `def on_click(): result_var.set("完成")`
- B. `def on_click(): time.sleep(5); result_var.set("完成")`
- C. `def on_click(): root.after(5000, lambda: result_var.set("完成"))`
- D. `def on_click(): root.after(100, check_queue)`

??? question "第 4 题参考答案与解析"
    **B**。

    回调函数在 GUI 主线程的事件循环中被调用，事件循环必须等回调返回才能处理下一个事件（包括重绘窗口、响应点击和拖动）。B 在回调里调用 `time.sleep(5)`，主线程被阻塞 5 秒，期间窗口无法重绘也无法响应操作，表现为“卡死”。A 只是设置一个字符串变量，瞬间完成；C 用 `root.after(5000, ...)` 把更新安排到 5 秒后由事件循环调度，回调本身立即返回，不会阻塞界面；D 用 `after` 轮询队列也是常见的非阻塞做法。

## 【简答题】

**问题1**：什么是事件驱动编程？请结合 tkinter 中的 `command`、`bind`、`mainloop()` 说明一个按钮从被点击到界面更新的完整过程。为什么 `command=convert` 不能写成 `command=convert()`？

??? question "问题 1 参考答案"
    **事件驱动编程**：程序的执行流程由外部发生的**事件**（鼠标点击、键盘按键、窗口重绘、定时器到期等）决定，而不是由代码顺序决定。程序先创建界面、给事件**登记回调函数**，然后进入**事件循环**等待；事件发生时，事件循环找到对应的回调并调用它，回调执行完返回，事件循环继续等待下一个事件。

    **按钮点击的完整过程**：① 创建主窗口和 `Button` 等控件，用 `pack()`/`grid()` 布局；② 用 `button = tk.Button(root, text="转换", command=convert)` 把函数 `convert` 登记为按钮的回调（或者用 `button.bind("<Button-1>", handler)`，此时回调会收到 `event` 对象）；③ 调用 `root.mainloop()` 进入事件循环，程序停在这里等待；④ 用户点击按钮，tkinter 产生一个按钮事件并放入事件队列；⑤ 事件循环取出事件，找到绑定的回调 `convert` 并调用它；⑥ `convert` 读取输入框内容、计算、通过 `StringVar.set()` 或 `label.config()` 修改控件内容；⑦ 回调返回，界面刷新，事件循环回到等待状态；⑧ 用户关闭窗口后 `mainloop()` 返回，程序结束。

    **为什么不能加括号**：`command=convert` 传递的是**函数对象本身**，tkinter 把它保存下来，等点击发生时再调用；`command=convert()` 会在创建按钮的那一刻就**立即执行** `convert()`，把它的返回值（`convert` 没有 `return`，返回 `None`）传给 `command`，于是按钮点击时没有可调用的函数，什么也不会发生。`bind` 的第二个参数同理要传函数名，不加括号。

**问题2**：用 tkinter 写界面时，`pack()`、`grid()`、`place()` 三种布局管理器有什么区别？为什么同一个父容器里不能混用 `pack()` 和 `grid()`？`StringVar` 有什么作用？

??? question "问题 2 参考答案"
    **三种布局管理器**：

    - `pack()`：按控件创建/调用的先后顺序，把控件依次贴到父容器的一边排列，默认从上到下（`side=tk.TOP`），也可以用 `side=tk.LEFT` 横排。配合 `fill=tk.X`、`expand=True`、`padx/pady` 能快速做出简单的纵向或横向布局，适合控件较少、排列规则的界面。
    - `grid()`：把父容器划分为行和列的网格，通过 `row=`、`column=` 指定控件所在单元格，用 `sticky="w"/"e"/"n"/"s"` 控制控件在单元格内的对齐，用 `rowspan`/`columnspan` 跨行跨列。适合表单、计算器按键、表格这类需要行列对齐的布局。
    - `place()`：用绝对坐标 `x=`、`y=`（或相对坐标 `relx`、`rely`）指定控件的精确位置和大小。定位自由，但窗口缩放或不同平台字体不同时容易错位，只适合少量需要精确叠加或定位的控件，不推荐作为主要布局方式。

    **为什么不能混用**：同一个父容器同时使用 `pack()` 和 `grid()` 时，两种布局管理器会争抢对容器内控件的计算和摆放，tkinter 会抛出 `TclError`（`cannot use geometry manager pack inside ... which already has slaves managed by grid`），界面也会错乱。如果确实需要混用，应把不同布局的控件放进不同的 `Frame` 容器，再分别对每个 `Frame` 使用一种布局管理器。

    **`StringVar` 的作用**：它是 tkinter 的变量类（还有 `IntVar`、`DoubleVar`、`BooleanVar`），通过 `get()` 读取、`set()` 修改；把 `textvariable=var` 传给 `Label`、把 `variable=var` 传给 `Entry` 等控件后，变量值变化时控件会**自动更新显示**，不需要手动调用 `config()`，读取用户输入也更方便。例如 `result_var.set(f"{c:.1f} °C")` 会立刻更新绑定了该变量的标签文字。

**问题3**：用 `turtle` 画一个正 n 边形，每次前进 `length` 像素，应该怎样写循环？请写出函数并说明正 n 边形每次转多少度、为什么。再说明 `turtle.done()` 的作用。

??? question "问题 3 参考答案"
    正 n 边形每条边等长，海龟每画完一条边就转向下一条边，总共转完一圈回到原方向，因此每次转弯的外角为 `360 / n` 度（例如正三角形每次左转 120°，正方形每次左转 90°，正六边形每次左转 60°）。代码：

    ```python
    import turtle


    def polygon(t, n, length):
        for _ in range(n):
            t.forward(length)
            t.left(360 / n)


    t = turtle.Turtle()
    t.speed(0)
    polygon(t, 6, 100)      # 正六边形，边长 100
    t.hideturtle()
    turtle.done()
    ```

    循环执行 `n` 次，每次 `forward(length)` 画一条边、`left(360 / n)` 转向，方向变化累计 `n × (360 / n) = 360` 度，海龟回到出发时的方向并闭合图形。如果 `left` 写成 `right(360 / n)`，则沿相反方向绕行，同样得到正 n 边形。注意 `n` 要大于等于 3，`length` 是像素长度。

    **`turtle.done()` 的作用**：启动并进入 turtle 的事件循环，让绘图窗口保持打开，直到用户手动关闭窗口；如果脚本最后不写 `turtle.done()`，所有绘图命令执行完后程序立即结束，窗口可能一闪而过直接关闭（在某些 IDE 里由环境托管窗口，表现会不同）。它一般放在脚本最后一行，只需调用一次；需要窗口自动关闭时也可以用 `turtle.bye()`，但一般不这样做。`turtle` 基于 tkinter，需要本机图形界面，在无桌面的服务器或浏览器在线运行器中不能运行。
