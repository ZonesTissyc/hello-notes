---
comment_id: bioinformatics-nucleotide-databases
---

# 1.2　核酸记录与序列格式

你在论文里遇到一条酵母 DNA 序列，标着 **U49845.1**。如果只想把字母交给比对程序，可以下载 FASTA。如果想知道哪一段编码蛋白质，或条目引用了哪些论文，就得打开带注释的完整记录。一个数据库条目可以用不同格式呈现，关键是你要从它里面保留哪些信息。

## GenBank、ENA 和 DDBJ

GenBank 由美国 NCBI 维护，ENA 由欧洲 EMBL-EBI 维护，DDBJ 由日本国立遗传学研究所维护。三方通过 **INSDC** 合作交换核酸序列数据。研究者提交的公开记录，可以让不同地区的用户通过各自的入口查找。拿着已知登录号时，优先用编号检索。只有基因名时，加上物种，并在结果中核对分子类型和序列版本。[INSDC 成员与归档范围](https://www.insdc.org/)

**RefSeq** 是 NCBI 建立的参考序列资源。以人类 TRPV1 为例，`NM_080704.4` 是一个参考 mRNA，`NP_542435.2` 是它对应的蛋白质。两条记录关联同一个基因，但一种用核苷酸表示，另一种用氨基酸表示。准备输入比对程序时，记得先选定要比较的是哪类分子。[RefSeq 介绍](https://www.ncbi.nlm.nih.gov/refseq/about/) · [TRPV1 的参考序列列表](https://www.ncbi.nlm.nih.gov/gene/7442/)

## 读一条 GenBank 注释记录

打开 NCBI 的 GenBank 示例。首页显示这是一段长 5,028 bp 的酿酒酵母 DNA。想复用它，可以从上往下核对以下几处。[NCBI 的 U49845.1 示例](https://www.ncbi.nlm.nih.gov/genbank/samplerecord/)

<div class="seq-score-table" markdown="1">

| 字段 | 读到什么 |
| --- | --- |
| `LOCUS`、`DEFINITION` | 先确认序列长度、分子类型，再读内容简介。 |
| `ACCESSION`、`VERSION` | `U49845` 是登录号，`U49845.1` 还指定了序列版本。碱基序列改变时，版本号会递增。 |
| `SOURCE`、`ORGANISM`、`REFERENCE` | 核对物种，找该记录引用的论文或直接提交的信息。 |
| `FEATURES` | 查已注释的基因、编码序列（CDS）和坐标。例中的 AXL2 编码区标为 `687..3158`。 |
| `ORIGIN` | 查看记录的核酸序列。显示用的行号、空格和末尾的 `//` 属于文件排版。 |

</div>

同一条记录里，REV7 的 CDS 写成 `complement(3300..4037)`。这意味着它在所列序列的互补链上。要取得按编码方向写出的核酸序列，需要取出这段的反向互补。ENA 的带注释文本用另一套字段名，如 `ID`、`AC`、`FT` 和 `SQ`，同样可以追查编号、注释和序列。[NCBI 对特征坐标的说明](https://www.ncbi.nlm.nih.gov/genbank/samplerecord/#FeaturesB) · [ENA 技术文档](https://ena-docs.readthedocs.io/)

## CDS 和外显子怎样读

对含内含子的基因，数据库通常会分别标注转录本和编码区。一个成熟 mRNA 可以有 5′ 和 3′ 非翻译区，`CDS` 标出的才是供翻译的区段。注释中看到 `join(100..149,300..399)`，表示按指定顺序拼接两个区间，它们中间的碱基不属于该特征。若外层是 `complement(...)`，还要按互补链的方向解释整个特征。这样的编号是该记录里的位置。要拿它去和另一份注释文件核对，先检查两者使用的参考序列及坐标规则。[NCBI 的 GenBank 特征坐标说明](https://www.ncbi.nlm.nih.gov/genbank/samplerecord/)

## 什么时候下载 FASTA

FASTA 的一条记录由以 `>` 开头的描述行和后续序列行组成。一个文件能装多条，每条都从一个新的 `>` 开始。下面是两条教学用短序列，拿来就能练习比对。换用真实序列时，描述行里最好保留原登录号。

```fasta
>rice_sample_A
GACTA
>rice_sample_B
GCTA
```

要比对，通常只需要 FASTA 中的字母和编号。研究问题涉及外显子、链方向或论文出处时，应同时保存带注释的记录。想批量读取注释和交叉链接，可以继续看同一条记录怎样用 XML 和 JSON 表示。如果想从测序仪最初读出的片段做起，就要另找读段和质量信息。[U49845.1 的 FASTA](https://www.ncbi.nlm.nih.gov/sviewer/viewer.fcgi?id=U49845.1&db=nuccore&report=fasta&retmode=html) · [1.6　数据存储与交换格式](../06-database-formats/index.md) · [1.3　基因组、读段与变异](../03-genomic-databases/index.md)
