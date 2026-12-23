import type { Accent, ArtKind } from "@/data/games";
import type { ReactNode } from "react";

const C = {
  lav: "#8B7CF6", pink: "#FFB7C5", mint: "#A8D8C8", sun: "#FFD98E",
  peach: "#FFCBA4", ink: "#292638", white: "#FFFFFF",
};

export const tint: Record<Accent, string> = {
  lavender: "#ECE9FD", pink: "#FFE9EE", mint: "#E4F3EE", sun: "#FFF1D2", peach: "#FFE6D6",
};

function Scene({ art }: { art: ArtKind }) {
  switch (art) {
    case "scribble":
      return (<>
        <path d="M40 140 C70 60 110 180 150 100 S220 70 260 120" stroke={C.lav} strokeWidth="10" strokeLinecap="round" fill="none" />
        <circle cx="240" cy="60" r="22" fill={C.sun} />
        <g transform="rotate(35 200 130)"><rect x="150" y="118" width="110" height="24" rx="8" fill={C.ink} /><rect x="150" y="118" width="26" height="24" rx="8" fill={C.pink} /><path d="M260 118 l26 12 l-26 12z" fill={C.peach} /></g>
      </>);
    case "words":
      return (<>
        {["W", "O", "R", "D"].map((l, i) => (
          <g key={l} transform={`rotate(${[-8, 5, -4, 9][i]} ${70 + i * 62} 100)`}>
            <rect x={42 + i * 62} y="70" width="56" height="60" rx="14" fill={[C.pink, C.white, C.mint, C.lav][i]} stroke={C.ink} strokeWidth="3" />
            <text x={70 + i * 62} y="112" textAnchor="middle" fontSize="34" fontWeight="800" fill={C.ink}>{l}</text>
          </g>
        ))}
        <circle cx="50" cy="42" r="8" fill={C.ink} /><circle cx="272" cy="160" r="12" fill={C.peach} />
      </>);
    case "trivia":
      return (<>
        <circle cx="160" cy="100" r="66" fill={C.lav} />
        <text x="160" y="132" textAnchor="middle" fontSize="92" fontWeight="800" fill={C.white}>?</text>
        <rect x="40" y="36" width="64" height="30" rx="15" fill={C.white} /><circle cx="62" cy="51" r="5" fill={C.pink} /><circle cx="82" cy="51" r="5" fill={C.mint} />
        <rect x="220" y="140" width="64" height="30" rx="15" fill={C.sun} />
      </>);
    case "castle":
      return (<>
        <path d="M90 160 V80 h20 v14 h20 V80 h20 v14 h20 V80 h20 v14 h20 V80 h20 v80z" fill={C.white} stroke={C.ink} strokeWidth="4" strokeLinejoin="round" />
        <path d="M148 160 v-32 a22 22 0 0 1 44 0 v32z" fill={C.lav} stroke={C.ink} strokeWidth="4" />
        <path d="M240 60 v-30 l28 10 l-28 10" fill={C.pink} stroke={C.ink} strokeWidth="3" strokeLinejoin="round" /><path d="M240 60 v50" stroke={C.ink} strokeWidth="4" />
        <ellipse cx="160" cy="166" rx="120" ry="10" fill={C.mint} opacity=".7" />
      </>);
    case "bluff":
      return (<>
        {[-24, 0, 24].map((r, i) => (
          <g key={r} transform={`rotate(${r} 160 170)`}>
            <rect x="120" y="40" width="80" height="112" rx="14" fill={C.white} stroke={C.ink} strokeWidth="3" />
            <circle cx="160" cy="96" r="16" fill={[C.pink, C.sun, C.lav][i]} />
          </g>
        ))}
        <circle cx="52" cy="140" r="14" fill={C.sun} /><circle cx="270" cy="50" r="9" fill={C.ink} />
      </>);
    case "tiles":
      return (<>
        {Array.from({ length: 12 }).map((_, i) => {
          const x = i % 4, y = Math.floor(i / 4);
          const col = [C.lav, C.pink, C.mint, C.sun, C.peach][(i * 3 + y) % 5];
          return <rect key={i} x={62 + x * 50} y={42 + y * 44} width="42" height="38" rx="11" fill={col} transform={i === 5 ? "rotate(-10 132 105)" : undefined} />;
        })}
      </>);
    case "fingers":
      return (<>
        <circle cx="160" cy="100" r="70" fill={C.white} stroke={C.ink} strokeWidth="4" />
        <path d="M172 52 L128 112 h30 l-10 40 l46 -66 h-32z" fill={C.sun} stroke={C.ink} strokeWidth="4" strokeLinejoin="round" />
        <circle cx="50" cy="50" r="10" fill={C.pink} /><circle cx="272" cy="150" r="14" fill={C.lav} />
      </>);
    case "trade":
      return (<>
        <path d="M60 140 Q110 40 170 90 T270 50" stroke={C.ink} strokeWidth="4" strokeDasharray="4 10" strokeLinecap="round" fill="none" />
        {[[60, 140, C.pink], [170, 90, C.mint], [270, 50, C.sun]].map(([x, y, f]) => (
          <circle key={String(x)} cx={x as number} cy={y as number} r="20" fill={f as string} stroke={C.ink} strokeWidth="4" />
        ))}
        <path d="M120 146 l50 -16 l-14 34z" fill={C.lav} stroke={C.ink} strokeWidth="3" strokeLinejoin="round" />
      </>);
    case "quiz":
      return (<>
        <path d="M50 40 h150 a16 16 0 0 1 16 16 v40 a16 16 0 0 1 -16 16 h-90 l-30 24 v-24 h-30 a16 16 0 0 1 -16 -16 v-40 a16 16 0 0 1 16 -16z" fill={C.white} stroke={C.ink} strokeWidth="3" />
        <circle cx="90" cy="76" r="8" fill={C.pink} /><circle cx="125" cy="76" r="8" fill={C.sun} /><circle cx="160" cy="76" r="8" fill={C.mint} />
        <circle cx="250" cy="140" r="30" fill={C.lav} /><path d="M236 140 l10 10 l20 -22" stroke={C.white} strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      </>);
    case "bomb":
      return (<>
        <circle cx="150" cy="118" r="52" fill={C.ink} />
        <path d="M186 78 q18 -22 34 -14" stroke={C.ink} strokeWidth="6" strokeLinecap="round" fill="none" />
        <path d="M226 46 l6 14 l14 -6 l-8 12 l12 8 l-15 2 l1 15 l-10 -11 l-12 8 l4 -14 l-14 -6 l15 -2z" fill={C.sun} stroke={C.ink} strokeWidth="2" />
        <ellipse cx="130" cy="98" rx="12" ry="8" fill={C.white} opacity=".35" transform="rotate(-30 130 98)" />
        <circle cx="60" cy="50" r="9" fill={C.pink} />
      </>);
    case "colors":
      return (<>
        <circle cx="122" cy="100" r="56" fill={C.pink} opacity=".9" /><circle cx="180" cy="100" r="56" fill={C.sun} opacity=".9" /><circle cx="151" cy="140" r="56" fill={C.mint} opacity=".9" />
        <circle cx="151" cy="112" r="14" fill={C.white} />
      </>);
    case "imposter":
      return (<>
        {[[80, C.pink], [160, C.mint], [240, C.sun]].map(([x, f], i) => (
          <g key={i}>
            <circle cx={x as number} cy="84" r="26" fill={i === 1 ? "none" : (f as string)} stroke={C.ink} strokeWidth="4" strokeDasharray={i === 1 ? "7 7" : undefined} />
            <path d={`M${(x as number) - 34} 160 a34 34 0 0 1 68 0z`} fill={i === 1 ? "none" : (f as string)} stroke={C.ink} strokeWidth="4" strokeDasharray={i === 1 ? "7 7" : undefined} />
          </g>
        ))}
        <text x="160" y="98" textAnchor="middle" fontSize="34" fontWeight="800" fill={C.lav}>?</text>
      </>);
    case "snake":
      return (<>
        <path d="M58 150 C 58 92 128 156 162 104 S 246 64 256 112" stroke={C.ink} strokeWidth="36" strokeLinecap="round" fill="none" />
        <path d="M58 150 C 58 92 128 156 162 104 S 246 64 256 112" stroke={C.lav} strokeWidth="26" strokeLinecap="round" fill="none" />
        <circle cx="258" cy="112" r="24" fill={C.lav} stroke={C.ink} strokeWidth="4" />
        <circle cx="264" cy="102" r="6" fill={C.white} /><circle cx="266" cy="102" r="3" fill={C.ink} />
        <circle cx="264" cy="124" r="6" fill={C.white} /><circle cx="266" cy="124" r="3" fill={C.ink} />
        <path d="M282 112 h22 m-6 -6 l6 6 l-6 6" stroke={C.pink} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <circle cx="96" cy="58" r="17" fill={C.pink} stroke={C.ink} strokeWidth="4" />
        <path d="M96 42 q4 -12 14 -12" stroke={C.ink} strokeWidth="4" strokeLinecap="round" fill="none" />
      </>);
    case "ladders":
      return (<>
        <rect x="52" y="24" width="216" height="152" rx="16" fill={C.white} stroke={C.ink} strokeWidth="4" />
        {Array.from({ length: 24 }).map((_, i) => (
          <rect key={i} x={60 + (i % 6) * 33} y={32 + Math.floor(i / 6) * 35} width="33" height="35" fill={(i + Math.floor(i / 6)) % 2 ? C.lav : C.white} opacity={(i + Math.floor(i / 6)) % 2 ? 0.28 : 1} />
        ))}
        <g stroke={C.ink} strokeWidth="4" strokeLinecap="round"><path d="M92 154 L138 52" /><path d="M116 158 L162 56" />
          <path d="M104 132 L128 142 M115 108 L139 118 M126 84 L150 94" strokeWidth="3.5" /></g>
        <path d="M230 46 C 270 70 190 100 226 128 S 214 152 206 150" stroke={C.ink} strokeWidth="18" strokeLinecap="round" fill="none" />
        <path d="M230 46 C 270 70 190 100 226 128 S 214 152 206 150" stroke={C.pink} strokeWidth="10" strokeLinecap="round" fill="none" />
        <circle cx="230" cy="46" r="11" fill={C.pink} stroke={C.ink} strokeWidth="4" />
        <circle cx="233" cy="43" r="2.5" fill={C.ink} />
        <circle cx="72" cy="160" r="9" fill={C.sun} stroke={C.ink} strokeWidth="4" />
      </>);
    case "connect": {
      // Board cell -> centre. The strike line is derived from the same winning cells as the pink discs, so they always line up.
      const px = (c: number) => 88 + c * 29;
      const py = (r: number) => 46 + r * 29;
      const win = [[4, 0], [3, 1], [2, 2], [1, 3]]; // [row, col], bottom-left to top-right
      const isWin = (r: number, c: number) => win.some(([wr, wc]) => wr === r && wc === c);
      const [r0, c0] = win[0];
      const [r1, c1] = win[win.length - 1];
      return (<>
        <rect x="62" y="22" width="196" height="160" rx="18" fill={C.lav} stroke={C.ink} strokeWidth="4" />
        {Array.from({ length: 30 }).map((_, i) => {
          const c = i % 6, r = Math.floor(i / 6);
          const fill = isWin(r, c) ? C.pink : (i * 7) % 5 === 0 ? C.sun : (i * 3) % 4 === 0 && !isWin(r, c) ? C.sun : C.white;
          return <circle key={i} cx={px(c)} cy={py(r)} r="11.5" fill={fill} stroke={C.ink} strokeWidth="2.5" />;
        })}
        <line x1={px(c0)} y1={py(r0)} x2={px(c1)} y2={py(r1)} stroke={C.ink} strokeWidth="4.5" strokeLinecap="round" />
      </>);
    }
    case "tictactoe":
      return (<>
        <rect x="70" y="20" width="180" height="160" rx="18" fill={C.white} stroke={C.ink} strokeWidth="4" />
        <g stroke={C.ink} strokeWidth="5" strokeLinecap="round"><path d="M130 34 V166" /><path d="M190 34 V166" /><path d="M84 76 H236" /><path d="M84 124 H236" /></g>
        <g stroke={C.lav} strokeWidth="9" strokeLinecap="round"><path d="M92 40 l26 26 M118 40 l-26 26" /><path d="M152 88 l26 26 M178 88 l-26 26" /><path d="M92 136 l26 26 M118 136 l-26 26" /></g>
        <g stroke="#E56A86" strokeWidth="9" fill="none"><circle cx="160" cy="53" r="14" /><circle cx="103" cy="101" r="14" /></g>
      </>);
    case "blocks":
      return (<>
        <rect x="70" y="20" width="180" height="160" rx="18" fill={C.white} stroke={C.ink} strokeWidth="4" />
        {[[0, 0, "2", C.white], [1, 0, "4", "#ECE9FD"], [2, 0, "8", C.pink], [0, 1, "", ""], [1, 1, "16", C.peach], [2, 1, "32", C.sun], [0, 2, "64", C.mint], [1, 2, "", ""], [2, 2, "128", C.lav]].map(([c, r, label, fill], i) => (
          <g key={i}>
            <rect x={82 + (c as number) * 52} y={32 + (r as number) * 48} width="46" height="42" rx="10" fill={(fill as string) || "#ECE9FD"} opacity={fill ? 1 : 0.5} stroke={C.ink} strokeWidth={fill ? 3 : 0} />
            {label && <text x={105 + (c as number) * 52} y={60 + (r as number) * 48} textAnchor="middle" fontSize={(label as string).length > 2 ? 17 : 22} fontWeight="800" fill={C.ink}>{label as string}</text>}
          </g>
        ))}
      </>);
    case "bingo": {
      // A tilted number grid with one struck row, and a called-number ball.
      const nums = [7, 21, 3, 16, 12, 9, 25, 1, 5, 14, 19, 8, 22, 2, 11, 24];
      return (<>
        <g transform="rotate(-6 140 104)">
          <rect x="70" y="30" width="148" height="148" rx="18" fill={C.white} stroke={C.ink} strokeWidth="4" />
          {nums.map((n, i) => {
            const x = 80 + (i % 4) * 33, y = 40 + Math.floor(i / 4) * 33, hit = Math.floor(i / 4) === 1 || n === 3 || n === 24;
            return (
              <g key={n}>
                <rect x={x} y={y} width="29" height="29" rx="7" fill={hit ? C.mint : "#FFF9F3"} stroke={C.ink} strokeWidth="2" />
                <text x={x + 14.5} y={y + 20} textAnchor="middle" fontSize="15" fontWeight="800" fill={C.ink}>{n}</text>
              </g>
            );
          })}
          <path d="M84 87.5 H205" stroke={C.lav} strokeWidth="6" strokeLinecap="round" opacity=".85" />
        </g>
        <circle cx="256" cy="66" r="32" fill={C.sun} stroke={C.ink} strokeWidth="4" />
        <circle cx="256" cy="66" r="20" fill={C.white} stroke={C.ink} strokeWidth="2.5" />
        <text x="256" y="74" textAnchor="middle" fontSize="22" fontWeight="800" fill={C.ink}>25</text>
        <g transform="rotate(8 262 142)"><rect x="242" y="122" width="40" height="40" rx="11" fill={C.pink} stroke={C.ink} strokeWidth="3" /><text x="262" y="151" textAnchor="middle" fontSize="25" fontWeight="800" fill={C.ink}>B</text></g>
        <circle cx="40" cy="60" r="10" fill={C.peach} /><circle cx="44" cy="156" r="7" fill={C.ink} />
      </>);
    }
    case "chain": {
      // A cell bursting: four orbs fly out of the middle of a 5 x 3 board and take over a neighbour.
      const x = (c: number) => 70 + c * 45, y = (r: number) => 56 + r * 45;
      const orb = (cx: number, cy: number, fill: string, key: string | number) => (
        <g key={key}><circle cx={cx} cy={cy} r="11" fill={fill} stroke={C.ink} strokeWidth="3" /><circle cx={cx - 4} cy={cy - 4} r="2.6" fill={C.white} /></g>
      );
      return (<>
        <g transform="rotate(-4 160 100)">
          <rect x="47" y="33" width="226" height="136" rx="16" fill={C.white} stroke={C.ink} strokeWidth="4" />
          <rect x="183" y="79" width="44" height="44" fill={C.pink} opacity="0.5" />
          {[1, 2, 3, 4].map((c) => <path key={c} d={`M${47.5 + c * 45} 35 V167`} stroke={C.lav} strokeWidth="3" />)}
          {[1, 2].map((r) => <path key={r} d={`M49 ${33.5 + r * 45} H271`} stroke={C.lav} strokeWidth="3" />)}
          {orb(x(0), y(0), C.mint, "a")}
          {orb(x(0) - 9, y(2), C.pink, "b")}{orb(x(0) + 9, y(2), C.pink, "c")}
          {orb(x(4) - 9, y(0), C.mint, "d")}{orb(x(4) + 9, y(0), C.mint, "e")}
          {orb(x(4), y(2), C.pink, "f")}
          <path d="M160 72 l7 17 17 -7 -7 17 17 7 -17 7 7 17 -17 -7 -7 17 -7 -17 -17 7 7 -17 -17 -7 17 -7 -7 -17 17 7z" fill={C.sun} stroke={C.ink} strokeWidth="3" strokeLinejoin="round" />
          {([[-1, 0], [1, 0], [0, -1], [0, 1]] as const).map(([dx, dy], i) => (
            <g key={i}>
              <path d={`M${160 + dx * 34 + dy * 5} ${106 + dy * 34 + dx * 5} l${-dx * 9} ${-dy * 9} M${160 + dx * 34 - dy * 5} ${106 + dy * 34 - dx * 5} l${-dx * 9} ${-dy * 9}`} stroke={C.ink} strokeWidth="2.5" strokeLinecap="round" />
              {orb(160 + dx * 48, 106 + dy * 45, C.lav, `o${i}`)}
            </g>
          ))}
        </g>
        <circle cx="26" cy="60" r="8" fill={C.lav} /><circle cx="298" cy="150" r="10" fill={C.peach} /><circle cx="290" cy="30" r="6" fill={C.ink} />
      </>);
    }
    case "dots": {
      // A 4 x 4 dot board mid-game: three claimed squares and a pencil drawing the next line.
      const at = (i: number) => 94 + i * 44, top = (i: number) => 34 + i * 44;
      const own: [number, number, string, string][] = [[0, 0, C.pink, "A"], [1, 0, C.pink, "A"], [1, 1, C.mint, "R"]];
      const lines: [number, number, number, number, string][] = [
        [0, 0, 1, 0, "#E56A86"], [1, 0, 2, 0, C.lav], [0, 0, 0, 1, C.lav], [0, 1, 1, 1, "#E56A86"], [1, 0, 1, 1, "#E56A86"], [2, 0, 2, 1, "#E56A86"],
        [1, 1, 2, 1, C.lav], [1, 1, 1, 2, "#E56A86"], [2, 1, 2, 2, C.lav], [1, 2, 2, 2, C.lav], [0, 3, 1, 3, C.lav], [3, 0, 3, 1, "#E56A86"], [2, 2, 2, 3, "#E56A86"],
      ];
      return (<>
        <g transform="rotate(-5 160 100)">
          <rect x="70" y="10" width="180" height="180" rx="20" fill={C.white} stroke={C.ink} strokeWidth="4" />
          {own.map(([x, y, fill, l]) => (
            <g key={`${x}${y}`}>
              <rect x={at(x)} y={top(y)} width="44" height="44" fill={fill} />
              <text x={at(x) + 22} y={top(y) + 31} textAnchor="middle" fontSize="25" fontWeight="800" fill={C.ink}>{l}</text>
            </g>
          ))}
          {lines.map(([a, b, c, d, stroke], i) => <path key={i} d={`M${at(a)} ${top(b)} L${at(c)} ${top(d)}`} stroke={stroke} strokeWidth="7" strokeLinecap="round" />)}
          {Array.from({ length: 16 }, (_, i) => <circle key={i} cx={at(i % 4)} cy={top(Math.floor(i / 4))} r="6" fill={C.ink} />)}
        </g>
        <g transform="rotate(38 240 150)">
          <rect x="226" y="142" width="74" height="16" rx="5" fill={C.sun} stroke={C.ink} strokeWidth="3" />
          <path d="M226 142 l-18 8 l18 8z" fill={C.peach} stroke={C.ink} strokeWidth="3" strokeLinejoin="round" />
        </g>
        <circle cx="38" cy="56" r="10" fill={C.lav} /><circle cx="44" cy="150" r="7" fill={C.ink} /><circle cx="284" cy="44" r="12" fill={C.peach} />
      </>);
    }
    case "sudoku": {
      const n = ["5", "", "3", "", "7", "", "1", "", "9"];
      return (<>
        <ellipse cx="160" cy="184" rx="110" ry="10" fill={C.white} opacity=".7" />
        <g transform="rotate(-5 150 98)">
          <rect x="74" y="22" width="152" height="152" rx="16" fill={C.white} stroke={C.ink} strokeWidth="5" />
          <rect x="77" y="74" width="146" height="48" fill={C.lav} opacity=".28" /><rect x="126" y="74" width="48" height="48" fill={C.sun} />
          <path d="M125 24 V172 M175 24 V172 M76 73 H224 M76 123 H224" stroke={C.ink} strokeWidth="4" />
          {n.map((d, i) => <text key={i} x={100 + (i % 3) * 50} y={61 + Math.floor(i / 3) * 50} textAnchor="middle" fontSize="34" fontWeight="800" fill={i === 4 ? C.ink : i % 4 ? C.lav : C.ink}>{d}</text>)}
        </g>
        <g transform="rotate(38 246 120)"><rect x="236" y="66" width="20" height="84" rx="5" fill={C.pink} stroke={C.ink} strokeWidth="4" /><path d="M236 150 L246 172 L256 150z" fill={C.peach} stroke={C.ink} strokeWidth="4" strokeLinejoin="round" /></g>
        <circle cx="40" cy="52" r="10" fill={C.pink} /><circle cx="284" cy="44" r="7" fill={C.ink} />
      </>);
    }
    case "blockpuzzle": {
      const at = (x: number, y: number, fill: string, k: string) => <rect key={k} x={x} y={y} width="27" height="27" rx="7" fill={fill} stroke={C.ink} strokeWidth="3.5" />;
      const rows = ["10000", "11022", "33333", "14402"], fill = ["", C.lav, C.pink, C.mint, C.peach];
      return (<>
        <rect x="54" y="26" width="164" height="148" rx="16" fill={C.white} stroke={C.ink} strokeWidth="4" />
        {rows.flatMap((r, y) => [...r].map((c, x) => (c === "0" ? <rect key={y + "-" + x} x={64 + x * 29.5} y={42 + y * 31} width="25" height="25" rx="7" fill={C.lav} opacity=".14" /> : at(63 + x * 29.5, 41 + y * 31, fill[+c], y + "-" + x))))}
        <g transform="rotate(10 252 74)">{[[0, 0], [0, 1], [0, 2], [1, 2]].map(([x, y]) => at(228 + x * 29, 28 + y * 29, C.sun, "p" + x + y))}</g>
        <circle cx="30" cy="150" r="10" fill={C.pink} /><circle cx="34" cy="48" r="6" fill={C.ink} />
      </>);
    }
    case "maze": {
      const m = ["#######", "#pppp.#", "#p##p##", "#p#oppp", "#ppp#.#", "#######"];
      return (<>
        <rect x="52" y="18" width="216" height="158" rx="18" fill={C.lav} stroke={C.ink} strokeWidth="4" />
        {m.flatMap((r, y) => [...r].map((c, x) => (c === "#" ? null : <rect key={y + "-" + x} x={56 + x * 29.7} y={22 + y * 25.3} width={x === 6 ? 28 : 30.2} height="25.8" fill={c === "." ? C.white : C.pink} />)))}
        <circle cx="160" cy="110.5" r="12" fill={C.sun} stroke={C.ink} strokeWidth="4" /><circle cx="156" cy="106" r="3.5" fill={C.white} />
        <path d="M184 110.5 h38 m-10 -9 l10 9 l-10 9" fill="none" stroke={C.ink} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="28" cy="60" r="9" fill={C.sun} /><circle cx="292" cy="150" r="8" fill={C.mint} />
      </>);
    }
    case "fruit":
      return (<>
        <g stroke={C.ink} strokeWidth="4" strokeLinejoin="round">
          <g transform="rotate(-24 118 108)">
            <path d="M66 96 A52 52 0 0 1 170 96z" fill={C.mint} /><path d="M78 96 A40 40 0 0 1 158 96z" fill={C.pink} stroke="none" />
            <path d="M66 116 A52 52 0 0 0 170 116z" fill={C.mint} /><path d="M78 116 A40 40 0 0 0 158 116z" fill={C.pink} stroke="none" />
            {[98, 118, 138].map((x) => <g key={x} stroke="none" fill={C.ink}><ellipse cx={x} cy="82" rx="3" ry="5" /><ellipse cx={x} cy="130" rx="3" ry="5" /></g>)}
          </g>
          <circle cx="222" cy="62" r="29" fill={C.peach} /><path d="M222 33 q14 -18 28 -4 q-10 13 -28 4z" fill={C.mint} />
          <circle cx="240" cy="142" r="21" fill={C.sun} />
        </g>
        <path d="M36 164 Q120 112 292 18" fill="none" stroke={C.lav} strokeWidth="11" strokeLinecap="round" opacity=".55" /><path d="M36 164 Q120 112 292 18" fill="none" stroke={C.white} strokeWidth="4" strokeLinecap="round" />
        {[[54, 70, 6], [186, 170, 7], [176, 34, 5], [60, 128, 4]].map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} fill={C.pink} />)}
      </>);
    case "hangman":
      // The smiling figure beside a half-guessed word. No rope.
      return (<>
        <ellipse cx="160" cy="182" rx="130" ry="12" fill={C.white} opacity=".7" />
        <g fill="none" stroke={C.ink} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M82 88 V134 M82 100 L54 118 M82 100 L112 84 M82 134 L62 178 h-9 M82 134 L102 178 h9" />
          <circle cx="82" cy="58" r="29" fill={C.sun} /><path d="M69 66 q13 12 26 0" strokeWidth="4" />
        </g>
        <circle cx="72" cy="52" r="4" fill={C.ink} /><circle cx="92" cy="52" r="4" fill={C.ink} />
        {["P", "", "A", "Y"].map((l, i) => (
          <g key={i}>
            <rect x={136 + i * 41} y="104" width="35" height="42" rx="10" fill={l ? [C.pink, C.white, C.mint, C.lav][i] : C.white} stroke={C.ink} strokeWidth="4" strokeDasharray={l ? undefined : "7 6"} />
            <text x={153.5 + i * 41} y="134" textAnchor="middle" fontSize="26" fontWeight="800" fill={C.ink}>{l}</text>
          </g>
        ))}
        <g transform="rotate(10 222 58)"><rect x="203" y="39" width="38" height="38" rx="11" fill={C.lav} stroke={C.ink} strokeWidth="4" /><text x="222" y="67" textAnchor="middle" fontSize="25" fontWeight="800" fill={C.white}>L</text></g>
        <circle cx="284" cy="42" r="9" fill={C.pink} /><circle cx="28" cy="44" r="7" fill={C.ink} />
      </>);
    case "uno": {
      // A fan of four cards, one of them wild, and a +4 stack badge.
      const cards: [number, number, number, string, string][] = [[-24, 92, 112, "#FFCBD5", "7"], [-8, 138, 98, "#FFE3A3", "+2"], [8, 184, 98, "#A8D8C8", "4"]];
      return (<>
        <ellipse cx="160" cy="180" rx="130" ry="12" fill={C.white} opacity=".7" />
        {cards.map(([r, x, y, fill, l]) => (
          <g key={l} transform={`rotate(${r} ${x} ${y})`}>
            <rect x={x - 38} y={y - 56} width="76" height="112" rx="13" fill={fill} stroke={C.ink} strokeWidth="4" />
            <rect x={x - 27} y={y - 33} width="54" height="66" rx="11" fill={C.white} />
            <text x={x} y={y + 13} textAnchor="middle" fontSize="36" fontWeight="800" fill={C.ink}>{l}</text>
          </g>
        ))}
        <g transform="rotate(24 230 112)">
          <rect x="192" y="56" width="76" height="112" rx="13" fill={C.ink} stroke={C.ink} strokeWidth="4" />
          <path d="M203 112 V90 a11 11 0 0 1 11 -11 H230 V112z" fill={C.pink} /><path d="M230 79 H246 a11 11 0 0 1 11 11 V112 H230z" fill={C.sun} />
          <path d="M257 112 V134 a11 11 0 0 1 -11 11 H230 V112z" fill={C.mint} /><path d="M230 145 H214 a11 11 0 0 1 -11 -11 V112 H230z" fill={C.lav} />
        </g>
        <circle cx="274" cy="42" r="25" fill={C.pink} stroke={C.ink} strokeWidth="4" />
        <text x="273" y="51" textAnchor="middle" fontSize="25" fontWeight="800" fill={C.ink}>+4</text>
        <circle cx="38" cy="46" r="11" fill={C.lav} /><circle cx="52" cy="160" r="7" fill={C.ink} />
      </>);
    }
    case "ludo": {
      // A small four-sided board: cell (c, r) of a 15 x 15 grid starting at (88, 28), 9.6 units a square.
      const u = 9.6, ox = 88, oy = 28;
      const sq = (c: number, r: number, fill: string, k: string) => <rect key={k} x={ox + c * u} y={oy + r * u} width={u} height={u} fill={fill} stroke={C.ink} strokeWidth="1" />;
      const yards: [number, number, string][] = [[0, 0, C.pink], [9, 0, C.mint], [9, 9, C.sun], [0, 9, C.lav]];
      const cells: ReactNode[] = [];
      for (let i = 0; i < 6; i++) {
        for (const c of [6, 7, 8]) { cells.push(sq(c, i, C.white, `t${c}-${i}`), sq(c, 14 - i, C.white, `b${c}-${i}`)); }
        for (const r of [6, 7, 8]) { cells.push(sq(i, r, C.white, `l${r}-${i}`), sq(14 - i, r, C.white, `r${r}-${i}`)); }
      }
      for (let i = 1; i < 6; i++) cells.push(sq(i, 7, C.pink, `hp${i}`), sq(7, i, C.mint, `hm${i}`), sq(14 - i, 7, C.sun, `hs${i}`), sq(7, 14 - i, C.lav, `hl${i}`));
      cells.push(sq(1, 6, C.pink, "sp"), sq(8, 1, C.mint, "sm"), sq(13, 8, C.sun, "ss"), sq(6, 13, C.lav, "sl"));
      const mid = (c: number, r: number) => `${ox + c * u},${oy + r * u}`;
      return (<>
        <rect x={ox - 4} y={oy - 4} width={15 * u + 8} height={15 * u + 8} rx="12" fill={C.white} stroke={C.ink} strokeWidth="4" />
        {yards.map(([c, r, fill]) => (
          <g key={`${c}${r}`}>
            <rect x={ox + c * u} y={oy + r * u} width={6 * u} height={6 * u} rx="6" fill={fill} stroke={C.ink} strokeWidth="2.5" />
            <rect x={ox + (c + 1) * u} y={oy + (r + 1) * u} width={4 * u} height={4 * u} rx="6" fill={C.white} stroke={C.ink} strokeWidth="2" />
          </g>
        ))}
        {cells}
        <polygon points={`${mid(6, 6)} ${mid(7.5, 7.5)} ${mid(6, 9)}`} fill={C.pink} stroke={C.ink} strokeWidth="1.5" />
        <polygon points={`${mid(6, 6)} ${mid(7.5, 7.5)} ${mid(9, 6)}`} fill={C.mint} stroke={C.ink} strokeWidth="1.5" />
        <polygon points={`${mid(9, 6)} ${mid(7.5, 7.5)} ${mid(9, 9)}`} fill={C.sun} stroke={C.ink} strokeWidth="1.5" />
        <polygon points={`${mid(6, 9)} ${mid(7.5, 7.5)} ${mid(9, 9)}`} fill={C.lav} stroke={C.ink} strokeWidth="1.5" />
        {[[2, 2, C.pink], [4, 4, C.pink], [11, 2, C.mint], [13, 4, C.mint], [11, 11, C.sun], [2, 13, C.lav], [4, 11, C.lav], [3.5, 6.5, C.pink], [7.5, 11.5, C.sun]].map(([c, r, fill], i) => (
          <g key={i}>
            <circle cx={ox + (c as number) * u} cy={oy + (r as number) * u + 2} r="5.5" fill={fill as string} stroke={C.ink} strokeWidth="2.5" />
            <circle cx={ox + (c as number) * u} cy={oy + (r as number) * u - 4} r="3.6" fill={fill as string} stroke={C.ink} strokeWidth="2.2" />
          </g>
        ))}
        <g transform="rotate(14 268 150)">
          <rect x="246" y="128" width="44" height="44" rx="10" fill={C.white} stroke={C.ink} strokeWidth="4" />
          {[[256, 138], [280, 138], [256, 150], [280, 150], [256, 162], [280, 162]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="3.8" fill={C.ink} />)}
        </g>
      </>);
    }
    case "dice":
      return (<>
        <g transform="rotate(-12 110 110)">
          <rect x="62" y="62" width="96" height="96" rx="20" fill={C.white} stroke={C.ink} strokeWidth="4" />
          {[[86, 86], [134, 86], [110, 110], [86, 134], [134, 134]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="8" fill={C.ink} />)}
        </g>
        <g transform="rotate(14 214 96)">
          <rect x="172" y="54" width="84" height="84" rx="18" fill={C.pink} stroke={C.ink} strokeWidth="4" />
          <circle cx="214" cy="96" r="9" fill={C.ink} />
        </g>
        <circle cx="236" cy="158" r="10" fill={C.sun} stroke={C.ink} strokeWidth="3" />
        <circle cx="70" cy="40" r="7" fill={C.mint} />
      </>);
    case "cards":
      return (<>
        <ellipse cx="160" cy="176" rx="130" ry="14" fill={C.mint} />
        {[[-14, 128, C.white, "#E56A86"], [10, 192, C.white, C.ink]].map(([r, x, fill, suit], i) => (
          <g key={i} transform={`rotate(${r} ${x} 110)`}>
            <rect x={(x as number) - 44} y="44" width="88" height="124" rx="14" fill={fill as string} stroke={C.ink} strokeWidth="4" />
            <text x={(x as number) - 30} y="78" fontSize="28" fontWeight="800" fill={suit as string}>A</text>
            {i === 0
              ? <path d={`M${x} 140 l-22 -24 a13 13 0 0 1 22 -16 a13 13 0 0 1 22 16z`} fill={suit as string} />
              : <path d={`M${x} 96 l-22 24 a12 12 0 0 0 18 14 l-6 14 h20 l-6 -14 a12 12 0 0 0 18 -14z`} fill={suit as string} />}
          </g>
        ))}
        {[[58, 150, C.sun], [74, 140, C.pink], [262, 152, C.lav]].map(([x, y, f], i) => (
          <g key={i}><ellipse cx={x as number} cy={y as number} rx="20" ry="7" fill={f as string} stroke={C.ink} strokeWidth="3" /></g>
        ))}
      </>);
    case "notebook":
      return (<>
        {/* An open notebook with a stick figure, a page number circled in pencil. */}
        <g transform="rotate(-4 160 100)">
          <rect x="52" y="34" width="216" height="140" rx="10" fill={C.lav} />
          <rect x="60" y="38" width="100" height="130" rx="4" fill={C.white} stroke={C.ink} strokeWidth="3" />
          <rect x="160" y="38" width="100" height="130" rx="4" fill={C.white} stroke={C.ink} strokeWidth="3" />
          {[60, 76, 92, 108, 124, 140].map((y) => <path key={y} d={`M68 ${y} h84 M168 ${y} h84`} stroke={C.lav} strokeOpacity=".35" strokeWidth="2" />)}
          <g stroke="#6D5DE8" strokeWidth="3" strokeLinecap="round" fill="none">
            <circle cx="110" cy="72" r="11" /><path d="M110 83 v28 M110 92 l-14 8 M110 92 l16 6 M110 111 l-9 18 M110 111 l9 18 M126 98 h12 v5 h-7" />
          </g>
          <g stroke="#E56A86" strokeWidth="3" strokeLinecap="round" fill="none">
            <circle cx="210" cy="72" r="11" /><path d="M210 83 v28 M210 92 l-14 8 M210 92 l14 8" />
          </g>
          <text x="238" y="158" fontSize="16" fontWeight="800" fill={C.ink}>147</text>
          <ellipse cx="252" cy="152" rx="20" ry="12" fill="none" stroke="#6D5DE8" strokeWidth="2.5" />
        </g>
        <rect x="30" y="150" width="70" height="12" rx="6" fill={C.sun} stroke={C.ink} strokeWidth="2.5" transform="rotate(-20 65 156)" />
      </>);
    case "picnic":
      return (<>
        <g transform="skewX(-14) translate(38 0)">
          {Array.from({ length: 24 }).map((_, i) => (
            <rect key={i} x={52 + (i % 6) * 34} y={96 + Math.floor(i / 6) * 22} width="34" height="22" fill={(i + Math.floor(i / 6)) % 2 ? C.white : C.pink} />
          ))}
        </g>
        <circle cx="240" cy="52" r="26" fill={C.sun} />
        <path d="M148 96 a20 20 0 0 1 40 0z" fill={C.lav} /><rect x="144" y="94" width="48" height="8" rx="4" fill={C.ink} />
        <rect x="90" y="70" width="10" height="10" fill={C.ink} /><rect x="100" y="60" width="10" height="10" fill={C.ink} />
      </>);
  }
}

/** Placeholder game artwork. Purely decorative — the card title carries the meaning. */
export default function GameArt({ art, accent, className = "" }: { art: ArtKind; accent: Accent; className?: string }) {
  return (
    <svg viewBox="0 0 320 200" className={className} aria-hidden="true" preserveAspectRatio="xMidYMid slice">
      <rect width="320" height="200" fill={tint[accent]} />
      <Scene art={art} />
    </svg>
  );
}
