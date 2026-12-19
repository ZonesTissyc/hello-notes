---
comment_id: bioinformatics-entrez-search
---

# 1.7　Entrez 综合检索

在网站上直接搜 `TRPV1`，会同时看见基因、核酸、蛋白质和文献。你的任务可能是找人类基因的一个转录本及其翻译产物，再判断找到的三维结构能不能与它放在同一个报告里。先选数据库、再用字段缩小范围、最后跟链接换到另一种记录，能回答这几个问题。这正是 **Entrez** 综合检索的用途。[NCBI E-utilities 介绍](https://www.ncbi.nlm.nih.gov/books/NBK25497/)

## 全库搜索和单库搜索怎么选

刚接触一个名字时，可以用 NCBI 的总搜索查看各数据库有哪些结果。进入 **Gene** 后，加 `[Organism]` 只查人类，再打开 Gene ID 为 7442 的记录。下面第一行可以在 Gene 搜索。第二行应在 **Nucleotide** 搜索，用带版本的登录号直接指定序列。两条搜索式使用的是各自数据库的字段。

```text
TRPV1[Gene Name] AND "Homo sapiens"[Organism]
NM_080704.4[Accession]
```

`AND` 同时满足两个条件，`OR` 允许同义词任选其一，`NOT` 排除指定条件。比如搜论文时，你想让“TRPV1”和“vanilloid receptor 1”任一个出现，同时要求涉及冷冻电镜。先用括号圈住同义词，再与方法名相交。打开 PubMed 的 Advanced 页面，还能看系统把检索词翻译成了哪些字段和主题词，再按需要修正。[NCBI Gene 7442](https://www.ncbi.nlm.nih.gov/gene/7442/) · [PubMed 检索帮助](https://pubmed.ncbi.nlm.nih.gov/help/)

```text
(TRPV1[Title/Abstract] OR "vanilloid receptor 1"[Title/Abstract])
AND ("cryo-EM"[Title/Abstract] OR "electron cryo-microscopy"[Title/Abstract])
```

关于主题研究，可以试用 PubMed 的 **MeSH**，把同一个主题的不同叫法归在一起。对于还未完成主题词标引的新记录，则可以补上题名和摘要检索。查询某个物种时，**NCBI Taxonomy** 提供正式学名和分类编号，例如 `9606` 是人的 Taxonomy ID。分类编号还能帮你确认多个数据库里的记录是否写了同一个物种。[PubMed 关于 MeSH 与检索转换的说明](https://pubmed.ncbi.nlm.nih.gov/help/) · [人类分类条目](https://www.ncbi.nlm.nih.gov/Taxonomy/Browser/wwwtax.cgi?id=9606)

## 按关联追踪证据

打开 Gene 7442 后，找到 RefSeq 中的一组相互对应的记录。这里的人类转录本是 `NM_080704.4`，对应蛋白是 `NP_542435.2`。在记录中沿链接走，是按已有的条目关系查找。搜索名称相似的结果时，仍要自己核对物种、分子类型与版本。第 1.4 节的 `3J5P` 明确来自大鼠，这一步正好留给你练习核对。[人类 TRPV1 的 Gene 条目](https://www.ncbi.nlm.nih.gov/gene/7442/) · [NCBI Protein 的 NP_542435.2 条目](https://www.ncbi.nlm.nih.gov/protein/NP_542435.2) · [PDB 3J5P](https://www.rcsb.org/structure/3J5P)

查找类似序列和查找已建立的数据库链接，回答的问题也不同。沿着 RefSeq 的链接能追溯哪一条蛋白对应哪一个转录本。拿一条未知序列去搜 BLAST，得到的是给定打分和搜索条件下的相似结果。两份数据是否来自同一个基因、能不能沿用对方的注释，需要再看序列覆盖范围、物种及证据。

## 要反复运行的检索怎样记录下来

重复做同一项检索时，把数据库名、检索式、日期和返回的编号一起存下来。需要批量复现时，可以用 **E-utilities**。ESearch 返回符合条件的数据库内部编号，EFetch 按编号取得完整记录，ELink 查不同记录之间的链接。比如已知 PMID 24305160，可以直接取 PubMed 记录的 XML。要取得另一条记录，把参数里的数据库和编号替换成对应值。[NCBI E-utilities 使用说明](https://www.nlm.nih.gov/dataguide/eutilities/how_eutilities_works.html) · [打开这条 PubMed XML 记录](https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi?db=pubmed&id=24305160&retmode=xml)

如果起初不知道该用哪个库，可以在 **Database Commons** 按生物类别、资源描述或用途找到候选数据库。还可以查 Nucleic Acids Research 的数据库专辑，确认资源覆盖哪些物种、接受哪类查询、采用什么证据。[Database Commons](https://ngdc.cncb.ac.cn/databasecommons/) · [NAR 数据库专辑](https://academic.oup.com/nar/)

??? question "有一条未知 DNA 序列时，该用哪种查法？"
    如果已知它的登录号，先查对应的核酸条目。只知道来源或大致名称，可以用 Entrez 的字段缩小候选范围。如果手里只有碱基序列而没有名字和编号，就用核酸序列相似性搜索，之后打开候选条目核对命中所在的区段、物种和注释。

下一章从两条序列已经找齐的地方继续。我们会看给定两串字母和一套评分规则后，究竟怎样找出最合适的对应关系。[2.1　双序列比对基础](../../ch2-alignment/01-alignment/index.md)
