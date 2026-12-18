"use client";

// components/page/learner/grammar/GrammarPanel.tsx
// Renders the lesson's grammar sections. Ported from renderGrammar()/
// renderGrammarItem()/renderGrammarTable() in Learning/web_app/static/grammar/
// grammar.js. type: 1 section title · 2 description · 3 example (cn~vn) ·
// 4 table (context rows, or a JSON table ref) or ref text · 5 dialogue (cn~vn). Content is
// language-aware — English on the EN locale, Vietnamese otherwise — falling back
// to whichever the row actually has (the legacy page was Vietnamese-only).

import { useT } from "@/components/i18n/I18nProvider";
import type { LessonGrammarRule } from "@/lib/types/lesson";
import type { GrammarSection } from "@/hooks/shared/useGrammar";
import "./grammar-panel.css";

export function GrammarPanel({
  sections,
  loading,
  error,
}: {
  sections: GrammarSection[];
  loading: boolean;
  error: string | null;
}) {
  const { t, lang } = useT();

  if (loading) return <div className="lesson-learner-empty">{t("grammar.loading")}</div>;
  if (error) return <div className="lesson-learner-empty">{t("grammar.error_loading")}</div>;
  if (sections.length === 0)
    return <div className="lesson-learner-empty">{t("grammar.no_rules")}</div>;

  return (
    <div className="grammar-content">
      {sections.map((section, i) => (
        <div key={i} className="grammar-section">
          {/* grammar_id is shared by every row of a rule (title + description +
              examples), so it is not unique within a section — the position keeps
              the key unique. */}
          {section.map((g, j) => (
            <GrammarItem key={`${g.grammar_id ?? "row"}-${j}`} rule={g} lang={lang} />
          ))}
        </div>
      ))}
    </div>
  );
}

function content(rule: LessonGrammarRule, lang: string): string {
  const primary = lang === "vi" ? rule.vietnamese_content : rule.english_content;
  return (primary || rule.vietnamese_content || rule.english_content || "").trim();
}

function contextRows(rule: LessonGrammarRule, lang: string): Array<Record<string, string>> | null {
  const primary = lang === "vi" ? rule.vn_context : rule.en_context;
  return primary ?? rule.vn_context ?? rule.en_context ?? null;
}

// A table ref is stored as JSON text: {"sheet_name": ..., "rows": [[cell, ...], ...]}.
// Each entry of `rows` is a table row and each of its entries a column; a single row
// collapses into a one-cell table.
function tableRefRows(text: string): string[][] | null {
  let rows: unknown;
  try {
    rows = JSON.parse(text)?.rows;
  } catch {
    return null;
  }
  if (!Array.isArray(rows) || rows.length === 0 || !rows.every(Array.isArray)) return null;
  return rows.length === 1 ? [[rows[0].join(", ")]] : rows.map((row) => row.map(String));
}

function GrammarItem({ rule, lang }: { rule: LessonGrammarRule; lang: string }) {
  const text = content(rule, lang);

  switch (rule.type) {
    case 1:
      return <h3 className="grammar-title">{text}</h3>;
    case 2:
      return <p className="grammar-desc">{text}</p>;
    case 3: {
      const [cn = "", vn = ""] = text.split("~");
      return (
        <div className="grammar-example">
          <div className="ex-cn" lang="zh-CN">
            {cn.trim()}
          </div>
          <div className="ex-vn">{vn.trim()}</div>
        </div>
      );
    }
    case 4: {
      const rows = contextRows(rule, lang);
      if (rows && rows.length > 0) {
        const headers = Object.keys(rows[0]);
        return (
          <GrammarTable headers={headers} rows={rows.map((row) => headers.map((h) => row[h] ?? ""))} />
        );
      }
      const refRows = tableRefRows(text);
      if (refRows) return <GrammarTable rows={refRows} />;
      return <div className="grammar-table-ref">{text}</div>;
    }
    case 5: {
      const [cn = "", vn = ""] = text.split("~");
      return (
        <div className="grammar-dialogue">
          <div className="dlg-cn" lang="zh-CN">
            {cn.trim()}
          </div>
          <div className="dlg-vn">{vn.trim()}</div>
        </div>
      );
    }
    default:
      return null;
  }
}

function GrammarTable({ headers, rows }: { headers?: string[]; rows: string[][] }) {
  return (
    <div className="grammar-table-container">
      <table className="grammar-table">
        {headers && (
          <thead>
            <tr>
              {headers.map((h) => (
                <th key={h}>{h}</th>
              ))}
            </tr>
          </thead>
        )}
        <tbody>
          {rows.map((row, i) => (
            <tr key={i}>
              {row.map((cell, j) => (
                <td key={j}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
