---
comment_id: python-multidomain-applications
---

# 4.7　多领域应用

前几节分别介绍了随机数与动态执行、正则表达式、网络、数据库、并行和 GUI，这些是很多 Python 程序都会用到的基础能力。Python 真正被广泛使用的原因，还在于它有**极其丰富的第三方库生态**：做科学计算有 NumPy、SciPy、Matplotlib，做机器学习有 scikit-learn、PyTorch，处理图像有 Pillow、OpenCV，控制硬件有 MicroPython、树莓派生态。很多在其他语言里需要几百行 C/C++ 才能完成的工作，在 Python 里导入一个库、调用几个函数就能完成。

这一节跳出标准库，概览 Python 的四个典型应用方向：

- **科学计算**：数组运算、统计、绘图、符号推导与表格分析；
- **机器学习**：从数据中学习规律，完成分类、回归、聚类等任务；
- **图像处理**：读取、变换、分析和理解图像与视频；
- **嵌入式**：在单片机、树莓派等设备上控制传感器和执行器。

正如标题所说，本节只是**应用与库的入门介绍**，每个方向只讲“能做什么、用什么库、最小的例子长什么样”，不展开算法原理和库的完整 API；后续课程或项目需要某个方向时，再系统学习相应的库。

<figure class="doc-figure doc-figure--diagram">
  <img src="./python-domains.svg" alt="Python 多领域应用概览图：科学计算用 NumPy、SciPy、Matplotlib、SymPy、pandas；机器学习用 scikit-learn、PyTorch、TensorFlow、Jupyter；图像处理用 Pillow、OpenCV、scikit-image；嵌入式用 MicroPython、CircuitPython、树莓派 gpiozero、pyserial、paho-mqtt。这些库大多需要 pip 在虚拟环境中按需安装，重计算通常由底层 C/C++/Fortran 或 GPU 完成" width="720" height="312" loading="lazy">
  <figcaption>四个典型应用方向及其代表库；按方向选择库，用 <code>pip</code> 在虚拟环境中按需安装，不必一次装齐所有库。</figcaption>
</figure>

## 科学计算（⭐重点）

科学计算涉及大量数值运算、矩阵操作、统计分析和数据可视化。纯 Python 的循环速度较慢，但 NumPy 等库把核心计算放在高度优化的 C/Fortran 代码中，Python 只负责组织和调用，因此既保留了写起来简洁的优点，又能获得接近底层语言的性能。Python 也常被称为“胶水语言”，用来把不同的高性能计算库粘合起来。

| 库 | 主要用途 | 常见功能 |
| --- | --- | --- |
| **NumPy** | 多维数组与数值计算 | `ndarray` 数组、向量化运算、广播、矩阵乘法、随机数、线性代数 |
| **SciPy** | 科学计算算法库（基于 NumPy） | 优化、积分、插值、信号处理、统计分布、稀疏矩阵、图像滤波 |
| **Matplotlib** | 绘图与可视化 | 折线图、散点图、柱状图、直方图、子图、保存图片 |
| **SymPy** | 符号计算 | 符号变量、化简、求导、积分、解方程、公式输出 |
| **pandas** | 表格数据分析 | `DataFrame`、读写 CSV/Excel、筛选、分组统计、缺失值处理 |

**NumPy** 的核心是 `ndarray`（N 维数组）。它支持对整个数组直接做运算（向量化），不需要写 `for` 循环，既简洁又快：

```python
import numpy as np

scores = np.array([88, 92, 76, 95, 84])
print(scores.mean(), scores.max())
print(scores[scores >= 90])
print(scores * 1.1)               # 每个元素都乘以 1.1
```

输出依次是 `87.0 95`、`[92 95]`，以及每个元素乘以 1.1 后的新数组（元素约为 96.8、101.2、83.6、104.5、92.4）。`scores >= 90` 得到一个布尔数组，用它做索引就能筛选出满足条件的元素；数组之间的加减乘除会按元素逐个计算，这就是**向量化**。二维数组还可以直接做矩阵乘法、求逆、解线性方程组等。

**Matplotlib** 用来把数据画成图。下面的代码画出 `x` 与 `y` 的折线图并保存为图片文件：

