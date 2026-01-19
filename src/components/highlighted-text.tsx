"use client";

import React from "react";

type HighlightedTextProps = {
  text: string;
  keywords: string;
};

export function HighlightedText({ text, keywords }: HighlightedTextProps) {
  if (!keywords || !text) {
    return <p className="leading-relaxed whitespace-pre-wrap">{text}</p>;
  }

  const keywordArray = keywords.split(',').map(k => k.trim()).filter(Boolean);
  if (keywordArray.length === 0) {
    return <p className="leading-relaxed whitespace-pre-wrap">{text}</p>;
  }

  // Escape special regex characters from keywords
  const escapedKeywords = keywordArray.map(keyword => 
    keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  );

  const regex = new RegExp(`(${escapedKeywords.join("|")})`, "gi");
  const parts = text.split(regex);

  return (
    <p className="leading-relaxed whitespace-pre-wrap">
      {parts.map((part, index) =>
        keywordArray.some(k => k.toLowerCase() === part.toLowerCase()) ? (
          <mark key={index} className="bg-accent/30 text-accent-foreground rounded px-1">
            {part}
          </mark>
        ) : (
          <React.Fragment key={index}>{part}</React.Fragment>
        )
      )}
    </p>
  );
}
