import { Fragment } from "react";

// Mini rendu Markdown (gras, titres, listes, séparateurs) sans HTML brut : pas de risque d'injection.
function inline(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((p, i) =>
    p.startsWith("**") && p.endsWith("**") ? <strong key={i}>{p.slice(2, -2)}</strong> : <Fragment key={i}>{p}</Fragment>,
  );
}

export default function Markdown({ text }: { text: string }) {
  const lines = text.replace(/\r/g, "").split("\n");
  const out: React.ReactNode[] = [];
  let list: { ordered: boolean; start: number; items: string[] } | null = null;
  const flush = () => {
    if (!list) return;
    const items = list.items.map((it, i) => <li key={i}>{inline(it)}</li>);
    out.push(list.ordered ? <ol key={out.length} start={list.start}>{items}</ol> : <ul key={out.length}>{items}</ul>);
    list = null;
  };
  for (const raw of lines) {
    const line = raw.trimEnd();
    const ul = line.match(/^\s*[-*•]\s+(.*)$/);
    const ol = line.match(/^\s*(\d+)[.)]\s+(.*)$/);
    if (ul || ol) {
      const ordered = !!ol;
      if (!list || list.ordered !== ordered) {
        flush();
        // une liste numérotée garde le numéro écrit par l'IA (ex. question 3 après des réponses a, b, c)
        list = { ordered, start: ol ? Number(ol[1]) : 1, items: [] };
      }
      list.items.push(ol ? ol[2] : ul![1]);
      continue;
    }
    flush();
    if (!line.trim()) continue;
    if (/^-{3,}$/.test(line.trim())) out.push(<hr key={out.length} />);
    else if (line.startsWith("### ")) out.push(<h3 key={out.length}>{inline(line.slice(4))}</h3>);
    else if (line.startsWith("## ") || line.startsWith("# ")) out.push(<h2 key={out.length}>{inline(line.replace(/^#+\s/, ""))}</h2>);
    else out.push(<p key={out.length}>{inline(line)}</p>);
  }
  flush();
  return <div className="md">{out}</div>;
}
