import type { ReactElement } from "react";
import type { FlagId } from "../data/catalog";
import { cn } from "../utils/cn";

function star(cx: number, cy: number, r: number) {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.45;
    const a = (Math.PI / 5) * i - Math.PI / 2;
    pts.push(`${(cx + Math.cos(a) * rad).toFixed(2)},${(cy + Math.sin(a) * rad).toFixed(2)}`);
  }
  return pts.join(" ");
}

const H = (y: number, h: number, fill: string, key: string) => <rect key={key} x="0" y={y} width="30" height={h} fill={fill} />;
const V = (x: number, w: number, fill: string, key: string) => <rect key={key} x={x} y="0" width={w} height="20" fill={fill} />;

const BODIES: Record<FlagId, ReactElement> = {
  ru: (<>{H(0, 6.67, "#fff", "a")}{H(6.67, 6.67, "#0039a6", "b")}{H(13.33, 6.67, "#d52b1e", "c")}</>),
  at: (<>{H(0, 6.67, "#ed2939", "a")}{H(6.67, 6.67, "#fff", "b")}{H(13.33, 6.67, "#ed2939", "c")}</>),
  de: (<>{H(0, 6.67, "#000", "a")}{H(6.67, 6.67, "#dd0000", "b")}{H(13.33, 6.67, "#ffce00", "c")}</>),
  pl: (<>{H(0, 10, "#fff", "a")}{H(10, 10, "#dc143c", "b")}</>),
  it: (<>{V(0, 10, "#009246", "a")}{V(10, 10, "#fff", "b")}{V(20, 10, "#ce2b37", "c")}</>),
  sg: (<>
    <rect width="30" height="20" fill="#fff" />
    <rect width="30" height="10" fill="#ee2536" />
    <circle cx="7.5" cy="5" r="3.4" fill="#fff" /><circle cx="9" cy="5" r="3.1" fill="#ee2536" />
    {[[12.5, 2.6], [14.78, 4.26], [13.9, 6.94], [11.1, 6.94], [10.22, 4.26]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="0.7" fill="#fff" />)}
  </>),
  uz: (<>
    {H(0, 6.67, "#0099b5", "a")}{H(6.67, 6.67, "#fff", "b")}{H(13.33, 6.67, "#1eb53a", "c")}
    {H(6.2, 0.5, "#ce1126", "d")}{H(12.9, 0.5, "#ce1126", "e")}
    <circle cx="4.5" cy="3.3" r="1.7" fill="#fff" /><circle cx="5.3" cy="3" r="1.5" fill="#0099b5" />
    {[[8.5, 2.2], [10, 3], [8.5, 3.8], [11.5, 2.2], [12.9, 3]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="0.35" fill="#fff" />)}
  </>),
  tr: (<>
    <rect width="30" height="20" fill="#e30a17" />
    <circle cx="11" cy="10" r="5" fill="#fff" /><circle cx="12.8" cy="10" r="4" fill="#e30a17" />
    <polygon points={star(18.8, 10, 2.3)} fill="#fff" />
  </>),
  cn: (<>
    <rect width="30" height="20" fill="#de2910" />
    <polygon points={star(5, 5, 3)} fill="#ffde00" />
    {[[10, 2], [12, 4.6], [12, 7.6], [10, 10.2]].map(([x, y], i) => <polygon key={i} points={star(x, y, 1)} fill="#ffde00" />)}
  </>),
  in: (<>
    {H(0, 6.67, "#ff9933", "a")}{H(6.67, 6.67, "#fff", "b")}{H(13.33, 6.67, "#138808", "c")}
    <circle cx="15" cy="10" r="2.4" fill="none" stroke="#000080" strokeWidth="0.6" />
    {[0, 45, 90, 135].map((d) => <line key={d} x1="15" y1="10" x2={15 + Math.cos((d * Math.PI) / 180) * 2.4} y2={10 + Math.sin((d * Math.PI) / 180) * 2.4} stroke="#000080" strokeWidth="0.35" />)}
  </>),
  kz: (<>
    <rect width="30" height="20" fill="#00afca" />
    <rect x="0" y="0" width="2.2" height="20" fill="#fec50c" />
    {[2, 6, 10, 14, 18].map((y) => <rect key={y} x="0.6" y={y + 0.6} width="1" height="1" fill="#00afca" transform="rotate(45 1.1 1.1)" />)}
    <circle cx="16" cy="9.5" r="3.6" fill="#fec50c" />
    <path d="M12 16 q4 -3 8 0" stroke="#fec50c" strokeWidth="0.9" fill="none" />
  </>),
  kr: (<>
    <rect width="30" height="20" fill="#fff" />
    <path d="M10.8 10 A4.2 4.2 0 0 1 19.2 10 Z" fill="#cd2e3a" />
    <path d="M19.2 10 A4.2 4.2 0 0 1 10.8 10 Z" fill="#0047a0" />
    <circle cx="12.9" cy="10" r="2.1" fill="#cd2e3a" /><circle cx="17.1" cy="10" r="2.1" fill="#0047a0" />
    <g fill="#000">
      <g transform="rotate(-33.7 6 5)"><rect x="3" y="3.3" width="6" height="0.9" /><rect x="3" y="4.7" width="6" height="0.9" /><rect x="3" y="6.1" width="6" height="0.9" /></g>
      <g transform="rotate(33.7 24 5)"><rect x="21" y="3.3" width="6" height="0.9" /><rect x="21" y="4.7" width="6" height="0.9" /><rect x="21" y="6.1" width="6" height="0.9" /></g>
      <g transform="rotate(33.7 6 15)"><rect x="3" y="13.3" width="6" height="0.9" /><rect x="3" y="14.7" width="6" height="0.9" /><rect x="3" y="16.1" width="6" height="0.9" /></g>
      <g transform="rotate(-33.7 24 15)"><rect x="21" y="13.3" width="6" height="0.9" /><rect x="21" y="14.7" width="6" height="0.9" /><rect x="21" y="16.1" width="6" height="0.9" /></g>
    </g>
  </>),
  pt: (<>
    {V(0, 12, "#046a38", "a")}{V(12, 18, "#da291c", "b")}
    <circle cx="12" cy="10" r="4" fill="#ffe900" /><circle cx="12" cy="10" r="2.4" fill="#fff" /><circle cx="12" cy="10" r="1.3" fill="#da291c" />
  </>),
  lk: (<>
    <rect width="30" height="20" fill="#ffbe29" />
    <rect x="1.4" y="1.4" width="2.9" height="17.2" fill="#00534e" />
    <rect x="4.3" y="1.4" width="2.9" height="17.2" fill="#ff7420" />
    <rect x="7.2" y="1.4" width="21.4" height="17.2" fill="#8d153a" />
    <ellipse cx="18" cy="10.5" rx="4.2" ry="5" fill="#ffbe29" /><rect x="21" y="6" width="1.6" height="4" fill="#ffbe29" />
  </>),
  ae: (<>
    <rect width="30" height="20" fill="#fff" />
    {H(0, 6.67, "#00732f", "a")}{H(13.33, 6.67, "#000", "b")}{V(0, 7.5, "#ce1126", "c")}
  </>),
  sa: (<>
    <rect width="30" height="20" fill="#006c35" />
    <path d="M6 9.5 q3 -2 6 0 t6 0 t6 0" stroke="#fff" strokeWidth="1.1" fill="none" strokeLinecap="round" />
    <rect x="7" y="12.2" width="16" height="0.9" rx="0.4" fill="#fff" />
  </>),
};

const NAMES: Record<FlagId, string> = {
  ru: "Russia", sg: "Singapore", at: "Austria", de: "Germany", uz: "Uzbekistan", tr: "Turkey", pl: "Poland", it: "Italy",
  cn: "China", in: "India", kz: "Kazakhstan", kr: "South Korea", pt: "Portugal", lk: "Sri Lanka", ae: "United Arab Emirates", sa: "Saudi Arabia",
};

export function Flag({ id, className }: { id: FlagId; className?: string }) {
  return (
    <svg
      viewBox="0 0 30 20"
      role="img"
      aria-label={NAMES[id]}
      className={cn("h-[14px] w-[21px] shrink-0 rounded-[2px] ring-1 ring-black/10", className)}
    >
      {BODIES[id]}
    </svg>
  );
}
