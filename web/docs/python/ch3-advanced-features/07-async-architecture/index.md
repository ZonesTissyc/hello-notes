---
comment_id: python-async-await
---

# 3.7　异步架构

到这里，程序大多按“从上到下、一步接一步”的方式执行：调用 `input()` 要等用户输入，`open().read()` 要等磁盘，3.5 的脚本要等文件写完，网络请求则可能要等上几百毫秒甚至几秒。在等待的时间里，CPU 其实什么也没做。单用户脚本感觉不明显，但一个服务如果同时面对几千个连接，每个请求都傻等网络或数据库，线程和内存很快就会被耗尽。

**异步编程**（asynchronous programming）就是让程序在等待 I/O 时**不原地阻塞**，而是把等待时间让给其他任务：先启动一个可能耗时的操作，在 `await` 处暂停自己、交出控制权，事件循环去运行其他准备好的任务；等操作完成后再回到暂停处继续。Python 的标准库 `asyncio` 提供了一套基于**协程**和**事件循环**的异步架构，许多现代框架（如 FastAPI、aiohttp、httpx 的异步客户端、异步数据库驱动）都建立在它之上。

这一节按以下顺序展开：

- 先区分同步、并发、并行，以及异步适合解决的问题；
- 掌握协程、`async def`、`await` 和 `asyncio.run()`；
- 理解事件循环、`Task`、`asyncio.gather` 以及超时和取消；
- 了解 `async with`、`async for`、异步生成器与 `asyncio.to_thread`；
- 比较协程、生成器、线程、进程，知道什么时候该用哪种方案。

## 同步、并发与并行（⭐重点）

**同步**指的是“发出一个操作后，一直等到它完成，再执行下一行”。普通的函数调用、文件读写、`time.sleep()` 都是同步阻塞的：等待期间当前线程不能做任何别的事。**异步**则是“发起操作后先不原地等，等它完成时再回来处理结果”。

现实中的比喻是奶茶店：只有一位店员，煮茶需要 2 分钟，烤面包需要 1 分钟。

- **同步串行**：店员先把茶煮上，站在锅边等 2 分钟；煮好后再去烤面包，等 1 分钟。总共 3 分钟，期间不能接待其他顾客。
- **异步并发**：店员先按下煮茶键，在等待水开的时间里转身去烤面包；面包烤好后，如果茶还没好，再去处理别的订单；茶煮好后回来取茶。两个等待重叠在一起，总共约 2 分钟。

先看同步版本的代码：

<div class="py-run" data-py-run data-title="同步串行：等待完一个再开始下一个">
<script type="text/x-python">
import time
start = time.perf_counter()
for name, sec in [("煮茶", 0.4), ("烤面包", 0.3)]:
    print("开始", name)
    time.sleep(sec)
    print("完成", name)
print("耗时约", round(time.perf_counter() - start, 1), "秒")
</script>
</div>

输出依次为`开始 煮茶`、`完成 煮茶`、`开始 烤面包`、`完成 烤面包`、`耗时约 0.7 秒`。`time.sleep()` 让当前线程暂停指定秒数，第二个任务必须等第一个任务彻底完成才能开始，所以总耗时是两者之和。实际运行时间受机器和调度影响，打印的数值可能有零点几秒的波动，但数量级是 `0.4 + 0.3`。

把时间轴画出来，同步与异步的区别更直观：

<figure class="doc-figure doc-figure--diagram">
  <img src="./async-timeline.svg" alt="同步串行与异步并发的时间线对比：左侧同步串行中，煮茶占用 0 到 2.0 秒，烤面包只能等煮茶结束后在 2.0 到 3.0 秒执行，总耗时约 3.0 秒；右侧异步并发中，煮茶在 0 秒开始并在 await 处暂停让出控制权，烤面包随即在 0 到 1.0 秒执行，煮茶继续到 2.0 秒完成，总耗时约 2.0 秒；底部说明并发不等于并行，单线程内靠 await 协作切换，CPU 密集型计算不会因此加速" width="720" height="356" loading="lazy">
  <figcaption>同步代码把两个等待相加；异步代码在 <code>await</code> 处让出控制权，让两个等待重叠，但仍然是单线程协作，不是多核并行。</figcaption>
</figure>

在计算机里，需要区分三个经常混用的词：

| 概念 | 含义 | 例子 |
| --- | --- | --- |
| 并发（concurrency） | 多个任务在一段时间内都取得进展，可以交替执行，**不一定同时** | 单线程事件循环在等待网络时切换去处理另一个请求 |
| 并行（parallelism） | 多个任务在**同一时刻**真正同时执行，需要多核或多个执行单元 | 多进程分别做图像压缩、矩阵运算 |
| 异步（asynchronous） | 一种编程模型：操作发起后不阻塞等待，完成时通知或恢复 | `await asyncio.sleep()`、异步网络请求、异步数据库查询 |

所以“异步并发”通常是在**一个线程**里通过协作切换实现的，并不是开了很多线程同时跑。它特别适合 **I/O 密集型**（I/O-bound）任务：网络请求、数据库查询、读写文件、WebSocket 推送、调用远程 API、等待用户或其他服务。这类任务的大部分时间都花在等待上，CPU 本身很闲；让等待重叠起来，程序吞吐量就能大幅提高。

但对于 **CPU 密集型**（CPU-bound）任务，比如大量数学计算、图像编码、视频转码、压缩大文件，异步帮不上忙：CPU 一直在算，根本没有 `await` 让出的空闲，单线程只能一个一个算，反而会让事件循环卡住。这类任务要用**多进程**（`multiprocessing`、`ProcessPoolExecutor`）利用多核。另外，异步让**多个任务的总耗时**缩短，不会让单个请求本身变快：一次请求仍然要等它自己的 I/O。

## 协程与 async/await（🔴必考）

**协程**（coroutine）是可以暂停并在之后从暂停处恢复执行的函数。在 Python 中用 `async def` 定义**协程函数**，调用它不会立刻执行函数体，而是返回一个**协程对象**：

```python
async def brew():
    print("开始煮茶")
    await asyncio.sleep(2)
    print("茶煮好了")
    return "乌龙茶"

c = brew()      # 只是创建协程对象，函数体一行都还没执行
```

`await` 用在协程内部，后面必须跟一个**可等待对象**（awaitable），例如另一个协程、`Task`、`Future` 或实现了 `__await__` 的对象。遇到 `await` 时，当前协程暂停，把控制权交还给事件循环；事件循环去运行其他任务；等待的操作完成后，事件循环再恢复这个协程，把结果作为 `await` 表达式的值，或者把异常抛到暂停处。

下面是一个最小的完整异步程序：

<div class="py-run" data-py-run data-title="async def、await 与 asyncio.run">
<script type="text/x-python">
import asyncio
async def say_after(delay, message):
    print("准备", message)
    await asyncio.sleep(delay)
    print("完成", message)
    return message
async def main():
    result = await say_after(0.05, "奶茶")
    print("拿到", result)
asyncio.run(main())
</script>
</div>

输出三行`准备 奶茶`、`完成 奶茶`、`拿到 奶茶`。执行流程是：

1. `asyncio.run(main())` 创建事件循环并把 `main()` 这个协程交给它运行；
2. `main` 执行到 `await say_after(0.05, "奶茶")`，调用 `say_after` 得到协程对象并等待它；
3. `say_after` 先打印`准备 奶茶`，然后遇到 `await asyncio.sleep(0.05)`；`asyncio.sleep` 创建一个“等待 0.05 秒”的可等待对象，`say_after` 在这里暂停并让出控制权；
4. 0.05 秒后事件循环恢复 `say_after`，打印`完成 奶茶`，`return message` 把返回值 `"奶茶"` 交给 `await` 表达式；
5. `main` 拿到结果，绑定给 `result`，打印`拿到 奶茶`，`main` 结束，事件循环关闭。

几个语法规则必须记牢：

