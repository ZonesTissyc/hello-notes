---
comment_id: bioinformatics-protein-databases
---

# 1.4　蛋白质与结构数据库

为什么辣椒素能让人感觉到灼热？沿着这个问题，可以查到参与感受高温和辣椒素刺激的离子通道 **TRPV1**。现在想在报告里写清它是什么蛋白质、有哪些结构区域，以及三维结构怎样获得。可以沿着同一个名字往下查，但每换一个库，都要重新核对条目描述的是哪个物种、哪个版本和哪一种证据。[人类 TRPV1 的功能与注释](https://www.uniprot.org/uniprotkb/Q8NER1/entry)

## 用 UniProtKB 查序列和功能

在 **UniProtKB** 搜索 TRPV1，限定物种为人，打开编号 `Q8NER1` 的记录。先确认蛋白名称和生物来源，再找功能、亚细胞定位、结构域、序列及各项注释对应的证据。Swiss-Prot 是经过人工审阅的部分，TrEMBL 中的记录经过计算注释，等待完整的人工审阅。研究中仍需要看你引用的那一项注释依据什么，尤其是根据相似性推断的功能。[UniProtKB 帮助](https://www.uniprot.org/entry) · [Q8NER1 条目](https://www.uniprot.org/uniprotkb/Q8NER1/entry)

如果任务是在相似性搜索中减少重复，可以查 **UniRef** 聚类。需要追溯一条序列在哪些来源出现过，可以看 **UniParc**。还想知道一条蛋白质里有哪些区域属于已知家族、结构域或保守位点，可以用 **InterPro**，它整合了 Pfam、PROSITE 等数据库的结果。想查蛋白质互作，则可用 BioGRID 或 STRING，并看清每条关系是物理互作还是其他形式的功能关联。[UniProt](https://www.uniprot.org/) · [InterPro](https://www.ebi.ac.uk/interpro/) · [BioGRID](https://thebiogrid.org/) · [STRING](https://string-db.org/)

## 顺着功能注释去看证据

在 UniProt 的功能段落里，同一条记录可能列出通道能通过什么离子、在什么条件下被激活，以及哪些位点影响这种响应。想知道一句话是怎么得出的，可以打开附在这一项旁边的证据和文献，再对照实验对象。例如“对辣椒素敏感”是一种功能描述，“某个位点改变后敏感性降低”则需要具体的突变实验，读的时候要看是哪项实验支持哪句话。

Gene Ontology（GO）还能用统一术语来写这些描述。**分子功能**回答蛋白质能做什么，**生物过程**回答它参与什么过程，**细胞组分**回答它在哪里起作用。每条 GO 注释有自己的证据代码。有的来自实验，有的根据序列相似性或其他程序推断。拿功能词做富集分析之前，可以先检查背景集合和这些词的来源。[GO 注释与证据代码](https://geneontology.org/docs/guide-go-evidence-codes/) · [UniProt 人类 TRPV1 条目](https://www.uniprot.org/uniprotkb/Q8NER1/entry)

## 用 PDB 查实验结构

在 **PDB** 查到 `3J5P`，也会看到 TRPV1 这个名字。但打开记录后，物种写的是大鼠（*Rattus norvegicus*），实验方法是冷冻电镜，论文还说明使用了经过截短的构建体。如果你正在写人类 TRPV1 的报告，可以把它作为相关结构的例子，同时交代哪些结论来自大鼠实验。读结构条目时也要看有没有配体、实验状态是什么、测的是全长还是片段。[PDB 3J5P](https://www.rcsb.org/structure/3J5P) · [3J5P 的原始研究](https://pmc.ncbi.nlm.nih.gov/articles/PMC4078027/)

**AlphaFold DB** 给出根据序列预测的结构。例如可以用 `Q8NER1` 找到人类 TRPV1 的模型，再看各处的局部置信度（pLDDT）。置信度较低的区段适合用其他证据核对。需要按折叠方式浏览已知结构时，还可以查 CATH 或 SCOP 这类结构分类库。[人类 TRPV1 预测结构](https://alphafold.ebi.ac.uk/entry/Q8NER1) · [AlphaFold DB 置信度说明](https://alphafold.ebi.ac.uk/faq) · [CATH](https://www.cathdb.info/)

??? question "两份结构能否当作同一个实验结果？"
    这里的 `3J5P` 是大鼠蛋白构建体的实验结构，`Q8NER1` 对应的 AlphaFold DB 条目是人类蛋白质的预测模型。比较时要分别写明物种、序列范围、方法和记录编号。

有了对单个蛋白质的了解，下一步可以问它参与什么过程，以及这个判断能追到哪篇论文。[1.5　通路与文献检索](../05-pathways-literature/index.md)
