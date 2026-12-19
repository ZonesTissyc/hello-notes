import { EditorState, StateField, Prec } from "@codemirror/state";
import {
  EditorView,
  keymap,
  drawSelection,
  Decoration,
  WidgetType,
} from "@codemirror/view";
import {
  defaultKeymap,
  history,
  historyKeymap,
  indentWithTab,
} from "@codemirror/commands";
import { python } from "@codemirror/lang-python";
import {
  syntaxHighlighting,
  HighlightStyle,
  indentOnInput,
  indentUnit,
} from "@codemirror/language";
import { tags as t } from "@lezer/highlight";

const BLANK_RE = /(?<![A-Za-z0-9_])_{3,}(?![A-Za-z0-9_])/g;

const highlightStyle = HighlightStyle.define([
  {
    tag: [
      t.keyword,
      t.controlKeyword,
      t.definitionKeyword,
      t.moduleKeyword,
      t.operatorKeyword,
    ],
    color: "var(--py-cm-keyword, #076761)",
  },
  {
    tag: [t.string, t.docString, t.character, t.regexp],
    color: "var(--py-cm-string, #9a4b00)",
  },
  {
    tag: [t.number, t.integer, t.float, t.bool, t.null, t.atom],
    color: "var(--py-cm-number, #b3261e)",
  },
  {
    tag: [t.comment, t.lineComment, t.blockComment, t.docComment],
    color: "var(--py-cm-comment, #6b7280)",
    fontStyle: "italic",
  },
  {
    tag: [
      t.function(t.variableName),
      t.function(t.propertyName),
      t.special(t.variableName),
      t.definition(t.variableName),
    ],
    color: "var(--py-cm-function, #1d4ed8)",
  },
  {
    tag: [
      t.typeName,
      t.className,
      t.self,
      t.standard(t.variableName),
      t.standard(t.propertyName),
    ],
    color: "var(--py-cm-builtin, #7c3aed)",
  },
  {
    tag: [t.operator, t.punctuation, t.bracket],
    color: "var(--py-cm-punct, #57606a)",
  },
]);

function parseTemplate(source) {
  const text = String(source == null ? "" : source);
  let stripped = "";
  let last = 0;
  const blanks = [];
  BLANK_RE.lastIndex = 0;
  let match;
  while ((match = BLANK_RE.exec(text))) {
    stripped += text.slice(last, match.index);
    blanks.push(stripped.length);
    last = match.index + match[0].length;
  }
  stripped += text.slice(last);
  return { doc: stripped, blanks };
}

function buildInitial(source, editableRanges, freeRanges) {
  const { doc, blanks } = parseTemplate(source);
  const lines = doc.split("\n");
  const lineStarts = [];
  let offset = 0;
  for (const line of lines) {
    lineStarts.push(offset);
    offset += line.length + 1;
  }
  const lineEnd = (index) =>
    index < lines.length - 1 ? lineStarts[index + 1] - 1 : doc.length;
  const regions = [];
  for (const pos of blanks) {
    regions.push({ from: pos, to: pos, allowNewline: false, kind: "blank" });
  }
  const addRange = (range, allowNewline, kind) => {
    const start = Math.max(0, range[0] - 1);
    const end = Math.min(lines.length - 1, range[1] - 1);
    if (start > end) return;
    regions.push({
      from: lineStarts[start],
      to: lineEnd(end),
      allowNewline,
      kind,
    });
  };
  for (const range of editableRanges || []) addRange(range, false, "fixed");
  for (const range of freeRanges || []) addRange(range, true, "free");
  return { doc, regions };
}

function buildRegionsField(initial) {
  return StateField.define({
    create() {
      return initial.map((region) => ({ ...region }));
    },
    update(regions, tr) {
      if (!tr.docChanged) return regions;
      return regions.map((region) => ({
        ...region,
        from: tr.changes.mapPos(region.from, -1),
        to: tr.changes.mapPos(region.to, 1),
      }));
    },
  });
}

class BlankWidget extends WidgetType {
  constructor(pos) {
    super();
    this.pos = pos;
  }

  eq(other) {
    return other.pos === this.pos;
  }

  toDOM(view) {
    const span = document.createElement("span");
    span.className = "py-cm-blank-placeholder";
    span.textContent = "___";
    span.setAttribute("role", "button");
    span.setAttribute("aria-label", "填空位，点击填写");
    span.addEventListener("mousedown", (event) => {
      event.preventDefault();
      view.dispatch({ selection: { anchor: this.pos } });
      view.focus();
    });
    return span;
  }

  ignoreEvent() {
    return false;
  }
}

