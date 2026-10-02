"use client";

import { useState, type ReactNode } from "react";
import { Check, Copy } from "lucide-react";

function inlineMarkdown(text: string, keyPrefix: string): ReactNode[] {
  const tokenPattern = /(`[^`]+`|\*\*[^*]+\*\*|__[^_]+__|\*[^*]+\*|_[^_]+_|\[[^\]]+\]\([^)]+\))/g;
  return text
    .split(tokenPattern)
    .filter(Boolean)
    .map((part, index) => {
      const key = `${keyPrefix}-${index}`;
      if (part.startsWith("`") && part.endsWith("`")) {
        return (
          <code
            key={key}
            className="rounded bg-[#101216] px-1.5 py-0.5 font-mono text-[0.9em] text-emerald-200"
          >
            {part.slice(1, -1)}
          </code>
        );
      }
      if (
        (part.startsWith("**") && part.endsWith("**")) ||
        (part.startsWith("__") && part.endsWith("__"))
      ) {
        return (
          <strong key={key} className="font-semibold text-[#f2f3f5]">
            {part.slice(2, -2)}
          </strong>
        );
      }
      if (
        (part.startsWith("*") && part.endsWith("*")) ||
        (part.startsWith("_") && part.endsWith("_"))
      ) {
        return <em key={key}>{part.slice(1, -1)}</em>;
      }
      const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (link) {
        const safeUrl = /^(https?:|mailto:)/i.test(link[2]) ? link[2] : undefined;
        return safeUrl ? (
          <a
            key={key}
            href={safeUrl}
            target="_blank"
            rel="noreferrer"
            className="text-emerald-300 underline decoration-emerald-300/40 underline-offset-2 hover:text-emerald-200"
          >
            {link[1]}
          </a>
        ) : (
          <span key={key}>{link[1]}</span>
        );
      }
      return <span key={key}>{part}</span>;
    });
}

function CodeBlock({ code, language }: { code: string; language: string }) {
  const [copied, setCopied] = useState(false);
  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="my-3 overflow-hidden rounded-xl border border-[#343943] bg-[#101216]">
      <div className="flex h-9 items-center justify-between border-b border-[#292d35] px-3 text-[10px] text-[#929aa6]">
        <span>{language || "Code"}</span>
        <button
          onClick={() => void copyCode()}
          className="flex items-center gap-1.5 rounded px-2 py-1 hover:bg-[#242831] hover:text-white"
          aria-label="Copy code"
        >
          {copied ? <Check size={12} /> : <Copy size={12} />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre className="overflow-x-auto p-4 font-mono text-xs leading-6 text-[#d6dde8]">
        <code>{code}</code>
      </pre>
    </div>
  );
}

function isBlockStart(lines: string[], index: number): boolean {
  const line = lines[index];
  return (
    /^(#{1,6})\s|^```|^\s*([-*_]\s*){3,}$|^>\s?|^\s*[-*+]\s+|^\s*\d+[.)]\s+/.test(line) ||
    (line.includes("|") && Boolean(lines[index + 1]?.match(/^\s*\|?\s*:?-{3,}/)))
  );
}

