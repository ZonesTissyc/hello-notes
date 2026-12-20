---
comment_id: python-network-programming
---

# 4.3　网络编程

前面写的程序，数据都在本机：读本地文件、连本地数据库、在终端里打印结果。但很多应用需要和**另一台计算机上的程序**交换数据：浏览器向网站服务器请求页面，手机 App 从接口拉取数据，客户端把日志发给日志服务器，程序定时发邮件汇报结果。

网络编程要解决的问题是：两个程序如何找到对方、建立通信、按约定格式收发数据。Python 标准库把底层网络操作封装得很简单：

- `socket` 模块：最底层的网络通信接口，直接使用 TCP、UDP 协议；
- `urllib` 模块：访问 Web 资源（HTTP/HTTPS），发送 GET/POST 请求；
- `smtplib` 与 `poplib` 模块：发送邮件与接收邮件。

本节只讲最基础和常用的用法，重点是理解 **TCP 与 UDP 的区别、客户端/服务器的调用流程**，以及各模块分别解决什么问题。

## socket 与 TCP/UDP（⭐重点）

### IP、端口与 socket

网络中的每台主机用 **IP 地址**标识（如 `192.168.1.20`、`127.0.0.1`），一台主机上同时运行着浏览器、聊天软件、数据库等多个网络程序，用**端口号**（port，0–65535 的整数）区分它们。一个 IP 地址加一个端口号，就能定位到具体的网络程序，例如 `("127.0.0.1", 9000)` 表示本机的 9000 端口；`127.0.0.1` 是回环地址，只在本机内部通信，不会经过外部网络。

**套接字**（socket）是操作系统提供的通信端点，程序通过它发送和接收数据。Python 的 `socket.socket()` 需要两个关键参数：

| 参数 | 常用取值 | 含义 |
| --- | --- | --- |
| 地址族 `family` | `socket.AF_INET` | 使用 IPv4 地址；`AF_INET6` 为 IPv6 |
| 类型 `type` | `socket.SOCK_STREAM` | **TCP**：面向连接、可靠的字节流 |
|  | `socket.SOCK_DGRAM` | **UDP**：无连接的数据报 |

### TCP 与 UDP 的区别

| 对比项 | TCP（`SOCK_STREAM`） | UDP（`SOCK_DGRAM`） |
| --- | --- | --- |
| 是否连接 | 面向连接，通信前先建立连接（三次握手） | 无连接，直接发送 |
| 可靠性 | 确认、重传、按序到达，不丢不重 | 不保证到达、不保证顺序，可能重复 |
| 数据形式 | **字节流**，没有消息边界 | **数据报**，每次发送是一个独立报文，保留边界 |
| 开销与速度 | 头部和状态维护开销大，较慢 | 开销小、延迟低 |
| 典型场景 | 网页 HTTP/HTTPS、文件传输、邮件、数据库连接 | DNS、视频直播/语音通话、网络游戏、物联网传感器上报 |

TCP 像“打电话”：先拨通、确认对方在，再按顺序说话，内容不会乱；UDP 像“寄明信片”：写好直接投递，快、省事，但可能丢件、晚到或收件顺序与寄出顺序不同。**选 TCP 还是 UDP，取决于能否容忍数据丢失**：账单、网页、文件不能少一个字节，用 TCP；实时画面偶尔丢一两帧可以接受、但延迟不能高，用 UDP。

### TCP 服务端与客户端

TCP 通信分**服务端**（server）和**客户端**（client）。服务端先启动，准备好监听地址，等待客户端连接；客户端主动发起连接。两者通过 `sendall()` 发送字节、`recv()` 接收字节。

服务端 `tcp_server.py`：

