import { geoEquirectangular, geoPath } from "d3-geo";
import { feature } from "topojson-client";
import type { Feature, Geometry } from "geojson";
import worldData from "world-atlas/countries-110m.json";

/* Canvas of the map, in viewBox units (3:1 like the hero) */
const W = 900;
const H = 300;

/* Countries that make up the highlighted "Eurasia" trade zone (Europe + Asia excl. Middle East) */
const EURASIA = new Set([
  "Russia", "China", "India", "Kazakhstan", "Uzbekistan", "Turkmenistan", "Kyrgyzstan", "Tajikistan", "Afghanistan",
  "Pakistan", "Mongolia", "Japan", "South Korea", "North Korea", "Taiwan", "Vietnam", "Laos", "Cambodia", "Thailand",
  "Myanmar", "Malaysia", "Indonesia", "Philippines", "Brunei", "Timor-Leste", "Bangladesh", "Nepal", "Bhutan",
  "Sri Lanka", "Turkey", "Georgia", "Armenia", "Azerbaijan", "Cyprus",
  "Norway", "Sweden", "Finland", "Denmark", "Iceland", "Estonia", "Latvia", "Lithuania", "Belarus", "Ukraine",
  "Moldova", "Poland", "Germany", "Netherlands", "Belgium", "Luxembourg", "France", "United Kingdom", "Ireland",
  "Spain", "Portugal", "Italy", "Switzerland", "Austria", "Czechia", "Czech Rep.", "Slovakia", "Hungary", "Slovenia",
  "Croatia", "Bosnia and Herz.", "Serbia", "Montenegro", "Kosovo", "North Macedonia", "Macedonia", "Albania",
  "Greece", "Bulgaria", "Romania", "Malta",
]);

type Country = Feature<Geometry, { name: string }>;

/* Equirectangular projection framed on the northern landmass: ~90°N → ~-24°S, Alaska → Kamchatka */
const projection = geoEquirectangular().center([20, 38]).scale(165).translate([450, 150]);
const path = geoPath(projection);

/* eslint-disable @typescript-eslint/no-explicit-any */
const topo = worldData as any;
const allCountries = (feature(topo, topo.objects.countries) as unknown as { features: Country[] }).features;
/* eslint-enable @typescript-eslint/no-explicit-any */

const baseCountries = allCountries.filter((c) => !EURASIA.has(c.properties.name));
const highlighted = allCountries.filter((c) => EURASIA.has(c.properties.name));
const hasFrance = highlighted.some((c) => c.properties.name === "France");

/* Trade routes: [from, to] as [lon, lat] */
const ROUTES: [number, number][][] = [
  [[-87.6, 41.8], [-0.1, 51.5]],
  [[-74.0, 40.7], [13.4, 52.5]],
  [[-95.4, 29.8], [-0.1, 51.5]],
  [[-0.1, 51.5], [37.6, 55.7]],
  [[37.6, 55.7], [76.9, 43.2]],
  [[76.9, 43.2], [121.5, 31.2]],
  [[13.4, 52.5], [29.0, 41.0]],
];
const HUBS = Array.from(new Set(ROUTES.flat().map((p) => p.join(",")))).map((s) => s.split(",").map(Number) as [number, number]);
const MARKER: [number, number] = [60, 50];

function pt(lonlat: [number, number]): [number, number] {
  const p = projection(lonlat);
  return p ? [p[0], p[1]] : [0, 0];
}

function routePath(a: [number, number], b: [number, number]) {
  const [x1, y1] = pt(a);
  const [x2, y2] = pt(b);
  const dist = Math.hypot(x2 - x1, y2 - y1);
  const cx = (x1 + x2) / 2;
  const cy = Math.min(y1, y2) - Math.max(18, Math.min(46, dist * 0.18));
  return `M${x1.toFixed(1)} ${y1.toFixed(1)} Q${cx.toFixed(1)} ${cy.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
}

export function WorldMap({ className }: { className?: string }) {
  const [mx, my] = pt(MARKER);
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="xMaxYMid slice"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id="eurasiaFill" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#4478ea" />
          <stop offset="1" stopColor="#2550c8" />
        </linearGradient>
        {/* France's overseas departments in South America stay neutral */}
        <clipPath id="franceNorth">
          <rect x="0" y="0" width={W} height="160" />
        </clipPath>
      </defs>

      {/* Rest of the world */}
      <g fill="#dde1e6" stroke="#ffffff" strokeWidth={0.7} strokeOpacity={0.9} strokeLinejoin="round">
        {baseCountries.map((c, i) => (
          <path key={`b${i}`} d={path(c) ?? undefined} />
        ))}
      </g>

      {/* Eurasia trade zone */}
      <g fill="url(#eurasiaFill)" stroke="#ffffff" strokeWidth={0.7} strokeOpacity={0.85} strokeLinejoin="round">
        {highlighted.map((c, i) => (
          <path
            key={`h${i}`}
            d={path(c) ?? undefined}
            clipPath={hasFrance && c.properties.name === "France" ? "url(#franceNorth)" : undefined}
          >
            <title>{c.properties.name}</title>
          </path>
        ))}
      </g>

      {/* Trade routes */}
      <g fill="none" strokeLinecap="round">
        {ROUTES.map((r, i) => (
          <g key={i}>
            <path d={routePath(r[0], r[1])} stroke="#ffffff" strokeOpacity={0.55} strokeWidth={1} />
            <path d={routePath(r[0], r[1])} stroke="#ffffff" strokeOpacity={0.9} strokeWidth={1.2} className="route-dash" />
          </g>
        ))}
      </g>
      <g>
        {HUBS.map((h, i) => {
          const [x, y] = pt(h);
          return <circle key={i} cx={x} cy={y} r={3.6} fill="#2b3444" stroke="#fff" strokeWidth={1.8} />;
        })}
        {/* Region marker */}
        <circle cx={mx} cy={my} r={7.5} fill="rgba(255,255,255,0.28)" stroke="#fff" strokeWidth={2.4} />
        <circle cx={mx} cy={my} r={2.6} fill="#fff" />
        <text x={mx + 14} y={my + 5} fill="#fff" fontSize={15} fontWeight={700} letterSpacing={0.6} fontFamily="inherit">
          EURASIA
        </text>
      </g>
    </svg>
  );
}
