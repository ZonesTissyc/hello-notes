---
comment_id: bioinformatics-implementation
---

# 2.6　算法实现

现在要写一个函数，输入两条序列和三项分值，输出最高分，以及排好的两行字母。可以先拿上节算例约定好怎样才算程序写对了。输入甲 `CAATTGA`、乙 `GAATCTGC`，使用匹配 +8、错配 −5、缺口 −3，全局结果应该是 27 分。同一对序列改做局部比对，应该得到 37 分。这样运行程序时，有两份可以手工核对的答案。

## 一张表存分数，另一张表存方向

手算时，我们曾在格子里写一个分数，旁边再画一个箭头。代码把这两样东西分别存在 `scores` 和 `moves` 里。算到第 i 行、第 j 列，一边的末尾字母是 `a[i-1]`，另一边是 `b[j-1]`。这里减 1 是因为表里的 0 行代表“一个字母也没用”，而字符串下标 0 已经指向第一个字母。试着取 i = j = 1，就能看见这一步比的确实是两个开头字母。

`diagonal`、`up` 和 `left` 是三种末列分别能得的总分。选中的方向分别记作 D、U、L，S 表示可以停止。三项同分时，两种语言的程序都优先挑左上，其次向上，最后向左。这解释了为什么网页实验和代码示例每次都给出同一条路径，也解释了为什么有时你在纸上得到另一个同分解。

## 为什么要把字母倒过来？

以上节算例的全局排法为例，从右下角往回找，最先遇见的是末尾的 A 对 C。程序此时只能先把 A 和 C 分别记到各自的临时结果里，接下来才找回它们前面的 G 对 G。一直走回去，记录的次序正好和实际阅读顺序相反，所以返回之前要把两行都倒过来。局部模式走法相同，只是从全表最高分开始，遇到记为 S 的格子就停止。

下面两种语言的完整程序都先调用 `fill_matrix` 填表，再由 `align` 沿方向还原字母。复制任意一个版本即可运行，C++ 使用 C++17 或更新的标准，Python 使用 Python 3。

=== "C++"

    ```cpp
    #include <algorithm>
    #include <iostream>
    #include <string>
    #include <string_view>
    #include <tuple>
    #include <utility>
    #include <vector>

    auto fill_matrix(std::string_view a, std::string_view b, bool local,
                     int match, int mismatch, int gap) {
        const int m = static_cast<int>(a.size());
        const int n = static_cast<int>(b.size());
        std::vector scores(m + 1, std::vector<int>(n + 1, 0));
        std::vector moves(m + 1, std::vector<char>(n + 1, 'S'));
        int end_i = local ? 0 : m;
        int end_j = local ? 0 : n;

        if (!local) {
            for (int i = 1; i <= m; ++i) {
                scores[i][0] = i * gap;
                moves[i][0] = 'U';
            }
            for (int j = 1; j <= n; ++j) {
                scores[0][j] = j * gap;
                moves[0][j] = 'L';
            }
        }

        for (int i = 1; i <= m; ++i) {
            for (int j = 1; j <= n; ++j) {
                const int pair = a[i - 1] == b[j - 1] ? match : mismatch;
                const int diagonal = scores[i - 1][j - 1] + pair;
                const int up = scores[i - 1][j] + gap;
                const int left = scores[i][j - 1] + gap;
                const int best = std::max({diagonal, up, left});
                if (local && best <= 0) continue;

                scores[i][j] = best;
                if (best == diagonal) {
                    moves[i][j] = 'D';
                } else if (best == up) {
                    moves[i][j] = 'U';
                } else {
                    moves[i][j] = 'L';
                }
                if (local && best > scores[end_i][end_j]) {
                    end_i = i;
                    end_j = j;
                }
            }
        }
        return std::make_tuple(std::move(scores), std::move(moves), end_i, end_j);
    }

    auto align(std::string_view a, std::string_view b, bool local,
               int match = 2, int mismatch = -1, int gap = -2) {
        auto [scores, moves, i, j] = fill_matrix(a, b, local, match, mismatch, gap);
        const int score = scores[i][j];
        std::string aligned_a, aligned_b;

        while (moves[i][j] != 'S') {
            const char move = moves[i][j];
            if (move == 'D') {
                aligned_a.push_back(a[--i]);
                aligned_b.push_back(b[--j]);
            } else if (move == 'U') {
                aligned_a.push_back(a[--i]);
                aligned_b.push_back('-');
            } else {
                aligned_a.push_back('-');
                aligned_b.push_back(b[--j]);
            }
        }

        std::reverse(aligned_a.begin(), aligned_a.end());
        std::reverse(aligned_b.begin(), aligned_b.end());
        return std::make_tuple(score, std::move(aligned_a), std::move(aligned_b));
    }

    int main() {
        const std::string_view a = "CAATTGA";
        const std::string_view b = "GAATCTGC";

        for (bool local : {false, true}) {
            const auto [score, aligned_a, aligned_b] = align(a, b, local, 8, -5, -3);
            std::cout << (local ? "Local" : "Global") << " score: " << score << '\n';
            if (local && score == 0) {
                std::cout << "No positive-scoring local alignment.\n";
            } else {
                std::cout << aligned_a << '\n' << aligned_b << '\n';
            }
        }
    }
    ```