```python
import socket

server = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
server.bind(("127.0.0.1", 9000))        # 绑定本机地址和端口
server.listen(5)                         # 开始监听，等待队列最多 5 个连接
print("服务器已启动，等待客户端连接……")

conn, addr = server.accept()            # 阻塞，直到有客户端连接进来
print("客户端已连接：", addr)
data = conn.recv(1024)                   # 最多接收 1024 字节，返回 bytes
print("收到：", data.decode("utf-8"))

conn.sendall("你好，客户端！".encode("utf-8"))
conn.close()
server.close()
```

客户端 `tcp_client.py`：

```python
import socket

client = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
client.connect(("127.0.0.1", 9000))      # 连接服务器
client.sendall("你好，服务器！".encode("utf-8"))
reply = client.recv(1024)
print("收到回复：", reply.decode("utf-8"))
client.close()
```

先运行 `python tcp_server.py`，再在另一个终端运行 `python tcp_client.py`，服务器端先打印连接地址，再打印 `收到： 你好，服务器！`；客户端打印 `收到回复： 你好，客户端！`。几个关键点：

- **`socket()` → `bind()` → `listen()` → `accept()`** 是 TCP 服务端的固定顺序。`bind()` 绑定本机地址和端口；`listen()` 让套接字进入监听状态；`accept()` **阻塞**等待，直到有客户端连接，并返回一个**新的套接字 `conn`** 和客户端地址 `addr`。原来的 `server` 仍然负责继续监听，真正收发数据用的是 `conn`。
- **客户端用 `connect()`** 主动连接服务器，之后直接用这个套接字收发数据。
- **`recv(n)` 返回 `bytes` 类型**，最多接收 `n` 个字节；网络传输的是字节，文本要先 `encode("utf-8")` 转成字节再发送，接收后再 `decode("utf-8")` 还原成字符串。`sendall()` 会一直发送直到全部字节发出。
- **TCP 是字节流，不保留消息边界**。上面的例子只收发一条很短的消息，`recv(1024)` 碰巧一次就能收全；如果发送的数据很大，可能需要多次 `recv` 才能收完，也可能两条 `sendall` 的内容被一次 `recv` 合在一起收到。实际协议要自己约定“怎么算一条消息结束”，例如每行以 `\n` 结尾、固定长度前缀，或者先发长度再发内容。`recv()` 返回空字节 `b""` 表示对方关闭了连接。
- 套接字支持 `with` 语句，可以用 `with socket.socket(...) as s:` 让离开代码块时自动关闭；监听地址写成 `"0.0.0.0"` 表示接受本机所有网卡的连接，局域网其他设备可访问，但要注意防火墙放行，只在本机测试时用 `"127.0.0.1"` 更安全。

### UDP 服务端与客户端

UDP 没有连接：服务端只需 `bind()` 绑定端口，然后循环 `recvfrom()` 收数据报、`sendto()` 回复；客户端直接 `sendto()` 发送、`recvfrom()` 接收。每次 `recvfrom()` 返回 `(数据, 对方地址)`，因为一个套接字可能收到来自不同主机的数据报。

服务端 `udp_server.py`：

```python
import socket

server = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
server.bind(("127.0.0.1", 9001))
print("UDP 服务器已启动")

for _ in range(3):                        # 简单处理 3 个数据报后退出
    data, addr = server.recvfrom(1024)
    text = data.decode("utf-8")
    print("收到", addr, "：", text)
    server.sendto(f"已收到：{text}".encode("utf-8"), addr)

server.close()
```

客户端 `udp_client.py`：

```python
import socket

client = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
client.sendto("你好，UDP 服务器".encode("utf-8"), ("127.0.0.1", 9001))
data, addr = client.recvfrom(1024)
print("收到回复：", data.decode("utf-8"))
client.close()
```

注意 UDP 客户端**没有调用 `connect()`**，服务端也**没有 `listen()` 和 `accept()`**；`sendto()` 里直接给出目标地址和端口。UDP 保留了消息边界：一次 `sendto` 对应一次 `recvfrom`，不会像 TCP 那样把两条消息拼成一段字节流，但也不保证每个数据报都能到达。

