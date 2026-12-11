// Sample events. Replace the sample external events and links with real ones,
// and later load all of this from your Django API.
export const CURRENCY = "$"; // change to your own currency

export const EVENT_TYPES = [
  { value: "herspace", label: "Her Space" },
  { value: "tech", label: "Tech" },
  { value: "concert", label: "Concerts" },
  { value: "forum", label: "Forums" },
];

export const typeLabel = (value) => EVENT_TYPES.find((t) => t.value === value)?.label ?? value;

export const EVENTS = [
  {
    id: 1, type: "herspace", internal: true,
    title: "Karaoke Night",
    date: "2027-01-23T18:00", place: "Venue to be confirmed",
    description: "Sing, laugh and cheer each other on. No talent required, only good company.",
    price: 10, tickets_left: 40,
    cause: { title: "Pads for girls in school", goal: 500, raised: 180 },
  },
  {
    id: 2, type: "herspace", internal: true,
    title: "Game Night",
    date: "2027-02-06T17:30", place: "Venue to be confirmed",
    description: "Board games, card games and snacks. Come alone and leave with new friends.",
    price: 5, tickets_left: 30,
    cause: { title: "Free tickets for students", goal: 300, raised: 90 },
  },
  {
    id: 3, type: "herspace", internal: true,
    title: "Pad Packing Day",
    date: "2027-02-20T10:00", place: "Venue to be confirmed",
    description: "Spend a morning packing pad kits for girls who miss school during their periods.",
    price: 0, tickets_left: 25,
    cause: { title: "Pads for girls in school", goal: 600, raised: 410 },
  },
  {
    id: 4, type: "tech", internal: false,
    title: "Women in Tech Summit (sample)",
    date: "2027-03-05T09:00", place: "Add the real venue",
    description: "A day of talks and workshops on careers in technology.",
    url: "https://example.com/women-in-tech-summit",
  },
  {
    id: 5, type: "concert", internal: false,
    title: "Open-air Music Night (sample)",
    date: "2027-03-13T17:00", place: "Add the real venue",
    description: "An evening of live music from local artists.",
    url: "https://example.com/music-night",
  },
  {
    id: 6, type: "forum", internal: false,
    title: "Women’s Leadership Forum (sample)",
    date: "2027-03-27T09:30", place: "Add the real venue",
    description: "Conversations on leadership, funding and mentoring.",
    url: "https://example.com/leadership-forum",
  },
];