```python
import matplotlib.pyplot as plt

x = [1, 2, 3, 4]
y = [2, 4, 9, 16]
plt.plot(x, y, marker="o")
plt.xlabel("x")
plt.ylabel("y")
plt.title("示例折线图")
plt.savefig("line.png")          # 保存成图片；也可以 plt.show() 弹出窗口查看
```

**SciPy** 在 NumPy 基础上提供更专业的算法，例如用 `scipy.optimize.minimize` 求函数最小值、用 `scipy.integrate.quad` 做数值积分、用 `scipy.signal` 做滤波器设计；**SymPy** 做的是**符号运算**而不是数值近似，例如 `sp.diff(sp.sin(x), x)` 直接返回 `cos(x)`；**pandas** 则面向带列名的表格数据，`pd.read_csv("scores.csv")` 读入后可以按列筛选、按班级 `groupby` 统计平均分，是数据分析中最常用的工具之一。这些库通常配合 **Jupyter Notebook** 使用：代码写在单元格里，运行后图表直接显示在代码下方，适合边探索边记录。

## 机器学习（⭐重点）

**机器学习**（Machine Learning）让计算机从大量数据中自动学习规律，并用学到的规律对新数据做预测或决策，而不是由程序员把每条规则都手写出来。例如垃圾邮件识别：传统做法是人工列举关键词规则，机器学习则是准备大量“垃圾/非垃圾”邮件样本，让算法自己学习哪些特征组合对应垃圾邮件。

常见的任务类型：

| 类型 | 目标 | 典型任务 |
| --- | --- | --- |
| **监督学习** | 训练数据带有正确答案（标签） | 分类（垃圾邮件识别、手写数字识别、疾病诊断）、回归（房价预测、销量预测） |
| **无监督学习** | 训练数据没有标签，寻找数据内在结构 | 聚类（用户分群、新闻主题归类）、降维（数据可视化、特征压缩） |
| **强化学习** | 智能体通过与环境交互、根据奖励调整策略 | 下棋、游戏 AI、机器人控制、推荐策略 |

**scikit-learn** 是最常用的传统机器学习库，它把各种算法统一成一致的接口：`model.fit(X, y)` 训练模型，`model.predict(X_new)` 做预测，`model.score(X_test, y_test)` 评估效果。下面用经典的鸢尾花数据集训练一个 K 近邻分类器：

```python
from sklearn.datasets import load_iris
from sklearn.model_selection import train_test_split
from sklearn.neighbors import KNeighborsClassifier

X, y = load_iris(return_X_y=True)                # 特征矩阵和标签
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, random_state=42        # 80% 训练，20% 测试
)
model = KNeighborsClassifier(n_neighbors=3)
model.fit(X_train, y_train)                      # 训练
print("测试集准确率：", model.score(X_test, y_test))
```

这个流程概括了机器学习项目的基本步骤：**准备数据 → 划分训练集与测试集 → 选择模型并 `fit` 训练 → 在测试集上评估**。如果只在训练集上准确率很高、在没见过的测试集上表现很差，就是**过拟合**（overfitting）；此外还需要做数据清洗、特征工程、交叉验证、调参等工作，实际项目中数据准备和评估往往比“调模型”花的时间更多。scikit-learn 还提供线性回归、逻辑回归、决策树、随机森林、支持向量机、KMeans 聚类等算法，以及数据预处理、特征选择和评估指标工具。

**深度学习**（Deep Learning）是机器学习的一个分支，使用多层神经网络自动学习特征，适合图像识别、语音识别、自然语言处理等复杂任务。常用框架有 **PyTorch**、**TensorFlow**（以及高层封装 Keras）。深度学习模型参数量大、训练需要大量数据和算力，通常要用 GPU 加速，代码相对固定但调参和部署的工程量大。学习路径一般是：先掌握 NumPy 和 pandas 的基础数据处理，再学习 scikit-learn 的基本流程和评估方法，最后根据兴趣进入 PyTorch 等深度学习框架；做机器学习还要注意数据隐私、算法偏见和结果可解释性。

## 图像处理

