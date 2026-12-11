
// Temporary sample data. Later, replace with calls to your Django API.
export const TOPICS = [
  { value: "menstrual", label: "Menstrual health" },
  { value: "hygiene", label: "Hygiene & wellbeing" },
  { value: "career", label: "Career" },
  { value: "education", label: "Education" },
  { value: "opinions", label: "Opinions" },
];

export const POSTS = [
  { id: 1, topic: "menstrual", title: "My first period came at school", author: "Anonymous", is_anonymous: true, created: "1 day ago", me_too: 24, comment_count: 2,
    body: "I wasn't ready and I felt so embarrassed. Here's what I wish someone had told me that day: it happens to everyone, and asking a teacher you trust for help is okay." },
  { id: 2, topic: "career", title: "What I learned from my first job interview", author: "Amina", is_anonymous: false, created: "2 days ago", me_too: 18, comment_count: 1,
    body: "I froze on the first question. Here's how I prepared for the next one and finally got an offer." },
  { id: 3, topic: "hygiene", title: "Small habits that helped with period comfort", author: "Wanjiru", is_anonymous: false, created: "4 days ago", me_too: 31, comment_count: 0,
    body: "Not medical advice, just what worked for me: a hot water bottle, gentle walks and drinking more water." },
];

export const COMMENTS = [
  { id: 1, post: 1, author: "Wanjiru", body: "Me too. Thank you for sharing this.", created: "20 hours ago" },
  { id: 2, post: 1, author: "Anonymous", body: "I wish I had read this at that age.", created: "10 hours ago" },
  { id: 3, post: 2, author: "Njeri", body: "Congratulations on the offer!", created: "1 day ago" },
];

export const topicLabel = (value) => TOPICS.find((t) => t.value === value)?.label ?? value;
