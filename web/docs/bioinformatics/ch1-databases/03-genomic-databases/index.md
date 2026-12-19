---
comment_id: bioinformatics-genomic-databases
---

# 1.3　基因组、读段与变异

看见“这个物种已经测序”时，可以接着问三件事。能不能拿到读段重新分析？这些读段拼成了哪一版基因组？有没有人把个体之间的差异整理成可查询的记录？这三个问题对应三种不同的数据。重新做组装要读段，比较基因坐标要组装和注释，查询一个已知变异则要变异记录。

## 从项目追到原始读段

论文通常会给一个项目编号。**BioProject** 说明项目研究什么，收录了哪些相关数据。**BioSample** 记录被测材料的信息，例如物种、组织和采集条件。**SRA** 中的 Experiment 描述测序文库和平台，Run 对应具体的测序数据。沿着这条关系找，能确认两份文件是否来自同一个样本，也能把处理组和对照组区分开。国家基因组科学数据中心的 **GSA** 同样归档原始测序数据。[NCBI SRA 的记录层级](https://www.ncbi.nlm.nih.gov/sra/docs/submitmeta/) · [GSA 数据库](https://ngdc.cncb.ac.cn/gsa/)

下载时，先从运行列表选定 Run 编号，保存编号列表和样本信息表，再按这些编号获取对应数据。常用的 **FASTQ** 同时保存每条读段的字母和每个碱基的质量。质量值能帮助你判断哪些差异可能来自读错。

自己产生的数据也可以按这个关系归档。以公开提交到 NCBI 为例，先准备项目与样本描述，原始读段交给 SRA，组装好的核酸序列则按 GenBank 的入口提交。假如三株水稻各测了两次，设计数据表时可以给三株样本各一个稳定编号，再用六条运行记录分别指回来源样本。以后用编号查数据，就能把每份文件跟原来的实验条件对应起来。[NCBI 数据提交入口](https://submit.ncbi.nlm.nih.gov/)

## 已经拼好的基因组怎样选

把读段拼起来，得到**基因组组装**。在 NCBI Datasets 或 Ensembl 里查物种时，要看物种、品种或菌株、组装级别及版本。同一个物种可能有多个组装。同一段序列在新版上也可能移动到另一处，染色体坐标要和版本一起使用。下载用于分析的整套文件时，基因组 FASTA 和基因注释 GFF3 应配同一个组装版本。NCBI 的组装登录号以 `GCA_` 开头的来自 GenBank，以 `GCF_` 开头的属于 RefSeq。[NCBI Datasets 基因组下载指南](https://www.ncbi.nlm.nih.gov/datasets/docs/v2/how-tos/genomes/download-genome/) · [Ensembl 基因组浏览器](https://www.ensembl.org/)

读到数据类型缩写时，也可以用“输入是什么，产物是什么”来区分。**WGS** 指全基因组鸟枪法得到的组装数据。**EST** 是转录产物经反转录后测得的短序列标签，**TSA** 往往是把转录组读段组装成序列的结果。**TPA** 是第三方利用公开序列证据提交的组装或注释。早期基因组项目还常见 **GSS**（用于初步探查基因组的序列片段）、**STS**（可作为定位标记的短序列）和 **HTGS**（高通量基因组测序阶段的序列）。遇到这些词，先认清记录来自哪一步，再决定拿来做什么。[GenBank 数据类型](https://www.ncbi.nlm.nih.gov/genbank/)

## 组装长度一样，为什么还可能选不同版本

组装碎片常从长到短排列，再沿着这个顺序把长度加起来。累计长度第一次达到总组装长度的一半时，刚加进去的那条有多长，这就是 **N50**。假设四条 contig 长 6、4、3、1 kb，总长 14 kb，累加到第二条才达到一半，所以 contig N50 是 4 kb。比较时先看统计用的是 **contig**（连续拼出的序列）还是 **scaffold**（把 contig 按推定顺序连在一起，期间可以有空段）。N50 能描述组装有多连续，具体位置是否拼对或预期基因是否齐全，还需要单独看证据。[NCBI 组装指标说明](https://www.ncbi.nlm.nih.gov/datasets/docs/v2/reference-docs/data-reports/genome-assembly/)

想从 GFF3 注释中定位某个基因，先核对第一列的序列编号，再看第三列是什么特征、第四和第五列的起止位置、第七列的链方向。GFF3 的起止坐标从 1 起算，两端都包含。比如 `100–149` 共 50 个碱基。Python 列表和字符串切片从 0 起算，且右端不取，因此同一段要写成 `sequence[99:149]`。坐标问题常出在正负链或起止位置，一旦输出长度差一位，有必要先查转换规则。[NCBI GFF3 字段说明](https://www.ncbi.nlm.nih.gov/datasets/docs/v2/reference-docs/file-formats/annotation-files/about-ncbi-gff3/)

## 变异库记录了什么

假如你怀疑某个位置在人群中有 A 和 G 两种形式，可以到 **dbSNP** 查单核苷酸变异或较小的插入、缺失，并记录 `rs` 编号及它在哪版参考上定位。如果研究的是一大段倒位、重复或缺失，通常从 **dbVar** 查起。研究水稻品种间的变异时，可以选用面向水稻的 **RiceVarMap**。非编码 RNA 则常到 **RNAcentral** 查询，需要看 RNA 家族或保守结构时可继续查 **Rfam**。[NCBI 变异资源](https://www.ncbi.nlm.nih.gov/guide/variation/) · [RiceVarMap](https://ricevarmap.ncpgr.cn/v2/) · [RNAcentral](https://rnacentral.org/) · [Rfam](https://rfam.org/)

??? question "下载了一份序列，怎样确认可以复用？"
    先说清它是原始读段、组装还是某个转录本。再找它的物种或样本来源、登录号与版本。如果需要用染色体坐标，核对组装版本，并确认下载的注释与这版组装相配。

如果要追查一个编码基因产生的蛋白质，接下来要换到蛋白质资源里看序列、功能与结构。[1.4　蛋白质与结构数据库](../04-protein-databases/index.md)
