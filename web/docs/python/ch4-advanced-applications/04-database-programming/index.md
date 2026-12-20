---
comment_id: python-database-programming
---

# 4.4　数据库编程

3.5 用文件保存数据已经能应付不少场景：把成绩写成 CSV、把配置存成 JSON、把日志逐行追加到文本文件。但当数据量变大、结构变复杂、需要频繁查询和多人同时使用时，文件就力不从心了：

- 从一万条成绩里查“二班平均分 90 以上的学生”，用文本文件得把全部内容读进内存再自己筛选、分组、统计；
- 两个程序同时修改同一个文件，可能互相覆盖，写到一半断电还会留下半截数据；
- 数据之间有关联（学生属于班级、订单包含商品），用纯文本很难维护一致性。

**数据库**（database）就是为解决这些问题而设计的。最常见的是**关系型数据库**，数据存放在一张张二维表里，用 **SQL**（Structured Query Language，结构化查询语言）来增删改查。Python 标准库自带 **`sqlite3`** 模块，使用 SQLite 数据库：它不需要安装和启动数据库服务器，整个数据库就是一个本地文件（或内存），非常适合桌面软件、小型网站、数据分析和学习 SQL。

这一节讲三部分：

- `sqlite3` 的基本用法：连接数据库、创建游标、执行 SQL、读取结果、提交事务、关闭连接；
- SQL 的**增、删、改、查**（INSERT、DELETE、UPDATE、SELECT）与建表语句；
- 为什么必须用**参数化查询**防止 SQL 注入，以及事务提交与回滚。

## sqlite3 基础：连接、游标与执行（⭐重点）

### 基本流程

用 `sqlite3` 操作数据库有一套固定流程：

1. **连接**：`sqlite3.connect("school.db")` 打开数据库文件，文件不存在会自动创建；传入 `":memory:"` 则在内存中创建临时数据库，程序结束后消失，适合练习和单元测试。
2. **创建游标**：`conn.cursor()` 返回游标对象（Cursor），真正执行 SQL 和读取结果都通过游标完成。
3. **执行 SQL**：`cur.execute(sql, params)` 执行一条语句，`cur.executemany(sql, seq)` 用不同参数执行同一条语句多次。
4. **读取或提交**：`SELECT` 查询用 `fetchone()`、`fetchmany()`、`fetchall()` 取结果；`INSERT`、`UPDATE`、`DELETE` 等写操作调用 `conn.commit()` 提交，使修改永久生效。
5. **关闭**：`cur.close()`、`conn.close()` 释放资源。

先看一个完整的例子：创建学生表、插入 4 条记录、按分数从高到低查询。

```python
import sqlite3

conn = sqlite3.connect(":memory:")          # 实际项目可以写文件路径，如 "school.db"
cur = conn.cursor()

cur.execute("""
    CREATE TABLE students (
        id INTEGER PRIMARY KEY,
        name TEXT NOT NULL,
        score REAL
    )
""")
cur.executemany(
    "INSERT INTO students (name, score) VALUES (?, ?)",
    [("小明", 92.5), ("小红", 88.0), ("小刚", 76.5), ("小丽", 95.0)],
)
conn.commit()                                # 提交插入，否则修改不会生效

cur.execute("SELECT name, score FROM students ORDER BY score DESC")
rows = cur.fetchall()
print(rows)

cur.close()
conn.close()
```

输出是：

```text
[('小丽', 95.0), ('小明', 92.5), ('小红', 88.0), ('小刚', 76.5)]
```