<figure class="doc-figure doc-figure--diagram">
  <img src="./tcp-udp.svg" alt="TCP 与 UDP 的 socket 编程流程对比：TCP 服务器依次调用 socket、bind、listen、accept 阻塞等待客户端，客户端通过 connect 建立连接，连接建立后双方用 sendall 发送字节、recv 接收字节；UDP 服务器 socket 后 bind，不需要 listen 和 accept，双方直接通过 sendto 发送数据报、recvfrom 接收数据报及对方地址，可能丢失、重复或乱序" width="720" height="386" loading="lazy">
  <figcaption>TCP 先建立连接再收发字节流，保证可靠有序但没有消息边界；UDP 直接收发数据报，保留边界、延迟低，但不保证到达和顺序。</figcaption>
</figure>

## urllib：访问 Web 资源（⭐重点）

**HTTP** 是最常见的应用层协议，浏览器访问网页、App 调用接口都是通过 HTTP/HTTPS 收发请求和响应。标准库 `urllib` 提供了不需要安装第三方包就能发请求的能力，最常用的是 `urllib.request.urlopen()` 和 `urllib.parse` 里的 URL 处理函数。

### GET 请求：读取网页或接口

`urlopen(url, timeout=...)` 发送 GET 请求并返回响应对象，响应对象可以作为上下文管理器使用。`resp.read()` 返回的是 **`bytes`**，需要自己按编码解码：

```python
from urllib.parse import urlencode
from urllib.request import Request, urlopen

params = urlencode({"q": "Python 教程", "page": 1})
url = "https://www.example.com/search?" + params
req = Request(url, headers={"User-Agent": "hello-notes-demo/1.0"})

with urlopen(req, timeout=10) as resp:
    print("状态码：", resp.status)                          # 例如 200
    print("内容类型：", resp.headers.get("Content-Type"))
    html = resp.read().decode("utf-8", errors="replace")
    print("前 100 个字符：", html[:100])
```

- **URL 参数编码**：查询参数里可能有中文、空格、`&` 等字符，不能直接拼进 URL，要用 `urlencode(字典)` 编码成 `q=Python+%E6%95%99%E7%A8%8B&page=1` 这样的形式；单个字符串编码用 `urllib.parse.quote()`。反过来，拆分 URL 用 `urlparse()`，把查询字符串解析成字典用 `parse_qs()`。
- **请求头**：有些网站会拒绝 Python 默认的 User-Agent，可用 `Request(url, headers={...})` 自定义；需要其他方法时 `Request` 也支持 `method` 参数。
- **读取响应**：`resp.status` 是 HTTP 状态码，`resp.headers` 是响应头；`resp.read()` 读出完整响应体 `bytes`，再用 `.decode("utf-8")` 转字符串。网页实际编码不一定是 UTF-8，可以从 `Content-Type` 里的 `charset` 获取，解码失败时可加 `errors="replace"` 避免直接抛异常。

### POST 请求与异常处理

向接口提交数据用 POST：把要提交的字段用 `urlencode()` 编码并转成 `bytes` 作为 `data` 参数传入，`urlopen` 会自动把它作为请求体发送。

```python
import urllib.error
from urllib.parse import urlencode
from urllib.request import Request, urlopen

data = urlencode({"username": "xiaoming", "score": 90}).encode("utf-8")
req = Request("https://example.com/api/scores", data=data, method="POST")

try:
    with urlopen(req, timeout=10) as resp:
        print(resp.status, resp.read().decode("utf-8"))
except urllib.error.HTTPError as e:       # 服务器有响应，但状态码是 4xx / 5xx
    print("HTTP 错误：", e.code, e.reason)
except urllib.error.URLError as e:        # 域名解析失败、超时、断网等
    print("网络错误：", e.reason)
```

