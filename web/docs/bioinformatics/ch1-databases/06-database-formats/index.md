---
comment_id: bioinformatics-database-formats
---

# 1.6　数据存储与交换格式

假设实验室要整理两百条蛋白质记录。把序列都存成 FASTA，下一步做比对很方便。几周后，同组同学又来问，每条序列来自哪个物种，哪些功能来自实验，哪些结构只有计算模型。这时光靠 FASTA 的描述行就很难回答。要保存完整注释、把数据交给程序，或反复按实验条件筛选，分别需要什么样的格式？

## 平面文件怎样把一条记录写完整

GenBank 和 UniProt 的纯文本记录都属于**平面文件（Flat File）**。一条记录的各部分按约定写在连续的文本行里，读取程序根据字段标志或行的位置识别它们。GenBank 用 `LOCUS` 标记记录开头，用 `FEATURES` 开始注释，用 `//` 结束记录。UniProt 文本条目使用短字段名。下面几行分别用于说明条目标识、登录号、物种和序列。完整记录还包含注释、证据与外部数据库链接。[UniProt 文本格式说明](https://web.expasy.org/docs/userman.html) · [Q8NER1 文本条目](https://rest.uniprot.org/uniprotkb/Q8NER1.txt)

| 行标志 | 内容 |
| --- | --- |
| `ID` | 条目名、审阅状态、序列长度 |
| `AC` | 主登录号及其他登录号 |
| `OS` | 物种名称 |
| `FT` | 带位置的序列特征，例如跨膜区域 |
| `SQ` | 序列信息及随后的氨基酸序列 |

纯文本适合人工检查，也容易传输。读这种文件时，沿用每种格式的规则。长注释可能跨多行，一个条目也可能有多个相同类型的字段。用每行的空格直接切成几列，容易把后续行或重复字段丢掉。

## XML 和 JSON 怎样表示一条记录

PubMed 的 **XML** 把文章、期刊、作者列表等内容分层放在标签里。比如 EFetch 返回的 XML 中，一篇文章的记录从 `PubmedArticle` 开始，PMID 在 `MedlineCitation` 里的 `PMID` 节点。文章题名位于下一级的 `Article` 里。DTD 规定一类 XML 文档能有哪些元素，以及元素出现的顺序、次数和层级。对程序来说，这比从一段排好版的文本里猜哪行是文章题名要可靠。可以打开下面的真实记录，用浏览器搜索 `24305160` 和 `ArticleTitle`。[PMID 24305160 的 XML](https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi?db=pubmed&id=24305160&retmode=xml) · [PubMed XML 字段说明](https://www.nlm.nih.gov/bsd/licensee/data_products.html)

**JSON** 用键和值表示一个对象，能像 XML 一样嵌套，也能用数组容纳多个作者或多个参考文献。打开人类 TRPV1 的实际 JSON，`primaryAccession` 记录主登录号，`organism.scientificName` 记录学名，`sequence.length` 记录序列长度。用 Python 标准库就能抽出想保存的三个字段。[Q8NER1 JSON](https://rest.uniprot.org/uniprotkb/Q8NER1.json) · [UniProt API 文档](https://www.uniprot.org/api-documentation)

```python
import json
from urllib.request import urlopen

url = "https://rest.uniprot.org/uniprotkb/Q8NER1.json"
with urlopen(url, timeout=20) as response:
    protein = json.load(response)

print(protein["primaryAccession"])
print(protein["organism"]["scientificName"])
print(protein["sequence"]["length"])
```

这个例子会依次得到 `Q8NER1`、`Homo sapiens` 和 `839`。如果把整份记录转换成 CSV，要先决定每行代表什么。一个蛋白质可能关联多条结构记录。可以让每个“蛋白质—结构”对应一行，也可以保留一张蛋白质表和一张结构关联表。直接把多条结构编号压成一个单元格，之后要按编号筛选就得再次拆开。

## 怎样把样本和测序文件放进关系型数据库

想象三株水稻，每株都测了两次。把品种、处理条件和六个数据文件全抄进同一张表，样本信息就得填两遍。关系型数据库可以用两张表。样本表每株只写一次，用样本编号作为**主键**。测序运行表记录每次的编号、平台和样本编号，其中样本编号作为**外键**指向样本表。

下面的查询从两张表取数。先用样本编号把同一株水稻的记录和测序文件连起来，再找接受干旱处理的样本。即使某株水稻有三次测序，也能取回它对应的三条运行记录。

```sql
SELECT samples.sample_id, runs.run_id, runs.platform
FROM samples
JOIN runs ON runs.sample_id = samples.sample_id
WHERE samples.treatment = 'drought'
ORDER BY samples.sample_id, runs.run_id;
```

这里的数据库表适合反复检索。需要把一批筛好的记录交给同学时，再导出 CSV 或 JSON。需要把序列拿去比对时，再导出 FASTA。用哪种格式，取决于接下来要保留哪些内容、交给什么程序。

??? question "一条蛋白质连着多个结构，CSV 要怎样导出？"
    先说清一行代表一个蛋白质，还是一次蛋白质与结构的关联。如果下游要按结构编号逐条筛选，可以让每个关联占一行，再用蛋白质登录号进行汇总。蛋白质出现多行，反映的是一个蛋白质可以关联多个结构。

文件里字段的名字告诉我们它们可以怎样读。数据库检索还要问一样东西之间有哪些现成的关系，下一节用 Entrez 来做。[1.7　Entrez 综合检索](../07-entrez-search/index.md)