- `CREATE TABLE` 定义表结构：`id INTEGER PRIMARY KEY` 是自增主键，`name TEXT NOT NULL` 要求姓名非空，`score REAL` 是浮点分数。SQLite 常用类型有 `INTEGER`（整数）、`REAL`（浮点数）、`TEXT`（文本）、`BLOB`（二进制数据），以及允许为空的值 `NULL`。
- `executemany()` 一次插入多行，SQL 里的两个 `?` 是**占位符**，会依次被每个元组里的 `name`、`score` 替换；`id` 由主键自动生成。
- `fetchall()` 返回**元组组成的列表**，每个元组对应一行，顺序与 `SELECT` 的列顺序一致；上例按分数降序排列，所以 `95.0` 的小丽排在最前。
- `conn.commit()` 提交写操作。**`INSERT`、`UPDATE`、`DELETE` 执行后如果不提交，修改不会永久保存**，连接关闭或回滚时会丢失。

### 读取结果与按列名访问

游标读取结果有三种常用方法：

| 方法 | 返回 | 说明 |
| --- | --- | --- |
| `cur.fetchone()` | 一个元组或 `None` | 取下一行；没有更多行时返回 `None` |
| `cur.fetchmany(n)` | 元组列表 | 最多取 `n` 行 |
| `cur.fetchall()` | 元组列表 | 取剩余所有行 |
| `for row in cur:` | 逐行迭代 | 游标本身可迭代，适合处理大量结果 |

默认返回的元组只能按位置取值（`row[0]`、`row[1]`），可读性不好。设置 `conn.row_factory = sqlite3.Row` 后，行对象既能用下标也能用**列名**访问，还能用 `dict(row)` 转成字典：

```python
conn.row_factory = sqlite3.Row
cur = conn.execute("SELECT id, name, score FROM students ORDER BY score DESC")

first = cur.fetchone()
print(first["name"], first["score"])      # 小丽 95.0
print(dict(first))                         # {'id': 4, 'name': '小丽', 'score': 95.0}

for row in cur:                            # 继续迭代剩下的行
    print(row["name"], row["score"])
```

`conn.execute(sql, params)` 是便捷写法，内部会创建游标并执行，返回的游标可以直接 `fetchone()`、`fetchall()` 或 `for` 循环。注意修改 `row_factory` 后连接上创建的所有游标都会生效。除了 `close()` 关闭连接外，也可以用 `with conn:`，但它**只负责提交或回滚，不会关闭连接**，这一点放在后面事务部分细说。

## SQL 增删改查（🔴必考）

关系数据库的核心操作可以概括为四个字：**增、删、改、查**，分别对应 SQL 的 `INSERT`、`DELETE`、`UPDATE`、`SELECT`。写操作（增、删、改）都要配合 `WHERE` 条件指定作用范围，并用 `conn.commit()` 提交。

### 增：INSERT

向表中插入一行使用 `INSERT INTO 表名 (列名, ...) VALUES (值, ...)`。在 Python 里推荐用占位符 `?` 传值：

```python
cur.execute(
    "INSERT INTO students (name, score) VALUES (?, ?)",
    ("小强", 84.0),
)
print("新插入的 id：", cur.lastrowid)      # 5
print("影响行数：", cur.rowcount)           # 1
conn.commit()
```

`cur.lastrowid` 是刚才插入行的自增主键，`cur.rowcount` 是受影响的行数。插入多行用 `executemany()`，它比在循环里反复 `execute()` 更简洁高效。列名可以省略（表示所有列都要按顺序给值），但显式写出列名更清晰，也能避免以后表结构变化导致插入错位。

### 查：SELECT

`SELECT 列 FROM 表 WHERE 条件 ORDER BY 排序列 [ASC|DESC] LIMIT 数量` 是最常用的查询语句。`WHERE` 后面可以用比较运算（`=`、`>`、`>=`、`<`、`<=`、`!=` 或 `<>`）、逻辑运算（`AND`、`OR`、`NOT`）、范围（`BETWEEN ... AND ...`）、集合（`IN (...)`）和模糊匹配（`LIKE`，`%` 匹配任意多个字符，`_` 匹配一个字符）。

接着上面的 `students` 表，按条件查询、排序和取前几名：