**异常处理不能省**：`urlopen` 遇到 404、500 等状态码会抛出 `HTTPError`，遇到连不上服务器、域名错误、超时等会抛出 `URLError`（超时也可能是 `TimeoutError`/`socket.timeout`）。`HTTPError` 是 `URLError` 的子类，所以 `except HTTPError` 要写在 `except URLError` 前面，否则会被父类先捕获。始终设置 `timeout`，避免网络卡住让程序无限等待。

> 第三方库 `requests` 把常见操作封装得更简洁，例如 `requests.get(url, params=params, timeout=10)`、`resp.status_code`、`resp.json()`、`resp.raise_for_status()`，安装后用起来比 `urllib` 方便，是实际项目中最常用的 HTTP 库；`urllib` 的优势是标准库自带、无需安装。另外，抓取网页或调用接口时要遵守网站的 `robots.txt` 和使用条款，控制请求频率，不要对目标服务器造成压力。

## poplib 与 smtplib：收发邮件（⭐重点）

邮件系统里，**发送**邮件使用 **SMTP** 协议，**接收**邮件常用 **POP3** 或 **IMAP** 协议。Python 标准库提供了对应的模块：

| 方向 | 模块 | 默认端口（明文 / SSL） | 主要类 |
| --- | --- | --- | --- |
| 发送邮件 | `smtplib` | 25 / 465（SSL）、587（STARTTLS） | `SMTP`、`SMTP_SSL` |
| 接收邮件（POP3） | `poplib` | 110 / 995（SSL） | `POP3`、`POP3_SSL` |
| 接收邮件（IMAP） | `imaplib` | 143 / 993（SSL） | `IMAP4`、`IMAP4_SSL` |

### smtplib：发送邮件

发邮件要准备两样东西：一封符合邮件格式的**邮件对象**（用 `email.message.EmailMessage` 构造，设置发件人、收件人、主题、正文），以及一个能登录的 **SMTP 服务器**。国内常见邮箱提供商都支持 SMTP，但通常要求先在邮箱设置中开启 SMTP 服务，并获取“授权码”或“应用专用密码”，**不是直接使用邮箱登录密码**。

```python
import os
import smtplib
from email.message import EmailMessage

msg = EmailMessage()
msg["Subject"] = "作业提交提醒"
msg["From"] = os.environ["MAIL_USER"]            # 从环境变量读取，不要把密码写进代码
msg["To"] = "teacher@example.com"
msg.set_content("老师您好，本周作业已提交，请查收。\n\n学生：小明")

with smtplib.SMTP_SSL("smtp.example.com", 465, timeout=10) as server:
    server.login(os.environ["MAIL_USER"], os.environ["MAIL_PASS"])
    server.send_message(msg)
```

- `EmailMessage` 用字典方式设置 `Subject`、`From`、`To` 等头部，`set_content()` 写纯文本正文；需要发送附件或 HTML 内容时可使用 `add_alternative()`、`add_attachment()`。
- `SMTP_SSL(host, 465)` 直接建立加密连接；如果服务商使用 587 端口，则用 `smtplib.SMTP(host, 587, timeout=10)`，先 `server.starttls()` 启用加密，再 `login()`、`send_message()`。
- `with` 语句结束时会自动发送 QUIT 关闭连接。邮箱地址、授权码等敏感信息应来自环境变量或本地配置文件，**不要硬编码在源码里**，也不要提交到 Git 仓库；登录时建议使用 SSL/TLS，不要用明文连接传密码。

### poplib：接收邮件

POP3 协议把邮件从服务器下载到本地，适合“把收件箱取下来处理”的场景。基本流程是：连接 → 登录 → 查看邮件数量和大小 → 逐封读取 → 退出。`retr(n)` 返回邮件的原始内容（每行是一个 `bytes`），用 `email` 模块的解析器可以解析出主题、发件人、正文等：

