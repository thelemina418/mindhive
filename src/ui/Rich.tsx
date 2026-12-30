/** Plain text with its few marked words set: one between `**` heavy, one between `*` in italics. */
export const Rich = ({ children: text }: { children: string }) => (
  <>
    {text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/).map((part, i) =>
      part.startsWith('**') ? <b key={i}>{part.slice(2, -2)}</b> : part.startsWith('*') ? <i key={i}>{part.slice(1, -1)}</i> : part,
    )}
  </>
);