图像在计算机里是像素值的二维或三维数组：灰度图每个像素一个亮度值，彩色图通常用 R、G、B 三个通道。**图像处理**包括读取、保存、缩放、裁剪、旋转、颜色空间转换、滤波去噪、边缘检测、形态学处理、图像分割、目标检测等任务，是计算机视觉（Computer Vision）的基础。

| 库 | 定位 | 常见操作 |
| --- | --- | --- |
| **Pillow（PIL）** | 轻量、易用的基础图像处理库 | 打开/保存、缩放、裁剪、旋转、格式转换、灰度化、滤镜、画文字和图形 |
| **OpenCV（`cv2`）** | 开源计算机视觉库 | 图像读写、颜色转换、滤波、边缘检测、轮廓、特征提取、人脸/目标检测、摄像头视频处理 |
| **scikit-image** | 基于 NumPy/SciPy 的图像算法库 | 分割、形态学、边缘、纹理、配准等算法，适合科研和教学 |
| **Matplotlib** | 显示图像和结果 | `plt.imshow()` 显示图片、灰度图、处理结果对比 |

**Pillow** 适合做“打开一张图，做几个变换再保存”的日常处理：

```python
from PIL import Image, ImageFilter

img = Image.open("photo.jpg")
print(img.size, img.mode)                 # 例如 (1920, 1080) RGB

gray = img.convert("L")                   # 转为灰度图
small = gray.resize((200, 150))           # 缩放到 200×150
blurred = small.filter(ImageFilter.GaussianBlur(2))   # 高斯模糊
blurred.save("out.jpg")
```

`Image.open()` 返回 `Image` 对象，`size` 是 `(宽, 高)`，`mode` 是颜色模式（如 `RGB`、`L`）；`convert("L")` 把 RGB 三通道转成单通道灰度，`resize()` 接收 `(宽, 高)` 元组，`filter()` 应用滤镜，`save()` 按扩展名保存。Pillow 还提供 `ImageDraw` 在图上画线、矩形和文字。

**OpenCV** 更偏向计算机视觉和实时视频，图像本质上是 NumPy 数组。注意 OpenCV 读取彩色图后通道顺序是 **BGR**，不是 RGB，和 Pillow、Matplotlib 交互时要留意转换：

```python
import cv2

img = cv2.imread("photo.jpg")             # 返回 BGR 顺序的 NumPy 数组；读取失败返回 None
if img is None:
    raise FileNotFoundError("图片不存在或路径错误")

gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
edges = cv2.Canny(gray, 100, 200)         # Canny 边缘检测
cv2.imwrite("edges.jpg", edges)

video = cv2.VideoCapture(0)               # 打开摄像头（0 表示默认摄像头）
```

OpenCV 可以直接读取视频文件或摄像头帧，逐帧做检测和处理，适合人脸识别、运动检测、二维码识别、实时滤镜等应用；结合 PyTorch/TensorFlow 的视觉模型可以做更复杂的目标检测和图像分割。安装时 Pillow 的包名是 `pillow`，OpenCV 的包名是 `opencv-python`（或 `opencv-contrib-python`），两者都需要 NumPy。

## 嵌入式

**嵌入式系统**指嵌入在设备内部、为特定功能服务的计算机系统，例如家电控制板、智能手表、无人机飞控、智能家居传感器。它们通常使用**微控制器**（MCU，如 ESP32、STM32、RP2040），资源有限：内存只有几百 KB 甚至更少，没有操作系统或只有实时操作系统，直接操作寄存器、GPIO 引脚、串口、I2C、SPI 等硬件接口。

传统上嵌入式开发主要用 C/C++，而 **MicroPython** 和 **CircuitPython** 把 Python 3 的一个精简子集移植到了微控制器上：它们带有交互式 REPL，可以通过 USB 直接运行 `.py` 脚本，用 `machine` 模块控制引脚、传感器和通信接口，非常适合教学、快速原型和小型物联网设备。**Raspberry Pi（树莓派）** 则是一块运行 Linux 的小型单板计算机，可以安装完整的 Python，性能比微控制器强得多，适合需要摄像头、网络、图形界面的项目。

在 ESP32 等支持 MicroPython 的开发板上，把 LED 接在 GPIO 2 引脚（不同开发板 LED 引脚可能不同），让它每秒闪烁一次：