```python
import os
import poplib
from email.parser import BytesParser
from email.policy import default

server = poplib.POP3_SSL("pop.example.com", 995, timeout=10)
try:
    server.user(os.environ["MAIL_USER"])
    server.pass_(os.environ["MAIL_PASS"])
    count, total_size = server.stat()
    print("邮件数量：", count, "总字节数：", total_size)

    resp, lines, octets = server.retr(1)             # 取第 1 封邮件
    raw = b"\r\n".join(lines)                         # 把各行拼回完整原始邮件
    msg = BytesParser(policy=default).parsebytes(raw)
    print("主题：", msg["Subject"])
    print("发件人：", msg["From"])
    body = msg.get_body(preferencelist=("plain",))
    print("正文：", body.get_content()[:60] if body else "（无纯文本正文）")
finally:
    server.quit()
```

- `stat()` 返回 `(邮件数, 总字节数)`；`list()` 返回每封邮件的编号和大小；`retr(n)` 取第 `n` 封邮件，返回 `(响应, 行列表, 字节数)`，行列表里是**不带换行符的 `bytes`**。
- `poplib.POP3` 没有实现上下文管理器，建议用 `try...finally` 保证 `quit()` 执行。
- **`retr()` 只是读取，不会删除邮件**；要删除需要调用 `dele(n)`，删除操作通常在 `quit()` 后才真正生效。即便是同一封邮件，下次再 `retr` 仍然能读到。
- POP3 只管理收件箱、不保存文件夹结构，也不支持已读/未读等状态同步；如果要在手机、电脑多个设备间同步邮件状态，应该使用 **IMAP**（标准库为 `imaplib`）或直接用邮箱提供的客户端。

## 常见误解

- **“TCP 一次 `sendall` 发送的数据，对方一次 `recv` 就能完整收到”**：TCP 是字节流，没有消息边界。`sendall` 的数据可能被拆成多段到达，多次发送的数据也可能被合并；`recv(1024)` 只是“最多读取 1024 字节”。必须自己约定分隔符、换行或长度字段，并用循环读取，直到收到完整一条消息。
- **“UDP 不可靠，所以没有实际用途”**：UDP 不做重传和排序，开销小、延迟低，适合实时音视频、网络游戏、DNS 查询、传感器上报等能容忍少量丢失但要求低延迟的场景；它的数据报保留消息边界，简单场景下反而好处理。
- **“`recv()` 返回的是字符串”**：`socket.recv()`、`recvfrom()` 返回的是 `bytes`，文本要先 `.decode("utf-8")`；发送前要 `.encode("utf-8")`。`recv()` 返回 `b""` 表示对方关闭了连接，而不是“没有数据”。
- **“UDP 也要先 `listen()` 和 `accept()`”**：UDP 无连接，服务端只需 `bind()` 后直接 `recvfrom()`，没有 `listen()`、`accept()`，客户端也不需要 `connect()`；每个数据报都可能来自不同的地址，所以用 `recvfrom()` 同时拿到数据和对方地址。
- **“`127.0.0.1` 绑定后别的电脑也能访问”**：`127.0.0.1` 是回环地址，只允许本机连接；要让局域网其他设备访问，需要绑定 `0.0.0.0` 或本机网卡 IP，并在防火墙放行对应端口。反过来，公网服务器不要把数据库等内部服务直接暴露在 `0.0.0.0` 上。
- **“`urlopen()` 返回的就是网页字符串”**：它返回响应对象，`resp.read()` 得到的是 `bytes`，还要用正确的编码解码；而且遇到 4xx/5xx 状态码或网络故障会抛出异常，不会返回 `None`，必须用 `try...except` 处理 `HTTPError` 和 `URLError`。
- **“`smtplib.login()` 直接用邮箱登录密码就行”**：大多数邮箱要求先在网页端开启 SMTP 服务并生成授权码/应用专用密码，并使用 SSL 或 STARTTLS 加密连接；把密码或授权码直接写在源码里、提交到仓库更是严重的安全隐患，应通过环境变量等方式注入。
- **“POP3 下载邮件后服务器上就没有了”**：`retr()` 只读取不删除；需要 `dele(n)` 标记删除，通常在 `quit()` 后才真正删除。并且 POP3 不擅长多设备同步，需要同步文件夹、已读状态时用 IMAP。