```python
cur.execute(
    "SELECT name, score FROM students WHERE score >= ? ORDER BY score DESC",
    (85,),
)
print(cur.fetchall())
# [('小丽', 95.0), ('小明', 92.5), ('小红', 88.0)]

cur.execute("SELECT name, score FROM students ORDER BY score DESC LIMIT 2")
print(cur.fetchall())
# [('小丽', 95.0), ('小明', 92.5)]

cur.execute("SELECT name FROM students WHERE name LIKE ?", ("小%",))
print(cur.fetchall())
# [('小明',), ('小红',), ('小刚',), ('小丽',), ('小强',)]
```

SQL 里还有一个**聚合查询**的常用套路：`COUNT`（计数）、`SUM`（求和）、`AVG`（平均）、`MAX`（最大）、`MIN`（最小）配合 `GROUP BY` 分组、`HAVING` 对分组结果筛选。例如统计学生总人数、平均分和最高分：

```python
cur.execute("SELECT COUNT(*), ROUND(AVG(score), 1), MAX(score) FROM students")
print(cur.fetchone())
# (5, 87.2, 95.0)
```

这里 `ROUND(x, 1)` 把平均值保留一位小数，`COUNT(*)` 统计行数；如果不写 `GROUP BY`，聚合函数把整张表当作一组，只返回一行。`SELECT` 只是读取数据，不需要 `commit()`。

### 改：UPDATE

`UPDATE 表名 SET 列 = 值 WHERE 条件` 修改满足条件的行。可以一次修改多列，列之间用逗号分隔：

```python
cur.execute(
    "UPDATE students SET score = ? WHERE name = ?",
    (80.0, "小刚"),
)
print("修改行数：", cur.rowcount)          # 1
conn.commit()
```

**`WHERE` 绝对不能漏**：`UPDATE students SET score = 80` 会把**整张表所有学生**的分数都改成 80。执行前可以先用同样的 `WHERE` 条件 `SELECT` 一下，确认要改的行是否符合预期。SQLite 默认不会阻止没有 `WHERE` 的 `UPDATE`/`DELETE`，所以写这类语句时要格外小心。

### 删：DELETE

`DELETE FROM 表名 WHERE 条件` 删除满足条件的行：

```python
cur.execute("DELETE FROM students WHERE name = ?", ("小红",))
print("删除行数：", cur.rowcount)          # 1
conn.commit()
```

需要注意几个区别：

- `DELETE FROM students`（不带 `WHERE`）会删除**表中所有行**，但表结构还在，之后仍可以继续 `INSERT`；
- `DROP TABLE students` 删除的是**整张表**（包括表结构），之后查询这张表会报错；
- `DELETE` 删除的是行，不会删除表定义；SQL 没有“删除某一列”的 `DELETE` 写法，删除列要用 `ALTER TABLE ... DROP COLUMN`。

改完、删完之后再查询一次，可以看到统计结果随之变化：

```python
cur.execute("SELECT COUNT(*), ROUND(AVG(score), 1), MAX(score) FROM students")
print(cur.fetchone())
# (4, 87.9, 95.0)
```

### SQL 注入与参数化查询

上面所有 SQL 都使用 `?` 占位符，把值作为 `execute()` 的第二个参数传入。**不要用 f-string、`+` 或 `%` 把用户输入拼进 SQL 字符串**，否则会造成 **SQL 注入**（SQL injection）：

```python
name = "小明' OR '1'='1"

# 错误示范：把输入直接拼进 SQL
sql = f"SELECT * FROM students WHERE name = '{name}'"
print(cur.execute(sql).fetchall())
# 返回表里所有学生的记录！WHERE 条件被 OR '1'='1' 绕过

# 正确写法：SQL 和参数分开传
print(cur.execute("SELECT * FROM students WHERE name = ?", (name,)).fetchall())
# []，因为确实没有人的名字叫 "小明' OR '1'='1"
```

