// Enough of Markdown to read the documents in docs/: headings, paragraphs, lists, tables, code, quotes, links and pictures.
export const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Where a link written in the document at `from` leads: another document opens on the dev page, a file opens as itself. */
function target(href: string, from: string): string {
  if (/^(https?:|mailto:|#)/.test(href)) return href.startsWith('#') ? '#' + encodeURI(from) : href;
  if (/^[a-z][a-z0-9+.-]*:/i.test(href)) return '#';
  const path = decodeURI(new URL(href, 'http://x/' + encodeURI(from)).pathname).slice(1);
  return path.endsWith('.md') ? '#' + encodeURI(path) : '/' + encodeURI(path);
}
function inline(s: string, from: string): string {
  const kept: string[] = [], keep = (h: string) => `\u0000${kept.push(h) - 1}\u0000`;
  s = s.replace(/`([^`]+)`/g, (_, c) => keep(`<code>${esc(c)}</code>`));
  s = s.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (_, a, u) => keep(`<img alt="${esc(a)}" src="${esc(target(u, from))}">`));
  s = s.replace(/\[([^\]]+)\]\(((?:[^()\s]|\([^()]*\))+)\)/g, (_, t, u) => keep(`<a href="${esc(target(u, from))}">`) + t + keep('</a>'));
  s = s.replace(/(^|[\s(])(https?:\/\/[^\s)<>]+[^\s)<>.,;:])/g, (_, p, u) => p + keep(`<a href="${esc(u)}">${esc(u)}</a>`));
  s = esc(s).replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/(^|[^\w*])\*([^*\s][^*]*)\*/g, '$1<i>$2</i>');
  return s.replace(/\u0000(\d+)\u0000/g, (_, i) => kept[+i]);
}
const ITEM = /^(\s*)([-*]|\d+\.)\s+(.*)$/;
export function markdown(text: string, from: string): string {
  const L = text.replace(/\r/g, '').split('\n'), out: string[] = [], t = (s: string) => inline(s, from);
  let i = 0;
  /** A list from line i, whose marks are indented by `ind`; a deeper mark starts a list inside the item before it. */
  const list = (ind: number): string => {
    const tag = /\d/.test(ITEM.exec(L[i])![2]) ? 'ol' : 'ul', items: string[] = [];
    while (i < L.length) {
      const m = ITEM.exec(L[i]);
      if (m && m[1].length > ind + 1 && items.length) { items[items.length - 1] += list(m[1].length); continue; }
      if (m && m[1].length < ind) break;
      if (m) { let s = m[3]; i++; while (i < L.length && L[i].trim() && !ITEM.test(L[i]) && /^\s/.test(L[i])) s += ' ' + L[i++].trim(); items.push(t(s)); continue; }
      if (!L[i].trim() && ITEM.test(L[i + 1] ?? '')) { i++; continue; }
      break;
    }
    return `<${tag}>${items.map(s => `<li>${s}</li>`).join('')}</${tag}>`;
  };
  while (i < L.length) {
    const s = L[i];
    if (!s.trim()) { i++; continue; }
    if (/^\s*```/.test(s)) { const b: string[] = []; i++; while (i < L.length && !/^\s*```/.test(L[i])) b.push(L[i++]); i++; out.push(`<pre><code>${esc(b.join('\n'))}</code></pre>`); continue; }
    const h = /^(#{1,6})\s+(.*)$/.exec(s); if (h) { out.push(`<h${h[1].length}>${t(h[2])}</h${h[1].length}>`); i++; continue; }
    if (/^(-{3,}|\*{3,})\s*$/.test(s)) { out.push('<hr>'); i++; continue; }
    if (/^>/.test(s)) { const b: string[] = []; while (i < L.length && /^>/.test(L[i])) b.push(L[i++].replace(/^>\s?/, '')); out.push(`<blockquote>${markdown(b.join('\n'), from)}</blockquote>`); continue; }
    if (/^\s*\|/.test(s)) {
      const rows: string[][] = []; while (i < L.length && /^\s*\|/.test(L[i])) rows.push(L[i++].trim().replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map(c => c.trim().replace(/\\\|/g, '|')));
      const head = rows[1]?.every(c => /^:?-+:?$/.test(c)), body = head ? rows.slice(2) : rows;
      out.push(`<div class="scroll"><table>${head ? `<tr>${rows[0].map(c => `<th>${t(c)}</th>`).join('')}</tr>` : ''}${body.map(r => `<tr>${r.map(c => `<td>${t(c)}</td>`).join('')}</tr>`).join('')}</table></div>`); continue;
    }
    if (ITEM.test(s)) { out.push(list(ITEM.exec(s)![1].length)); continue; }
    const b: string[] = [s]; i++;
    while (i < L.length && L[i].trim() && !/^(#{1,6}\s|>|\s*```|\s*\|)/.test(L[i]) && !ITEM.test(L[i])) b.push(L[i++]);
    out.push(`<p>${t(b.join(' '))}</p>`);
  }
  return out.join('\n');
}
