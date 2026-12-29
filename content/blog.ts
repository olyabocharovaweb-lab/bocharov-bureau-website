/** /blog page copy. No Figma frame: the page follows Work and the case pages. */
export const blog = {
  seo: {
    title: "Blog | Bocharov Bureau",
    description: "Notes on brand, product design and development from Bocharov Bureau.",
  },
  lede: "— notes on brand, product design and development.",
  title: "Blog®",
  count: (n: number) => (n === 1 ? "1 article" : `${n} articles`),
  empty: "The first articles are on the way.",
  minutes: (n: number) => `${n} min read`,
  back: "Blog",
  more: "Read next.",
  cta: { heading: "Have a project\nin mind?", button: "Start a project" },
};

/** «29 Dec 2026» */
export const formatDate = (d: Date) =>
  new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(d);