拼接后的 SQL 变成 `SELECT * FROM students WHERE name = '小明' OR '1'='1'`，`OR '1'='1'` 恒为真，整张表的数据都被查了出来。在登录场景中，这种漏洞可能被用来绕过密码检查；更严重时还可能被拼接 `DROP TABLE` 等破坏性语句。

参数化查询把 SQL 语句模板和参数**分开**交给数据库驱动：SQLite 先解析 SQL 模板，再把参数当作纯数据填入占位符，参数里的引号、`OR` 等不会被当成 SQL 语法。因此无论用户输入什么内容，都只会被当作一个值来比较。编写时注意：

- `sqlite3` 的占位符是 `?`（也可用命名占位符 `:name` 配合字典）；MySQL、PostgreSQL 的 Python 驱动常用 `%s`，不能混用；
- 参数要放在序列里传入，**只有一个参数时也要写成元组** `(name,)`，只写 `(name)` 会被当成普通字符串，每个字符被当成一个参数；
- 表名、列名、排序方向不能直接用 `?` 占位（它们不是值），如果确实需要动态指定，应使用白名单校验，而不是拼接用户输入。

### 事务与 `with conn`

**事务**（transaction）把多条 SQL 当作一个整体：要么全部成功提交，要么全部撤销回滚。SQLite 的 Python 驱动会在执行 `INSERT`、`UPDATE`、`DELETE` 等写操作前自动开启事务，等你调用 `conn.commit()` 才提交；如果中途出错，可以调用 `conn.rollback()` 回滚到事务开始前。

连接对象本身也支持 `with` 语句：正常离开 `with` 块时自动 `commit()`，块内抛出异常时自动 `rollback()`。适合“转账”这类要么全成功要么全失败的操作：

```python
conn = sqlite3.connect(":memory:")
conn.execute("CREATE TABLE account (name TEXT, balance REAL)")
conn.execute("INSERT INTO account VALUES ('小明', 100), ('小红', 50)")
conn.commit()

try:
    with conn:                            # 正常结束自动 commit，异常自动 rollback
        conn.execute("UPDATE account SET balance = balance - 60 WHERE name = '小红'")
        raise RuntimeError("模拟转账失败")
except RuntimeError:
    pass

print(conn.execute("SELECT * FROM account ORDER BY name").fetchall())
# [('小明', 100.0), ('小红', 50.0)]，扣款被回滚了
```

**注意 `with conn` 只管理事务，不关闭连接**：离开 `with` 块后连接 `conn` 仍然打开，可以继续执行 SQL，最后仍需 `conn.close()`。如果希望自动关闭，可以显式写 `try...finally: conn.close()`，或者使用 `contextlib.closing(conn)`。数据库文件版在程序结束时记得关闭连接，避免文件被占用。

<figure class="doc-figure doc-figure--diagram">
  <img src="./sqlite-crud.svg" alt="sqlite3 操作流程与 SQL 增删改查示意图：connect 连接得到 Connection，cursor 创建游标，execute 或 executemany 执行带占位符 ? 的 SQL，SELECT 用 fetchone、fetchall 取结果，INSERT、UPDATE、DELETE 用 commit 提交，异常时 rollback，最后 close 关闭；SQL 增删改查分别对应 INSERT INTO、SELECT、UPDATE、DELETE，UPDATE 和 DELETE 漏写 WHERE 会作用于整张表，DROP TABLE 删除的是表结构" width="720" height="372" loading="lazy">
  <figcaption><code>connect → cursor → execute → fetch / commit → close</code> 是基本流程；增删改查对应 <code>INSERT</code>、<code>DELETE</code>、<code>UPDATE</code>、<code>SELECT</code>，所有值都用 <code>?</code> 占位符传入。</figcaption>
</figure>

## 常见误解

