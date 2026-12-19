---
comment_id: bioinformatics-alignment
---

# 2.1　双序列比对基础

假设你在比较两个水稻品种，想知道它们的同一个基因有没有差别。实验室测了这个基因里的一小段 DNA，给你两份记录，每个品种一份。记录上用 A、C、G、T 表示四种碱基，字母的顺序就是碱基在 DNA 上的顺序。两份记录都从这段 DNA 的同一端开始读。现在要在实验报告里写清楚，两个品种在哪个位置有差别，这个位置前后的序列又有多少是相同的。

真实的记录要长得多，为了能用眼睛看清，这里用两条编出来的短序列。甲的记录是 **GACTA**，乙的是 **GCTA**。如果从左边开始，一位一位核对，只有开头的 G 相同。第二位是 A 对 C，第三位是 C 对 T，第四位是 T 对 A，最后甲还剩一个 A。照这样记，仿佛从第二位起，两份样本处处都有差别。可你再读一遍就会发现，两条记录的末尾明明都是 **CTA**。为什么逐位比较连这三个相同的字母也没认出来？

## 两行字母该怎样排在一起

用手暂时遮住甲的第二个字母 A，余下的四个字母恰好就是乙的 GCTA。一个字母就能解释刚才看到的好几处差异。甲的 A 在乙里没有对应的碱基，从 C 开始，两条记录又能一一对上。要把这个想法画出来，只需在乙的 G 和 C 之间留出一个空位。下图把甲写在上排、乙写在下排。横线占的那个空位叫作**缺口**。沿着下排读，跳过横线，读到的仍然是乙原来的四个字母。

<figure class="seq-alignment" role="img" aria-label="甲为 G A C T A，乙为 G、缺口、C T A。四对相同的碱基用竖线连接。">
  <div class="seq-alignment-column seq-alignment-match"><span>G</span><span>G</span></div>
  <div class="seq-alignment-column"><span>A</span><span class="seq-alignment-gap">−</span><small>缺口</small></div>
  <div class="seq-alignment-column seq-alignment-match"><span>C</span><span>C</span></div>
  <div class="seq-alignment-column seq-alignment-match"><span>T</span><span>T</span></div>
  <div class="seq-alignment-column seq-alignment-match"><span>A</span><span>A</span></div>
</figure>

回到实验报告，我们可以写下“两份序列的 G 和末尾的 CTA 都能对上，甲在 G 和 C 之间还多一个 A”。同学看着图，就能逐个核对这句话。像这样把两条序列的对应位置排在一起比较，就叫作**两序列比对**。至于这个差别的来历，甲这一支曾经增加过一个 A，或者乙这一支曾经丢失过一个 A，都能形成今天看到的样子。要判断变化发生在哪一支，还需要祖先状态的线索。

## 有些差别能找出来，位置却定不准

把例子稍微改一下。假如甲是 **GAACT**，乙是 **GACT**，你仍然能看出甲在 G 和 C 之间多一个 A。可是这次甲有两个相邻的 A。乙的那个 A 究竟该和第一个对齐，还是和第二个对齐？把乙写成 `G-ACT` 或 `GA-CT`，两种排法都是四处相同、一处缺口。即使程序只打印了第一种，第二种也同样说得通。

这两个例子留下了一个值得继续追问的问题。面对很短的序列，我们凭眼睛就能认出末尾的 CTA，也能发现两个 A 带来的歧义。等序列长到几百位，可选的排法多起来，要用什么标准判断一种排法比另一种好，又怎样知道还有没有同样好的答案？下一节先用纸笔比较同一对序列的几种排法。[2.2　比对评分规则](../02-scoring/index.md)
