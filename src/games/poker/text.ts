/** Words shown at the table. Pure functions shared by the computer and online modes. */
import type { Style } from "./bot";
import { legal, type Action, type Table } from "./engine";

export const STACKS = [500, 1000, 2000] as const;

export const fmt = (n: number) => n.toLocaleString("en-US");

/** How a computer player played, shown on the results screen. */
export function styleLabel(s: Style) {
  const a = s.tight > 0.6 ? "Tight" : s.tight < 0.42 ? "Loose" : "Steady";
  const b = s.aggro > 0.62 ? "aggressive" : s.aggro < 0.42 ? "a caller" : "balanced";
  return `${a}, ${b}${s.bluff > 0.16 ? ", bluffs a lot" : ""}`;
}

/** Display names with the viewer's own seat shown as "You". */
export const namesFor = (t: Table, me: number | null) => t.seats.map((s, i) => (i === me ? "You" : s.name));

/** What just happened, built from the table before the action is applied. */
export function actionText(t: Table, a: Action, names: string[]) {
  const i = t.toAct!;
  const you = names[i] === "You";
  const verb = (me: string, them: string) => `${names[i]} ${you ? me : them}`;
  const L = legal(t, i);
  switch (a.type) {
    case "fold": return `${verb("fold", "folds")}.`;
    case "check": return `${verb("check", "checks")}.`;
    case "call": return L.toCall >= t.seats[i].stack ? `${verb("call", "calls")} all in.` : `${verb("call", "calls")} ${fmt(L.toCall)}.`;
    case "raise":
      if (a.to === L.maxRaiseTo) return `${verb("go", "goes")} all in!`;
      return t.currentBet === 0 ? `${verb("bet", "bets")} ${fmt(a.to)}.` : `${verb("raise to", "raises to")} ${fmt(a.to)}.`;
  }
}

export function dealMessage(t: Table, names: string[], prevBb?: number) {
  const d = names[t.dealer];
  const msg = `Hand ${t.handNo}. ${d === "You" ? "You have" : `${d} has`} the button.`;
  return prevBb !== undefined && t.bb !== prevBb ? `Blinds are up: ${t.sb}/${t.bb}. ${msg}` : msg;
}

/** One line per pot once a hand is over. */
export function resultLines(t: Table, names: string[]) {
  const r = t.result;
  if (!r) return [];
  return r.pots.map((p, k) => {
    const ns = p.winners.map((w) => names[w]);
    const who = ns.length > 1 ? `${ns.join(" and ")} split` : ns[0] === "You" ? "You win" : `${ns[0]} wins`;
    const what = r.pots.length > 1 ? `${k === 0 ? "the main pot" : "a side pot"} of ${fmt(p.amount)}` : fmt(p.amount);
    if (p.eligible.length === 1 && r.showdown) return `${ns[0] === "You" ? "You get" : `${ns[0]} gets`} ${fmt(p.amount)} back.`;
    return `${who} ${what}${p.hand ? ` with ${p.hand}` : ""}.`;
  });
}