```python
from machine import Pin
import time

led = Pin(2, Pin.OUT)
while True:
    led.value(1)          # 输出高电平，点亮 LED
    time.sleep(1)
    led.value(0)          # 输出低电平，熄灭 LED
    time.sleep(1)
```

`machine.Pin(2, Pin.OUT)` 把 2 号引脚配置为输出模式，`value(1)` 和 `value(0)` 控制高低电平，`time.sleep(1)` 等待 1 秒。代码逻辑和在电脑上写 Python 一样，只是硬件相关的模块换成了 `machine`。在树莓派上，用 `gpiozero` 库控制 LED 和按钮更简单：

```python
from gpiozero import LED, Button
from signal import pause

led = LED(17)                          # GPIO 17 接 LED
button = Button(18)                    # GPIO 18 接按钮
button.when_pressed = led.on           # 按下按钮亮灯
button.when_released = led.off         # 松开按钮灭灯
pause()                                # 保持程序运行，等待事件
```

除了控制引脚，嵌入式项目还常涉及：**pyserial** 通过串口和开发板通信、**smbus2** 读取 I2C 传感器、**spidev** 操作 SPI 设备、**paho-mqtt** 把传感器数据上报到 MQTT 服务器。需要注意的是，MicroPython 只支持部分标准库，没有完整的 CPython 功能，内存和性能也受到限制，不适合跑大型库（如 NumPy、PyTorch）；它的语法与 Python 3 一致，但涉及硬件的模块与电脑上的 Python 不同，代码通常要通过 Thonny、mpremote 等工具烧录或上传到设备。

## 学习建议与常见误解

**学习建议**：先打好语言基础（前三个单元的内容在哪个方向都用得上），再按兴趣选一个方向深入；不要一上来把所有库都装上，而是用到什么装什么；安装第三方库时使用**虚拟环境**（见 2.5），`pip install numpy`、`pip install matplotlib`、`pip install scikit-learn`、`pip install pillow opencv-python`；学习某个库时优先看官方文档的 Tutorial 和 API 示例，注意版本差异和依赖（如 PyTorch 的 CPU/GPU 版本、OpenCV 的系统依赖）。很多库返回的是 NumPy 数组，NumPy 是科学计算、机器学习、图像处理共同的“数据底座”，值得优先熟悉。

- **“Python 慢，所以不适合科学计算和机器学习”**：这些领域真正耗时的数值计算、矩阵运算、神经网络训练大多由 NumPy、PyTorch 等库底层的 C/C++/Fortran 代码或 GPU 完成，Python 负责表达流程、调用库和组织数据；除非写纯 Python 的嵌套循环，否则不会“慢到不能用”。
- **“第三方库装得越多越好，直接全局 `pip install` 就行”**：不同项目对库的版本要求可能冲突，应该为项目建虚拟环境，按需安装并记录依赖（如 `requirements.txt`）；一些库体积大、有本地依赖或需要匹配显卡驱动，盲目全局安装容易把环境弄乱。
- **“机器学习就是调用 `fit()` 和 `predict()`，测试集准确率越高模型越好”**：库只是工具，数据质量、特征、训练/测试划分、是否过拟合、评估指标是否合理才是关键；在测试集上反复调参也会造成信息泄漏，应该用交叉验证和独立的验证集，并且关注模型的可解释性、隐私和公平性。
- **“Pillow 和 OpenCV 可以随便混用，颜色通道都差不多”**：Pillow 读取的是 RGB 顺序，OpenCV 的 `imread` 默认是 **BGR** 顺序；把 OpenCV 图像直接交给 Pillow 或 Matplotlib 显示会出现颜色偏蓝，需要 `cv2.cvtColor(img, cv2.COLOR_BGR2RGB)` 转换。另外 OpenCV 的 `imread` 失败不会抛异常，而是返回 `None`，使用前要判断。
- **“MicroPython 就是电脑上的 Python，只是小一点”**：MicroPython 是 Python 3 的一个精简实现，语法基本相同，但只包含部分标准库，没有完整的 `pip` 生态，也不能运行 NumPy、PyTorch 等大型库；硬件操作通过 `machine` 等专用模块，内存和速度都受限，写代码时还要考虑功耗和实时性。
- **“图像处理就是加滤镜、调颜色”**：基础的缩放、灰度化、模糊只是入门，图像处理还包括边缘检测、分割、特征提取、目标跟踪、三维重建等；复杂的识别任务通常需要深度学习模型，OpenCV 常负责读取视频、预处理和部署推理。
- **“嵌入式设备上跑 Python 就不需要了解硬件”**：仍然要懂引脚、电平、GPIO 编号、通信协议（I2C/SPI/UART）和供电，接错引脚可能烧坏设备；MicroPython 只是把寄存器操作封装成 Python 函数，并没有消除硬件本身的知识门槛。