- **`await` 只能写在 `async def` 定义的函数内部**。在普通 `def` 中写 `await` 会直接报 `SyntaxError`；在交互式环境的“顶层”或某些在线运行器里可以写顶层 `await`，但普通的 `.py` 脚本文件必须放在异步函数里，由 `asyncio.run()` 启动。
- **`await` 后面必须可等待**。普通函数调用返回的是整数、字符串等值，不能直接 `await`，例如 `await len("abc")` 会报 `TypeError: object of type 'int' can't be used in 'await' expression`。普通函数照常直接调用即可，只有协程、任务、Future 等才用 `await`。
- **只能等待协程一次**。一个协程对象被 `await`（或交给任务）运行结束后就结束了，再次等待它会报 `RuntimeError: cannot reuse already awaited coroutine`；需要重新执行就再次调用协程函数。
- **`asyncio.run()` 通常只在程序入口调用一次**。它负责创建事件循环、运行传入的协程直到完成、清理异步生成器并关闭事件循环。在已经运行的事件循环内部（例如另一个协程、Jupyter 单元、FastAPI 的处理函数）再调用 `asyncio.run()` 会报 `RuntimeError: asyncio.run() cannot be called from a running event loop`，此时应直接 `await` 那个协程。框架通常会自己管理事件循环，不需要手动调用 `asyncio.run`。

调用协程函数和真正执行它是两回事，下面的代码把这一点显示了出来：

<div class="py-run" data-py-run data-title="调用协程函数只得到协程对象">
<script type="text/x-python">
import asyncio
async def hello():
    print("函数体真正执行")
    return "你好"
print("只是调用，还没运行")
coro = hello()
print(type(coro).__name__)
print(asyncio.run(coro))
</script>
</div>

输出依次为`只是调用，还没运行`、`coroutine`、`函数体真正执行`、`你好`。`hello()` 返回的是类型为 `coroutine` 的对象，`print("函数体真正执行")` 在 `asyncio.run(coro)` 时才执行。如果创建了协程对象却既不 `await` 也不交给 `asyncio.run()`、`create_task()` 等调度，函数体永远不会运行，Python 退出时最多给出一条 `RuntimeWarning: coroutine 'hello' was never awaited` 警告——**看到“代码写了却没生效”，先检查是不是忘了 `await`**。

协程的返回值通过 `await` 取得，异常也像普通函数一样在 `await` 处抛出：如果 `say_after` 里抛了 `ValueError`，`main` 中的 `await say_after(...)` 也会抛出 `ValueError`，可以用 3.6 的 `try...except` 在 `main` 里捕获。这正是“异步调用看起来像同步顺序代码”的原因：`await` 把“等它完成并拿结果”写成了一行。

## 事件循环与任务调度（⭐重点）

**事件循环**（event loop）是异步程序的核心调度器。可以把它想成一个不断重复的循环：

```text
while 还有任务:
    取出所有已经就绪的回调/协程，逐个运行到下一个 await
    如果当前协程 await 的操作还没完成，就把它挂起并登记“完成后唤醒我”
    检查哪些等待中的 I/O 或定时器已经完成，把对应的协程重新放回就绪队列
    没有就绪任务时，等待最早的下一个事件（不忙等）
```

Python 的 `asyncio` 事件循环运行在**一个线程**里。协程之间是**协作式**切换：只有当前协程执行到 `await`（或结束、主动让出）时，才会切换到其他任务；如果它一直执行普通计算或调用阻塞函数，别的任务就只能干等。这也意味着协程之间不会在同一时刻并行修改数据，但在 `await` 前后共享状态仍可能出现交错（例如“先检查库存，然后 `await` 查询数据库，再扣减库存”，期间另一个协程可能已经扣过”，需要锁或原子操作），所以“单线程”不等于“没有并发问题”。

### 顺序等待与并发等待

在同一个协程里连续写两个 `await`，它们是**顺序**执行的：

```python
await task("煮茶", 0.4)
await task("烤面包", 0.2)     # 必须等煮茶完成才开始
```

要让多个协程同时开始等待，可以把它们一起交给 `asyncio.gather()`。`gather` 会把传入的可等待对象安排给事件循环并发执行，等待它们全部完成，并按传入顺序返回结果列表：

<div class="py-run" data-py-run data-title="asyncio.gather 并发运行多个协程">
<script type="text/x-python">
import asyncio, time
async def task(name, delay):
    print("开始", name)
    await asyncio.sleep(delay)
    return name
async def main():
    start = time.perf_counter()
    done = await asyncio.gather(task("煮茶", 0.4), task("烤面包", 0.2))
    print(done, "耗时约", round(time.perf_counter() - start, 1), "秒")
asyncio.run(main())
</script>
</div>

输出三行：

```text
开始 煮茶
开始 烤面包
['煮茶', '烤面包'] 耗时约 0.4 秒
```

两个任务都在开始时打印了`开始`，说明它们在第一个 `await` 处轮流启动、同时处于等待中；`烤面包` 先完成，但 `gather` 返回的列表仍是 `['煮茶', '烤面包']`，顺序与传入参数一致，而不是按完成先后排列。总耗时约 0.4 秒，等于较慢任务的时间，而不是 `0.4 + 0.2 = 0.6` 秒。同样，实际计时可能有小幅波动，理解“并发后总耗时接近最长任务”即可。

`gather` 的默认行为是：某个任务抛出异常时，该异常会立即传播给 `await gather(...)` 的调用方，其他任务默认不会被自动取消，但 `gather` 的返回值已经无法拿到；如果希望无论某个任务是否出错都收集所有结果，可以传 `return_exceptions=True`，这样异常会作为结果列表中的元素返回。需要“一个失败就取消其余任务”的结构化并发，可以使用 Python 3.11 引入的 `asyncio.TaskGroup`。

### create_task：先安排，稍后再等

`asyncio.create_task(coro)` 会把协程包装成一个 **`Task` 对象**并立即排进事件循环的就绪队列，然后**立刻返回**，当前协程可以继续往下做别的事，等需要结果时再 `await task`，或者先保存起来稍后检查：

<div class="py-run" data-py-run data-title="create_task 与主流程并发">
<script type="text/x-python">
import asyncio
async def notify(name, delay):
    await asyncio.sleep(delay)
    return f"通知已送达：{name}"
async def main():
    task = asyncio.create_task(notify("外卖到了", 0.05))
    print("主流程继续处理别的事")
    print(await task)
asyncio.run(main())
</script>
</div>

输出`主流程继续处理别的事`，然后才是`通知已送达：外卖到了`。`create_task` 不会像 `await` 那样立刻暂停当前协程，所以主流程先打印；随后 `await task` 才等待任务完成并取得返回值。注意这里的“立刻打印主流程”并不表示任务已经在后台线程里并行运行，任务仍然在同一个事件循环里，要等主流程执行到 `await task` 让出控制权时，事件循环才有机会启动它。

使用 `create_task` 有几个要点：

- **保存任务引用并在合适的时候 `await` 它**。事件循环只对任务持弱引用，如果创建后既不保存也不等待，任务可能被垃圾回收而莫名消失；同时，不 `await` 任务就取不到它的返回值，也接不到它抛出的异常。如果需要“发起后不管”的后台任务，应把它放进集合持续持有，并给任务加上完成回调或统一在退出前 `await`。
- **区分“已调度”和“已运行”**：`create_task` 后当前协程会继续执行，直到遇到下一个 `await` 才可能切换到新任务；所以打印顺序取决于 `await` 的位置。
- **`task.result()` 只在任务完成后取结果**；任务还没完成时直接调用会抛 `InvalidStateError`，任务出错时会重新抛出那个异常；`task.cancel()` 请求取消；`task.done()` 判断是否已结束。
- **其他常用调度方式**：`asyncio.gather` 等待一组任务；`asyncio.as_completed` 按完成先后迭代结果；`asyncio.wait` 等待到满足 `FIRST_COMPLETED` / `ALL_COMPLETED` 等条件；`asyncio.TaskGroup` 提供结构化的并发与自动取消。

### 超时与取消

网络请求、远程服务或用户代码可能永远不返回，异步程序必须能设置**超时**。`asyncio.wait_for(aw, timeout)` 等待一个可等待对象最多 `timeout` 秒，超时后会取消它并抛出 `TimeoutError`（`asyncio.TimeoutError` 是它的别名）：

<div class="py-run" data-py-run data-title="asyncio.wait_for 超时取消等待">
<script type="text/x-python">
import asyncio
async def slow():
    await asyncio.sleep(5)
async def main():
    try:
        await asyncio.wait_for(slow(), timeout=0.1)
    except asyncio.TimeoutError:
        print("超时，不再等待")
asyncio.run(main())
</script>
</div>

