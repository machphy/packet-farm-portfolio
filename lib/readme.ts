/**
 * Fetch a repo README and turn it into simple, safe blocks (no HTML injection):
 * headings, paragraphs, bullet lists and code blocks. Images, badges and raw HTML are dropped.
 */
export type Block =
  | { t: "h"; level: number; text: string }
  | { t: "p"; text: string }
  | { t: "ul"; items: string[] }
  | { t: "code"; text: string };

export async function getReadme(repo: string): Promise<string | null> {
  for (const branch of ["main", "master"]) {
    try {
      const r = await fetch(`https://raw.githubusercontent.com/machphy/${repo}/${branch}/README.md`, {
        next: { revalidate: 86400 },
      });
      if (r.ok) return await r.text();
    } catch {
      /* try next */
    }
  }
  return null;
}

/** Strip inline markdown to plain text. */
export function inline(s: string) {
  return s
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/<[^>]+>/g, "")
    .replace(/[*_`]{1,3}([^*_`]+)[*_`]{1,3}/g, "$1")
    .replace(/&nbsp;/g, " ")
    .trim();
}

export function parseReadme(md: string, maxBlocks = 40): Block[] {
  const lines = md.replace(/\r/g, "").split("\n");
  const out: Block[] = [];
  let para: string[] = [];
  let list: string[] = [];
  const flush = () => {
    if (para.length) {
      const text = inline(para.join(" "));
      if (text) out.push({ t: "p", text });
      para = [];
    }
    if (list.length) {
      out.push({ t: "ul", items: list });
      list = [];
    }
  };
  for (let i = 0; i < lines.length && out.length < maxBlocks; i++) {
    const line = lines[i];
    if (/^```/.test(line.trim())) {
      flush();
      const code: string[] = [];
      i++;
      while (i < lines.length && !/^```/.test(lines[i].trim())) code.push(lines[i++]);
      if (code.length) out.push({ t: "code", text: code.slice(0, 24).join("\n") });
      continue;
    }
    const h = line.match(/^(#{1,4})\s+(.*)/);
    if (h) {
      flush();
      const text = inline(h[2]);
      if (text) out.push({ t: "h", level: h[1].length, text });
      continue;
    }
    const li = line.match(/^\s*[-*+•]\s+(.*)|^\s*\d+\.\s+(.*)/);
    if (li) {
      if (para.length) flush();
      const text = inline(li[1] ?? li[2] ?? "");
      if (text) list.push(text);
      continue;
    }
    if (!line.trim() || /^(-{3,}|\*{3,}|_{3,})$/.test(line.trim()) || /^\s*\|/.test(line) || /^\s*<\/?[a-z]/i.test(line) || /^>/.test(line)) {
      flush();
      continue;
    }
    if (list.length) flush();
    para.push(line.trim());
  }
  flush();
  return out;
}