- **“执行了 `INSERT`/`UPDATE`/`DELETE`，数据就已经保存了”**：没有调用 `conn.commit()` 之前，修改只在当前事务中，程序退出、连接关闭或发生异常回滚时可能丢失。写操作后一定要 `commit()`；用 `with conn:` 时正常离开代码块会自动提交，但也要理解它为什么提交。
- **“`with sqlite3.connect(...) as conn:` 结束时会关闭连接”**：不会。连接的上下文管理器只负责在离开时提交（正常）或回滚（异常），**连接本身仍然打开**。要关闭仍须 `conn.close()`，或用 `contextlib.closing()` / `try...finally`。长期运行的程序不关闭连接会占用文件句柄。
- **“用 f-string 把变量拼进 SQL 更方便，反正只是自己用”**：只要变量可能来自用户输入、文件名、网页参数，就可能造成 SQL 注入，例如 `"小明' OR '1'='1"` 能把 `WHERE` 条件整体绕过。**所有值都用 `?` 占位符传参**，既是安全要求，也省去了手动处理引号转义的麻烦。
- **“`UPDATE` 和 `DELETE` 漏写 `WHERE` 顶多影响性能”**：漏写 `WHERE` 会修改或删除**整张表的所有行**，而且提交后无法撤销。执行前先用 `SELECT` 确认范围，必要时开启事务或先备份。另外 `DELETE FROM 表` 只清空数据、保留表结构；`DROP TABLE 表` 连表一起删除，两者完全不同。
- **“`cur.execute("SELECT ...")` 之后直接打印 `cur` 就能看到结果”**：`execute()` 只执行语句，查询结果要通过 `fetchone()`、`fetchall()` 或迭代游标取出；游标被读取完后不会自动回到开头。`fetchone()` 没有数据时返回 `None`，不是空元组。
- **“只有一个参数时，`execute(sql, name)` 这样传就行”**：参数必须是序列（元组或列表），单个参数要写成 `(name,)`。把字符串直接当参数传入会被逐字符展开或抛 `ProgrammingError`；还要注意 `cur.rowcount` 对 `SELECT` 通常是 `-1`，不要拿它判断查询到了几行。
- **“SQLite 和 MySQL 的 SQL 完全一样，占位符也能通用”**：基础 SQL 语法大体相通，但占位符随驱动不同：`sqlite3` 用 `?`，MySQL 的 `pymysql`/`mysql-connector`、PostgreSQL 的 `psycopg` 常用 `%s`；SQLite 还有 `AUTOINCREMENT`、`PRAGMA` 等自己的特性，分页 `LIMIT/OFFSET` 则基本通用。迁移数据库时要检查驱动相关的写法。
- **“`:memory:` 数据库很方便，正式项目也一直用它”**：`":memory:"` 的数据库只存在于当前连接的内存中，连接关闭后数据全部丢失，不同连接之间也不共享同一个内存数据库。需要长期保存用文件路径（如 `"school.db"`），需要在多个连接间共享内存数据库可以用共享缓存 URI，但生产环境一般直接使用文件数据库或独立的数据库服务。

## 小结

