(function (global) {
  "use strict";

  const sequences = ["ATTGCCATT", "ATGGCCATT", "ATCCAATTTT", "ATCTTCTT", "ACTGACC"];
  const similarities = [[null, 7, -2, 0, -3], [7, null, -2, 0, -4], [-2, -2, null, 0, -7], [0, 0, 0, null, -3], [-3, -4, -7, -3, null]];
  const starResult = ["ATTGCCATT--", "ATGGCCATT--", "ATC-CAATTTT", "ATCTTC-TT--", "ACTGACC----"];
  const firstGroup = ["-H-LVV", "G-VLVG", "GN-LVV"];
  const secondGroup = ["L-HCLV", "V-HCL-"];
  const aaExpanded = ["--H--LVV", "-G--VLVG", "-GN--LVV", "L-HC-LV-", "V-HC-L--"];
  const aaOriginalReferences = [firstGroup[0], secondGroup[0]];
  const aaRawReferences = aaOriginalReferences.map(text => text.replace(/-/g, ""));
  const aaAlignedReferences = ["-H-LVV", "LHCLV-"];
  const aaColumnPositions = [[1,2,4,5,6,7],[0,1,2,3,5,6]];
  const rowNames = ["s1", "s2", "s3", "t1", "t2"];
  const treeEdges = [
    { id: "zx", label: "z—x", from: "z", to: "x", a: "CT", b: "CT" },
    { id: "zy", label: "z—y", from: "z", to: "y", a: "CT", b: "CG" },
    { id: "xgt", label: "x—GT", from: "x", to: "gt", a: "CT", b: "GT" },
    { id: "xcat", label: "x—CAT", from: "x", to: "cat", a: "C-T", b: "CAT" },
    { id: "ycg", label: "y—CG", from: "y", to: "cg", a: "CG", b: "CG" },
    { id: "yctg", label: "y—CTG", from: "y", to: "ctg", a: "C-G", b: "CTG" },
  ];
  const stripGaps = row => row.replace(/-/g, "");
  const columnScore = (a, b) => a === "-" && b === "-" ? 0 : a === "-" || b === "-" ? -1 : a === b ? 1 : 0;
  const scorePair = (a, b) => [...a].reduce((sum, value, i) => sum + columnScore(value, b[i]), 0);
  const project = (rows, indices) => {
    const selected = indices.map(index => rows[index]);
    const columns = [...selected[0]].map((_, col) => selected.map(row => row[col]));
    return columns.filter(col => col.some(value => value !== "-")).map(col => col.join("")).join("|");
  };
  function mergeColumns(rows, col) {
    return rows.map(row => {
      if (row[col] !== "-" && row[col + 1] !== "-") throw new Error("Cannot compress overlapping characters");
      return row.slice(0, col) + (row[col] === "-" ? row[col + 1] : row[col]) + row.slice(col + 2);
    });
  }
  const aaFirstMerge = mergeColumns(aaExpanded, 0);
  const aaResult = mergeColumns(aaFirstMerge, 2);
  const escape = value => String(value).replace(/[&<>"']/g, symbol => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[symbol]);
  const signed = value => value < 0 ? `−${Math.abs(value)}` : String(value);
  const row = (name, text, group = "") => ({ name, text, group });

  function buildStarFrames() {
    const frames = [{ title: "先看给定的两两相似性", text: "每行对应一条候选中心。把这一行与其他四条序列的相似性相加，再比较各行总和。", kind: "matrix", through: -1 }];
    similarities.forEach((values, i) => {
      const total = values.reduce((sum, value) => sum + (value || 0), 0);
      const expression = values.filter(value => value !== null).map((value, j) => j ? `${value < 0 ? "−" : "＋"}${Math.abs(value)}` : signed(value)).join("");
      frames.push({ title: `计算s${i + 1}的相似性总和`, text: `s${i + 1}：${expression}＝${signed(total)}。比较的是整行总和，对角线不参与。`, kind: "matrix", through: i });
    });
    frames.push({ title: "选s1作为中心", text: "五个总和依次为2、1、−11、−3、−17。2最大，因此选择s1；这一步比较相似性，数值越大越好。", kind: "matrix", through: 4, selected: true });
    frames.push({ title: "先合并s1和s2", text: "以s1为参照保留这份两两比对。两行暂时都是9列。", kind: "alignment", rows: starResult.slice(0, 2).map((text, i) => row(`s${i + 1}`, text.slice(0, 9))), headers: 9 });
    frames.push({ title: "加入s3前，先检查中心上的缺口", text: "s1与s3的两两比对有11列，中心s1末尾多了两个缺口。已有的s1、s2比对也需要同步增加两列。", kind: "pending", rows: starResult.slice(0, 2).map((text, i) => row(`s${i + 1}`, text.slice(0, 9))), pair: [row("s1", starResult[0]), row("s3", starResult[2])], active: [9, 10] });
    frames.push({ title: "整组补上两列，再接入s3", text: "s1和s2一起在末尾补两个缺口，s3沿用原来的两两比对。原先s1与s2的对应关系保持不变。", kind: "alignment", rows: starResult.slice(0, 3).map((text, i) => row(`s${i + 1}`, text)), active: [9, 10], newGaps: ["s1:9", "s1:10", "s2:9", "s2:10"] });
    frames.push({ title: "加入s4，保留已有的内部缺口", text: "s4原有第7列的缺口保留，再在末尾补两列，使它与11列的整组比对一致。", kind: "alignment", rows: starResult.slice(0, 4).map((text, i) => row(`s${i + 1}`, text)), activeRows: ["s4"], newGaps: ["s4:9", "s4:10"] });
    frames.push({ title: "加入s5，再补两个末尾缺口", text: "s5在原来的两两比对末尾已有两个缺口，现在再补两个，最终末尾共有四个缺口。", kind: "alignment", rows: starResult.map((text, i) => row(`s${i + 1}`, text)), activeRows: ["s5"], newGaps: ["s5:9", "s5:10"] });
    frames.push({ title: "五条序列合并完成", text: "每行都是11列，去掉缺口仍是原始序列。中心与各成员的对应关系被保留，但这不保证所有非中心序列之间也分别达到最优。", kind: "alignment", rows: starResult.map((text, i) => row(`s${i + 1}`, text)), complete: true });
    return [frames[6], frames[7], frames[8], frames[9], frames[10], {...frames[11], title:"加入s5，完成11列比对", complete:true}].map(frame=>({...frame,compact:true}));
  }

  function buildTreeFrames() {
    return [
      { title: "内部节点序列已经给定", text: "x＝CT、y＝CG、z＝CT。这里只演示怎样沿六条边计分：匹配＋1，错配0，字符与缺口配对−1。", visited: 0 },
      ...treeEdges.map((edge, i) => ({ title: `计算${edge.label}这条边`, text: `逐列比较两端序列，得到该边${scorePair(edge.a, edge.b)}分，再加入已累计的边得分。`, visited: i + 1, edge: i })),
      { title: "六条边累计得8分", text: "2＋1＋1＋1＋2＋1＝8。这是树边的总分；下方四条叶序列的SP得分需要另行计算。", visited: 6, complete: true },
    ];
  }

  function buildAAFrames() {
    return [
      { title: "从两份已有比对开始", text: "第一组有s1、s2、s3，第二组有t1、t2。每组内部的位置对应已经确定，后续调整要保留这些关系。", kind: "groups" },
      { title: "取出s1和t1，先看各自原来的排法", text: "s1仍是-H-LVV，t1仍是L-HCLV。它们分别来自两组，旧缺口的位置不同，现在还没有相互对齐。a、b编号跟随各自的真实字符。", kind: "reference-original" },
      { title: "只去掉参照行的旧缺口", text: "得到s1＝HLVV、t1＝LHCLV。这里清理的是取出的两条参照行，两份原比对仍然保存，其他行的字符和对应关系以后还要带回来。", kind: "reference-raw" },
      { title: "再对HLVV与LHCLV做两两比对", text: "本例采用下方的参照比对：H与H、L与L、第一条的第一个V与第二条的V对应。缺口由这次比对重新安排。", kind: "anchors" },
      { title: "回到原组，保留参照缺口下的其他字符", text: "第一组原第3列中，s1虽然是缺口，s2却有V。这列不能随s1去空位一起删掉；它要在合并时作为整列带回来。", kind: "restore-columns" },
      { title: "按参照关系带回两组，展开成8列", text: "把参照字符所在的旧列连同其他行一起带回，必要时给整组补缺口。s2刚才的V回到第5列。再看第1、2列：字符来自不同组，没有一行同时占用两列，可以压缩。", rows: aaExpanded, active: [0,1], labels: ["1", "2", "3", "4", "5", "6", "7", "8"] },
      { title: "先压缩到7列，再看原第4、5列", text: "原第1、2列已经合并。原第4列只有第二组的C，原第5列只有第一组s2的V，也没有一行同时占用两列，可以继续合并。", rows: aaFirstMerge, active: [2,3], labels: ["1＋2", "3", "4", "5", "6", "7", "8"] },
      { title: "得到6列结果，检查组内关系", text: "去掉各组投影中的全空位列后，两组原有的位置对应关系都被保留；s1、t1的参照对应也被保留。", rows: aaResult, labels: ["1", "2", "3", "4", "5", "6"], complete: true },
    ];
  }

  function alignment(rows, options = {}) {
    const size = Math.max(...rows.map(item => item.text.length));
    const labels = options.labels || Array.from({ length: size }, (_, i) => i + 1);
    const active = options.active || [];
    const header = labels.map((label, col) => `<th scope="col" class="${active.includes(col) ? "is-active-col" : ""}">${escape(label)}</th>`).join("");
    const body = rows.map(item => {
      let residue = 0;
      const cells = Array.from({ length: size }, (_, col) => {
        const value = item.text[col];
        if (value === undefined) return '<td class="msa-empty"></td>';
        const gap = value === "-";
        const token = gap ? `gap-${col}` : `residue-${residue++}`;
        const classes = [gap ? "msa-gap" : "msa-base", active.includes(col) ? "is-active-col" : "", (options.newGaps || []).includes(`${item.name}:${col}`) ? "is-new-gap" : ""].filter(Boolean).join(" ");
        const indexLabel = options.residueLabels && !gap ? `<small class="msa-residue-label">${item.group === "a" ? "a" : "b"}${residue}</small>` : "";
        return `<td class="${classes}${indexLabel ? " msa-indexed-base" : ""}" data-token="${escape(`${options.scope || "main"}:${item.name}:${token}`)}" data-symbol="${escape(value)}" aria-label="${escape(item.name)}，第${col + 1}列，${gap ? "缺口" : value}">${gap ? "−" : value}${indexLabel}</td>`;
      }).join("");
      const classes = [item.group ? `msa-group-${item.group}` : "", (options.activeRows || []).includes(item.name) ? "is-active-row" : "", item.name === options.center ? "is-center" : ""].filter(Boolean).join(" ");
      return `<tr class="${classes}" data-sequence="${escape(item.name)}"><th scope="row">${escape(item.name)}${item.name === options.center ? '<span class="msa-center-tag">中心</span>' : ""}</th>${cells}</tr>`;
    }).join("");
    return `<div class="msa-scroll" tabindex="0" role="region" aria-label="${escape(options.caption || "序列比对表，可横向滚动")}"><table class="msa-sequences"><caption>${escape(options.caption || "当前比对")}</caption><thead><tr><th scope="col">${escape(options.headerLabel || (options.labels && !options.complete ? "原列" : "列号"))}</th>${header}</tr></thead><tbody>${body}</tbody></table></div>`;
  }

  function matrix(frame) {
    const header = ["候选中心", "s1", "s2", "s3", "s4", "s5", "总和"].map(label => `<th scope="col">${label}</th>`).join("");
    const rows = similarities.map((values, i) => {
      const total = values.reduce((sum, value) => sum + (value || 0), 0);
      const classes = `${frame.through === i && !frame.selected ? "is-active-row" : ""} ${frame.selected && i === 0 ? "is-center" : ""}`;
      return `<tr class="${classes}"><th scope="row">${frame.compact?`s${i+1}`:`<button type="button" data-goto="${i + 1}" aria-label="查看s${i + 1}的相似性总和">s${i + 1}</button>`}</th>${values.map(value => `<td>${value === null ? "—" : signed(value)}</td>`).join("")}<td class="msa-row-total">${i <= frame.through ? signed(total) : "…"}</td></tr>`;
    }).join("");
    return `<div class="msa-scroll" tabindex="0" role="region" aria-label="两两相似性与中心选择"><table class="msa-matrix"><caption>给定的两两相似性</caption><thead><tr>${header}</tr></thead><tbody>${rows}</tbody></table></div>${frame.selected ? '<p class="msa-result-line">最大总和为 <strong>2</strong>，选择 <strong>s1</strong>。</p>' : '<p class="msa-legend">点行名也可以查看这一行的计算。</p>'}`;
  }

  function starView(frame) {
    if (frame.kind === "matrix") return matrix(frame);
    const main = alignment(frame.rows, { ...frame, scope: "star", center: "s1", caption: frame.kind === "pending" ? "已有比对：9列" : `合并结果：${frame.rows[0].text.length}列` });
    const pair = frame.pair ? alignment(frame.pair, { scope: "star-pair", caption: "待接入的s1与s3两两比对：11列", active: frame.active }) : "";
    return `${main}${pair}<p class="msa-legend">灰格是原有缺口，紫格是本步新补的缺口。</p>${frame.complete ? '<p class="msa-result-line">5条序列 · 11列 · 原始字符顺序保持</p>' : ""}`;
  }

  const treeNodes = {
    z: { x: 320, y: 38, label: "z: CT" },
    x: { x: 175, y: 139, label: "x: CT" },
    y: { x: 465, y: 139, label: "y: CG" },
    gt: { x: 80, y: 244, label: "GT" },
    cat: { x: 255, y: 244, label: "CAT" },
    cg: { x: 385, y: 244, label: "CG" },
    ctg: { x: 560, y: 244, label: "CTG" },
  };
  function treeView(frame) {
    const active = treeEdges[frame.edge];
    const lines = treeEdges.map((edge, i) => {
      const a = treeNodes[edge.from], b = treeNodes[edge.to];
      return `<g class="msa-edge ${i < frame.visited ? "is-visited" : ""} ${i === frame.edge ? "is-active" : ""}"><line x1="${a.x}" y1="${a.y + 17}" x2="${b.x}" y2="${b.y - 18}"></line>${i < frame.visited ? `<text x="${(a.x + b.x) / 2 + (a.x > b.x ? -14 : 14)}" y="${(a.y + b.y) / 2 + 2}">${scorePair(edge.a, edge.b)}</text>` : ""}</g>`;
    }).join("");
    const nodes = Object.entries(treeNodes).map(([id, value]) => `<g class="msa-node ${active && [active.from, active.to].includes(id) ? "is-active" : ""}"><rect x="${value.x - 49}" y="${value.y - 18}" width="98" height="36" rx="12"></rect><text x="${value.x}" y="${value.y + 7}">${value.label}</text></g>`).join("");
    const svg = `<svg class="msa-tree" viewBox="0 0 640 280" role="img" aria-label="给定的树：根z连接x与y，x连接GT和CAT，y连接CG和CTG"><title>树形比对逐边计分</title>${lines}${nodes}</svg>`;
    const visited = treeEdges.slice(0, frame.visited).map(edge => scorePair(edge.a, edge.b));
    const total = visited.reduce((sum, value) => sum + value, 0);
    const tally = `<div class="msa-edge-list" role="group" aria-label="点击查看任一树边">${treeEdges.map((edge, i) => `<button type="button" data-goto="${i + 1}" class="${i === frame.edge ? "is-active" : ""} ${i < frame.visited ? "is-visited" : ""}" aria-pressed="${i === frame.edge}"><span>${edge.label}</span><strong>${i < frame.visited ? scorePair(edge.a, edge.b) : "—"}</strong></button>`).join("")}</div><p class="msa-result-line">已累计 <strong data-total="${total}">${total}</strong> 分 · 已计算 ${frame.visited} / 6 条边</p>`;
    let detail = '<p class="msa-legend">从「下一步」开始，或直接点一条边的名称查看。</p>';
    if (active) {
      const names = active.label.split("—");
      const scores = [...active.a].map((value, col) => signed(columnScore(value, active.b[col])));
      detail = `<div class="msa-edge-detail">${alignment([row(names[0], active.a), row(names[1], active.b)], { scope: `tree-${active.id}`, caption: `当前边 ${active.label}` })}<div class="msa-column-scores" style="--msa-cols:${scores.length}"><span>逐列分数</span>${scores.map(score => `<strong>${score}</strong>`).join("")}</div><p class="msa-legend">${scores.join(" ＋ ")} ＝ ${scorePair(active.a, active.b)} 分</p></div>`;
    }
    if (frame.complete) detail = `${alignment([row("GT", "G-T"), row("CAT", "CAT"), row("CG", "C-G"), row("CTG", "CTG")], { scope: "tree-result", caption: "相应的叶序列比对" })}<p class="msa-legend">8分累加的是树边，包括内部节点；不是这四行的SP分数。</p>`;
    return svg + tally + detail;
  }

  function aaView(frame) {
    const groupA = firstGroup.map((text, i) => row(`s${i + 1}`, text, "a"));
    const groupB = secondGroup.map((text, i) => row(`t${i + 1}`, text, "b"));
    if (frame.kind === "groups") return `<div class="msa-groups">${alignment(groupA, { scope: "aa", caption: "第一组 α1" })}${alignment(groupB, { scope: "aa", caption: "第二组 α2" })}</div><p class="msa-legend">组名的颜色用于追踪来源，不表示匹配分数。</p>`;
    if (["reference-original","reference-raw","anchors"].includes(frame.kind)) {
      const texts = frame.kind === "reference-original" ? aaOriginalReferences : frame.kind === "reference-raw" ? aaRawReferences : aaAlignedReferences;
      const caption = frame.kind === "reference-original" ? "取出的参照行：各自原有排法，还未相互比对" : frame.kind === "reference-raw" ? "去掉缺口后的两条序列：尚未重新对齐" : "重新两两比对得到的参照关系";
      const headerLabel = frame.kind === "reference-original" ? "原组列号" : frame.kind === "reference-raw" ? "各自位置" : "比对列";
      return alignment(texts.map((text,i)=>row(i ? "t1" : "s1", text, i ? "b" : "a")), {scope:"aa-reference",caption,headerLabel,residueLabels:true,active:frame.kind === "anchors" ? [1,3,4] : []}) + (frame.kind === "anchors" ? '<p class="msa-result-line">字符对应：a1 ↔ b2（H），a2 ↔ b4（L），a3 ↔ b5（V）。</p>' : '<p class="msa-legend">a1、a2…与b1、b2…表示两条原始序列中的字符顺序。</p>');
    }
    if (frame.kind === "restore-columns") return alignment(groupA,{scope:"aa-restore",caption:"保存的第一组原比对：注意第3列",active:[2]}) + '<p class="msa-result-line">s1的缺口下还有s2的V，整组这一列要保留。</p>';
    const rows = frame.rows.map((text, i) => row(rowNames[i], text, i < 3 ? "a" : "b"));
    const main = alignment(rows, { ...frame, scope: "aa", caption: `${frame.rows[0].length}列${frame.complete ? "最终结果" : "中间比对"}` });
    let check = "";
    if (frame.complete) {
      const checkA = project(aaResult, [0, 1, 2]) === project(firstGroup, [0, 1, 2]);
      const checkB = project(aaResult, [3, 4]) === project(secondGroup, [0, 1]);
      check = `<div class="msa-checks"><span>第一组对应关系：${checkA ? "保留" : "需检查"}</span><span>第二组对应关系：${checkB ? "保留" : "需检查"}</span></div>`;
    }
    return main + check + (frame.complete?'':'<p class="msa-legend">描边框标出准备合并的列，表头保留原列号。</p>');
  }

  const progressiveRaw = ["MQTIF", "LHIW", "LQSW", "LSF"];
  const progressiveResult = ["MQTIF", "LH-IW", "LQS-W", "L-S-F"];
  function buildProgressiveFrames() {
    const frames = [
      { title: "从四条原始序列开始", text: "MQTIF、LHIW、LQSW和LSF尚未建立共同的列对应。接下来按给定的指导树组织合并。", phase: 0 },
      { title: "指导树规定先分成两组", text: "先比对MQTIF与LHIW，再比对LQSW与LSF，最后合并两组。这里的内部节点表示一份组内比对，不是推断出的祖先序列。", phase: 1 },
      { title: "先完成第一组", text: "第一组排成MQTIF与LH-IW。已确定的两行对应关系会随整组保留下来。", phase: 2 },
      { title: "再完成第二组", text: "第二组排成LQSW与L-SF，暂时有4列。现在两份组内比对都已完成，可以继续向父节点合并。", phase: 3 },
      { title: "把两组看成两个整体", text: "第一组有5列，第二组有4列。合并时可以给一整组增加缺口列，协调两组之间的对应。", phase: 4 },
      { title: "第二组在S后同步补一列", text: "LQSW变为LQS-W，L-SF变为L-S-F。两行一起增加第4列的缺口，W与F移到第5列，原有组内关系保持。", phase: 5 },
      { title: "合并为完整的四行比对", text: "两组都排成5列，按共同的列对应放在一起，完成这次渐进式合并。", phase: 6 },
      { title: "原来的组内决定继续保留", text: "合并结果保留两组原有对应。这也是早期错误可能延续的原因：基本渐进式合并不会自动拆开已有组，重排组内关系。", phase: 7, complete: true },
    ];
    return [frames[0],frames[1],{...frames[4],title:"两组先分别比好"},frames[5],{...frames[6],complete:true}];
  }

  function guideGraphic({ labels = ["s1", "s2", "s3", "s4"], nodeLabels = ["整份比对", "第一组", "第二组"], phase = 0, cut = false } = {}) {
    const positions = [[320, 35], [175, 125], [465, 125], [80, 225], [255, 225], [385, 225], [560, 225]];
    const names = [...nodeLabels, ...labels];
    const links = [[0,1], [0,2], [1,3], [1,4], [2,5], [2,6]];
    const edges = links.map(([a,b], index) => {
      const visited = phase >= 6 || index >= 2 && (index <= 3 ? phase >= 2 : phase >= 3);
      const [ax,ay] = positions[a], [bx,by] = positions[b];
      return `<g class="msa-edge ${[0,2,3].includes(index)?'msa-guide-a':'msa-guide-b'} ${visited ? "is-visited" : ""} ${cut && index === 0 ? "msa-cut-edge" : ""}"><line x1="${ax}" y1="${ay + 19}" x2="${bx}" y2="${by - 19}"></line></g>`;
    }).join("");
    const nodes = positions.map(([x,y], index) => `<g class="msa-node ${[1,3,4].includes(index)?'msa-guide-a':index?'msa-guide-b':'msa-guide-root'} ${(index === 0 && phase >= 6) || (index === 1 && phase >= 2) || (index === 2 && phase >= 3) ? "is-active" : ""}"><rect x="${x - 58}" y="${y - 19}" width="116" height="38" rx="12"></rect><text x="${x}" y="${y + 7}">${escape(names[index])}</text></g>`).join("");
    const cutLabel = cut ? '<text class="msa-cut-label" x="227" y="76">切开这条边</text>' : "";
    return `<svg class="msa-tree msa-guide" viewBox="0 0 640 270" role="img" aria-label="四条序列分为两组，再合并为整份比对${cut ? '；高亮虚线表示切开的边' : ''}"><title>${cut ? "切边分组示意" : "给定的指导树及合并顺序"}</title>${edges}${nodes}${cutLabel}</svg>`;
  }

  function progressiveView(frame) {
    if (frame.phase === 0) return alignment(progressiveRaw.map((text,i) => row(`序列${i+1}`,text)), { caption: "原始序列（尚未共同对齐）", scope: "progressive" });
    const graphic = guideGraphic({ labels: progressiveRaw, phase: frame.phase });
    let detail = "";
    if (frame.phase === 2) detail = alignment([row("序列1","MQTIF","a"),row("序列2","LH-IW","a")], { caption: "第一组：5列", scope: "progressive" });
    if (frame.phase >= 3 && frame.phase <= 5) {
      const second = frame.phase === 5 ? ["LQS-W","L-S-F"] : ["LQSW","L-SF"];
      detail = `<div class="msa-groups">${alignment([row("序列1","MQTIF","a"),row("序列2","LH-IW","a")], {caption:"第一组：5列",scope:"progressive"})}${alignment(second.map((text,i)=>row(`序列${i+3}`,text,"b")), {caption:`第二组：${second[0].length}列`,scope:"progressive",active:frame.phase===5?[3]:[],newGaps:frame.phase===5?["序列3:3","序列4:3"]:[]})}</div>`;
    }
    if (frame.phase >= 6) detail = alignment(progressiveResult.map((text,i)=>row(`序列${i+1}`,text,i<2?"a":"b")), {caption:"完整MSA：4行、5列",scope:"progressive"}) + '<p class="msa-result-line">两组各自的原有对应关系均保留</p>';
    return graphic + detail;
  }

  const treeMergeLeft=["C-T","G-T","CAT"];
  const treeMergeRight=["C-G","C-G","CTG"];
  const treeMergeResult=["G-T","CAT","C-G","CTG"];
  function buildTreeMergeFrames() {
    return [
      {title:"从四条叶序列开始",text:"沿用上例的树和已经给定的内部节点序列：x＝CT、y＝CG、z＝CT。先比左边，再比右边，最后在根处合并两组。",phase:0},
      {title:"在x处，把GT与CAT排好",text:"x与CAT排为C-T／CAT，参照x中间补了一个缺口。把这一列同步补进与x对应的GT，就得到G-T。",phase:1},
      {title:"在y处，把CG与CTG排好",text:"y与CTG排为C-G／CTG。与y相同的叶序列CG也在中间补一列，得到C-G。左右两组现在各有3列。",phase:2},
      {title:"在根处，先对齐左右组的参照",text:"取出x、y并去掉已有缺口，得到CT与CG。本例按CT／CG比对，使两组的C彼此对应，T与G彼此对应。",phase:3},
      {title:"把两组原有列一起带回",text:"两条参照恢复为C-T与C-G。它们的第2列虽然都是缺口，CAT却有A、CTG却有T，因此这一列要保留。",phase:4},
      {title:"移出参照行，得到最后四行比对",text:"保留四条叶序列：G-T、CAT、C-G、CTG。左右组原有对应关系都保持，最终每行都是3列。",phase:5,complete:true},
    ];
  }
  function treeMergeView(frame) {
    const graphic=guideGraphic({labels:["GT","CAT","CG","CTG"],nodeLabels:["z: CT","x: CT","y: CG"],phase:[1,2,3,4,6,6][frame.phase]});
    const left=treeMergeLeft.map((text,i)=>row(["x","GT","CAT"][i],text,"a"));
    const right=treeMergeRight.map((text,i)=>row(["y","CG","CTG"][i],text,"b"));
    let detail='<p class="msa-legend">叶节点是输入序列；本例借用已给定的x、y序列追踪列对应。</p>';
    if(frame.phase===1) detail=alignment(left,{scope:"tree-merge",caption:"x下的比对，第一行x为参照",active:[1]});
    if(frame.phase===2) detail=`<div class="msa-groups">${alignment(left,{scope:"tree-merge",caption:"左组，第一行x为参照"})}${alignment(right,{scope:"tree-merge",caption:"右组，第一行y为参照",active:[1]})}</div>`;
    if(frame.phase===3) detail=alignment([row("x","CT","a"),row("y","CG","b")],{scope:"tree-merge-refs",caption:"两条参照先做两两比对"});
    if(frame.phase===4) detail=alignment([...left,...right],{scope:"tree-merge",caption:"带回原列，保留参照行以核对位置",active:[1]})+'<p class="msa-result-line">第2列含真实的A、T，不能因两条参照都是缺口就删掉。</p>';
    if(frame.complete) detail=alignment(treeMergeResult.map((text,i)=>row(["GT","CAT","CG","CTG"][i],text,i<2?"a":"b")),{scope:"tree-merge",caption:"最终叶序列比对：4行、3列"})+'<p class="msa-result-line">左组、右组的原有对应关系均保留</p>';
    return graphic+detail;
  }

  const coffeeWeights = { direct:89, ac:81, cb:100, viaD:0 };
  function extendWeight({ direct, ac, cb, viaD }) { return direct + Math.min(ac,cb) + viaD; }
  function buildCoffeeFrames() {
    const frames = [
      {title:"只考察A、B开头两个G的对应",text:"节点表示具体残基位置。初始库已经给出相关权重，接下来检查是否存在经同一中介位置的支持。",phase:0},
      {title:"保留A—B的直接支持89",text:"A开头G与B开头G的直接对应权重为89。扩展从这份直接支持开始。",phase:1},
      {title:"找到A—C的支持81",text:"A开头G与C开头G对应，权重为81。还要检查C的这个位置是否也与B的目标位置对应。",phase:2},
      {title:"C的同一个G也与B对应",text:"C开头G与B开头G的权重为100。两段经过的是C的同一个残基位置，因此形成一条有效的间接路径。",phase:3},
      {title:"这条路径取较弱的一段",text:"经过C的支持是min(81,100)＝81。先对一条路径取较小值，再将不同来源的支持相加。",phase:4},
      {title:"D没有提供这两个位置的连接",text:"D为THE FAT CAT，没有为所考察的两个开头G建立相应连接，因此本例经D的支持为0。",phase:5},
      {title:"直接支持与间接支持相加",text:"89＋81＋0＝170。扩展权重累计多条证据的支持，因此可以超过100；它不是一个百分比概率。",phase:6,complete:true},
    ];
    return [frames[1],frames[3],frames[4],frames[5],frames[6]];
  }
  function coffeeView(frame) {
    const active = index => frame.phase >= index ? "is-visited" : "";
    const diagram = `<svg class="msa-tree msa-consistency" viewBox="0 0 640 325" role="img" aria-label="A开头G到B开头G的直接支持89；经C同一位置的两段支持81和100；D无连接"><title>T-Coffee库扩展</title><g class="msa-edge ${active(1)} ${frame.phase===1||frame.complete?'is-active':''}"><line x1="140" y1="55" x2="500" y2="55"></line><text x="320" y="43">${frame.phase>=1?'89':'直接支持'}</text></g><g class="msa-edge ${active(2)} ${frame.phase===2||frame.phase===4?'is-active':''}"><line x1="130" y1="70" x2="300" y2="205"></line>${frame.phase>=2?'<text x="202" y="144">81</text>':''}</g><g class="msa-edge ${active(3)} ${frame.phase===3||frame.phase===4?'is-active':''}"><line x1="510" y1="70" x2="340" y2="205"></line>${frame.phase>=3?'<text x="445" y="144">100</text>':''}</g>${[[90,55,'A开头G'],[550,55,'B开头G'],[320,220,'C开头G'],[320,295,'D无连接']].map(([x,y,label],i)=>`<g class="msa-node ${(i===2&&frame.phase>=2)||(i===3&&frame.phase===5)?'is-active':''}"><rect x="${x-67}" y="${y-20}" width="134" height="40" rx="12"></rect><text x="${x}" y="${y+7}">${label}</text></g>`).join('')}</svg>`;
    const values = [frame.phase>=1?89:null, frame.phase>=4?81:null, frame.phase>=5?0:null];
    const table = `<div class="msa-scroll"><table class="msa-evidence"><caption>支持来源逐项累计</caption><thead><tr><th>直接A—B</th><th>经C</th><th>经D</th><th>扩展权重</th></tr></thead><tbody><tr>${values.map(value=>`<td>${value===null?'…':value}</td>`).join('')}<td data-extended-weight="${frame.complete?extendWeight(coffeeWeights):''}">${frame.complete?extendWeight(coffeeWeights):'…'}</td></tr></tbody></table></div>`;
    return diagram + (frame.phase>=4?'<p class="msa-result-line">经C：min(81,100)＝<strong>81</strong></p>':'') + table + (frame.complete?'<p class="msa-result-line">扩展权重：89＋81＋0＝<strong>170</strong></p>':'');
  }

  const kmers = (sequence, size=2) => Array.from({length:Math.max(0,sequence.length-size+1)},(_,i)=>sequence.slice(i,i+size));
  function decideRefinement(current,candidate) { return {accepted:candidate>current,best:Math.max(current,candidate)}; }
  function buildMuscleFrames() {
    const frames = [
      {title:"先看经典MUSCLE的三个阶段",text:"先快速构造初稿，再利用初稿更新距离和指导树，最后通过切边、重新比对两组概型尝试改进。",phase:0,stage:-1},
      {title:"第1阶段：用k-mer快速比较",text:"取k＝2理解短片段计数：MKTAL与MKVAL共享MK、AL。最初估计距离时，不必先完成全部两两动态规划比对。",phase:1,stage:0},
      {title:"由D₁建立TREE₁",text:"将k-mer估计的距离组成D₁，用UPGMA得到第一棵指导树。这里强调流程，不为短片段示例另设距离公式。",phase:2,stage:0},
      {title:"按TREE₁完成MSA₁",text:"按指导树渐进式合并，得到第一份完整多序列比对。后续组与组的合并仍需要执行比对。",phase:3,stage:0},
      {title:"第2阶段：从MSA₁重估距离",text:"已有对应位置后，可以计算序列间的一致性，采用Kimura修正得到D₂，而不是继续只依靠最初的短片段估计。",phase:4,stage:1},
      {title:"更新TREE₂，再得到MSA₂",text:"用D₂重新经UPGMA建立指导树，按新顺序完成改进后的渐进式比对。未改变的分组可以复用。",phase:5,stage:1},
      {title:"第3阶段：切开指导树的一条边",text:"下图只示意切边分组。切开一条边后，输入序列分成两部分，分别取出各组已有的比对。",phase:6,stage:2},
      {title:"计算两组概型，再重新比对",text:"保留两组各自的内部对应，以概型参与重新合并，允许两组之间的位置关系发生变化。",phase:7,stage:2},
      {title:"比较新候选：−23高于−26",text:"用正文的分数例子演示取舍：当前−26分，候选−23分。按分数越高越好的约定，这次候选值得保留。",phase:8,stage:2,current:-26,candidate:-23},
      {title:"保留改进，当前结果更新为−23",text:"接受这次候选，后续尝试都与更新后的−23分比较，而不是仍与旧的−26分比较。",phase:9,stage:2,current:-23},
      {title:"再遇到−25分，丢弃这次候选",text:"−25低于当前的−23，不能改善目标分数，因此丢弃候选，继续保留−23分的结果。",phase:10,stage:2,current:-23,candidate:-25},
      {title:"继续尝试其他切边，或达到停止条件",text:"重复分组、重新比对与评分比较，直到不能继续改进或达到迭代限制。只接受改进，不代表穷举了所有可能比对。",phase:11,stage:2,current:-23,complete:true},
    ];
    return [frames[0],frames[1],frames[3],frames[5],frames[6],frames[7],frames[8],{...frames[10],complete:true}];
  }
  function muscleView(frame) {
    const stages = [
      ['第1阶段','k-mer → D₁','UPGMA → TREE₁','渐进式比对 → MSA₁'],
      ['第2阶段','MSA₁ → Kimura距离D₂','UPGMA → TREE₂','更新比对 → MSA₂'],
      ['第3阶段','切边 → 两组概型','重新比对 → 候选MSA','比较SP → 保留或丢弃'],
    ];
    const flow = `<div class="msa-flow-stages">${stages.map((items,i)=>`<div class="msa-flow-stage ${frame.stage===i?'is-active':''}" data-token="muscle-stage-${i}"><strong>${items[0]}</strong>${items.slice(1).map(text=>`<span>${text}</span>`).join('')}</div>`).join('')}</div>`;
    let detail = '';
    if (frame.phase===1) {
      const first=kmers('MKTAL'),second=kmers('MKVAL'),shared=first.filter(word=>second.includes(word));
      detail=`<div class="msa-kmer-rows">${[['MKTAL',first],['MKVAL',second]].map(([label,words])=>`<div><strong>${label}</strong>${words.map((word,i)=>`<span class="${shared.includes(word)?'is-shared':''}" data-token="${label}-kmer-${i}">${word}</span>`).join('')}</div>`).join('')}</div><p class="msa-result-line">共享的二元短片段：<strong>${shared.join('、')}</strong></p>`;
    } else if (frame.phase===6) detail=guideGraphic({phase:6,cut:true})+'<p class="msa-legend">切边分组示意；叶标签s1～s4表示输入序列。</p>';
    else if (frame.phase===7) detail='<div class="msa-profile-pair"><div data-token="muscle-profile-a">第一组已有比对<br><strong>概型1</strong></div><span>重新比对 →</span><div data-token="muscle-profile-b">第二组已有比对<br><strong>概型2</strong></div></div><p class="msa-result-line">重新安排两组之间的对应</p>';
    else if (frame.current!==undefined) {
      const decision=frame.candidate===undefined?null:decideRefinement(frame.current,frame.candidate);
      detail=`<div class="msa-scroll"><table class="msa-refinement"><caption>正文分数例子：只演示候选取舍</caption><thead><tr><th>当前SP</th><th>候选SP</th><th>是否改进</th><th>保留的分数</th></tr></thead><tbody><tr><td>${signed(frame.current)}</td><td>${frame.candidate===undefined?'—':signed(frame.candidate)}</td><td>${decision?decision.accepted?'是，接受':'否，丢弃':'继续保留'}</td><td data-current-score="${decision?decision.best:frame.current}">${signed(decision?decision.best:frame.current)}</td></tr></tbody></table></div>`;
    } else if (frame.phase>1) detail=`<div class="msa-flow-focus">${frame.phase===2?'D₁ → UPGMA → TREE₁':frame.phase===3?'TREE₁ → MSA₁':frame.phase===4?'MSA₁ → D₂':'D₂ → TREE₂ → MSA₂'}</div>`;
    return flow+detail;
  }

  const profileSequences=["ATTAT","AACTT","CTTAT","ACTTT","AGAAT"];
  const alphabet=['A','T','C','G'];
  const profileColumns=[...profileSequences[0]].map((_,col)=>Object.fromEntries(alphabet.map(base=>[base,profileSequences.filter(sequence=>sequence[col]===base).length/5])));
  function scoreQuery(query) {
    if (!/^[ATCG]{5}$/.test(query)) throw new Error('Expected five DNA characters');
    const probabilities=[...query].map((base,col)=>profileColumns[col][base]);
    const probability=probabilities.reduce((value,p)=>value*p,1),background=.25**query.length;
    return {probabilities,probability,background,odds:probability/background,logScore:Math.log2(probability/background)};
  }
  function buildProfileFrames() {
    return [
      {title:"从五条已经比好的DNA序列开始",text:"每一列有五个碱基。统计A、T、C、G各出现几次，再除以5，就得到这一列的频率。",through:-1},
      ...profileColumns.map((counts,col)=>({title:`统计第${col+1}列`,text:alphabet.map(base=>`${base}：${Math.round(counts[base]*5)}÷5＝${counts[base].toFixed(1)}`).join('；')+'。各碱基频率之和为1。',through:col})),
      {title:"逐列选最多的字符，得到一致序列",text:"五列的代表字符依次为A、T、T、A、T。一致序列是ATTAT；完整频率表还保留了代表字符之外的变化信息。",through:4,complete:true},
    ];
  }
  function profileView(frame) {
    const selected=frame.complete?[]:frame.through<0?[]:[frame.through];
    const sequences=alignment(profileSequences.map((text,i)=>row(`序列${i+1}`,text)),{caption:"五条DNA序列",scope:"profile",active:selected});
    const head=`<tr><th scope="col">碱基</th>${profileColumns.map((_,col)=>`<th scope="col" class="${selected.includes(col)?'is-active-col':''}"><button type="button" data-goto="${col+1}" aria-label="查看第${col+1}列统计">${col+1}</button></th>`).join('')}</tr>`;
    const baseColors={A:'blue',T:'orange',C:'green',G:'purple'};
    const body=alphabet.map(base=>`<tr class="msa-freq-${baseColors[base]}"><th scope="row">${base}</th>${profileColumns.map((counts,col)=>`<td class="${selected.includes(col)?'is-active-col':''}" style="${col<=frame.through?`background:linear-gradient(90deg,var(--msa-${baseColors[base]}-bg) ${counts[base]*100}%,var(--md-default-bg-color) ${counts[base]*100}%)`:''}" data-frequency="${col<=frame.through?counts[base]:''}">${col<=frame.through?counts[base].toFixed(1):'…'}</td>`).join('')}</tr>`).join('');
    return sequences+`<div class="msa-scroll"><table class="msa-frequency"><caption>每列的字符频率（点击列号可跳转）</caption><thead>${head}</thead><tbody>${body}</tbody></table></div>`+(frame.complete?'<p class="msa-result-line">一致序列：<strong data-consensus="ATTAT">A T T A T</strong></p>':'');
  }
  function buildProfileScoreFrames() {
    const scored=scoreQuery('ATTTT');
    return [
      {title:"把新序列ATTTT放到五个位置上",text:"从刚才的频率表查出每个位置对应碱基的概率。本例采用位置独立、四种碱基背景概率均为0.25的假设。",through:-1,phase:0},
      ...scored.probabilities.map((prob,col)=>({title:`查第${col+1}位：${'ATTTT'[col]}的概率为${prob.toFixed(1)}`,text:`前${col+1}位的概型概率乘积：${scored.probabilities.slice(0,col+1).map(value=>value.toFixed(1)).join(' × ')}＝${Number(scored.probabilities.slice(0,col+1).reduce((value,p)=>value*p,1).toFixed(6))}。`,through:col,phase:col+1})),
      {title:"再计算同一条序列的背景概率",text:"概型概率是0.0768；在均匀背景下，同一条ATTTT的概率是0.25⁵＝0.0009765625。",through:4,phase:6},
      {title:"两种概率相除，得到似然比",text:"0.0768÷0.0009765625＝78.6432。概型模型赋予ATTTT的概率约为背景模型的78.64倍。",through:4,phase:7},
      {title:"取log₂，把连乘转成加和",text:"log₂(78.6432)≈6.30。78.6432是两个模型的概率之比，6.30是对数得分，都不是家族归属概率。",through:4,phase:8,complete:true},
    ];
  }
  function profileScoreView(frame) {
    const scored=scoreQuery('ATTTT');
    const active=frame.phase>=1&&frame.phase<=5?frame.through:-1;
    const tableRows=[
      ['新序列', [...'ATTTT']],
      ['概型概率', scored.probabilities.map((value,col)=>col<=frame.through?value.toFixed(1):'…')],
      ['背景概率',profileColumns.map(()=>'.25')],
      ['概率比',scored.probabilities.map((value,col)=>col<=frame.through?(value/.25).toFixed(1):'…')],
    ];
    const table=`<div class="msa-scroll"><table class="msa-query"><caption>新序列ATTTT的逐位查表</caption><thead><tr><th scope="col">位置</th>${profileColumns.map((_,col)=>`<th scope="col" class="${active===col?'is-active-col':''}"><button type="button" data-goto="${col+1}">${col+1}</button></th>`).join('')}</tr></thead><tbody>${tableRows.map(([name,values])=>`<tr><th scope="row">${name}</th>${values.map((value,col)=>`<td class="${active===col?'is-active-col':''}">${value}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
    let result='';
    if (frame.phase>=5) result+=`<p class="msa-result-line">概型概率：<strong data-profile-probability="${scored.probability}">0.0768</strong></p>`;
    if (frame.phase>=6) result+='<p class="msa-result-line">背景概率：<strong>0.25⁵＝0.0009765625</strong></p>';
    if (frame.phase>=7) result+=`<p class="msa-result-line">似然比：<strong data-profile-odds="${scored.odds}">${scored.odds.toFixed(4)}</strong></p>`;
    if (frame.phase>=8) result+=`<p class="msa-result-line">对数得分：<strong data-profile-log="${scored.logScore}">${scored.logScore.toFixed(2)}</strong></p>`;
    return table+result;
  }

  const configs = {
    star: { title: "星形比对：选中心，再合并", frames: buildStarFrames, view: starView, legend:[['blue','中心s1'],['orange','其他序列'],['purple','新增缺口']] },
    tree: { title: "树形比对：沿六条边累计得分", frames: buildTreeFrames, view: treeView, legend:[['blue','已计算'],['orange','当前边'],['gray','未计算']] },
    aa: { title: "AA合并：从两组比对到6列结果", frames: buildAAFrames, view: aaView, legend:[['blue','第一组'],['orange','第二组'],['gray','缺口']] },
    "tree-merge": {title:"按树合并：从叶节点到最终比对",frames:buildTreeMergeFrames,view:treeMergeView,legend:[['blue','GT、CAT左组'],['orange','CG、CTG右组'],['gray','缺口']]},
    progressive: { title: "渐进式比对：沿指导树合并", frames: buildProgressiveFrames, view: progressiveView, legend:[['blue','第一组'],['orange','第二组'],['gray','缺口']] },
    coffee: { title: "T-Coffee：直接支持与间接支持", frames: buildCoffeeFrames, view: coffeeView, legend:[['blue','直接支持'],['orange','经C支持'],['gray','无连接']] },
    muscle: { title: "经典MUSCLE：三阶段与迭代取舍", frames: buildMuscleFrames, view: muscleView },
    profile: { title: "概型：从逐列计数到频率表", frames: buildProfileFrames, view: profileView },
    "profile-score": { title: "新序列：查表、比较背景、计算得分", frames: buildProfileScoreFrames, view: profileScoreView },
  };
  const instances = new Set();
  class StepDemo {
    constructor(root, type) {
      this.root = root;
      this.config = configs[type];
      this.frames = this.config.frames();
      this.index = 0;
      this.timer = null;
      this.playing = false;
      root.innerHTML = `<div class="msa-demo-heading"><h3>${this.config.title}</h3><span class="seq-badge msa-counter"></span></div><div class="msa-controls" role="group" aria-label="动画播放控制"><button type="button" data-action="play">播放演示</button><button type="button" data-action="prev">上一步</button><button type="button" data-action="next">下一步</button><button type="button" data-action="reset">重新开始</button><button type="button" data-action="finish">看完整结果</button></div><label class="msa-progress">进度<input type="range" min="0" max="${this.frames.length - 1}" value="0" step="1" aria-label="演示步骤"></label><div class="msa-description" aria-live="polite"><strong></strong><p></p></div><div class="msa-stage" role="group" tabindex="0" aria-label="动画演示区，可用左右方向键切换步骤"></div>`;
      this.stage = root.querySelector(".msa-stage");
      if(this.config.legend) this.stage.insertAdjacentHTML('beforebegin',`<div class="msa-color-key">${this.config.legend.map(([color,label])=>`<span class="msa-key-${color}">${label}</span>`).join('')}</div>`);
      this.description = root.querySelector(".msa-description");
      this.range = root.querySelector('input[type="range"]');
      this.buttons = Object.fromEntries([...root.querySelectorAll("[data-action]")].map(button => [button.dataset.action, button]));
      root.addEventListener("click", event => {
        const button = event.target.closest("button");
        if (!button || button.disabled) return;
        if (button.dataset.goto !== undefined) return this.seek(Number(button.dataset.goto));
        const action = button.dataset.action;
        if (action === "play") return this.playing ? this.pause() : this.play();
        if (action === "prev") this.seek(this.index - 1);
        if (action === "next") this.seek(this.index + 1);
        if (action === "reset") this.seek(0);
        if (action === "finish") this.seek(this.frames.length - 1);
      });
      this.range.addEventListener("input", () => this.seek(Number(this.range.value)));
      this.stage.addEventListener("keydown", event => {
        if (event.target !== this.stage) return;
        const target = { ArrowLeft: this.index - 1, ArrowRight: this.index + 1, Home: 0, End: this.frames.length - 1 }[event.key];
        if (target !== undefined) { event.preventDefault(); this.seek(target); }
      });
      root.dataset.msaReady = "true";
      this.render();
      instances.add(this);
    }

    render() {
      const reduced = global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const positions = new Map([...this.stage.querySelectorAll("[data-token]")].map(node => [node.dataset.token, node.getBoundingClientRect()]));
      const focused = this.stage.contains(document.activeElement) && document.activeElement !== this.stage;
      this.stage.innerHTML = this.config.view(this.frames[this.index]);
      if (focused) this.stage.focus({ preventScroll: true });
      if (!reduced) {
        this.stage.querySelectorAll("[data-token]").forEach(node => {
          const before = positions.get(node.dataset.token);
          const after = node.getBoundingClientRect();
          if (before && (Math.abs(before.x - after.x) > 1 || Math.abs(before.y - after.y) > 1)) {
            node.animate([{ transform: `translate(${before.x - after.x}px, ${before.y - after.y}px)` }, { transform: "none" }], { duration: 650, easing: "cubic-bezier(.2,.7,.2,1)" });
          } else if (!before) {
            node.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 420 });
          }
        });
      }
      const frame = this.frames[this.index];
      this.description.querySelector("strong").textContent = frame.title;
      this.description.querySelector("p").textContent = frame.text;
      this.root.querySelector(".msa-counter").textContent = `${this.index + 1} / ${this.frames.length}`;
      this.root.dataset.step = String(this.index);
      this.range.value = String(this.index);
      this.range.setAttribute("aria-valuetext", `第${this.index + 1}步，共${this.frames.length}步：${frame.title}`);
      this.buttons.prev.disabled = this.index === 0;
      this.buttons.next.disabled = this.index === this.frames.length - 1;
      this.buttons.reset.disabled = this.index === 0 && !this.playing;
      this.buttons.finish.disabled = this.index === this.frames.length - 1;
      this.updatePlayback();
    }

    updatePlayback() {
      this.buttons.play.textContent = this.playing ? "暂停演示" : this.index === this.frames.length - 1 ? "重播演示" : "播放演示";
      this.buttons.play.setAttribute("aria-pressed", String(this.playing));
      this.description.setAttribute("aria-live", this.playing ? "off" : "polite");
    }

    pause() {
      clearTimeout(this.timer);
      this.timer = null;
      this.playing = false;
      this.updatePlayback();
    }

    seek(index) {
      this.pause();
      this.index = Math.max(0, Math.min(this.frames.length - 1, index));
      this.render();
    }

    play() {
      if (this.index === this.frames.length - 1) this.index = 0;
      this.playing = true;
      this.render();
      const tick = () => {
        if (!this.root.isConnected || !this.playing) return this.pause();
        this.index++;
        this.render();
        if (this.index === this.frames.length - 1) return this.pause();
        this.timer = setTimeout(tick, 2200);
      };
      this.timer = setTimeout(tick, 2200);
    }
  }

  function init() {
    instances.forEach(instance => { if (!instance.root.isConnected) { instance.pause(); instances.delete(instance); } });
    document.querySelectorAll("[data-msa-demo]:not([data-msa-ready])").forEach(root => {
      if (configs[root.dataset.msaDemo]) new StepDemo(root, root.dataset.msaDemo);
    });
  }

  global.MSANotesDemos = Object.freeze({ sequences, similarities, starResult, firstGroup, secondGroup, aaOriginalReferences, aaRawReferences, aaAlignedReferences, aaColumnPositions, aaExpanded, aaFirstMerge, aaResult, treeEdges, stripGaps, scorePair, project, mergeColumns, buildStarFrames, buildTreeFrames, buildAAFrames, treeMergeLeft,treeMergeRight,treeMergeResult,buildTreeMergeFrames,progressiveRaw, progressiveResult, buildProgressiveFrames, coffeeWeights, extendWeight, buildCoffeeFrames, kmers, decideRefinement, buildMuscleFrames, profileSequences, profileColumns, scoreQuery, buildProfileFrames, buildProfileScoreFrames, init });
  if (typeof document !== "undefined") {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
    else init();
    document.addEventListener("visibilitychange", () => { if (document.hidden) instances.forEach(instance => instance.pause()); });
    if (typeof document$ !== "undefined") document$.subscribe(init);
  }
})(globalThis);
