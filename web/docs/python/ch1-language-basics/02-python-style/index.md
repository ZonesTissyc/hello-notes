---
comment_id: python-style
---

# 1.2　学会Python 风格编程

## 什么是Python风格的代码

同一个任务，使用Python写出来会比c++简单得多。所谓 **Python 风格**（Pythonic），是指用 Python 现成的工具直接表达意图：能用列表推导式，就不先建一个空列表再 `append`；能用 `sum()`、`any()`、`len()`，就不手写计数器。运用好类变量的方法，熟练掌握内建函数。

下面四道题来自 **2025 年春季 HZAU 公共 C++ 程序设计期末上机考试（生信、地信等专业）的考题回忆**，分别对应选择与循环、数组与字符串、函数与指针、类和对象四类考点。每道题会先给出 C++ 写法，再给出推荐的 Python 写法。Python 代码都可以直接在页面里运行。**注意对比Python代码是如何简洁高效地完成题目的**。 对照时留意下面这些Python最常用的工具：

- **列表推导式**：`[x for x in nums if x % 2 == 0]`
- **生成器表达式**：`(x * x for x in nums)`，逐个产生值，常配合 `sum()`、`any()` 使用
- **序列的方法与函数**：`len()`、`sum()`、`map()`、`print(*seq)`、切片赋值等

## 第 1 题　偶数因子

输入一个正整数 n，求出它的所有偶数因子，第一行从小到大输出（以空格分隔），第二行输出偶数因子的个数。

示例输入 `12`，输出：

```text
2 4 6 12
4
```

**C++ 写法**

```cpp
#include <iostream>
using namespace std;

int main() {
    int n, total = 0;
    cin >> n;
    for (int i = 2; i <= n; i++) {
        if (n % i == 0 && i % 2 == 0) {
            cout << i << ' ';
            total++;
        }
    }
    cout << '\n' << total << endl;
    return 0;
}
```

**Python 写法**

<div class="py-run" data-py-run data-title="第 1 题：偶数因子" data-py-input="12;18;100">
<script type="text/x-python">
n = int(input())
even_divisors = [x for x in range(2, n + 1, 2) if n % x == 0]
print(*even_divisors)
print(len(even_divisors))
</script>
</div>

用列表推导式一步筛选出偶数因子，用 `print(*even_divisors)` 自动以空格分隔输出，个数直接交给 `len()`。

## 第 2 题　安全密码

输入一串密码，判断是否安全。安全的条件是：

1. 长度在 8 到 15 个字符之间（含 8 和 15）；
2. 至少包含以下四类字符中的三类：大写字母 `A-Z`、小写字母 `a-z`、数字 `0-9`、特殊字符 `?!@[]()$`。

安全输出 `yes`，否则输出 `no`。示例输入 `yybHZAU123@` 输出 `yes`，输入 `hzaupasswd` 输出 `no`。

**C++ 写法**

```cpp
#include <iostream>
#include <string>
using namespace std;

int main() {
    string passwd;
    cin >> passwd;
    bool upper = false, lower = false, digit = false, special = false;
    const string specials = "?!@[]()$";

    for (char c : passwd) {
        if (c >= 'A' && c <= 'Z') upper = true;
        else if (c >= 'a' && c <= 'z') lower = true;
        else if (c >= '0' && c <= '9') digit = true;
        else if (specials.find(c) != string::npos) special = true;
    }

    int kinds = upper + lower + digit + special;
    if (passwd.size() >= 8 && passwd.size() <= 15 && kinds >= 3) {
        cout << "yes" << endl;
    } else {
        cout << "no" << endl;
    }
    return 0;
}
```

**Python 写法**

<div class="py-run" data-py-run data-title="第 2 题：安全密码" data-py-input="yybHZAU123@;hzaupasswd;Abcdefg1">
<script type="text/x-python">
pwd = input()

kinds = sum([
    any('A' <= c <= 'Z' for c in pwd),
    any('a' <= c <= 'z' for c in pwd),
    any('0' <= c <= '9' for c in pwd),
    any(c in '?!@[]()$' for c in pwd),
])

print("yes" if 8 <= len(pwd) <= 15 and kinds >= 3 else "no")
</script>
</div>

