export const whatsApp = "https://wa.me/255742136679";
export const contact = "reservations@amanicollections.com";
export const navigation = [
  ["Stays", "stays"],
  ["Activities", "activities"],
  ["Dining", "dining"],
  ["Our story", "our-story"],
];
export const regions = ["Arusha", "Ngorongoro", "Serengeti"];
export const properties = [
  {
    id: "lamai",
    name: "Amani Lamai Luxury Camp",
    slug: "amani-lamai-luxury-camp",
    region: 2,
    area: "Lamai Wedge, Serengeti",
    intro: "Canvas suites under a kilometre from the Mara crossings.",
    features: "8 tented suites, all-inclusive, fireplace in every suite",
    price: 0,
    access: "Under 5 km from Kogatende airstrip",
    photo: "lamai",
    alt: "Canvas suites with lanterns glowing at dusk",
  },
  {
    id: "eserian",
    name: "Eserian Ngorongoro",
    slug: "eserian-ngorongoro",
    region: 1,
    area: "Ngorongoro",
    intro: "Sundowners above the Serengeti plains.",
    features: "Full board, game drives included",
    price: 288,
    access: "One hour from the crater floor",
    photo: "sunset",
    alt: "A view of the plains from an Eserian bedroom",
  },
  {
    id: "farmhouse",
    name: "Amani Farmhouse",
    slug: "amani-farmhouse",
    region: 0,
    area: "Dolly Estate, Arusha",
    intro: "A house with a pool on a golf and wildlife estate.",
    features: "Family suites, private gardens",
    price: 213,
    access: "Dolly Estate, east of Arusha",
    photo: "farmhouse",
    alt: "The farmhouse and garden beside the swimming pool",
  },
  {
    id: "safari-lodge",
    name: "Amani Safari Lodge",
    slug: "amani-safari-lodge",
    region: 0,
    area: "Mringa Coffee Estate, Arusha",
    intro: "Verandas, a spa and a long pool among the coffee.",
    features: "Bed and breakfast, spa, coffee tours",
    price: 186,
    access: "Old Dodoma Road, Arusha",
    photo: "lodge",
    alt: "Poolside loungers beneath the lodge verandas",
  },
  {
    id: "lobo-lodge",
    name: "Lobo Luxury Lodge",
    slug: "lobo-luxury-lodge",
    region: 2,
    area: "Lobo Hills, Serengeti",
    intro: "Stone and timber villas, each with its own pool.",
    features: "7 villas, 2 restaurants, wine cellar. Artist’s impression",
    price: 342,
    access: "Fly to Lobo Airstrip",
    photo: "lobo",
    alt: "Artist’s impression of the stone villa and private pool",
  },
  {
    id: "lobo-camp",
    name: "Lobo Luxury Camp",
    slug: "lobo-camp",
    region: 2,
    area: "Lobo Valley, Serengeti",
    intro: "Tents on wooden decks with lions for neighbours.",
    features: "10 tented suites, pool and spa. Artist’s impression",
    price: 369,
    access: "Fly to Lobo Airstrip",
    photo: "camp",
    alt: "Artist’s impression of the camp’s timber deck and bar",
  },
] as const;
export function destination(id: string, detail = false) {
  if (id === "stays") return detail ? "/#stays" : "#stays";
  return id === "dining" ? "/restaurants" : "/" + id;
}
export function stayUrl(i: number) {
  if (i === 1) return "/properties/eserian-ngorongoro";
  return (
    "https://www.amanicollections.com/properties/" + properties[i].slug + "/"
  );
}
export const scenes = [
  {
    property: 0,
    label: "Lamai Camp",
    photo: "lamai",
    title: "Wake up by the Mara",
    location: "Northern Serengeti",
    copy: "Under a kilometre from the Mara.",
  },
  {
    property: 1,
    label: "Eserian",
    photo: "eserian",
    title: "Wake up above the plains",
    location: "Makarot Hills, Ngorongoro",
    copy: "An hour from the crater floor.",
  },
  {
    property: 3,
    label: "Safari Lodge",
    photo: "lodge",
    title: "The quiet side of Arusha",
    location: "Mringa Coffee Estate, Arusha",
    copy: "Just off the road to the parks.",
  },
  {
    property: 2,
    label: "Farmhouse",
    photo: "estate",
    title: "Wake up on the estate",
    location: "Dolly Estate, Arusha",
    copy: "On a golf and wildlife estate.",
  },
] as const;
export const activities = [
  [
    "Before sunrise",
    "Balloon safari",
    "balloon",
    "Float over the plains, then land to a champagne breakfast.",
    "Serengeti",
    "Optional extra, book ahead",
  ],
  [
    "Morning",
    "Game drive",
    "drive",
    "Look for the Big Five in the crater, or follow the migration on the Mara.",
    "Ngorongoro and Serengeti",
    "Included at Eserian",
  ],
  [
    "Afternoon",
    "Walking safari",
    "walking",
    "On foot with an armed ranger, at the pace of the bush.",
    "Ngorongoro and Serengeti",
    "Optional",
  ],
  [
    "Sunset",
    "Sundowners",
    "sundowners",
    "Cold drinks in hand as the sky turns.",
    "Ngorongoro",
    "Included at Eserian",
  ],
  [
    "After dark",
    "Dinner in the bush",
    "dinner",
    "A lantern-lit table under the stars.",
    "Ngorongoro",
    "Included at Eserian",
  ],
] as const;
export const rooms = [
  [
    "Twin with a view",
    "twin",
    1,
    "Open the doors and the plains are right there, with two chairs already waiting.",
  ],
  [
    "King suite",
    "king",
    1,
    "A wide king bed, woven rugs underfoot, and a lounge next door for slow mornings.",
  ],
  [
    "Four-poster room",
    "poster",
    3,
    "Draped nets, a carved chest at the foot of the bed, and a private veranda outside.",
  ],
  [
    "Attic bedroom",
    "attic",
    2,
    "Tucked under the roof of the house, with the gardens and pool downstairs.",
  ],
] as const;
export const safaris = [
  [
    "Lions and the crater",
    3,
    "lions",
    "Tarangire, Ngorongoro and Lake Manyara",
    "3-day-northern-safari-amani-safari",
  ],
  [
    "Safari by air",
    4,
    "flamingos",
    "Fly between the parks",
    "4-day-luxury-fly-in-northern-tanzania-safari",
  ],
  [
    "The classic north",
    5,
    "elephant",
    "Baobabs and a full day in the crater",
    "5-day-classic-northern-tanzania-safari",
  ],
  [
    "Lakes to Lamai",
    7,
    "gnu",
    "Through the crater to the wild north",
    "7-day-northern-circuit-explorer-safari",
  ],
  [
    "Safari, then sand",
    7,
    "beach",
    "Three days of wildlife, then Zanzibar",
    "7-day-northern-tanzania-safari-zanzibar-escape",
  ],
  [
    "The long way round",
    9,
    "zebra",
    "Four parks, with time to stay put",
    "9-day-ultimate-northern-tanzania-safari-experience",
  ],
] as const;