## 小结

| 领域 | 代表库 / 工具 | 典型任务 | 入门提示 |
| --- | --- | --- | --- |
| 科学计算 | NumPy、SciPy、Matplotlib、SymPy、pandas | 数组与矩阵运算、统计、绘图、符号推导、表格分析 | 先学 NumPy 的 `ndarray` 和向量化，再学 Matplotlib 画图；配合 Jupyter |
| 机器学习 | scikit-learn、PyTorch、TensorFlow | 分类、回归、聚类、深度学习 | 记住 `fit` / `predict` / `score` 流程；重视数据划分、评估与过拟合 |
| 图像处理 | Pillow、OpenCV、scikit-image | 读取/保存、缩放、灰度、滤镜、边缘检测、视频处理 | Pillow 做基础处理；OpenCV 面向计算机视觉，注意 BGR 通道顺序 |
| 嵌入式 | MicroPython、CircuitPython、树莓派、gpiozero、pyserial、paho-mqtt | 控制 LED、传感器、电机，串口通信、物联网上报 | 语法相同但库是子集；了解 GPIO、电平与通信协议；用 Thonny 等工具上传代码 |
| 通用建议 | `pip` + 虚拟环境 | 按方向按需安装第三方库 | 先打牢语言基础；NumPy 是多领域共同的数据基础；多看官方文档示例 |

到这里，第 4 单元“高级应用”就介绍完了：4.1 的 `random`、`eval`/`exec`，4.2 的正则表达式，4.3 的网络编程，4.4 的数据库编程，4.5 的并行程序设计，4.6 的 GUI 编程，以及 4.7 的多领域库概览。它们覆盖了从脚本工具到桌面应用、从数据处理到网络服务的常见场景，后续做项目时可以按需回来查阅。

## 【选择题】

**1.** 要处理二维数组、做矩阵运算，并用折线图把结果画出来，最常搭配使用的两个库是？

- A. Pillow 和 OpenCV
- B. NumPy 和 Matplotlib
- C. scikit-learn 和 PyTorch
- D. MicroPython 和 gpiozero

??? question "第 1 题参考答案与解析"
    **B（NumPy 和 Matplotlib）**。

    NumPy 提供 `ndarray` 多维数组和向量化运算，是数组、矩阵、数值计算的基础；Matplotlib 提供 `pyplot` 等绘图接口，可以把数据画成折线图、散点图、柱状图并保存图片。Pillow 和 OpenCV 用于图像处理，scikit-learn 和 PyTorch 用于机器学习/深度学习，MicroPython 与 gpiozero 用于嵌入式硬件控制。实际科学计算中还常配合 SciPy（算法）、pandas（表格）、SymPy（符号计算）。

**2.** 在 scikit-learn 中，模型对象通常用哪两个方法完成“训练”和“预测”？

- A. `open()` 和 `save()`
- B. `fit()` 和 `predict()`
- C. `connect()` 和 `execute()`
- D. `start()` 和 `join()`

??? question "第 2 题参考答案与解析"
    **B（`fit()` 和 `predict()`）**。

    scikit-learn 的各类模型（分类器、回归器、聚类器）遵循统一的接口：`model.fit(X_train, y_train)` 用训练数据训练模型（无监督学习只传 `X`），`model.predict(X_new)` 对新样本做预测，`model.score(X_test, y_test)` 评估模型在测试集上的表现。`open`/`save` 是文件操作，`connect`/`execute` 是数据库操作，`start`/`join` 是线程或进程的方法，都不是 scikit-learn 的训练预测接口。

