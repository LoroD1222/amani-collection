type MapLabel = [text: string, x: number, y: number, size: number];
const routes = ["airport", "arusha", "serengeti"];
const airportLabels: MapLabel[] = [
  ["Kilimanjaro", 1216, 510, 25],
  ["Ngorongoro Crater", 520, 365, 22],
  ["Lake Manyara", 560, 731, 17],
  ["Arusha", 874, 487, 42],
  ["Kilimanjaro airport", 1013, 645, 26],
];
const routeLabels: MapLabel[][] = [
  airportLabels,
  [
    ...airportLabels.slice(0, 4),
    ["Safari Lodge", 810, 631, 24],
    ["Farmhouse", 1060, 594, 24],
  ],
  [
    ["Serengeti", 244, 365, 48],
    ["Olduvai, lunch stop", 632, 543, 26],
    ["Ngorongoro Crater", 905, 583, 22],
  ],
];
const phoneLabels: MapLabel[] = [
  ["Arusha", 254, 318, 22],
  ["Kilimanjaro airport", 242, 387, 15],
  ["Ngorongoro Crater", 101, 272, 13],
  ["Lake Manyara", 127, 413, 13],
];

function Marker({ x, y, radius }: { x: number; y: number; radius: number }) {
  return (
    <circle
      cx={x}
      cy={y}
      r={radius}
      fill="var(--clay)"
      stroke="white"
      strokeWidth={radius / 5}
    />
  );
}

export function EserianMap({ route }: { route: number }) {
  const western = route === 2;
  return (
    <div className="eserian-map" data-route={routes[route]}>
      {(route === 0 ? [false, true] : [false]).map((phone) => {
        const x = phone ? 35 : western ? 585 : 298;
        const y = phone ? 296 : western ? 603 : 423;
        const badgeX = phone ? 21 : x - 200;
        const badgeY = phone ? 312 : y - 32;
        const labels = phone ? phoneLabels : routeLabels[route];
        return (
          <svg
            key={String(phone)}
            className={phone ? "phone-map" : "wide-map"}
            viewBox={phone ? "0 0 390 430" : "0 0 1440 760"}
            role="img"
            aria-label={
              "Road from " +
              ["Kilimanjaro airport", "Arusha", "the Serengeti"][route] +
              " to Eserian"
            }
          >
            <image
              width="100%"
              height="100%"
              href={
                "/media/eserian/" +
                routes[route] +
                (phone ? "-mobile" : "") +
                ".webp"
              }
            />
            {phone ? (
              <>
                <defs>
                  <linearGradient id="eserian-phone-map-fade" x2="0" y2="100%">
                    <stop offset="52%" stopColor="var(--paper)" />
                    <stop offset="72%" stopColor="var(--paper)" stopOpacity=".7" />
                    <stop offset="100%" stopColor="var(--paper)" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <rect width="390" height="190" fill="url(#eserian-phone-map-fade)" />
                <image x="26.24" y="286.74" width="18" height="18" href="/media/eserian/stay-pin-mobile.svg" />
                <image x="348.34" y="351.2" width="16" height="16" href="/media/eserian/airport-pin-mobile.svg" />
              </>
            ) : (
              <>
                <circle cx={x} cy={y} r="42" fill="var(--clay)" opacity=".2" />
                <Marker x={x} y={y} radius={16} />
                {route === 0 && <Marker x={1143} y={590} radius={15} />}
              </>
            )}
            {route === 1 && (
              <>
                <Marker x={913} y={558} radius={13} />
                <Marker x={1032} y={576} radius={15} />
              </>
            )}
            {western && <Marker x={598} y={559} radius={12} />}
            <g
              transform={
                "translate(" +
                badgeX +
                " " +
                badgeY +
                ") scale(" +
                (phone ? 0.72 : 1) +
                ")"
              }
            >
              <rect width="166" height="65" rx="7" fill="var(--ink)" />
              <image
                x="7"
                y="7"
                width="51"
                height="51"
                preserveAspectRatio="xMidYMid slice"
                href="/media/pinEserian-100.webp"
              />
              <text x="71" y="41" fill="white" fontSize="23" fontWeight={phone ? 600 : undefined}>
                Eserian
              </text>
            </g>
            {labels.map(([text, left, top, size]) => (
              <text
                key={text}
                className={phone && size < 22 ? "map-place map-detail-label" : "map-place"}
                x={left}
                y={top}
                fontSize={size}
                fontWeight={phone && size < 22 ? (size === 15 ? 600 : 500) : undefined}
                fillOpacity={phone && size === 13 ? 0.75 : undefined}
              >
                {text}
              </text>
            ))}
          </svg>
        );
      })}
    </div>
  );
}