function buildDecorations(state, regionsField) {
  const doc = state.doc;
  const regions = state.field(regionsField);
  const items = [];
  const editableLines = new Set();
  for (const region of regions) {
    const startLine = doc.lineAt(Math.min(region.from, doc.length)).number;
    const endLine = doc.lineAt(Math.min(region.to, doc.length)).number;
    for (let number = startLine; number <= endLine; number += 1) {
      editableLines.add(number);
    }
    if (region.kind === "blank") {
      if (region.from === region.to) {
        items.push(
          Decoration.widget({ widget: new BlankWidget(region.from), side: 1 }).range(
            region.from,
          ),
        );
      } else {
        items.push(
          Decoration.mark({ class: "py-cm-blank" }).range(region.from, region.to),
        );
      }
    } else {
      const className =
        region.kind === "free"
          ? "py-cm-editable py-cm-free"
          : "py-cm-editable";
      if (region.to > region.from) {
        items.push(
          Decoration.mark({ class: className }).range(region.from, region.to),
        );
      }
    }
  }
  for (let number = 1; number <= doc.lines; number += 1) {
    if (!editableLines.has(number)) {
      items.push(
        Decoration.line({ class: "py-cm-locked" }).range(
          doc.line(number).from,
        ),
      );
    }
  }
  return Decoration.set(items, true);
}

function createState(source, editableRanges, freeRanges, options) {
  const { doc, regions } = buildInitial(source, editableRanges, freeRanges);
  const restricted = regions.length > 0;
  const regionsField = buildRegionsField(regions);
  const extensions = [
    drawSelection(),
    history(),
    indentOnInput(),
    indentUnit.of("    "),
    EditorState.tabSize.of(4),
    python(),
    syntaxHighlighting(highlightStyle),
    keymap.of([...defaultKeymap, ...historyKeymap, indentWithTab]),
    Prec.highest(
      keymap.of([
        {
          key: "Mod-Enter",
          run: () => {
            if (options.onRun) options.onRun();
            return true;
          },
        },
      ]),
    ),
    EditorView.contentAttributes.of({
      spellcheck: "false",
      autocapitalize: "off",
      autocomplete: "off",
      autocorrect: "off",
      "aria-label": options.ariaLabel || "Python 代码编辑器",
    }),
    EditorView.updateListener.of((update) => {
      if (update.docChanged && options.onChange) options.onChange();
    }),
  ];
  if (restricted) {
    const filter = EditorState.transactionFilter.of((tr) => {
      if (!tr.docChanged) return tr;
      const current = tr.startState.field(regionsField);
      let allowed = true;
      tr.changes.iterChanges((fromA, toA, fromB, toB, inserted) => {
        if (!allowed) return;
        const hasNewline = inserted.toString().includes("\n");
        const removedNewline = tr.startState.doc
          .sliceString(fromA, toA)
          .includes("\n");
        const contained = current.some((region) => {
          if (fromA < region.from || toA > region.to) return false;
          if ((hasNewline || removedNewline) && !region.allowNewline) {
            return false;
          }
          return true;
        });
        if (!contained) allowed = false;
      });
      if (!allowed) {
        if (options.onReject) queueMicrotask(options.onReject);
        return [];
      }
      return tr;
    });
    extensions.push(
      regionsField,
      filter,
      EditorView.decorations.compute([regionsField], (state) =>
        buildDecorations(state, regionsField),
      ),
    );
  }
  return {
    state: EditorState.create({ doc, extensions }),
    regionsField,
    restricted,
  };
}

function create(options) {
  const editableRanges = options.editable || [];
  const freeRanges = options.free || [];
  let current = createState(options.source || "", editableRanges, freeRanges, options);
  let regionsField = current.regionsField;
  let restricted = current.restricted;
  const view = new EditorView({
    state: current.state,
    parent: options.container,
  });

  return {
    getValue() {
      return view.state.doc.toString();
    },
    focus() {
      view.focus();
    },
    reset() {
      current = createState(
        options.source || "",
        editableRanges,
        freeRanges,
        options,
      );
      regionsField = current.regionsField;
      restricted = current.restricted;
      view.setState(current.state);
    },
    firstEmptyBlankLine() {
      if (!restricted) return 0;
      const regions = view.state.field(regionsField);
      const empty = regions.find(
        (region) => region.kind === "blank" && region.from === region.to,
      );
      if (!empty) return 0;
      return view.state.doc.lineAt(empty.from).number;
    },
    focusFirstEmptyBlank() {
      if (!restricted) return false;
      const regions = view.state.field(regionsField);
      const empty = regions.find(
        (region) => region.kind === "blank" && region.from === region.to,
      );
      if (!empty) return false;
      view.dispatch({ selection: { anchor: empty.from } });
      view.focus();
      return true;
    },
    destroy() {
      view.destroy();
    },
  };
}

window.PythonCodeEditor = { create };