输出`超时，不再等待`。`slow()` 里的 `sleep(5)` 被 `wait_for` 在 0.1 秒时取消，不会真的等满 5 秒。除了自动超时，也可以手动取消一个任务：`task.cancel()` 发送取消请求，取消会在任务下一次执行到 `await` 时以 `CancelledError` 的形式抛出。`CancelledError` 在 Python 3.8 之后继承自 `BaseException` 而不是 `Exception`（和 3.6 的 `SystemExit` 一样），所以如果代码里只写 `except Exception`，是捕获不到取消的：

```python
async def job():
    try:
        await asyncio.sleep(5)
    except asyncio.CancelledError:
        print("收到取消，清理临时资源")
        raise          # 清理完要继续抛出，让取消真正生效

task = asyncio.create_task(job())
await asyncio.sleep(0.05)
task.cancel()
try:
    await task
except asyncio.CancelledError:
    print("任务已取消")
```

在 `CancelledError` 处理分支里可以做清理（关闭连接、删除临时文件），但**除非有非常明确的理由，否则应重新 `raise`**，不要把它吞掉；否则调用方会误以为任务正常完成。如果只是想给一段代码加超时又不想多包一层协程，Python 3.11+ 还提供了 `async with asyncio.timeout(1.0):`，超时时同样以 `TimeoutError` 结束该块。

Python 3.11 引入的 `asyncio.TaskGroup` 进一步提供了**结构化并发**：一组任务在同一个 `async with` 块里启动，块结束时等待全部完成；只要有一个子任务抛出异常，其余任务会被自动取消，异常以 `ExceptionGroup` 抛出，避免“任务散落各处、出错后无人回收”的问题：

```python
async def main():
    async with asyncio.TaskGroup() as tg:
        t1 = tg.create_task(fetch("/a"))
        t2 = tg.create_task(fetch("/b"))
    print(t1.result(), t2.result())
```

## 异步上下文、异步迭代与线程桥接（⭐重点）

3.5 的 `with` 和 3.1、3.2 的迭代协议在异步世界里都有对应版本。它们让“进入/退出资源”和“逐个取值”本身也可以包含 `await`，例如异步获取数据库连接、异步读取网络流。

### async with：异步上下文管理器

普通上下文管理器实现 `__enter__` / `__exit__`，**异步上下文管理器**实现 `__aenter__` / `__aexit__`，两个方法都是协程函数，进入和退出时会被 `await`。写法只是在 `with` 前加 `async`：

```python
async with lock:
    # 在持有异步锁期间执行操作

async with aiohttp.ClientSession() as session:
    async with session.get(url) as response:
        data = await response.json()
```

`asyncio.Lock`、异步数据库连接池的会话、`aiohttp` 的会话和响应对象都支持这种协议。退出时 `__aexit__` 同样保证被调用，并且和普通 `with` 一样返回假值时不吞异常；清理逻辑可以放心地 `await`（例如异步关闭连接）。`asyncio.Lock` 的作用是在协程之间保护临界区，防止它们在 `await` 交错时破坏共享状态，用法和外层不需要写线程锁类似，但只对同一事件循环内的协程有效。

### async for 与异步生成器

如果数据源需要异步地产出元素（例如分页拉取接口、逐块读取网络流、监听消息队列），就用**异步迭代器**：实现 `__aiter__()` 和 `__anext__()`，`__anext__` 是协程，没有更多元素时抛出 `StopAsyncIteration`。消费端用 `async for` 逐项取出。

最常见的写法是**异步生成器**：在 `async def` 函数里使用 `yield`。它每次被取值时可以 `await` 其他操作，再产出一个值：

<div class="py-run" data-py-run data-title="异步生成器与 async for">
<script type="text/x-python">
import asyncio
async def countdown(n):
    for x in range(n, 0, -1):
        await asyncio.sleep(0.01)
        yield x
async def main():
    async for x in countdown(3):
        print(x, end=" ")
    print("发射！")
asyncio.run(main())
</script>
</div>

输出`3 2 1 发射！`。`countdown` 是异步生成器函数，调用它得到异步生成器对象；`async for` 每次向它取值，它会执行到 `yield x` 处暂停并交出 `x`，下次再继续。和 3.2 的同步生成器相比，它在 `yield` 之前多了 `await asyncio.sleep(0.01)`：等待期间可以让事件循环去运行其他任务，而普通 `for` 不能消费异步生成器（会报 `TypeError: 'async_generator' object is not iterable`），普通生成器也不能被 `async for` 消费。

### 别在协程里调用阻塞函数

异步架构最怕的事情是“在协程里偷偷执行了阻塞调用”。`time.sleep(1)`、同步的 `requests.get()`、长时间 CPU 计算、普通文件复制，都会占住事件循环所在的唯一线程，导致其他所有协程都无法推进，异步的高并发优势瞬间消失：

```python
# 错误：time.sleep 阻塞整个事件循环，其他任务全都停住
async def bad():
    time.sleep(0.5)

# 正确：等待时让出控制权
async def good():
    await asyncio.sleep(0.5)
```

标准的异步 I/O 库（`asyncio` 自带的流和子进程、`aiohttp`、`httpx.AsyncClient`、`asyncpg` 等）会在等待时 `await`，不会阻塞事件循环。但很多现成库只有同步接口，或者有一段不可避免的阻塞代码；这时可以用 `asyncio.to_thread(func, *args, **kwargs)` 把同步函数放到工作线程里执行，再用 `await` 等待它完成：

<div class="py-run" data-py-run data-title="asyncio.to_thread 把阻塞函数交给线程">
<script type="text/x-python">
import asyncio, time
def blocking_job():
    time.sleep(0.1)
    return "计算完成"
async def main():
    result = await asyncio.to_thread(blocking_job)
    print(result)
asyncio.run(main())
</script>
</div>

输出`计算完成`。在 `await asyncio.to_thread(blocking_job)` 等待期间，事件循环可以继续运行其他协程；`blocking_job` 在工作线程里阻塞，不会卡住主事件循环。`to_thread` 适合调用没有异步版本的阻塞 I/O 库或小规模 CPU 任务；但线程开销比协程大，也会受到 GIL 对纯 Python CPU 计算的限制。CPU 密集型任务应交给 `ProcessPoolExecutor` 等多进程方案；更底层的写法是 `loop.run_in_executor(executor, func, *args)`，可以指定自定义线程池或进程池。

## 协程、生成器与线程的对比

学到这里容易把协程、生成器、线程混在一起，它们都能“暂停/切换”，但设计目标和调度方式很不同：

| 概念 | 形态 | 谁来决定何时暂停/切换 | 典型用途 | 能并行利用多核吗 |
| --- | --- | --- | --- | --- |
| 普通函数 | `def` | 不暂停，一次执行完 | 任意同步逻辑 | 单进程内不能 |
| 生成器 | 含 `yield` 的函数 | 由消费者 `next()`/`for` 拉取，遇到 `yield` 暂停 | 惰性序列、数据管道、迭代器 | 不能 |
| 协程 | `async def` + `await` | 协程自己执行到 `await` 时主动让出，事件循环调度 | 高并发 I/O、异步流程 | 单线程事件循环，不能用于并行 CPU 计算 |
| 线程 | `threading` / 线程池 | 操作系统抢占式调度，任何时刻都可能切换 | 遗留阻塞库、少量并行阻塞 I/O | 受 GIL 限制，纯 Python CPU 计算难以加速 |
| 进程 | `multiprocessing` / 进程池 | 操作系统调度，多核同时执行 | CPU 密集型计算、隔离内存 | 能 |

**协程不是线程**：`asyncio` 不会为每个协程创建一个线程，几万个并发连接可以跑在一个线程里，切换成本远低于线程切换。代价是必须遵守协作规则——不能在协程里写阻塞代码，否则整个事件循环都会卡住。**协程也不是生成器**：普通生成器用 `yield` 产出值，由调用方 `next()` 拉取，主要用于 3.2 的惰性求值；协程用 `await` 等待另一个可等待对象完成，由事件循环驱动，主要表达异步流程。异步生成器（`async def` + `yield`）把两者结合起来；另外生成器还支持 `send()` 与协程有历史渊源，但日常写异步代码不需要手动操作生成器状态。

选型可以按任务特征快速判断：