**3.** 下列库与用途的配对中，**错误**的是？

- A. Pillow：图像的打开、缩放、裁剪、格式转换和滤镜
- B. OpenCV：计算机视觉、实时视频处理、边缘检测
- C. scikit-learn：提供线性回归、分类、聚类等传统机器学习算法
- D. SymPy：专门用于绘制折线图和柱状图

??? question "第 3 题参考答案与解析"
    **D**。

    SymPy 是**符号计算**库，用来做符号化简、求导、积分、解方程等代数运算（例如求 `sin(x)` 的导数得到 `cos(x)`），不是绘图库；绘制折线图、柱状图应使用 Matplotlib。A、B、C 的配对都正确：Pillow 适合基础图像处理；OpenCV 面向计算机视觉和实时视频，读入图像默认是 BGR 通道的 NumPy 数组；scikit-learn 提供传统机器学习算法和统一的 `fit`/`predict` 接口。

**4.** 关于 MicroPython 和嵌入式 Python，下列说法正确的是？

- A. MicroPython 可以完整运行 CPython 的所有第三方库，包括 NumPy、PyTorch
- B. MicroPython 是 Python 3 的精简实现，运行在微控制器上，用 `machine` 等模块控制引脚，内存和标准库都受到限制
- C. 树莓派和 ESP32 都是微控制器，都只能运行 MicroPython，不能运行完整 Python
- D. 嵌入式设备上的 Python 代码不需要了解 GPIO、电平或通信协议，直接调用库就能完成任何硬件操作

??? question "第 4 题参考答案与解析"
    **B**。

    MicroPython（以及 CircuitPython）把 Python 3 的精简子集移植到微控制器上，语法与 Python 3 基本一致，但只包含部分标准库，内存、性能和功耗都有限，不能运行 NumPy、PyTorch 这类大型库；硬件操作通过 `machine` 等专用模块完成，B 正确、A 错误。C 错误：ESP32 等是微控制器，通常运行 MicroPython/CircuitPython 或 C 固件；树莓派是运行 Linux 的单板计算机，可以安装完整 Python 和绝大多数第三方库。D 错误：使用 Python 仍然要理解 GPIO 引脚、电平、供电和 I2C/SPI/UART 等硬件知识，接线错误可能损坏设备。

## 【简答题】

**问题1**：Python 科学计算领域常用的库有哪些？请分别说明 NumPy、SciPy、Matplotlib、SymPy 和 pandas 的主要用途。为什么说 Python 适合做科学计算，明明它的纯 Python 循环比较慢？

??? question "问题 1 参考答案"
    - **NumPy**：多维数组（`ndarray`）和数值计算的基础库，支持向量化运算、广播、矩阵乘法、线性代数、随机数等，是 SciPy、pandas、scikit-learn、OpenCV 等库共同的数据基础。
    - **SciPy**：基于 NumPy 的科学计算算法库，提供优化（`scipy.optimize`）、数值积分（`scipy.integrate`）、插值、信号处理（`scipy.signal`）、统计分布（`scipy.stats`）、稀疏矩阵等专业算法。
    - **Matplotlib**：绘图与可视化库，用 `pyplot` 画折线图、散点图、柱状图、直方图、子图，可保存图片或弹窗显示，常配合 Jupyter Notebook 使用。
    - **SymPy**：符号计算库，做代数化简、求导、积分、解方程、极限等符号推演，结果以公式形式输出，而不是数值近似。
    - **pandas**：表格数据分析库，以 `DataFrame` 表示带列名的二维表，支持读取 CSV/Excel、筛选、排序、分组统计（`groupby`）、合并、缺失值处理等。

    **为什么适合**：Python 本身语法简洁，适合组织实验流程、清洗数据和调用库，但它并不直接承担耗时的数值计算——NumPy、SciPy 等的核心运算由高度优化的 C/Fortran 代码完成，PyTorch 等还能利用 GPU，Python 只是作为“胶水”把这些高性能库组合起来。因此只要避免在纯 Python 里写大规模嵌套循环、尽量使用数组和向量化操作，就能同时获得开发效率和运行性能。再配合 Jupyter Notebook 交互式探索、Matplotlib 即时可视化，形成了非常高效的科研工作流。

