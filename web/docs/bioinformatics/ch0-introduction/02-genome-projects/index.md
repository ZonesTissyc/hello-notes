---
comment_id: bioinformatics-genome-projects
---

# 0.2　HGP 与 ENCODE

想知道一段人类 DNA 在哪个位置，首先得有一份大家都能使用的参考序列。**人类基因组计划（Human Genome Project，HGP）**从 1990 年启动，到 2003 年宣布完成。研究人员在 2001 年发表了人类基因组草图，随后继续补足和校正。计划还推动了遗传图谱、测序技术和数据公开，让不同团队能在同一份参考序列上标记各自的发现。[NHGRI 人类基因组计划时间线](https://www.genome.gov/human-genome-project/timeline)

测序仪只能读出一段段 DNA。要得到基因组，必须知道这些片段本来排在哪里。公共计划采用的主要做法是先给较大的 DNA 克隆定位，再逐个测序和拼接。Celera 采用了全基因组鸟枪测序策略，把来自全基因组的许多短读段交给计算机寻找重叠、拼回较长的序列。两种策略都要组装，只是把确定大致位置这一步放在不同阶段。[NHGRI 人类基因组计划时间线](https://www.genome.gov/human-genome-project/timeline)

参考序列也有后续版本。2003 年公布的序列覆盖了绝大部分基因所在区域，一些重复程度很高的区域仍留下缺口。2022 年，端粒到端粒联盟（T2T）利用长读长等数据发布了基本无缺口的人类基因组组装。以后你在一篇文章里看到某个变异的染色体坐标，还要记录它用的是哪一版参考组装，才能准确找到同一个位置。[NHGRI 对 T2T 组装的介绍](https://www.genome.gov/about-nhgri/Director/genomics-landscape/april-7-2022-the-human-genome-sequence-is-now-complete)

## ENCODE 怎样给参考序列加上功能信息

读完参考序列，就能知道一个位置写的是 A、C、G 还是 T。接下来的问题是，细胞会怎样使用这一段 DNA？例如，一个区域是否会被转录成 RNA，某个蛋白质是否结合到这里，这一段染色质在特定细胞里是否容易接近？**ENCODE**（Encyclopedia of DNA Elements）于 2003 年启动，用多种实验在参考基因组上标注这些活动。查阅条目时，应同时看坐标、细胞或组织、实验类型。[ENCODE 试点项目](https://www.genome.gov/Funded-Programs-Projects/ENCODE-Project-ENCyclopedia-Of-DNA-Elements/pilot)

同一段 DNA 在两种细胞里可能得到不同结果。比如在一种细胞里能测到转录信号，换一种细胞信号就很弱。2012 年 ENCODE 论文报告的约 80% 指在至少一种受测细胞中，检测到了至少一种指定的 RNA 或染色质相关生化活动。要认定其中哪一段对细胞的某项功能有实际影响，还可以进一步做扰动实验，看改变这一段之后发生什么。[ENCODE 2012 年论文](https://www.nature.com/articles/nature11247)

## 怎样读一条功能注释

假设浏览器里某个基因附近有两条实验轨道。RNA-seq 在这里测到了 RNA，说明这一段在该样本里有转录产物。ATAC-seq 则会标出相对容易接近的染色质区域。两条轨道在同一组织里都出现信号，可以让研究者把附近区域列为进一步研究的候选。如果要判断它具体调控哪个基因，还要看更直接的证据，例如改变这段区域后哪些基因的表达发生了变化。查记录时，依次对齐组装版本、组织来源和实验类型，才知道两条轨道能不能一起解释。[ENCODE 第三阶段的实验与结果](https://www.nature.com/articles/s41586-020-2493-4)

回头看两个计划。HGP 提供参考序列，ENCODE 把不同细胞中的活动证据标到序列上。如果问题是某种变异会不会影响特定组织里的基因表达，你需要同时用到变异坐标、表达数据和对应组织的功能证据。下一节会用这种思路来选分析方法。[0.3　研究问题与方法](../03-bioinformatics-methods/index.md)