| 场景 | 推荐方案 | 原因 |
| --- | --- | --- |
| 大量网络请求、数据库查询、WebSocket、API 聚合 | `asyncio` + 异步库（或异步框架） | 等待多、并发高，协程占用资源少；需要整条链路都使用异步客户端 |
| 只有少量同步库可用，或需要旧代码兼容 | 线程池 / `asyncio.to_thread` | 无需重写库，把阻塞调用移出事件循环即可 |
| 图像处理、数值计算、压缩、批量统计等 CPU 密集任务 | 多进程 / `ProcessPoolExecutor` | 绕过 GIL，真正利用多核并行 |
| 简单脚本、串行任务、单个请求 | 普通同步代码 | 没有并发等待时，异步只增加复杂度 |

现代异步 Web 框架（如 FastAPI、Starlette）就是由事件循环驱动的：每个请求由一个协程处理，框架在 `await` 数据库或网络调用时自动切换到其他请求。在异步视图函数里如果直接调用同步阻塞函数（例如 `time.sleep`、没有异步支持的数据库驱动、同步文件大读写），会卡住所有请求；应该改用异步驱动，或对不得不用的同步代码用 `asyncio.to_thread` 包装。在框架内部不要调用 `asyncio.run()`，直接 `await` 协程即可。

## 常见误解

- **“用了 async 程序就更快，所有代码都该改成 async”**：异步只减少 I/O 等待造成的空转，提高并发吞吐；单个请求的延迟不会因此变短，CPU 密集任务反而因为单线程而无法利用多核，还可能阻塞事件循环。只有存在大量 I/O 等待且并发任务较多时，异步才划算。
- **“调用 `async def` 函数就会执行函数体”**：不会，调用只返回协程对象，必须 `await` 或交给 `asyncio.run()`、`create_task()`、`gather()` 等调度才会执行；未等待的协程会得到警告并什么都不做。
- **“`await` 可以写在任意函数里”**：`await` 只能写在 `async def` 定义的函数里（常规脚本的顶层也不行；某些交互环境和本页在线运行器允许顶层 `await` 是特殊支持）。从异步函数里调用一个普通函数，普通函数里仍然不能使用 `await`；需要等待的链路要一路写成 `async def` 并在调用处 `await`。
- **“`await` 后面跟普通函数调用即可”**：`await` 只能跟可等待对象；`await len("abc")` 或 `await int("3")` 会报 `TypeError`。普通函数直接调用，不要加 `await`；协程函数才需要 `await`。
- **“`asyncio.gather` 的结果按完成先后排序”**：不是，`gather` 返回的列表顺序与传入的可等待对象顺序一致；如果先传入慢任务再传入快任务，快任务先完成，但列表里仍是后传入的结果排在后面。要按完成先后处理，用 `asyncio.as_completed`。
- **“用 `create_task` 就会在后台线程立刻执行”**：不是。`Task` 仍在同一事件循环、同一线程里，只是被排入就绪队列；当前协程会继续运行到下一个 `await` 才可能切换过去。而且任务需要保存引用并 `await`，否则可能被回收或异常无人接收。
- **“在协程里用 `time.sleep()` 和 `await asyncio.sleep()` 差不多”**：完全不同。`time.sleep()` 阻塞整个线程，事件循环无法切换到其他任务，所有协程都被卡住；`await asyncio.sleep()` 会暂停当前协程并让出控制权。同样，协程里不要直接调用同步的 `requests.get()`、阻塞文件操作或长时间计算。
- **“异步就是多线程并行，可以加速 CPU 计算”**：asyncio 是单线程协作式并发，不创建多线程，不利用多核做并行计算；CPU 密集任务应使用多进程，或者用 `to_thread` 把阻塞的同步调用移出事件循环（但纯 Python 计算仍受 GIL 限制，不能指望它变快很多）。
- **“两个协程交替执行不会共享数据，所以不需要锁”**：单线程确实不会同时修改数据，但协程会在 `await` 处交错：一个协程读出余额后 `await` 网络请求，期间另一个协程可能已经修改了余额，回来再写回就会覆盖。涉及共享状态且操作跨 `await` 时，仍需要用 `asyncio.Lock` 等方式保护。
- **“任务取消会立刻强行终止协程”**：`task.cancel()` 只是发出取消请求，真正的 `CancelledError` 在任务下一次执行到 `await` 时抛出；任务可以在 `except asyncio.CancelledError` 中做清理，但应当重新 `raise`，不要吞掉。`CancelledError` 继承自 `BaseException`，`except Exception` 捕获不到它。
- **“在异步处理函数里可以直接 `asyncio.run()` 启动另一个协程”**：不行。`asyncio.run()` 不能在已有事件循环运行时调用，否则报 `RuntimeError`；直接 `await` 协程或使用 `create_task`/`TaskGroup`。只有程序的普通入口才负责调用一次 `asyncio.run()`。

## 小结

| 主题 | 关键写法 | 要点 |
| --- | --- | --- |
| 同步与异步 | `time.sleep` 阻塞；`await asyncio.sleep` 让出 | 异步适合 I/O 密集型并发，不会让单任务或 CPU 密集任务变快 |
| 并发与并行 | 并发可交替、不要求同时；并行要求多核同时执行 | asyncio 是单线程协作式并发；CPU 密集用多进程 |
| 协程函数 | `async def name(...): ...` | 调用返回 `coroutine` 对象，函数体尚未执行；被等待/调度后才运行 |
| `await` | `result = await coro` | 只能在 `async def` 中，后接可等待对象；暂停当前协程，完成后取返回值或抛异常 |
| 程序入口 | `asyncio.run(main())` | 创建并管理事件循环；脚本入口调用一次，不能嵌套在运行中的事件循环里 |
| 事件循环 | 运行就绪协程，等待 I/O 完成后恢复 | 单线程协作式切换，只在 `await` 处切换；不要执行阻塞代码 |
| 并发等待 | `await asyncio.gather(a(), b())` | 同时调度多个协程，结果列表按传入顺序；默认异常向外传播 |
| 任务 | `task = asyncio.create_task(coro); await task` | 立刻返回，当前协程继续；需保存引用并等待，才能取结果和异常 |
| 超时与取消 | `asyncio.wait_for(coro, timeout)`、`task.cancel()` | 超时抛 `TimeoutError`；取消以 `CancelledError` 注入，清理后应重新抛出 |
| 结构化并发 | `async with asyncio.TaskGroup() as tg:` | Python 3.11+；子任务失败自动取消其余任务，异常作为 `ExceptionGroup` 抛出 |
| 异步协议 | `async with`、`async for` | 异步上下文管理器实现 `__aenter__`/`__aexit__`；异步迭代器实现 `__aiter__`/`__anext__`（`StopAsyncIteration`） |
| 异步生成器 | `async def g(): ... await ...; yield x` | 用 `async for` 消费，取值之间可以异步等待；不能和普通 `for` 混用 |
| 线程桥接 | `await asyncio.to_thread(func, *args)` | 把阻塞同步函数放到工作线程，避免卡住事件循环；CPU 密集用多进程 |

第 3 单元到这里把高级语法特性和常用标准库工具串了起来：迭代器、生成器、推导式、装饰器、语法糖、文件与系统 IO、异常处理与测试、异步架构。它们不是孤立的语法点，而是同一套思路的不同侧面——用协议描述能力、用高阶函数和闭包复用逻辑、用异常表达失败、用事件循环在等待之间调度任务。后面的单元会在这个基础上进入更多实际应用。

## 【名词解释】

**1.** 同步与异步、并发与并行、I/O 密集型与 CPU 密集型

??? question "名词解释 1 参考答案"
    **同步**：发起一个操作后必须等待它完成才继续执行下一行，等待期间当前线程不能做其他事，例如 `time.sleep()`、普通文件读写、同步网络请求。**异步**：发起操作后不原地阻塞，在等待期间可以切换去执行其他任务，待操作完成后再恢复处理，例如 `await asyncio.sleep()`、异步 HTTP 请求。异步是一种编程模型，让等待时间可以被其他任务利用。

    **并发（concurrency）**：多个任务在一段时间内都取得进展，可以交替执行，不要求在同一时刻真正同时运行；单线程事件循环通过协作切换实现并发。**并行（parallelism）**：多个任务在同一时刻真正同时执行，需要多个 CPU 核心或多个执行单元，例如多进程同时计算。

    **I/O 密集型**：任务时间主要花在等待输入输出上，如网络请求、数据库查询、文件读写、WebSocket 消息，CPU 较空闲，适合用异步并发（或线程）提高吞吐。**CPU 密集型**：任务时间主要花在 CPU 计算上，如加密、图像编码、大规模数值计算；异步不会加速，反而会因单线程无法利用多核而变慢，应使用多进程并行。

