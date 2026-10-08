"use client";

import { PostgreSQL, sql as sqlLang } from "@codemirror/lang-sql";
import { HighlightStyle, syntaxHighlighting } from "@codemirror/language";
import { EditorState, type Extension } from "@codemirror/state";
import { EditorView, keymap, lineNumbers, placeholder as placeholderExt } from "@codemirror/view";
import { tags } from "@lezer/highlight";
import { defaultKeymap, history, historyKeymap, indentWithTab } from "@codemirror/commands";
import { closeBrackets } from "@codemirror/autocomplete";
import { useEffect, useRef } from "react";

/** Syntax colours come from the app's CSS variables, so both themes work with one style. */
const highlightStyle = HighlightStyle.define([
  { tag: tags.keyword, color: "var(--color-accent)", fontWeight: "500" },
  { tag: [tags.string, tags.special(tags.string)], color: "var(--color-ok)" },
  { tag: [tags.number, tags.bool, tags.null], color: "var(--color-warn)" },
  { tag: tags.comment, color: "var(--color-ink-faint)", fontStyle: "italic" },
  { tag: [tags.function(tags.variableName), tags.standard(tags.name)], color: "var(--color-ink)" },
  { tag: tags.operator, color: "var(--color-ink-soft)" },
]);

const theme = EditorView.theme({
  "&": { backgroundColor: "var(--color-surface)", color: "var(--color-ink)" },
  ".cm-content": { caretColor: "var(--color-ink)", padding: "0.6rem 0" },
  ".cm-line": { padding: "0 0.75rem" },
});

interface Props {
  value: string;
  onChange: (value: string) => void;
  /** Ctrl/Cmd+Enter. */
  onRun?: () => void;
  /** Ctrl/Cmd+Shift+Enter. */
  onSubmit?: () => void;
  schema?: Record<string, string[]>;
  placeholder?: string;
  readOnly?: boolean;
  minHeight?: string;
  ariaLabel?: string;
}

/**
 * CodeMirror 6 with PostgreSQL syntax and table/column completion. The editor is
 * created once; later prop changes are pushed in without rebuilding it.
 */
export function SqlEditor({ value, onChange, onRun, onSubmit, schema, placeholder, readOnly, minHeight = "9rem", ariaLabel = "SQL editor" }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<EditorView | null>(null);
  const callbacks = useRef({ onChange, onRun, onSubmit });
  callbacks.current = { onChange, onRun, onSubmit };

  useEffect(() => {
    if (!host.current) return;
    const extensions: Extension[] = [
      lineNumbers(),
      history(),
      closeBrackets(),
      syntaxHighlighting(highlightStyle),
      theme,
      sqlLang({ dialect: PostgreSQL, schema, upperCaseKeywords: true }),
      keymap.of([
        { key: "Mod-Enter", preventDefault: true, run: () => (callbacks.current.onRun?.(), true) },
        { key: "Mod-Shift-Enter", preventDefault: true, run: () => (callbacks.current.onSubmit?.(), true) },
        indentWithTab,
        ...defaultKeymap,
        ...historyKeymap,
      ]),
      EditorView.updateListener.of((u) => u.docChanged && callbacks.current.onChange(u.state.doc.toString())),
      EditorView.lineWrapping,
      EditorState.readOnly.of(!!readOnly),
      EditorView.contentAttributes.of({ "aria-label": ariaLabel }),
      ...(placeholder ? [placeholderExt(placeholder)] : []),
    ];
    const v = new EditorView({ state: EditorState.create({ doc: value, extensions }), parent: host.current });
    view.current = v;
    return () => {
      v.destroy();
      view.current = null;
    };
    // The editor is intentionally built once per schema/readOnly change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [schema, readOnly, placeholder, ariaLabel]);

  // Keep the document in sync when the parent replaces it (hints, reveal, reset).
  useEffect(() => {
    const v = view.current;
    if (!v || v.state.doc.toString() === value) return;
    v.dispatch({ changes: { from: 0, to: v.state.doc.length, insert: value } });
  }, [value]);

  return <div ref={host} className="overflow-hidden rounded-md border bg-surface" style={{ minHeight }} />;
}