## 小结

| 主题 | 关键写法 / 概念 | 要点 |
| --- | --- | --- |
| socket 类型 | `AF_INET` + `SOCK_STREAM`（TCP）、`SOCK_DGRAM`（UDP） | 地址由 IP + 端口定位；`127.0.0.1` 仅本机 |
| TCP 服务端 | `socket()` → `bind()` → `listen()` → `accept()` → `recv()`/`sendall()` → `close()` | `accept()` 阻塞等待并返回 `(conn, addr)`；`conn` 才负责收发 |
| TCP 客户端 | `socket()` → `connect()` → `sendall()`/`recv()` → `close()` | 先启动服务端；收发的是 `bytes`，要 `encode`/`decode` |
| TCP 特性 | 面向连接、可靠、有序、**字节流** | 没有消息边界，要自己处理拆包/粘包；`recv()` 返回 `b""` 表示连接关闭 |
| UDP | `socket(AF_INET, SOCK_DGRAM)` → `bind()` / `sendto()` / `recvfrom()` | 无连接、保留数据报边界、不保证到达和顺序；`recvfrom()` 返回 `(data, addr)` |
| urllib | `urlopen(Request(url), timeout=...)`、`urlencode`、`quote` | `read()` 返回 `bytes`；POST 用 `data=urlencode(...).encode()`；捕获 `HTTPError`、`URLError` |
| 发送邮件 | `EmailMessage` + `smtplib.SMTP_SSL(host, 465)`、`login`、`send_message` | 用授权码/应用专用密码，从环境变量读取，不硬编码 |
| 接收邮件 | `poplib.POP3_SSL(host, 995)`、`user`/`pass_`、`stat`、`retr`、`quit` | `retr` 只读不删；`POP3` 无上下文管理器，用 `try...finally`；多设备同步用 IMAP |

下一节 4.4 讲**数据库编程**：当数据需要长期保存、多人共享和按条件查询时，用 `sqlite3` 和 SQL 来管理比文本文件更可靠。

## 【选择题】

**1.** 下面哪个场景最适合使用 UDP？

- A. 浏览网页、下载文件
- B. 在线视频会议、实时网络游戏
- C. 发送电子邮件
- D. 网上银行转账

??? question "第 1 题参考答案与解析"
    **B（在线视频会议、实时网络游戏）**。

    UDP 无连接、不保证到达和顺序，但头部开销小、延迟低，偶尔丢一两个数据包对实时音视频和游戏画面影响不大，因此适合 B。网页浏览、文件下载、电子邮件、银行转账都要求数据完整、有序、不能丢失，必须使用 TCP。注意这并不意味着 UDP 只能用于娱乐场景：DNS、DHCP、NTP 等也使用 UDP，因为它们通常是一问一答的短报文，重发请求的成本比建立连接更低。

**2.** 关于 TCP 服务端的调用流程，下列顺序正确的是？

- A. `socket()` → `listen()` → `bind()` → `accept()`
- B. `socket()` → `bind()` → `accept()` → `listen()`
- C. `socket()` → `bind()` → `listen()` → `accept()`
- D. `socket()` → `connect()` → `listen()` → `accept()`

??? question "第 2 题参考答案与解析"
    **C（`socket()` → `bind()` → `listen()` → `accept()`）**。

    先创建套接字 `socket()`，再 `bind()` 绑定本机地址和端口，然后 `listen()` 进入监听状态，最后调用 `accept()` 阻塞等待客户端连接；有客户端连上后 `accept()` 返回专门用于该连接的套接字和客户端地址。`connect()` 是**客户端**主动连接服务器时调用的方法，服务端不会调用它；`listen()` 必须在 `bind()` 之后、`accept()` 之前。