**2.** 协程、`async def`、`await`

??? question "名词解释 2 参考答案"
    **协程（coroutine）**：可以暂停并在之后从暂停处恢复执行的函数或执行单元。Python 用 `async def` 定义协程函数，调用它不会立即执行函数体，而是返回一个协程对象；协程对象是可等待对象，需要被 `await`、交给 `asyncio.run()` 或调度为 `Task` 才会真正运行。协程是 `asyncio` 异步编程的基本单位。

    **`async def`**：定义协程函数的语法，例如 `async def fetch(): ...`。函数体中可以写 `await`；调用时返回协程对象。`async def` 也可以包含 `yield`，这时它是异步生成器函数，用 `async for` 消费。

    **`await`**：协程内部的等待表达式，写成 `结果 = await 可等待对象`。它后面必须是可等待对象（另一个协程、`Task`、`Future` 或实现 `__await__` 的对象），不能是普通函数调用的返回值。执行到 `await` 时，当前协程暂停并把控制权交还事件循环，等待对象完成后恢复，`await` 表达式的值就是其结果；若等待对象抛异常，异常在 `await` 处抛出，可以用 `try...except` 捕获。`await` 只能写在 `async def` 中（普通 `.py` 脚本顶层不能直接写），且一个协程对象只能被等待一次。

**3.** 事件循环、Task、`asyncio.gather`、超时与取消

??? question "名词解释 3 参考答案"
    **事件循环（event loop）**：异步程序的调度核心，在单个线程里循环运行：执行就绪的回调与协程直到它们遇到 `await` 暂停，把等待 I/O 或定时器的协程挂起，待其等待完成后再放回就绪队列恢复执行；没有就绪任务时等待事件而不空转。协程采用协作式切换，只有执行到 `await` 才切换，因此任何阻塞调用都会卡住整个事件循环。

    **Task**：由 `asyncio.create_task(coro)` 创建的已调度协程包装对象，继承自 `Future`。它把协程立即排入事件循环，当前协程继续执行直到下一个 `await`；之后可以 `await task` 获取返回值或异常。常用方法有 `cancel()`、`done()`、`result()`、`exception()`。应当保存任务引用并等待它，避免任务被回收或异常无人处理。

    **`asyncio.gather`**：并发等待一组可等待对象，把它们调度为任务，默认等全部完成后按**传入顺序**返回结果列表；其中一个任务抛异常时，默认会将该异常传播给 `await gather(...)` 的调用方（其他任务未必自动取消，可传 `return_exceptions=True` 把异常作为结果收集）。与之对比，连续写两个 `await` 是顺序等待。

    **超时与取消**：`asyncio.wait_for(aw, timeout)` 最多等待 `timeout` 秒，超时后取消内部任务并抛出 `TimeoutError`（`asyncio.TimeoutError` 为其别名）；`task.cancel()` 请求取消一个任务，任务会在下一个 `await` 处收到 `CancelledError`。`CancelledError` 继承自 `BaseException`，不属于 `Exception`，`except Exception` 捕获不到。任务可在 `except asyncio.CancelledError` 中做清理，但通常应重新 `raise` 以完成取消，不要吞掉。

**4.** 异步上下文管理器、异步可迭代对象、异步生成器

??? question "名词解释 4 参考答案"
    **异步上下文管理器**：实现 `__aenter__()` 和 `__aexit__()` 的对象，两个方法都是协程函数（可包含 `await`）。用 `async with 对象 as 变量:` 使用：进入前 `await __aenter__()`，退出时无论正常结束还是异常都会 `await __aexit__(exc_type, exc, tb)`，其返回值同样决定是否抑制异常。适用于需要异步获取/释放的资源，如 `asyncio.Lock`、异步网络会话、数据库连接。

    **异步可迭代对象 / 异步迭代器**：实现 `__aiter__()` 返回异步迭代器，异步迭代器实现 `__anext__()`（协程），每次返回下一个值，耗尽时抛出 `StopAsyncIteration`。用 `async for 变量 in 对象:` 消费；不能使用普通 `for`。

    **异步生成器**：用 `async def` 定义且函数体包含 `yield` 的函数，调用返回异步生成器对象。它既能在产出值前 `await` 其他异步操作，又在 `yield` 处暂停并交出一个值，例如 `async def countdown(n): for x in ...: await asyncio.sleep(...); yield x`。用 `async for` 逐项消费；它结合了生成器的惰性产出和协程的异步等待能力。

## 【选择题】

**1.** 下面代码的输出是？

```python
import asyncio

async def step(name, delay):
    print("A", name)
    await asyncio.sleep(delay)
    print("B", name)
    return name

async def main():
    result = await asyncio.gather(step("x", 0.05), step("y", 0.02))
    print("C", result)

asyncio.run(main())
```

- A. `A x`、`B x`、`A y`、`B y`、`C ['x', 'y']`
- B. `A x`、`A y`、`B y`、`B x`、`C ['x', 'y']`
- C. `A x`、`A y`、`B y`、`B x`、`C ['y', 'x']`
- D. `A x`、`A y`、`B x`、`B y`、`C ['x', 'y']`

??? question "第 1 题参考答案与解析"
    **B（`A x`、`A y`、`B y`、`B x`、`C ['x', 'y']`）**。

    `asyncio.gather` 把 `step("x", 0.05)` 和 `step("y", 0.02)` 都调度为任务，两个任务先后开始执行，各自打印 `A x` 和 `A y`，然后都在 `await asyncio.sleep(...)` 处暂停并让出控制权，所以前两行是两个 `A`。`y` 只等待 `0.02` 秒，比 `x` 的 `0.05` 秒短，因此先恢复并打印 `B y`，随后 `x` 打印 `B x`。`gather` 返回的列表顺序与**传入顺序**一致，不是完成顺序，所以最终是 `['x', 'y']` 而不是 `['y', 'x']`。如果两个 `await` 是顺序写而不是放进 `gather`，才会出现 A 的串行顺序。

**2.** 下面代码的输出是？

```python
import asyncio

async def work():
    print("运行")
    return 10

c = work()
print(type(c).__name__)
print(asyncio.run(c))
```

- A. 依次为 `运行`、`coroutine`、`10`
- B. 依次为 `coroutine`、`运行`、`10`
- C. 依次为 `coroutine`、`10`
- D. 依次为 `10`、`coroutine`、`运行`

??? question "第 2 题参考答案与解析"
    **B（`coroutine`、`运行`、`10`）**。

    `async def` 定义的是协程函数，调用 `work()` 不会执行函数体，而是创建一个类型为 `coroutine` 的协程对象并立即返回，所以第一行打印 `coroutine`，此时 `print("运行")` 还没有执行。随后 `asyncio.run(c)` 把协程对象交给事件循环运行，函数体打印 `运行`，返回 `10`；`asyncio.run` 返回协程的返回值，外层 `print` 打印 `10`。如果创建后既没有 `await` 也没有交给 `asyncio.run()` 等调度，函数体根本不会执行。

**3.** 下面代码的输出是？

```python
import asyncio

async def job(name):
    print("开始", name)
    await asyncio.sleep(0)
    print("结束", name)

async def main():
    await job("A")
    task = asyncio.create_task(job("B"))
    print("主流程")
    await task

asyncio.run(main())
```

- A. `开始 A`、`结束 A`、`开始 B`、`主流程`、`结束 B`
- B. `开始 A`、`结束 A`、`开始 B`、`结束 B`、`主流程`
- C. `开始 A`、`开始 B`、`结束 A`、`结束 B`、`主流程`
- D. `开始 A`、`结束 A`、`主流程`、`开始 B`、`结束 B`

??? question "第 3 题参考答案与解析"
    **A（`开始 A`、`结束 A`、`开始 B`、`主流程`、`结束 B`）**。

    前两行：`await job("A")` 直接运行 A，A 打印 `开始 A`，在 `await asyncio.sleep(0)` 处暂停让出，事件循环恢复它后打印 `结束 A`，然后 A 结束。接着执行 `task = asyncio.create_task(job("B"))`：它只是把 B 协程包装成任务并排入就绪队列，**不会立即切换**，当前 `main` 协程继续执行下一句 `print("主流程")`，所以`主流程`在 B 开始之前打印。随后 `await task` 让出控制权，事件循环才运行 B：打印 `开始 B`，在 `sleep(0)` 处暂停后再次恢复，打印 `结束 B`，任务完成，`main` 也结束。`create_task` 不会抢占当前协程，必须遇到下一个 `await` 才会给新任务执行机会。

