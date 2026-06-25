import { Fragment } from "react";

/**
 * Renders a search snippet that marks matches with the literal sentinels
 * `[[hl]] ... [[/hl]]` (emitted by the search RPC). Text is rendered through
 * React text nodes, which escape HTML automatically — so spreadsheet content
 * containing markup cannot inject anything. No dangerouslySetInnerHTML.
 */
export default function Highlight({ text }: { text: string }) {
  const parts = text.split(/(\[\[hl\]\]|\[\[\/hl\]\])/g);
  let on = false;
  return (
    <>
      {parts.map((part, i) => {
        if (part === "[[hl]]") {
          on = true;
          return null;
        }
        if (part === "[[/hl]]") {
          on = false;
          return null;
        }
        if (part === "") return null;
        return on ? (
          <mark key={i} className="rounded bg-caley-blue/15 px-0.5 text-caley-navy">
            {part}
          </mark>
        ) : (
          <Fragment key={i}>{part}</Fragment>
        );
      })}
    </>
  );
}
