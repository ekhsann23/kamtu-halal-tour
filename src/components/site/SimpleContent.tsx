import { Marked } from "./Marked";

/** Render teks artikel sederhana secara aman (tanpa HTML mentah): "## " subjudul, "- " poin. */
export function SimpleContent({ text }: { text: string }) {
  const blocks: React.ReactNode[] = [];
  let list: string[] = [];
  const flush = () => {
    if (list.length) {
      blocks.push(
        <ul key={`ul${blocks.length}`}>
          {list.map((l, i) => <li key={i}><Marked text={l} /></li>)}
        </ul>,
      );
      list = [];
    }
  };
  for (const raw of text.split("\n")) {
    const line = raw.trim();
    if (!line) { flush(); continue; }
    if (line.startsWith("- ")) { list.push(line.slice(2)); continue; }
    flush();
    if (line.startsWith("## ")) blocks.push(<h2 key={blocks.length}>{line.slice(3)}</h2>);
    else blocks.push(<p key={blocks.length}><Marked text={line} /></p>);
  }
  flush();
  return <div className="prose-simple">{blocks}</div>;
}