**4.** 下面代码的输出是？

```python
import asyncio

async def worker():
    try:
        await asyncio.sleep(1)
    except asyncio.CancelledError:
        print("清理")
        raise

async def main():
    task = asyncio.create_task(worker())
    await asyncio.sleep(0)
    task.cancel()
    try:
        await task
    except asyncio.CancelledError:
        print("已取消")

asyncio.run(main())
```

- A. `已取消`、`清理`
- B. `清理`、`已取消`
- C. 只有 `已取消`
- D. 只有 `清理`，`await task` 会正常返回 `None`

??? question "第 4 题参考答案与解析"
    **B（`清理`、`已取消`）**。

    `create_task(worker())` 把任务排入就绪队列，`await asyncio.sleep(0)` 让出控制权，`worker` 得以运行到 `await asyncio.sleep(1)` 并暂停；随后 `main` 恢复，调用 `task.cancel()` 发出取消请求（此时还只是请求，取消会在任务下一次执行到 `await` 时注入）。接着 `await task` 等待任务结束：`worker` 在 `sleep(1)` 处收到 `CancelledError`，进入 `except asyncio.CancelledError` 打印 `清理`，然后执行 `raise` 继续抛出取消异常。`await task` 因此抛出 `CancelledError`，被 `main` 中的 `except asyncio.CancelledError` 捕获并打印 `已取消`。如果在 `worker` 的 `except` 里没有 `raise`，取消会被吞掉，`await task` 可能把任务当作正常完成处理，那才更像 D 的情形。

**5.** 下面代码的输出是？

```python
import asyncio

async def gen():
    for x in (1, 2, 3):
        await asyncio.sleep(0)
        yield x * 10

async def main():
    async for v in gen():
        print(v, end=" ")
    print("done")

asyncio.run(main())
```

- A. `10 20 30 done`
- B. `1 2 3 done`
- C. `done 10 20 30`
- D. 抛出 `TypeError`，因为异步生成器不能使用 `async for`

??? question "第 5 题参考答案与解析"
    **A（`10 20 30 done`）**。

    `gen` 是用 `async def` 定义并包含 `yield` 的异步生成器函数，调用它返回异步生成器对象。`async for` 每次向它取值：执行 `await asyncio.sleep(0)`（暂停后恢复），再执行 `yield x * 10`，依次产出 `10`、`20`、`30`；最后生成器结束，`async for` 自动停止。循环里 `print(v, end=" ")` 让三个数以空格分隔输出，循环结束后 `print("done")` 换行打印 `done`，合起来是 `10 20 30 done`。B 错在漏乘 10；异步生成器正是配合 `async for` 使用的，D 的错误说法不成立；普通 `for` 才不能消费异步生成器。

**6.** 下面代码的输出是？

```python
import asyncio, time

async def task(name, delay):
    print("开始", name)
    time.sleep(delay)
    print("结束", name)

async def main():
    await asyncio.gather(task("A", 0.02), task("B", 0.01))

asyncio.run(main())
```

- A. `开始 A`、`开始 B`、`结束 B`、`结束 A`
- B. `开始 A`、`结束 A`、`开始 B`、`结束 B`
- C. `开始 B`、`结束 B`、`开始 A`、`结束 A`
- D. 抛出异常，`time.sleep` 不能在 `async def` 中使用

??? question "第 6 题参考答案与解析"
    **B（`开始 A`、`结束 A`、`开始 B`、`结束 B`）**。

    `gather` 虽然把 A、B 两个协程都排进了事件循环，但 `task` 里用的是**同步阻塞的 `time.sleep`**，不是 `await asyncio.sleep`。A 开始运行后打印 `开始 A`，执行 `time.sleep(0.02)` 时整个线程被阻塞，事件循环根本没有机会切换到 B，只能等 A 睡完打印 `结束 A` 并结束；此后事件循环才运行 B，同样打印 `开始 B`、阻塞、打印 `结束 B`。所以输出退化成串行顺序，总耗时是两个延迟之和，异步并发失效。`time.sleep` 语法上可以在 `async def` 中调用（D 错），但会卡住事件循环，应改成 `await asyncio.sleep(delay)` 或把阻塞函数交给 `asyncio.to_thread`。

**7.** 下面代码的输出是？

```python
import asyncio

class Resource:
    async def __aenter__(self):
        print("获取")
        return self
    async def __aexit__(self, exc_type, exc, tb):
        print("释放")
        return False

async def main():
    async with Resource():
        print("使用")

asyncio.run(main())
```

- A. `获取`、`使用`、`释放`
- B. `获取`、`释放`、`使用`
- C. `使用`、`获取`、`释放`
- D. 抛出 `TypeError`，因为 `with` 不支持异步方法

??? question "第 7 题参考答案与解析"
    **A（`获取`、`使用`、`释放`）**。

    `Resource` 实现了异步上下文管理器协议：`__aenter__` 和 `__aexit__` 都是 `async def` 协程方法。`async with Resource():` 进入时 `await __aenter__()`，打印 `获取` 并返回实例；块内打印 `使用`；离开时 `await __aexit__(...)`，打印 `释放`。`__aexit__` 返回 `False`，块内没有异常，正常退出。如果使用普通 `with Resource():`，会查找同步的 `__enter__`/`__exit__`，找不到而报 `TypeError`，D 把方向说反了：异步上下文管理器要配合 `async with` 使用。

**8.** （多选）关于 Python 异步编程，下列说法正确的是？

- A. 调用 `async def` 定义的函数会立刻执行函数体，直到遇到第一个 `await` 才返回
- B. `await` 只能直接写在 `async def` 定义的函数体内（普通 `.py` 脚本顶层不能直接写 `await`）
- C. `asyncio.gather` 返回的结果列表顺序与传入的可等待对象顺序一致，而不是按任务完成先后排序
- D. 在协程里调用 `time.sleep()` 会阻塞整个事件循环，导致其他协程无法推进
- E. `asyncio` 会在多个线程上并行执行协程，因此适合用来加速 CPU 密集型计算

??? question "第 8 题参考答案与解析"
    **B、C、D**。

    - **A 错误**：调用 `async def` 函数只创建并返回一个协程对象，函数体一行都不会立即执行；要等到被 `await`、交给 `asyncio.run()` 或其他调度器运行后才开始执行，在第一个 `await` 处暂停。
    - **B 正确**：语法规定 `await` 只能出现在 `async def` 函数体中；普通 `.py` 脚本顶层写 `await` 会报 `SyntaxError`，需要放进 `async def main()` 再由 `asyncio.run(main())` 启动（部分交互式环境和本页在线运行器允许顶层 `await` 属于特殊支持）。
    - **C 正确**：`gather` 返回列表按照传入参数的顺序排列，不按完成顺序排列；先传入慢任务、后传入快任务时，快任务先完成但仍在列表后面。
    - **D 正确**：`time.sleep()` 是同步阻塞调用，占住事件循环所在的唯一线程，期间事件循环无法切换到其他任务；异步等待应使用 `await asyncio.sleep()`，或把阻塞函数放到 `asyncio.to_thread()` 中执行。
    - **E 错误**：`asyncio` 使用单线程事件循环，通过协程在 `await` 处协作切换来实现并发，不会自动创建多线程并行执行；CPU 密集型计算应使用多进程，异步无法利用多核加速它。

## 【简答题】

**问题1**：解释同步、异步、并发、并行四个概念。为什么异步适合 I/O 密集型任务而不适合 CPU 密集型任务？举出可以使用异步和应该避免使用异步的程序场景。