| 主题 | 关键写法 | 要点 |
| --- | --- | --- |
| 连接与游标 | `conn = sqlite3.connect(path)`、`cur = conn.cursor()` | 文件不存在自动创建；`:memory:` 内存数据库；用完 `close()` |
| 执行 SQL | `cur.execute(sql, params)`、`cur.executemany(sql, seq)` | `?` 占位符；`conn.execute()` 是便捷写法；`lastrowid`、`rowcount` |
| 读取结果 | `fetchone()`、`fetchmany(n)`、`fetchall()`、`for row in cur` | 返回元组或元组列表；无数据时 `fetchone` 返回 `None` |
| 按列名访问 | `conn.row_factory = sqlite3.Row` | `row["name"]`、`dict(row)`；可读性更好 |
| 建表 | `CREATE TABLE 表 (列 类型 约束, ...)` | 类型 `INTEGER`、`REAL`、`TEXT`、`BLOB`；约束 `PRIMARY KEY`、`NOT NULL`、`UNIQUE`、`DEFAULT` |
| 增 | `INSERT INTO 表 (列, ...) VALUES (?, ?)` | 新增后要 `commit()`；多行用 `executemany()` |
| 查 | `SELECT 列 FROM 表 WHERE 条件 ORDER BY 列 DESC LIMIT n` | 聚合 `COUNT/SUM/AVG/MAX/MIN` 配 `GROUP BY`、`HAVING`；`LIKE` 的 `%`、`_` |
| 改 | `UPDATE 表 SET 列 = ? WHERE 条件` | 绝不能漏 `WHERE`；`rowcount` 返回修改行数；要 `commit()` |
| 删 | `DELETE FROM 表 WHERE 条件` | 漏写 `WHERE` 清空全表；与 `DROP TABLE`（删表结构）不同 |
| 防注入 | `cur.execute("... WHERE name = ?", (name,))` | SQL 与参数分开传；单参数也要写 `(name,)`；绝不拼接用户输入 |
| 事务 | `conn.commit()`、`conn.rollback()`、`with conn:` | 事务保证全成功或全回滚；`with conn` 不关闭连接 |

下一节 4.5 进入**并行程序设计**：单线程程序如何利用多核 CPU，`threading` 与 `multiprocessing` 有什么区别，以及常被问到的 GIL 是什么。

## 【选择题】

**1.** 使用 `sqlite3` 执行完一条 `INSERT` 语句后，要让插入的数据永久保存，必须调用？

- A. `cur.fetchall()`
- B. `conn.commit()`
- C. `conn.close()`
- D. `cur.execute("COMMIT")`

??? question "第 1 题参考答案与解析"
    **B（`conn.commit()`）**。

    `sqlite3` 在执行 `INSERT`、`UPDATE`、`DELETE` 等写操作时会开启事务，只有调用 `conn.commit()` 提交事务后，修改才真正写入数据库并永久生效；不提交就关闭连接，未提交的修改会被回滚。`fetchall()` 用于查询结果，`close()` 只是关闭连接（未提交的修改会丢失），虽然可以手动执行 `COMMIT` 语句，但标准做法是调用连接对象的 `commit()` 方法。

**2.** 要从 `students` 表中查询 `score` 大于等于 85 的记录，下列写法正确且安全的是？

- A. `cur.execute("SELECT * FROM students WHERE score >= ?", (85,))`
- B. `cur.execute("SELECT * FROM students WHERE score >= ?", 85)`
- C. `cur.execute(f"SELECT * FROM students WHERE score >= {score}")`
- D. `cur.execute("SELECT * FROM students WHERE score >= '85'")`

??? question "第 2 题参考答案与解析"
    **A（`cur.execute("SELECT * FROM students WHERE score >= ?", (85,))`）**。

    参数化查询用 `?` 作占位符，参数必须放在序列中传入；只有一个参数时元组要写成 `(85,)`，只写 `(85)` 会被当作整数 `85` 本身而不是元组。B 直接把整数当参数传入，会抛 `ProgrammingError`（参数必须是序列）；C 用 f-string 拼接虽然在这里能运行，但一旦变量来自用户输入就有 SQL 注入风险，不是推荐写法；D 把 `85` 写成字符串字面量 `'85'`，对不同数据库可能发生隐式类型转换或比较异常，也不适合作为参数化查询的写法。

**3.** 要清空 `students` 表中的所有数据，但保留表结构以便继续插入，应使用？

- A. `DROP TABLE students`
- B. `DELETE FROM students`
- C. `UPDATE students SET score = 0`
- D. `ALTER TABLE students DROP COLUMN score`

