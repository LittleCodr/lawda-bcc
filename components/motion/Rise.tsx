import type { CSSProperties } from "react";

/** Heading text whose words rise out of the line as it scrolls into view. Plain text to crawlers and screen readers. */
export default function Rise({ children }: { children: string }) {
  const words = children.split(" ");
  return (
    <span className="rise">
      {words.map((word, i) => (
        <span key={i}>
          <span className="rise-word">
            <span style={{ "--i": i } as CSSProperties}>{word}</span>
          </span>
          {i < words.length - 1 ? " " : ""}
        </span>
      ))}
    </span>
  );
}