??? question "问题 1 参考答案"
    **四个概念**：

    - **同步**：发起操作后原地等待其完成，再执行下一行；等待期间当前线程无法做其他事情，例如 `time.sleep()`、同步文件读取、同步网络请求。
    - **异步**：发起可能耗时的操作后，不原地阻塞，在 `await` 处暂停当前协程并让出控制权，事件循环去运行其他任务，操作完成后再恢复并取得结果。
    - **并发（concurrency）**：多个任务在一段时间内都取得进展，可以交替执行，不要求在同一时刻真正同时运行。例如单线程事件循环在等待网络时切换去处理另一个请求。
    - **并行（parallelism）**：多个任务在同一时刻真正同时执行，需要多核或多个执行单元，例如多进程分别进行数值计算。

    **为什么适合 I/O 密集型**：I/O 操作（网络、磁盘、数据库、等待消息）的大部分时间程序都在等待，CPU 很低闲。异步在等待时让出控制权，让其他任务使用 CPU，把多个等待时间重叠起来，因此能显著提高并发连接数和总吞吐量，且协程比线程轻量得多，单线程即可维持大量并发任务。

    **为什么不适合 CPU 密集型**：CPU 密集型任务的瓶颈是计算本身，需要持续的处理器时间，没有等待可以让出；`asyncio` 在单线程里运行，遇到长时间计算时无法切换到其他任务，会让整个事件循环卡住，既不能加速当前任务，也会拖慢所有并发任务。要利用多核必须用多进程（`multiprocessing`、`ProcessPoolExecutor`）。此外，异步只改善多个任务重叠等待时的总吞吐，单个请求本身的 I/O 延迟不会消失。

    **场景举例**：

    - **适合异步**：大量并发 HTTP 请求或 API 聚合、Web 服务器（FastAPI 等）、WebSocket 实时推送、聊天室、高并发数据库查询、异步爬虫（配合限流和超时）、异步消息队列消费者、多个远程服务调用的编排。前提是所用网络/数据库驱动提供异步接口。
    - **应避免异步或改用其他方案**：图像批量压缩、视频转码、科学计算、大矩阵运算等 CPU 密集任务（改用多进程）；只有一两个串行步骤的简单脚本（同步更清晰）；依赖全是同步阻塞库且无法替换的旧项目（可用线程池或 `asyncio.to_thread` 桥接，而不必全部重写）。

**问题2**：说明 `async def`、`await` 和 `asyncio.run()` 的作用与关系。调用协程函数而不等待会发生什么？`await` 后能接什么？请写出两个协程顺序等待与用 `gather` 并发等待的对比，并说明事件循环在其中的作用。

??? question "问题 2 参考答案"
    **作用与关系**：

    - `async def` 定义协程函数；调用它不会立即执行函数体，而是返回一个类型为 `coroutine` 的协程对象，函数体处于尚未开始的状态。
    - `await` 只能写在 `async def` 函数内部（普通 `.py` 脚本顶层不能直接写），后面必须跟可等待对象（协程、`Task`、`Future` 或实现 `__await__` 的对象），不能是普通函数的返回值。执行到 `await` 时，当前协程暂停并让出控制权给事件循环，等可等待对象完成后恢复，`await` 表达式的值为结果；异常也会在 `await` 处抛出。同一个协程对象只能被等待一次。
    - `asyncio.run(main())` 是普通脚本的入口：创建事件循环、运行 `main()` 协程直到完成、清理并关闭事件循环。通常只在程序入口调用一次，不能在已经运行的事件循环中再调用，否则报 `RuntimeError`。

    **调用而不等待**：如果只写 `c = work()` 却不 `await`、不交给 `asyncio.run()` 或 `create_task()` 等，函数体不会执行，返回值也拿不到；协程对象被垃圾回收时可能发出 `RuntimeWarning: coroutine '...' was never awaited`。常见错误就是漏写 `await`，表现为“代码写了但没运行”。

    **顺序与并发对比**：

    ```python
    import asyncio

    async def task(name, delay):
        print("开始", name)
        await asyncio.sleep(delay)
        print("结束", name)
        return name

    async def main():
        # 顺序等待：第二个任务要等第一个完全结束
        r1 = await task("A", 0.2)
        r2 = await task("B", 0.2)

        # 并发等待：两个任务同时开始等待，总耗时约 0.2 秒
        results = await asyncio.gather(task("A", 0.2), task("B", 0.2))
        print(results)   # ['A', 'B']，按传入顺序
    ```

    顺序版本输出`开始 A`、`结束 A`、`开始 B`、`结束 B`，耗时约 0.4 秒；`gather` 版本先输出两个`开始`，再在两个任务完成后输出两个`结束`（按等待时间恢复），耗时约 0.2 秒，结果列表保持 `['A', 'B']` 的传入顺序。

    **事件循环的作用**：事件循环在单线程中调度所有协程。它运行就绪任务直到 `await` 处暂停，把等待中的定时器和 I/O 登记下来，去运行其他就绪任务；等待条件满足后再恢复对应协程。因此“并发”不是多个线程同时跑，而是事件循环在协程主动让出时切换；如果某个协程调用 `time.sleep` 或大量同步计算不让出，事件循环就会被卡住，其他任务全部停摆。

**问题3**：什么是超时与任务取消？`asyncio.wait_for` 和 `task.cancel()` 分别怎样工作？为什么 `except Exception` 捕获不到 `CancelledError`？任务收到取消时应该怎样正确清理？什么是 `TaskGroup`？

??? question "问题 3 参考答案"
    **超时与取消**：超时是给一个可能永远不返回的异步操作设定最长等待时间，到时停止等待并报错；取消是主动请求终止某个正在运行或等待中的任务。二者通常配合使用，避免慢请求或异常任务无限占用资源。

    **`asyncio.wait_for(aw, timeout)`**：等待可等待对象 `aw` 最多 `timeout` 秒。若在时限内完成，返回其结果；若超时，取消内部任务并抛出 `TimeoutError`（`asyncio.TimeoutError` 是它的别名）。例如 `await asyncio.wait_for(slow(), timeout=0.1)` 超时会进入 `except asyncio.TimeoutError`，不会真的等满 `slow()` 的睡眠时间。

    **`task.cancel()`**：请求取消一个 `Task`，不是立刻从外部强行终止。取消会在任务下一次执行到 `await` 时以 `CancelledError` 注入（如果任务尚未开始，则在开始时抛出）；之后 `await task` 会收到 `CancelledError`，也可以用 `task.cancelled()` 判断任务是否因取消而结束。与 `wait_for` 对比：`cancel` 是手动发起取消，不给超时异常，调用方直接处理 `CancelledError`。

    **为什么 `except Exception` 捕获不到**：`CancelledError` 在 Python 3.8 之后继承自 `BaseException` 而不是 `Exception`，与 `SystemExit`、`KeyboardInterrupt` 类似，这是为了避免普通的兜底捕获代码把取消请求当成业务错误吞掉，确保任务能被真正取消。因此需要专门写 `except asyncio.CancelledError:`。

    **正确清理**：在 `except asyncio.CancelledError:` 中关闭连接、删除临时文件、释放锁等，**完成清理后重新 `raise`**，让取消继续传播；不要在 `finally` 中执行长时间阻塞操作，也不要返回一个正常值把取消吞掉。同时代码应尽量在可预期位置响应取消（每个长时间循环里给其他任务让出机会），避免阻塞调用让取消迟迟无法送达。

    **`TaskGroup`**：Python 3.11 引入的结构化并发上下文管理器，`async with asyncio.TaskGroup() as tg: tg.create_task(...)`。退出 `async with` 时等待组内所有任务完成；若某个子任务抛出异常，组会自动取消其余任务，并把异常作为 `ExceptionGroup` 抛出，避免“任务散落无人回收”和忘记取消的问题。比手动管理多个 `create_task`/`gather` 更安全，适合一组必须同生共死的并发操作。

**问题4**：比较协程、生成器、线程、进程的异同与适用场景。异步 Web 框架中为什么不能在处理函数里直接调用 `time.sleep()` 或同步阻塞库？如果必须调用一个没有异步版本的阻塞函数，应该怎么处理？为什么它不能加速纯 Python 的 CPU 密集计算？