function renderBlocks(lines: string[], prefix: string): ReactNode[] {
  const blocks: ReactNode[] = [];
  let index = 0;
  while (index < lines.length) {
    const line = lines[index];
    if (!line.trim()) {
      index++;
      continue;
    }

    if (line.startsWith("```")) {
      const language = line.slice(3).trim();
      const codeLines: string[] = [];
      index++;
      while (index < lines.length && !lines[index].startsWith("```"))
        codeLines.push(lines[index++]);
      if (index < lines.length) index++;
      blocks.push(
        <CodeBlock
          key={`${prefix}-code-${index}`}
          code={codeLines.join("\n")}
          language={language}
        />,
      );
      continue;
    }

    const heading = line.match(/^(#{1,6})\s+(.*)$/);
    if (heading) {
      const level = heading[1].length;
      const className =
        level === 1
          ? "mt-5 text-xl font-semibold text-[#f3f4f6]"
          : level === 2
            ? "mt-5 text-lg font-semibold text-[#f3f4f6]"
            : "mt-4 text-base font-semibold text-[#eef0f3]";
      blocks.push(
        <div key={`${prefix}-heading-${index}`} className={className}>
          {inlineMarkdown(heading[2], `${prefix}-h-${index}`)}
        </div>,
      );
      index++;
      continue;
    }

    if (/^\s*([-*_]\s*){3,}$/.test(line)) {
      blocks.push(<hr key={`${prefix}-hr-${index}`} className="my-4 border-[#343943]" />);
      index++;
      continue;
    }

    if (line.startsWith(">")) {
      const quote: string[] = [];
      while (index < lines.length && lines[index].startsWith(">"))
        quote.push(lines[index++].replace(/^>\s?/, ""));
      blocks.push(
        <blockquote
          key={`${prefix}-quote-${index}`}
          className="my-3 border-l-2 border-emerald-400/50 pl-4 text-[#aeb6c2]"
        >
          {renderBlocks(quote, `${prefix}-q-${index}`)}
        </blockquote>,
      );
      continue;
    }

    const listStart = line.match(/^\s*([-*+]|\d+[.)])\s+(.*)$/);
    if (listStart) {
      const ordered = /^\d/.test(listStart[1]);
      const items: string[] = [];
      while (index < lines.length) {
        const item = lines[index].match(/^\s*([-*+]|\d+[.)])\s+(.*)$/);
        if (!item || /^\d/.test(item[1]) !== ordered) break;
        items.push(item[2]);
        index++;
      }
      const List = ordered ? "ol" : "ul";
      blocks.push(
        <List
          key={`${prefix}-list-${index}`}
          className={`my-2 space-y-1.5 pl-6 ${ordered ? "list-decimal" : "list-disc"}`}
        >
          {items.map((item, itemIndex) => (
            <li key={itemIndex} className="pl-1">
              {inlineMarkdown(item, `${prefix}-li-${index}-${itemIndex}`)}
            </li>
          ))}
        </List>,
      );
      continue;
    }

    if (line.includes("|") && lines[index + 1]?.match(/^\s*\|?\s*:?-{3,}/)) {
      const cells = (row: string) =>
        row
          .trim()
          .replace(/^\|/u, "")
          .replace(/\|$/u, "")
          .split("|")
          .map((cell) => cell.trim());
      const headers = cells(line);
      index += 2;
      const rows: string[][] = [];
      while (index < lines.length && lines[index].includes("|")) rows.push(cells(lines[index++]));
      blocks.push(
        <div
          key={`${prefix}-table-${index}`}
          className="my-3 overflow-x-auto rounded-lg border border-[#343943]"
        >
          <table className="w-full border-collapse text-left text-xs">
            <thead className="bg-[#22262e]">
              {
                <tr>
                  {headers.map((cell, cellIndex) => (
                    <th
                      key={cellIndex}
                      className="border-b border-[#343943] px-3 py-2 font-semibold text-[#f0f1f3]"
                    >
                      {inlineMarkdown(cell, `${prefix}-th-${cellIndex}`)}
                    </th>
                  ))}
                </tr>
              }
            </thead>
            <tbody>
              {rows.map((row, rowIndex) => (
                <tr key={rowIndex} className="border-b border-[#292d35] last:border-0">
                  {headers.map((_, cellIndex) => (
                    <td key={cellIndex} className="px-3 py-2 align-top text-[#c4cad3]">
                      {inlineMarkdown(
                        row[cellIndex] ?? "",
                        `${prefix}-td-${rowIndex}-${cellIndex}`,
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>,
      );
      continue;
    }

    const paragraph: string[] = [line];
    index++;
    while (index < lines.length && lines[index].trim() && !isBlockStart(lines, index))
      paragraph.push(lines[index++]);
    blocks.push(
      <p key={`${prefix}-p-${index}`} className="my-2 leading-7">
        {inlineMarkdown(paragraph.join(" "), `${prefix}-p-${index}`)}
      </p>,
    );
  }
  return blocks;
}

export default function MarkdownMessage({ content }: { content: string }) {
  return (
    <div className="min-w-0">{renderBlocks(content.replace(/\r\n?/g, "\n").split("\n"), "md")}</div>
  );
}