**3.** 执行 `data = conn.recv(1024)` 后，`data` 的类型和含义是？

- A. `str`，最多 1024 个字符的文本
- B. `bytes`，最多 1024 个字节的数据；若对方关闭连接则返回 `b""`
- C. `list`，包含最多 1024 个字节的列表
- D. `int`，收到的字节数

??? question "第 3 题参考答案与解析"
    **B（`bytes`，最多 1024 个字节的数据；对方关闭连接时返回 `b""`）**。

    `socket.recv(n)` 返回 `bytes` 对象，`n` 是本次最多读取的字节数，不是一定会读满 `n` 个字节；返回 `b""` 表示对端已经关闭连接。要得到字符串，需要调用 `data.decode("utf-8")`；发送时则相反，先用字符串的 `.encode("utf-8")` 转成 `bytes` 再 `sendall()`。`recv` 不返回列表，也不是字符串。

**4.** 在 Python 标准库中，发送邮件和用 POP3 接收邮件分别使用哪两个模块？

- A. `poplib` 发送，`smtplib` 接收
- B. `smtplib` 发送，`poplib` 接收
- C. `urllib` 发送，`imaplib` 接收
- D. `socket` 发送，`urllib` 接收

??? question "第 4 题参考答案与解析"
    **B（`smtplib` 发送，`poplib` 接收）**。

    SMTP（Simple Mail Transfer Protocol）用于**发送**邮件，Python 标准库对应 `smtplib`，通常配合 `email.message.EmailMessage` 构造邮件内容；POP3（Post Office Protocol 3）用于**接收**邮件，对应 `poplib`，常用类 `POP3_SSL`；`imaplib` 是对应的 IMAP 接收模块，`urllib` 负责 HTTP/HTTPS 请求，不是邮件协议。四个选项里只有 B 对应正确。

## 【简答题】

**问题1**：TCP 和 UDP 有哪些主要区别？分别举出两个适合使用的场景，并说明选择时的判断依据。

??? question "问题 1 参考答案"
    | 对比项 | TCP | UDP |
    | --- | --- | --- |
    | 连接 | 面向连接，先握手建立连接 | 无连接，直接发送数据报 |
    | 可靠性 | 确认重传、保证不丢不重、按序到达 | 不保证到达、不保证顺序，可能重复 |
    | 数据形式 | 字节流，无消息边界 | 数据报，保留每次发送的边界 |
    | 速度与开销 | 头部和状态维护开销大，延迟较高 | 开销小、延迟低 |

    **TCP 适用场景**：网页浏览（HTTP/HTTPS）、文件传输、电子邮件、数据库远程连接、网上支付等任何不能容忍数据丢失或错序的场景。**UDP 适用场景**：DNS 查询、实时音视频会议/直播、网络游戏、物联网传感器周期性上报等更看重低延迟、能容忍少量丢包的场景。

    **判断依据**：① 数据能不能丢？不能丢选 TCP；② 能不能容忍延迟和重传？实时性要求极高、丢一点无所谓可选 UDP；③ 是否需要保留消息边界、是否一问一答的短报文？UDP 简单直接；④ 是否需要广播/多播？UDP 支持而 TCP 只支持单播。如果没有特殊理由，一般优先选 TCP，开发和排查都更省心。

**问题2**：简述 TCP 服务端和客户端的通信流程，说明 `bind`、`listen`、`accept`、`connect`、`recv`、`sendall` 各自的作用。为什么例子中要先运行服务端再运行客户端？