??? question "第 3 题参考答案与解析"
    **B（`DELETE FROM students`）**。

    `DELETE FROM 表名` 不带 `WHERE` 时删除表中所有行，但表本身和列定义都还在，之后仍可继续 `INSERT`；执行后同样需要 `conn.commit()`。`DROP TABLE students` 会把整张表（包括结构）删除，之后查询会报表不存在；`UPDATE` 只是修改列的值，行还在；`ALTER TABLE ... DROP COLUMN` 删除的是某一列，不是清空数据。SQLite 也不支持 MySQL 的 `TRUNCATE TABLE` 语句，清空表用 `DELETE FROM` 即可。

**4.** `cur.execute("SELECT * FROM students WHERE id = ?", (999,))` 假设表中没有 `id = 999` 的记录，随后执行 `print(cur.fetchone())`，输出是？

- A. `()`
- B. `None`
- C. `[]`
- D. 抛出 `sqlite3.OperationalError`

??? question "第 4 题参考答案与解析"
    **B（`None`）**。

    `fetchone()` 取下一行，如果没有更多行则返回 `None`；查询没有匹配记录时，第一次调用 `fetchone()` 就是 `None`。`[]` 是 `fetchall()` 在没有结果时的返回值；`()` 是“查到了一行但这一行是空的”，与没有行不同，`SELECT *` 至少会返回表的列。查询本身语法正确、表也存在，不会抛 `OperationalError`。

## 【简答题】

**问题1**：简述使用 `sqlite3` 操作数据库的基本流程，说明 `connect`、`cursor`、`execute`、`fetchall`、`commit`、`close` 的作用。`with conn:` 和直接调用 `conn.commit()` 有什么区别？

??? question "问题 1 参考答案"
    **基本流程**：

    1. `conn = sqlite3.connect("school.db")`：连接数据库文件，文件不存在会自动创建；传 `":memory:"` 得到内存数据库。返回 `Connection` 对象。
    2. `cur = conn.cursor()`：创建游标对象，用于执行 SQL 和读取结果。
    3. `cur.execute(sql, params)`：执行一条 SQL，`params` 用 `?` 占位符传值；批量插入用 `cur.executemany(sql, seq)`。
    4. 如果是 `SELECT`，用 `cur.fetchone()`、`cur.fetchall()`、`cur.fetchmany(n)` 或 `for row in cur` 读取结果；也可以设置 `conn.row_factory = sqlite3.Row` 后按列名取值。
    5. 如果是 `INSERT`、`UPDATE`、`DELETE` 等写操作，调用 `conn.commit()` 提交，修改才永久生效；出错时可 `conn.rollback()` 撤销本次事务。
    6. 最后 `cur.close()`、`conn.close()` 关闭游标和连接，释放资源。

    **`with conn:` 与 `conn.commit()` 的区别**：`conn.commit()` 是显式提交当前事务；`with conn:` 是连接对象的上下文管理器，**正常离开 `with` 块时自动调用 `commit()`，块内抛出异常时自动调用 `rollback()`**，适合把多条写操作组成一个事务（如转账：扣款和入账要么都成功，要么都不发生）。两者有一个重要区别：**`with conn:` 不会关闭连接**，离开代码块后 `conn` 仍然可用，还需要显式 `conn.close()`（或用 `contextlib.closing(conn)`、`try...finally`）；而 `with sqlite3.connect(...) as conn:` 只是把连接对象的上下文管理器用了，也不会自动关闭。另外，`with conn:` 只对写操作的事务有意义，`SELECT` 查询不需要提交。

**问题2**：什么是 SQL 注入？请结合 `sqlite3` 举例说明它的成因，以及参数化查询为什么能防止 SQL 注入。编写参数化查询时有哪些注意事项？

