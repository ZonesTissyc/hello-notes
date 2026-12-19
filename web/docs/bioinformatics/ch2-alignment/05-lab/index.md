---
comment_id: bioinformatics-lab
---

# 2.5　比对实验

还记得第一节里两个相邻的 A 吗？当时我们说，两种排法都能解释观察到的差别。电脑却只显示一份答案。这次可以用电脑来检验你写在纸上的答案。如果字母排得和屏幕上不同，但你核算出的分数和程序算出的最高分相同，那么两份答案都有道理。

下面已经放好了第一节的两条序列。界面里的序列 A 对应甲，序列 B 对应乙，初次打开时显示全局比对的结果。结果有三行，上下两行是排好的序列，中间的竖线连着相同的碱基，小点表示上下两个碱基不同。横线是为比对留出的缺口。读到坐标“第 2–6 位”时，首尾两位都算在内，缺口不占原序列的编号。点示例按钮会同时载入该题的序列和分值，比对方式由你选择。

<noscript><p>启用浏览器的 JavaScript 即可运行实验。也可以在<a href="../03-algorithms/index.html">2.3　全局比对（NW）</a>跟着示例手算矩阵。</p></noscript>

<div class="seq-lab" id="alignment-lab">
  <form id="alignment-form" class="seq-panel">
    <div class="seq-panel-heading">
      <h2>1. 设置输入</h2>
      <div class="seq-presets" aria-label="示例序列">
        <button type="button" data-example="gap">两份测序记录</button>
        <button type="button" data-example="lecture">两端错配</button>
        <button type="button" data-example="motif">共有片段</button>
        <button type="button" data-example="zero">全是错配</button>
      </div>
    </div>
    <div class="seq-inputs">
      <label for="sequence-a">序列 A <small>矩阵行</small><input id="sequence-a" type="text" value="GACTA" spellcheck="false" autocomplete="off" aria-describedby="sequence-help" required></label>
      <label for="sequence-b">序列 B <small>矩阵列</small><input id="sequence-b" type="text" value="GCTA" spellcheck="false" autocomplete="off" aria-describedby="sequence-help" required></label>
    </div>
    <p id="sequence-help" class="seq-hint">每条序列填 1–20 个碱基，只用 A、C、G、T。大小写都可以，空白会自动忽略。</p>
    <div class="seq-options">
      <fieldset class="seq-modes">
        <legend>比对方式</legend>
        <label><input type="radio" name="alignment-mode" value="global" checked> 全局（NW）</label>
        <label><input type="radio" name="alignment-mode" value="local"> 局部（SW）</label>
      </fieldset>
      <div class="seq-scores">
        <label for="score-match">匹配<input id="score-match" type="number" value="2" min="1" max="20" required></label>
        <label for="score-mismatch">错配<input id="score-mismatch" type="number" value="-1" min="-20" max="0" required></label>
        <label for="score-gap">缺口<input id="score-gap" type="number" value="-2" min="-20" max="-1" required></label>
      </div>
      <button class="seq-run" type="submit">计算比对</button>
    </div>
    <p id="alignment-status" class="seq-hint" role="status"></p>
  </form>

  <section class="seq-panel" aria-labelledby="alignment-result-heading">
    <div class="seq-panel-heading">
      <h2 id="alignment-result-heading">2. 阅读比对结果</h2>
      <output id="alignment-score" class="seq-badge"></output>
    </div>
    <p id="alignment-summary" class="seq-hint"></p>
    <pre class="seq-aligned" id="alignment-output" aria-label="对齐后的序列"></pre>
  </section>

  <section class="seq-panel" aria-labelledby="matrix-heading">
    <div class="seq-panel-heading">
      <h2 id="matrix-heading">3. 查看矩阵与回溯</h2>
    </div>
    <div id="lab-matrix">
      <div id="alignment-matrix" class="seq-matrix-scroll"></div>
      <div class="seq-inspector" id="alignment-cell" aria-live="polite"></div>
    </div>
    <div class="seq-trace-footer">
      <div class="seq-trace-actions" aria-label="回溯控制">
        <button id="trace-reset" type="button">回到起点</button>
        <button id="trace-next" type="button">下一步</button>
        <button id="trace-all" type="button">显示全路径</button>
      </div>
      <p class="seq-hint" id="trace-status" aria-live="polite"></p>
      <p class="seq-hint">青色格子连成回溯路径。用方向键可以在已填的格子间移动。</p>
    </div>
  </section>
</div>

## 同分时，另一种排法去了哪儿？

把甲改成 `GAACT`，乙改成 `GACT`，选择全局，使用匹配 +2、错配 −1、缺口 −2。算之前，先在纸上写出你认为可行的两种排法，再点「计算比对」。如果屏幕上的横线和你画的位置不同，先数一数两份答案里各有几处匹配、几个缺口。这个比较比单独对照横线的位置更能说明你是否算对。

??? question "两份答案怎样核对？"
    上排都是 GAACT，下排写成 `G-ACT` 或 `GA-CT` 都能让四个字母匹配，得 6 分。乙只有四个碱基，每个最多贡献 2 分，又至少需要一个缺口，所以最高只能拿到 6 分。这个程序在方向同分时依次优先选左上、上方、左方，给出其中一条路线。

## 同一对序列，为什么给了两个坐标范围？

载入「两端错配」，先做全局比对。用纸遮住结果的第一列和最后一列，算算遮住的这两列一共扣了几分。现在改选局部，点「计算比对」，看刚才留下的字母是不是恰好落在程序给的区段里。想知道它从哪一格开始往回走，可以在矩阵下方点「回到起点」，再点「下一步」。

??? question "核对坐标和分数"
    全局排法是 `CAAT-TGA` 对 `GAATCTGC`，得 27 分。首尾各有一次错配，合计扣 10 分。局部排法是 `AAT-TG` 对 `AATCTG`，保留五个匹配和一个缺口，得 37 分。这一段占甲的第 2–6 位、乙的第 2–7 位。得分最高的格子是 `F[6,7]`，从那里往回走，到 `F[1,1]` 就把这段用完了。

再试一次「全是错配」。甲只有 A，乙只有 T。选局部比对时，结果是 0，回溯也找不出一段值得留下的序列。改成全局，所有字母都得排进去，四列错配共得 −4 分。这两个结果分别回答了“有没有一段值得比”和“如果全比完，最好能得多少分”。

## 自己设计一次能改变结果的实验

在全局模式输入甲 `AC`、乙 `CA`，把匹配设为 2、错配设为 −1。要让两个 C 对上，两端就得各留一个缺口。试着选两个不同的缺口罚分，让这套排法一次胜过直接对齐、另一次输给直接对齐。先写下预测再按计算，才看得出究竟是哪一项改变了答案。

??? question "一组可用的分值"
    直接把 AC 和 CA 上下对齐，两列都是错配，恒得 −2 分。用两个缺口换一个匹配时，若每个缺口扣 1 分，总分是 0，多得 2 分。如果每个缺口扣 3 分，总分是 −4，直接对齐胜出。恰好每个扣 2 分时，两种办法打平。

如果想知道程序遇到同分时具体执行了哪一行，下一节可以在完整代码里找到这个决定。[2.6　算法实现](../06-implementation/index.md)
