import React from "react";
import { Text } from "react-native";
import { wordStartAt } from "../../utils/kid";

// Soft yellow behind the paragraph being read; the current word keeps the
// stronger gold so it still stands out inside it.
const PARAGRAPH_HIGHLIGHT = "#FFF4B3";
const WORD_HIGHLIGHT = "#FFD700";

export const KaraokeText = ({
  text,
  isActive,
  charIndex,
  className,
}: {
  text: string;
  isActive: boolean;
  charIndex: number | null;
  className?: string;
}) => {
  if (!isActive || charIndex == null || charIndex < 0) {
    return <Text className={className}>{text}</Text>;
  }

  const start = Math.min(Math.max(0, charIndex), text.length);
  const after = text.slice(start);
  const match = after.match(/[\s\n\t]/);
  const relativeWordEnd = match ? match.index! : after.length;
  const wordEnd = start + relativeWordEnd;

  // Scan back to the whitespace before the cursor. The previous regex matched
  // the last whitespace on the current line and then used lastIndexOf on that
  // character, which picked the wrong boundary whenever a space appeared
  // earlier in the string than the newline that actually starts the word.
  const wordStart = wordStartAt(text, start);

  // Paragraphs are separated by newlines (normalizeNewlines collapses runs of
  // them to one), so the active paragraph runs from the newline before the
  // word to the newline after it.
  const paragraphStart = text.lastIndexOf("\n", wordStart - 1) + 1;
  const nextBreak = text.indexOf("\n", wordEnd);
  const paragraphEnd = nextBreak === -1 ? text.length : nextBreak;

  const before = text.slice(0, paragraphStart);
  const paragraphPrefix = text.slice(paragraphStart, wordStart);
  const currentWord = text.slice(wordStart, wordEnd);
  const paragraphSuffix = text.slice(wordEnd, paragraphEnd);
  const rest = text.slice(paragraphEnd);

  return (
    <Text className={className}>
      <Text>{before}</Text>
      <Text style={{ backgroundColor: PARAGRAPH_HIGHLIGHT }}>
        {paragraphPrefix}
        <Text
          className="px-1 rounded-sm"
          style={{ backgroundColor: WORD_HIGHLIGHT }}
        >
          {currentWord}
        </Text>
        {paragraphSuffix}
      </Text>
      <Text>{rest}</Text>
    </Text>
  );
};