??? question "问题 2 参考答案"
    **SQL 注入**：程序把用户可控的输入直接拼接进 SQL 语句字符串，导致输入中的引号、`OR`、注释符等被数据库当成 SQL 语法解析，从而改变原本的查询逻辑、绕过条件检查，甚至读取、篡改、删除数据。

    **例子**：假设登录查询写成：

    ```python
    sql = f"SELECT * FROM users WHERE name = '{name}' AND password = '{pwd}'"
    cur.execute(sql)
    ```

    攻击者在用户名输入 `' OR '1'='1' -- `（`--` 后面是空格，表示 SQL 注释）时，拼接后的 SQL 变成 `SELECT * FROM users WHERE name = '' OR '1'='1' -- ' AND password = '...'`，`--` 把后面的密码条件注释掉，`OR '1'='1'` 恒为真，从而绕过密码验证；更恶劣的输入还能利用分号拼接 `DROP TABLE` 等语句。在本节的例子里，`name = "小明' OR '1'='1"` 只有一个 `WHERE` 条件，拼接后直接让表里所有行都被查了出来。

    **参数化查询为什么安全**：`cur.execute("SELECT * FROM students WHERE name = ?", (name,))` 把 **SQL 模板** 与 **参数值** 分开传给数据库驱动。数据库先解析、编译带占位符的 SQL 模板，确定语法结构和执行计划，然后才把参数值作为纯数据填入占位符位置。参数里的引号、`OR`、`--` 等内容不会被重新解析为 SQL 语法，只会被当作普通字符串比较，因此无法改变语句结构。

    **注意事项**：① 所有来自外部的值（用户输入、URL 参数、文件内容）都必须用占位符传入，不要用 f-string、`+`、`%` 拼接；② `sqlite3` 用 `?` 占位符，其他数据库驱动可能用 `%s` 或 `:name`，不要混用；③ 参数必须是序列，只有一个参数时写成 `(name,)`；④ 表名、列名、`ORDER BY` 的方向不能用占位符代替，如果确实需要动态指定，必须用白名单校验；⑤ 数据库账号应遵循最小权限原则，应用不要用管理员账号连接数据库，作为纵深防御。

**问题3**：表 `scores(id, name, class_name, score)` 保存学生成绩。请写出下列 SQL 语句：① 查询成绩不低于 90 分的学生姓名和分数，按分数从高到低排列；② 统计每个班级的人数和平均分，只显示平均分不低于 85 分的班级；③ 把“小明”的分数增加 5 分；④ 删除所有不及格（分数低于 60）的记录。

??? question "问题 3 参考答案"
    ① 条件查询 + 排序：

    ```sql
    SELECT name, score
    FROM scores
    WHERE score >= 90
    ORDER BY score DESC;
    ```

    `WHERE score >= 90` 筛选行，`ORDER BY score DESC` 按分数降序排列；通过 Python 执行时把 `90` 写成占位符 `?` 并传参 `(90,)` 更安全。

    ② 分组统计并用 `HAVING` 筛选分组：

    ```sql
    SELECT class_name, COUNT(*) AS num, ROUND(AVG(score), 1) AS avg_score
    FROM scores
    GROUP BY class_name
    HAVING AVG(score) >= 85;
    ```

    `GROUP BY class_name` 把同一班级的记录分为一组，`COUNT(*)` 统计每组人数，`AVG(score)` 计算每组平均分；`HAVING` 用于对分组后的结果筛选（`WHERE` 在分组前筛选行，不能直接写聚合函数）。`AS` 给列起别名，方便读取结果。

    ③ 更新指定学生的分数：

    ```sql
    UPDATE scores
    SET score = score + 5
    WHERE name = '小明';
    ```

    在 SQL 里可以直接用 `score + 5` 基于原值计算；**`WHERE name = '小明'` 不能少**，否则全班所有人的分数都会加 5。通过 Python 执行后要 `conn.commit()`，并且把 `'小明'` 作为参数传入而不是拼接。

    ④ 删除不及格记录：

    ```sql
    DELETE FROM scores
    WHERE score < 60;
    ```

    `DELETE FROM scores` 必须带 `WHERE score < 60`，否则会清空整张表；执行后同样需要提交，提交前可以先用 `SELECT * FROM scores WHERE score < 60` 确认要删除的数据。