=== "Python"

    ```python
    def fill_matrix(a, b, local, match, mismatch, gap):
        m, n = len(a), len(b)
        scores = [[0] * (n + 1) for _ in range(m + 1)]
        moves = [["S"] * (n + 1) for _ in range(m + 1)]
        end_i, end_j = (0, 0) if local else (m, n)

        if not local:
            for i in range(1, m + 1):
                scores[i][0], moves[i][0] = i * gap, "U"
            for j in range(1, n + 1):
                scores[0][j], moves[0][j] = j * gap, "L"

        for i in range(1, m + 1):
            for j in range(1, n + 1):
                pair = match if a[i - 1] == b[j - 1] else mismatch
                diagonal = scores[i - 1][j - 1] + pair
                up = scores[i - 1][j] + gap
                left = scores[i][j - 1] + gap
                best, move = max(
                    (diagonal, "D"), (up, "U"), (left, "L"),
                    key=lambda candidate: candidate[0],
                )
                if local and best <= 0:
                    continue

                scores[i][j], moves[i][j] = best, move
                if local and best > scores[end_i][end_j]:
                    end_i, end_j = i, j

        return scores, moves, end_i, end_j


    def align(a, b, local, match=2, mismatch=-1, gap=-2):
        scores, moves, i, j = fill_matrix(a, b, local, match, mismatch, gap)
        score = scores[i][j]
        aligned_a, aligned_b = [], []

        while moves[i][j] != "S":
            move = moves[i][j]
            if move == "D":
                aligned_a.append(a[i - 1])
                aligned_b.append(b[j - 1])
                i -= 1
                j -= 1
            elif move == "U":
                aligned_a.append(a[i - 1])
                aligned_b.append("-")
                i -= 1
            else:
                aligned_a.append("-")
                aligned_b.append(b[j - 1])
                j -= 1

        return score, "".join(reversed(aligned_a)), "".join(reversed(aligned_b))


    if __name__ == "__main__":
        a, b = "CAATTGA", "GAATCTGC"

        for local in (False, True):
            score, aligned_a, aligned_b = align(a, b, local, 8, -5, -3)
            mode = "Local" if local else "Global"
            print(f"{mode} score: {score}")
            if local and score == 0:
                print("No positive-scoring local alignment.")
            else:
                print(aligned_a)
                print(aligned_b)
    ```

## 用输出核对自己的程序

```text
Global score: 27
CAAT-TGA
GAATCTGC
Local score: 37
AAT-TG
AATCTG
```

如果分数对、两行字母的前后顺序却恰好颠倒了，可以先查回溯结束时是否翻转了两行。如果上节算例的局部分数算成 32，看看取分数时是否直接取了右下角。右下角代表以两条序列的末尾结束，上节算例的最高分其实在它左上方。带着具体的格子检查，比把两层循环从头读一遍容易得多。

两层循环也告诉我们手算为什么很快就跟不上。两条序列各长 1,000 位时，就有 100 万个内部格要填。一般地，长度为 m 和 n 时，时间和这个版本的存储量都是 `O(mn)`。如果只需要分数，可以把短序列写在列上，只保留上一行和当前行，存储量降到 `O(min(m,n))`。这里保留了整张方向表，因为我们的输出还包括字母的排法。

本章全局与局部比对分别对应 [Needleman 与 Wunsch 的论文](https://pubmed.ncbi.nlm.nih.gov/5420325/) 和 [Smith 与 Waterman 的论文](https://pubmed.ncbi.nlm.nih.gov/7265238/)。
