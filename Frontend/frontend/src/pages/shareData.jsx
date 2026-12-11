// Sample photo posts. The sample cards show coloured placeholders because there are no
// real photos yet. Once Django stores uploads, each item gets a real `image` link.
export const CATEGORIES = [
  { value: "hair", label: "Hair" },
  { value: "nails", label: "Nails" },
  { value: "style", label: "Outfits" },
  { value: "books", label: "Books" },
  { value: "milestones", label: "Milestones" },
  { value: "hauls", label: "Hauls" },
  { value: "other", label: "Other" },
];

export const categoryLabel = (value) => CATEGORIES.find((c) => c.value === value)?.label ?? value;

export const SHARES = [
  { id: 1, category: "hair", caption: "Just got my hair done!!", author: "Wanjiru", created: "2 hours ago", likes: 24, tone: 0, ratio: "a" },
  { id: 2, category: "nails", caption: "Check out my new nail set!!", author: "Njeri", created: "5 hours ago", likes: 31, tone: 1, ratio: "b" },
  { id: 3, category: "style", caption: "Outfit of the day", author: "Amina", created: "Yesterday", likes: 18, tone: 2, ratio: "c" },
  { id: 4, category: "books", caption: "Books I’m currently reading", author: "Faith", created: "Yesterday", likes: 12, tone: 3, ratio: "b" },
  { id: 5, category: "milestones", caption: "Just graduated today!!", author: "Grace", created: "2 days ago", likes: 56, tone: 4, ratio: "a" },
  { id: 6, category: "hauls", caption: "Ordered these from Shein", author: "Zawadi", created: "3 days ago", likes: 9, tone: 5, ratio: "c" },
];
