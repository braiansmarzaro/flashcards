"use client";

import React from "react";

interface MarkdownRendererProps {
  content: string;
  className?: string;
}

interface Block {
  type: "text" | "code";
  content: string;
  lang?: string;
}

function parseBlocks(text: string): Block[] {
  const blocks: Block[] = [];
  const lines = text.split("\n");
  let i = 0;

  while (i < lines.length) {
    const fenceMatch = lines[i].match(/^```(\w*)/);
    if (fenceMatch) {
      const lang = fenceMatch[1] || undefined;
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].startsWith("```")) {
        codeLines.push(lines[i]);
        i++;
      }
      blocks.push({ type: "code", content: codeLines.join("\n"), lang });
      i++; // skip closing fence
    } else {
      const textLines: string[] = [];
      while (i < lines.length && !lines[i].match(/^```/)) {
        textLines.push(lines[i]);
        i++;
      }
      const content = textLines.join("\n").trim();
      if (content) {
        blocks.push({ type: "text", content });
      }
    }
  }

  return blocks;
}

function renderInline(text: string): React.ReactNode[] {
  const parts: React.ReactNode[] = [];
  const regex = /(\*\*(.*?)\*\*)|(`([^`]+)`)/g;
  let lastIndex = 0;
  let match;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    if (match[1]) {
      // bold
      parts.push(
        <strong key={match.index} className="font-semibold text-white">
          {match[2]}
        </strong>
      );
    } else if (match[3]) {
      // inline code
      parts.push(
        <code
          key={match.index}
          className="rounded bg-charcoal-700 px-1.5 py-0.5 font-mono text-[0.85em] text-emerald"
        >
          {match[4]}
        </code>
      );
    }
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }

  return parts;
}

export default function MarkdownRenderer({ content, className }: MarkdownRendererProps) {
  const blocks = parseBlocks(content);

  return (
    <div className={className}>
      {blocks.map((block, i) => {
        if (block.type === "code") {
          return (
            <pre
              key={i}
              className="my-2 overflow-x-auto rounded-xl bg-charcoal-900 p-3 text-left"
            >
              <code className="font-mono text-sm leading-relaxed text-emerald/90">
                {block.content}
              </code>
            </pre>
          );
        }

        return block.content.split("\n").map((line, j) => {
          const listMatch = line.match(/^- (.+)/);
          if (listMatch) {
            return (
              <p key={`${i}-${j}`} className="my-0.5 text-left">
                <span className="mr-2 text-emerald/50">•</span>
                {renderInline(listMatch[1])}
              </p>
            );
          }
          return (
            <p key={`${i}-${j}`} className="my-1">
              {renderInline(line)}
            </p>
          );
        });
      })}
    </div>
  );
}
