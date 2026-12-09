// A fretboard picture for lessons and games: high e on top (like tab), the
// nut on the left, open strings just left of it. Dots carry a label (a note
// name, a degree, a finger) and a role (root / chord tone / plain / faint).
// In a game every fret is a tap target.

export interface Mark {
  s: number;
  f: number;
  label?: string;
  role?: "root" | "tone" | "plain" | "faint" | "good" | "bad";
}

export interface NeckOptions {
  from?: number;
  to?: number;
  /** Strings to draw labels for / allow taps on (all six are drawn). */
  strings?: number[];
  tappable?: boolean;
  /** Draw these strings brighter (the ones a lesson is about). */
  focus?: number[];
  /** "E A D G B e" down the left. */
  names?: boolean;
}

const INLAYS = [3, 5, 7, 9, 15, 17, 19, 21];
const NAMES = ["", "e", "B", "G", "D", "A", "E"];

export function neckSvg(marks: Mark[], opt: NeckOptions = {}): string {
  const from = opt.from ?? 0;
  const to = opt.to ?? 12;
  const frets = to - from; // spaces drawn (fret from+1 … to)
  const openCol = from === 0;
  const left = (opt.names !== false ? 18 : 4) + (openCol ? 26 : 8);
  const right = 8;
  const top = 12;
  const gap = 22;
  const W = Math.max(300, left + right + frets * 28);
  const fw = (W - left - right) / frets;
  const H = top + gap * 5 + 26;
  const y = (s: number) => top + (s - 1) * gap;
  const x = (f: number) => (f === 0 && openCol ? left - 14 : left + (f - from - 0.5) * fw);
  const p: string[] = [];
  p.push(`<rect x="${left}" y="${top - 7}" width="${W - left - right}" height="${gap * 5 + 14}" rx="3" class="nk-wood"/>`);
  for (let f = from + 1; f <= to; f++) {
    const cx = left + (f - from - 0.5) * fw;
    if (f % 12 === 0) p.push(`<circle cx="${cx}" cy="${top + gap * 1.5}" r="3.5" class="nk-inlay"/><circle cx="${cx}" cy="${top + gap * 3.5}" r="3.5" class="nk-inlay"/>`);
    else if (INLAYS.includes(f)) p.push(`<circle cx="${cx}" cy="${top + gap * 2.5}" r="3.5" class="nk-inlay"/>`);
  }
  for (let f = from; f <= to; f++) {
    const fx = left + (f - from) * fw;
    p.push(`<line x1="${fx}" y1="${top - 7}" x2="${fx}" y2="${top + gap * 5 + 7}" class="${f === 0 ? "nk-nut" : "nk-fret"}"/>`);
  }
  for (let s = 1; s <= 6; s++) {
    const dim = opt.focus && !opt.focus.includes(s) ? " dim" : "";
    p.push(`<line x1="${openCol ? left - 22 : left}" y1="${y(s)}" x2="${W - right}" y2="${y(s)}" class="nk-string${dim}" stroke-width="${0.7 + s * 0.28}"/>`);
    if (opt.names !== false) p.push(`<text x="5" y="${y(s) + 4}" class="nk-sname${dim}">${NAMES[s]}</text>`);
  }
  for (let f = Math.max(1, from + 1); f <= to; f++)
    if (f === from + 1 || INLAYS.includes(f) || f % 12 === 0) p.push(`<text x="${left + (f - from - 0.5) * fw}" y="${H - 4}" class="nk-num">${f}</text>`);
  if (opt.tappable) {
    const ss = opt.strings ?? [1, 2, 3, 4, 5, 6];
    for (const s of ss)
      for (let f = from; f <= to; f++) {
        if (f === 0 && !openCol) continue;
        const cx = x(f);
        const w = f === 0 ? 24 : fw;
        p.push(`<rect x="${cx - w / 2}" y="${y(s) - gap / 2}" width="${w}" height="${gap}" class="nk-hit" data-s="${s}" data-f="${f}"/>`);
      }
  }
  for (const m of marks) {
    if (m.f < from || m.f > to) continue;
    const cx = x(m.f);
    const r = m.f === 0 ? 8.5 : Math.min(10, fw * 0.4);
    p.push(`<g class="nk-mark ${m.role ?? "plain"}" data-s="${m.s}" data-f="${m.f}"><circle cx="${cx}" cy="${y(m.s)}" r="${r}"/>${m.label ? `<text x="${cx}" y="${y(m.s) + 3.8}">${m.label}</text>` : ""}</g>`);
  }
  return `<svg viewBox="0 0 ${W} ${H}" class="neck${opt.tappable ? " tappable" : ""}" role="img" aria-label="Fretboard">${p.join("")}</svg>`;
}
