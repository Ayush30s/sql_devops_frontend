"use client";

import { Fragment, useMemo } from "react";
import type { CodeBlock } from "@/lib/types";
import { CodeBlockView } from "./code-block";

/**
 * The lesson body: server-rendered HTML with the code fences spliced back in as
 * interactive blocks, so examples can really run against the lesson's dataset.
 */
export function Lesson({ html, blocks, dataset, onUse }: { html: string; blocks: CodeBlock[]; dataset?: string | null; onUse?: (code: string) => void }) {
  const parts = useMemo(() => html.split(/<!--dsa-code-(\d+)-->/), [html]);
  return (
    <div className="prose">
      {parts.map((part, i) =>
        i % 2 === 0 ? (
          part ? (
            <div key={i} dangerouslySetInnerHTML={{ __html: part }} />
          ) : (
            <Fragment key={i} />
          )
        ) : (
          <CodeBlockView key={i} block={blocks[Number(part)]} dataset={dataset} onUse={onUse} />
        ),
      )}
    </div>
  );
}
