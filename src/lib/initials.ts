/** A short label for each player, for squares and tokens: one letter, two if someone shares it, and a number if those match as well. */
export function initials(names: string[]): string[] {
  const letters = names.map((n) => [...new Intl.Segmenter().segment(n.trim() || "?")].map((x) => x.segment));
  const one = letters.map((l) => l[0].toUpperCase());
  const two = letters.map((l, i) => one[i] + (l[1]?.trim() ?? "").toLowerCase());
  const same = (all: string[], i: number) => all.filter((x) => x === all[i]).length > 1;
  return names.map((_, i) => (!same(one, i) ? one[i] : !same(two, i) ? two[i] : `${two[i]}${two.slice(0, i + 1).filter((x) => x === two[i]).length}`));
}