用生成器表达式和 `any()` 判断每一类字符是否存在，`True` 在求和时自动当作 1；`8 <= len(pwd) <= 15` 是链式比较，最后用条件表达式直接输出结果。

## 第 3 题　数组的每个数乘 3

补全函数 `times3`，把传入的数组中的每个数都乘以 3。主程序读入 n 和 n 个整数，调用 `times3` 后依次输出每个数。

示例输入 `5 3 8 2 1 0`，输出：

```text
9 24 6 3 0
```

**C++ 写法**

```cpp
#include <iostream>
using namespace std;

void times3(int arr[], int size) {
    for (int i = 0; i < size; i++) {
        arr[i] *= 3;
    }
}

int main() {
    int num[30];
    int n;
    cin >> n;
    for (int i = 0; i < n; i++) cin >> num[i];
    times3(num, n);
    for (int i = 0; i < n; i++) cout << num[i] << ' ';
    return 0;
}
```

**Python 写法**

<div class="py-run" data-py-run data-title="第 3 题：数组的每个数乘 3" data-py-input="5,3 8 2 1 0;4,1 2 3 4">
<script type="text/x-python">
def times3(arr):
    arr[:] = [x * 3 for x in arr]


n = int(input())
nums = list(map(int, input().split()))
times3(nums)
print(*nums)
</script>
</div>

切片赋值 `arr[:] = ...` 会**原地**修改列表，调用者拿到的 `nums` 才会跟着改变；如果写成 `arr = [x * 3 for x in arr]`，只是重新绑定了函数内的局部名字。

## 第 4 题　矩形类

设计一个矩形类。输入长和宽，返回矩形的面积；长或宽不在 `[0, 10]` 范围内时，把对应的值初始化为 1。

示例输入 `2.7 4` 输出 `10.8`；输入 `12 2.3` 输出 `2.3`。

**C++ 写法**

```cpp
#include <iostream>
using namespace std;

class Rectangle {
private:
    float length, width;
public:
    void set(float l, float w);
    float acreage();
};

void Rectangle::set(float l, float w) {
    length = (l >= 0 && l <= 10) ? l : 1;
    width = (w >= 0 && w <= 10) ? w : 1;
}

float Rectangle::acreage() {
    return length * width;
}

int main() {
    Rectangle a;
    float l, w;
    cin >> l >> w;
    a.set(l, w);
    cout << a.acreage();
    return 0;
}
```

**Python 写法**

<div class="py-run" data-py-run data-title="第 4 题：矩形类" data-py-input="2.7 4;12 2.3">
<script type="text/x-python">
class Rectangle:
    def __init__(self, length, width):
        self.length = length if 0 <= length <= 10 else 1
        self.width = width if 0 <= width <= 10 else 1

    @property
    def area(self):
        return self.length * self.width


l, w = map(float, input().split())
rect = Rectangle(l, w)
print(rect.area)
</script>
</div>

`__init__` 里用条件表达式完成范围检查，`@property` 让 `area` 能像属性一样直接用 `rect.area` 访问；类与对象的细节会在后续单元展开。

## 【思考题】

把下面的 C++ 代码改成 Python 风格的代码：

输入一个正整数 n，求 1 到 n 中所有能被 3 整除的数的平方和。例如输入 `10`，输出 `126`, （$3^2 + 6^2 + 9^2$） 。

```cpp
#include <iostream>
using namespace std;

int main() {
    int n, total = 0;
    cin >> n;
    for (int i = 1; i <= n; i++) {
        if (i % 3 == 0) {
            total += i * i;
        }
    }
    cout << total << endl;
    return 0;
}
```

下面的 Python 代码只留下核心的一行 `total = ___`，其余部分已经写好并锁定。请 **只修改这一行** ，用列表推导式或生成器表达式配合 `sum()` 完成同样的计算：

<div class="py-run" data-py-run data-title="思考题：只改核心行" data-py-editable="2" data-py-input="10;5;100" data-py-answer>
<script type="text/x-python">
n = int(input())
total = ___
print(total)
</script>
<script type="text/x-python" data-py-answer>
n = int(input())
total = sum(i * i for i in range(1, n + 1) if i % 3 == 0)
print(total)
</script>
</div>

提示：`range(1, n + 1)` 依次给出 1 到 n，筛选条件写在推导式或生成器表达式的 `if` 后面；`sum()` 会把产生的平方累加起来。