??? question "问题 4 参考答案"
    **对比**：

    | 概念 | 形态与切换方式 | 典型用途 | 能否利用多核 |
    | --- | --- | --- | --- |
    | 生成器 | 含 `yield` 的函数，由消费者 `next()`/`for` 拉取，遇 `yield` 暂停 | 惰性序列、大数据流、迭代器、数据管道 | 不能 |
    | 协程 | `async def` + `await`，执行到 `await` 主动让出，由单线程事件循环调度 | 高并发 I/O、异步服务、异步流程编排 | 不能（单线程并发） |
    | 线程 | `threading`/线程池，操作系统抢占式调度，任何时刻可能切换 | 兼容同步阻塞库、少量阻塞 I/O 并行 | 纯 Python 计算受 GIL 限制，难 |
    | 进程 | `multiprocessing`/进程池，各自独立解释器与内存，操作系统调度 | CPU 密集计算、需要隔离的任务 | 能 |

    生成器和协程都能暂停，但生成器主要用来“产出”惰性序列，协程用 `await` 等待异步操作并代表可并发执行的任务；异步生成器结合两者（`async def` 中有 `yield`，用 `async for` 消费）。协程比线程轻量，不需要操作系统线程栈，切换只在 `await` 处发生；线程会被抢占，需要锁保护共享数据，且 GIL 使纯 Python 字节码无法同时在多核并行；进程内存独立、启动和通信开销大，但能真正并行计算。

    **为什么不能在异步处理函数里调用阻塞函数**：异步 Web 框架（FastAPI、Starlette 等）的所有请求通常运行在同一个事件循环线程里。`time.sleep()`、同步 `requests.get()`、同步数据库驱动、大量文件读写或长计算会占住这个唯一线程，期间事件循环无法切换到其他请求，**所有并发请求都被卡住**，延迟飙升甚至超时。异步的并发前提是每个协程在等待时都会 `await` 让出控制权。

    **必须调用阻塞函数时的处理**：使用 `await asyncio.to_thread(func, *args, **kwargs)` 把同步函数放到工作线程池中执行，等待期间事件循环仍能调度其他协程；或者使用更底层的 `loop.run_in_executor(executor, func, *args)` 指定线程池/进程池。更好的办法是优先换成有异步接口的库（如 `httpx.AsyncClient`、`aiohttp`、`asyncpg`）；对只读小文件或极短操作才考虑直接调用，并意识到它会短暂阻塞事件循环；CPU 密集计算不应放在事件循环里的 `to_thread` 长期占用线程，应提交给 `ProcessPoolExecutor` 或独立任务队列。

    **为什么 `to_thread` 不能加速纯 Python 的 CPU 密集计算**：CPython 的全局解释器锁（GIL）保证同一进程内同一时刻只有一个线程执行 Python 字节码，多线程适合“等待时释放 GIL”的阻塞 I/O，但纯 Python 计算线程会争抢 GIL，无法在多个 CPU 核心上并行加速（还可能因切换开销变慢）。要真正并行计算需要多进程（每个进程有独立解释器和 GIL），或者使用释放 GIL 的 C 扩展/数值库（如部分 NumPy 底层计算）。

## 【代码填空】

**1.** 补全 `asyncio.gather` 并发示例，使程序输出：

```text
准备 奶茶
准备 蛋糕
完成 蛋糕
完成 奶茶
['奶茶', '蛋糕']
```

需要补全 **4 处 `___`**。其余代码已锁定：

<div class="py-run" data-py-run data-title="代码填空：async def、sleep 与 gather" data-py-answer>
<script type="text/x-python">
import asyncio
___ def prepare(name, delay):               # ①
    print("准备", name)
    await asyncio.___(delay)                # ②
    print("完成", name)
    return name
async def main():
    result = await asyncio.___(prepare("奶茶", 0.06), prepare("蛋糕", 0.02))  # ③
    print(result)
asyncio.run(___())                          # ④
</script>
<script type="text/x-python" data-py-answer>
import asyncio
async def prepare(name, delay):
    print("准备", name)
    await asyncio.sleep(delay)
    print("完成", name)
    return name
async def main():
    result = await asyncio.gather(prepare("奶茶", 0.06), prepare("蛋糕", 0.02))
    print(result)
asyncio.run(main())
</script>
</div>

??? question "代码填空 1 参考答案与解析"
    **四处答案**：

    1. `___ def prepare(name, delay):` 填 **`async`**：函数体内使用了 `await`，必须定义成协程函数 `async def`。如果漏掉 `async`，函数里出现 `await` 会在编译时报 `SyntaxError: 'await' outside async function`，或者调用后也不能被 `gather` 等待。
    2. `await asyncio.___(delay)` 填 **`sleep`**：`asyncio.sleep(delay)` 是非阻塞的异步等待，返回可等待对象，必须配合 `await` 使用；等待期间事件循环可以切换到另一个任务。如果写成 `time.sleep`，会阻塞整个事件循环，两个任务变成串行；如果漏掉 `await`，只是创建了协程对象但没有真正暂停等待。
    3. `await asyncio.___(prepare(...), prepare(...))` 填 **`gather`**：并发调度两个 `prepare` 协程并等待全部完成，按传入顺序返回 `['奶茶', '蛋糕']`。两个任务开始后都先打印`准备`，然后分别在 `await sleep` 处暂停；蛋糕只等 `0.02` 秒、奶茶等 `0.06` 秒，所以蛋糕先打印`完成 蛋糕`，奶茶后打印`完成 奶茶`，但结果列表仍按传入顺序排列。
    4. `asyncio.run(___())` 填 **`main`**：程序入口运行主协程 `main()`，由它启动事件循环并等待 `gather` 完成。这里要传协程对象 `main()`，不能写 `asyncio.run(main)`（传入函数对象会报 `ValueError: a coroutine was expected`），也不能在已有事件循环中重复调用 `asyncio.run`。

    完整输出与题目一致；如果把第 3 处的 `gather` 改成顺序写两个 `await prepare(...)`，则会先完成奶茶再开始蛋糕，且结果不是列表。

**2.** 补全超时取消与清理，使程序输出：

```text
清理
超时
```

需要补全 **4 处 `___`**。其余代码已锁定：

<div class="py-run" data-py-run data-title="代码填空：wait_for 超时与 CancelledError 清理" data-py-answer>
<script type="text/x-python">
import asyncio
async def job():
    try:
        await asyncio.sleep(5)
    except asyncio.___:                # ①
        print("清理")
        ___                            # ②
async def main():
    try:
        await asyncio.___(job(), timeout=0.05)   # ③
    except asyncio.TimeoutError:
        print("超时")
asyncio.___(main())                    # ④
</script>
<script type="text/x-python" data-py-answer>
import asyncio
async def job():
    try:
        await asyncio.sleep(5)
    except asyncio.CancelledError:
        print("清理")
        raise
async def main():
    try:
        await asyncio.wait_for(job(), timeout=0.05)
    except asyncio.TimeoutError:
        print("超时")
asyncio.run(main())
</script>
</div>

??? question "代码填空 2 参考答案与解析"
    **四处答案**：

    1. `except asyncio.___:` 填 **`CancelledError`**：`wait_for` 超时后会取消正在等待的 `job` 任务，取消会在 `job` 的 `await asyncio.sleep(5)` 处注入 `CancelledError`；这里专门捕获它来做清理。注意它是 `BaseException` 的子类，写 `except Exception` 捕获不到；写 `TimeoutError` 也捕获不到，因为 `job` 内部收到的是取消，超时异常是在 `wait_for` 外层抛给 `main` 的。
    2. `___`（清理之后的一句）填 **`raise`**：打印`清理`后必须重新抛出取消异常，让取消继续传播给 `wait_for`；`wait_for` 才能按超时处理并抛出 `TimeoutError`，外层 `main` 进入 `except asyncio.TimeoutError` 打印`超时`。如果这里不 `raise` 而是 `pass` 或返回值，取消会被吞掉，`job` 会被当作正常完成，程序将一直等待或被误判为成功，不会输出`超时`。
    3. `await asyncio.___(job(), timeout=0.05)` 填 **`wait_for`**：等待 `job()` 最多 `0.05` 秒，超时后取消内部任务并抛出 `TimeoutError`。如果填 `gather` 或直接 `await job()`，不会产生超时，`job` 会睡满 5 秒再结束，与输出不符。
    4. `asyncio.___(main())` 填 **`run`**：在普通脚本入口启动事件循环运行 `main()` 协程；这里需要等待异步 `main` 执行完毕，不能只调用 `main()` 而不调度（那样只创建协程对象，什么都不会发生）。

    执行顺序：`asyncio.run(main())` 运行 `main` → `wait_for` 启动 `job()` 并等待 → `job` 在 `sleep(5)` 处等待 → 0.05 秒后 `wait_for` 取消任务 → `job` 捕获 `CancelledError` 打印`清理`并 `raise` → `wait_for` 抛出 `TimeoutError` → `main` 捕获并打印`超时`。