??? question "问题 2 参考答案"
    **服务端流程**：① `socket(AF_INET, SOCK_STREAM)` 创建 TCP 套接字；② `bind(("127.0.0.1", 9000))` 绑定本机地址和端口；③ `listen(5)` 开始监听，设置等待连接队列长度；④ `accept()` 阻塞等待客户端连接，返回 `(conn, addr)`，其中 `conn` 是专门与该客户端通信的新套接字，`addr` 是客户端地址；⑤ 用 `conn.recv(1024)` 接收对方发来的字节，用 `conn.sendall(...)` 发送字节；⑥ 通信结束后 `conn.close()`、`server.close()` 关闭连接。

    **客户端流程**：① `socket(AF_INET, SOCK_STREAM)` 创建套接字；② `connect(("127.0.0.1", 9000))` 主动连接服务端；③ `sendall()` 发送请求，`recv()` 接收回复；④ `close()` 关闭。

    **各函数作用**：`bind` 把套接字绑定到本机 IP 和端口；`listen` 使套接字进入被动监听状态并设置连接等待队列；`accept` 从已完成的连接队列中取出一个连接，返回用于收发数据的 `conn` 和客户端地址；`connect` 由客户端发起连接；`recv(n)` 接收最多 `n` 个字节，返回 `bytes`，对方关闭时返回 `b""`；`sendall` 把全部字节发送出去。

    **为什么先启动服务端**：客户端 `connect()` 时，目标地址和端口必须已经有服务端在监听，否则连接会被拒绝（`ConnectionRefusedError`）或超时。先启动服务端，它调用 `listen()` 后就会在 `accept()` 处阻塞等待；随后启动客户端发起连接，握手完成后服务端的 `accept()` 才能返回，双方开始收发数据。

**问题3**：用 `smtplib` 发送邮件需要哪些步骤和注意事项？POP3 与 IMAP 有什么区别？用 `poplib` 接收邮件时，怎样防止忘记关闭连接？

??? question "问题 3 参考答案"
    **发送邮件步骤**：① 用 `email.message.EmailMessage` 构造邮件，设置 `Subject`、`From`、`To`，用 `set_content()` 写正文（需要附件或 HTML 时用 `add_attachment()`、`add_alternative()`）；② 用 `smtplib.SMTP_SSL(host, 465, timeout=10)` 连接 SMTP 服务器（或 `SMTP(host, 587)` 后调用 `starttls()` 升级加密）；③ 用邮箱账号和**授权码/应用专用密码**调用 `login()`；④ 调用 `send_message(msg)` 发送；⑤ 退出连接，使用 `with` 语句可以自动完成退出。

    **注意事项**：不要把邮箱密码或授权码写死在源码里，应从环境变量或本地配置读取，更不能提交到 Git；连接要使用 SSL/TLS 加密，避免明文传输密码；发送前确认发件人地址与登录账号一致，收件人地址格式正确；批量发送要控制频率，避免被服务商判定为垃圾邮件；始终设置超时时间。

    **POP3 与 IMAP**：POP3 把邮件从服务器下载到本地处理，通常只管理收件箱、不支持在多台设备间同步文件夹和已读状态，部分客户端下载后会删除服务器上的邮件；IMAP 在服务器上管理邮件，支持文件夹、已读/未读、标记、搜索等，多设备登录看到的是同一份状态，更适合现代邮箱使用。接收模块：POP3 用 `poplib`，IMAP 用 `imaplib`。

    **防止忘记关闭连接**：`poplib.POP3` / `POP3_SSL` 没有实现上下文管理器，应使用 `try...finally`：

    ```python
    server = poplib.POP3_SSL("pop.example.com", 995, timeout=10)
    try:
        server.user(user)
        server.pass_(password)
        # ... 调用 stat、retr 等 ...
    finally:
        server.quit()
    ```

    这样无论中间读取或解析邮件时是否抛出异常，`finally` 都会执行 `quit()` 退出会话，释放连接。`smtplib.SMTP`、`SMTP_SSL` 支持 `with` 语句，可以直接用 `with smtplib.SMTP_SSL(...) as server:`。
