// Sample listings. Replace every detail (links, dates, costs) with the official
// information from each organiser's own website before you show this to anyone.
export const OPP_TYPES = [
  { value: "training", label: "Training" },
  { value: "scholarship", label: "Scholarships" },
  { value: "programme", label: "Programmes" },
];

export const oppTypeLabel = (value) => OPP_TYPES.find((t) => t.value === value)?.label ?? value;

export const OPPORTUNITIES = [
  {
    id: 1, type: "training",
    title: "Cloud Computing",
    organisation: "eMobilis Institute",
    description: "Learn the basics of working with cloud platforms.",
    cost: "Check the organiser’s site",
    deadline: "2027-01-31",
    url: "https://example.com/cloud-computing",
  },
  {
    id: 2, type: "training",
    title: "Web Development",
    organisation: "eMobilis Institute",
    description: "Learn to build websites and web applications.",
    cost: "Check the organiser’s site",
    deadline: "2027-02-15",
    url: "https://example.com/web-development",
  },
  {
    id: 3, type: "scholarship",
    title: "Women in Tech Scholarship (sample)",
    organisation: "Add the real provider",
    description: "Support for women studying technology and related subjects.",
    cost: "Free to apply",
    deadline: "2027-03-01",
    url: "https://example.com/scholarship",
  },
  {
    id: 4, type: "programme",
    title: "Kamilimu Intake",
    organisation: "Kamilimu",
    description: "Join an intake to learn a range of skills alongside other young people.",
    cost: "Check the organiser’s site",
    deadline: "2027-02-28",
    url: "https://example.com/kamilimu-intake",
  },
];