**问题2**：机器学习中的监督学习和无监督学习有什么区别？请描述用 scikit-learn 训练和评估一个分类模型的基本步骤，并说明什么是过拟合。

??? question "问题 2 参考答案"
    **监督学习与无监督学习**：监督学习的训练数据带有标签（正确答案），模型学习从输入特征 `X` 到标签 `y` 的映射，任务包括分类（预测离散类别，如垃圾邮件识别、疾病诊断）和回归（预测连续数值，如房价、销量）；无监督学习的数据没有标签，模型要自己发现数据中的结构，典型任务是聚类（把相似样本分组）和降维（压缩特征、可视化）。二者的关键区别在于训练时是否有标签，以及任务是“预测已知目标”还是“发现未知结构”。

    **scikit-learn 分类流程**：① 准备数据，得到特征矩阵 `X` 和标签 `y`（如 `load_iris(return_X_y=True)`）；② 用 `train_test_split(X, y, test_size=0.2, random_state=42)` 划分训练集和测试集，测试集不能参与训练；③ 选择模型并创建对象，如 `model = KNeighborsClassifier(n_neighbors=3)`；④ 调用 `model.fit(X_train, y_train)` 在训练集上训练；⑤ 用 `model.predict(X_test)` 对测试集预测，或用 `model.score(X_test, y_test)` 得到准确率等评估指标；⑥ 根据效果调整特征、模型和超参数，必要时使用交叉验证，最后部署模型。实际项目中还需要数据清洗、缺失值处理、特征缩放/编码等预处理步骤。

    **过拟合**：模型在训练数据上表现很好，甚至把训练数据里的噪声和偶然规律也学了进去，导致在未见过的测试数据或新数据上表现明显变差。例如训练集准确率 99%、测试集只有 70%。常见原因有模型过于复杂、训练数据太少或特征太多；应对方法包括增加训练数据、简化模型、正则化、交叉验证、早停等，关键是用独立的测试集（或验证集）评估泛化能力，而不是只看训练集得分。

**问题3**：图像处理中 Pillow 和 OpenCV 各适合什么场景？使用 OpenCV 读取图像时需要注意什么？MicroPython 与电脑上的 CPython 有哪些区别，适合什么场景？

??? question "问题 3 参考答案"
    **Pillow**：轻量、易用的基础图像处理库，适合日常的图片批处理：打开/保存不同格式、查看尺寸和颜色模式、缩放、裁剪、旋转、转为灰度、应用模糊/锐化等滤镜、用 `ImageDraw` 画图写字，代码简单直观。**OpenCV（`cv2`）**：面向计算机视觉的库，适合需要算法和实时性的场景：颜色空间转换、滤波、边缘检测（Canny）、轮廓提取、特征检测、人脸/目标检测、读取摄像头或视频逐帧处理，图像以 NumPy 数组表示，能和深度学习模型配合。简单说，做“图片编辑小工具”用 Pillow 就够，做“计算机视觉/视频分析”用 OpenCV。

    **OpenCV 注意事项**：`cv2.imread()` 默认以 **BGR** 顺序读取彩色图，而 Pillow、Matplotlib 使用 RGB，显示或转换时要用 `cv2.cvtColor(img, cv2.COLOR_BGR2RGB)` 转换，否则颜色会偏蓝；`imread()` 读取失败时**不会抛异常而是返回 `None`**，使用前要判断；`imwrite()` 同样返回布尔值表示是否成功；`cv2.imshow()` 需要图形界面，无桌面的服务器上应保存文件或使用其他方式显示。

    **MicroPython 与 CPython 的区别**：MicroPython 是面向微控制器的 Python 3 精简实现，语法基本兼容，但只包含部分标准库，没有完整的 `pip` 生态，不能运行 NumPy、PyTorch 等大型库；内存只有几百 KB、主频和存储有限，不适合复杂计算；硬件操作通过 `machine`（Pin、ADC、I2C、SPI、UART）等专用模块，电脑上的 `os`、文件系统等行为也有差异。它适合教学、传感器控制、简单物联网设备和快速原型；需要完整库、复杂界面或大量计算时，应使用树莓派（完整 CPython）或电脑，或者回到 C/C++。
