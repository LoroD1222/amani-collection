type Label = [
  text: string,
  x: number,
  y: number,
  kind: "stay" | "region" | "airport" | "airstrip",
];

const loboLabels: Label[] = [
  ["Lobo airstrip", 72, 197, "airstrip"],
  ["Serengeti", 12, 420, "region"],
  ["Arusha airport", 274, 546, "airport"],
];
const arushaArrival: Label = ["Kilimanjaro airport", 242, 361, "airport"];

const layouts = {
  farmhouse: {
    height: 430,
    labels: [
      ["Farmhouse", 64.8, 323.4, "stay"],
      ["Arusha", 60, 266, "region"],
      arushaArrival,
    ],
  },
  "safari-lodge": {
    height: 430,
    labels: [
      ["Safari Lodge", 112.3, 346.3, "stay"],
      ["Arusha", 82, 268, "region"],
      arushaArrival,
    ],
  },
  "lobo-lodge": {
    height: 570,
    labels: [["Lobo Lodge", 121.5, 236.5, "stay"], ...loboLabels],
  },
  "lobo-camp": {
    height: 570,
    labels: [["Lobo Camp", 121.5, 236.5, "stay"], ...loboLabels],
  },
  lamai: {
    height: 600,
    labels: [
      ["Kogatende airstrip", 67, 182, "airstrip"],
      ["Lamai Camp", 116.5, 221, "stay"],
      ["Serengeti", 10, 450, "region"],
      ["Arusha airport", 274, 580, "airport"],
    ],
  },
} satisfies Record<string, { height: number; labels: Label[] }>;

const fontSizes = { stay: 15.552, region: 22, airport: 15, airstrip: 13 };

export function PhoneDirectionsLabels({ stay }: { stay: keyof typeof layouts }) {
  const { height, labels } = layouts[stay];
  return (
    <svg className="phone-only phone-directions-labels" viewBox={`0 0 390 ${height}`} aria-hidden="true">
      {labels.map(([text, x, y, kind]) => (
        <text key={text} x={x} y={y} fontSize={fontSizes[kind]} data-label={kind}>
          {text}
        </text>
      ))}
    </svg>
  );
}
