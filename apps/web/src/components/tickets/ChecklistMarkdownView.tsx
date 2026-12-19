import type { ReactElement } from 'react';
import ReactMarkdown from 'react-markdown';
import rehypeSanitize from 'rehype-sanitize';
import type { TicketCitation } from '@physiotwin/shared';

export interface ChecklistMarkdownViewProps {
  markdown: string | null;
  citations: TicketCitation[];
}

export function ChecklistMarkdownView({
  markdown,
  citations
}: ChecklistMarkdownViewProps): ReactElement {
  return (
    <section className="space-y-4 rounded-lg border border-subtle bg-surface p-4">
      <h2 className="text-sm font-semibold">AI Repair Checklist (Sanitized Markdown)</h2>
      {markdown !== null && markdown.trim().length > 0 ? (
        <article className="prose prose-sm max-w-none text-[13px] leading-relaxed text-[var(--pt-text-primary)] dark:prose-invert">
          <ReactMarkdown rehypePlugins={[rehypeSanitize]}>{markdown}</ReactMarkdown>
        </article>
      ) : (
        <p className="text-xs text-[var(--pt-text-secondary)]">
          No AI checklist attached yet. Trigger the LangGraph agent or consult the Knowledge Library.
        </p>
      )}

      {citations.length > 0 && (
        <div className="border-t border-subtle pt-3">
          <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-[var(--pt-text-secondary)]">
            Grounded Manual Citations (INV-08)
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {citations.map((c, idx) => (
              <span
                key={`${c.docId}-${idx}`}
                className="rounded-full border border-brand/40 bg-brand-soft px-2.5 py-0.5 text-[11px] font-medium text-brand tabular-mono"
              >
                {c.title} p.{c.pageNumber} {c.sectionRef}
              </span>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
