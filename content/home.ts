/** Home page copy — verbatim from Figma «Homepage — Variant 1b (light)» (256:68176). */

export const hero = {
  lede: "— a full-service marketing bureau for ambitious businesses. From strategy and branding to digital experiences, content and campaigns, we bring everything together to help businesses grow.",
  years: "© 2018—26",
  disciplines: "Strategy · Branding · Digital · Content · Marketing · Growth",
  wordmark: "Bocharov®",
  photos: [
    { src: "/media/home-hero-1.webp", alt: "Model in a sculptural blue latex outfit on orange" },
    { src: "/media/home-hero-2.webp", alt: "Iridescent perfume bottle above liquid chrome" },
    { src: "/media/home-hero-3.webp", alt: "Spiral white tower on an island at sunset" },
    { src: "/media/home-hero-4.webp", alt: "Man in a red coat among giant blue spheres" },
  ],
};

export const manifesto = {
  label: "( Manifesto )",
  lead: "One bureau for every stage of growth. ",
  rest: "We bring strategy, branding, digital, content and marketing together — from the first idea and identity to launch, campaigns and ongoing growth.",
};

/**
 * Hover photos: Figma has no service media yet, so the Hero photos stand in
 * (E reuses P1). Replace when the real images exist.
 */
export const services = {
  title: "One bureau. Every discipline.",
  label: "( What we do )",
  cta: "Start a project",
  items: [
    {
      letter: "A /",
      title: "Strategy & Branding",
      body: "We define what makes your business matter — then turn it into a clear, distinctive brand built to work across every touchpoint.",
      tags: ["Brand strategy", "Positioning", "Naming", "Visual identity", "Guidelines"],
      photo: "/media/home-hero-1.webp",
    },
    {
      letter: "B /",
      title: "Digital Design & Development",
      body: "From first wireframe to launch, we create digital experiences that look exceptional, work intuitively and support real business goals.",
      tags: ["Websites", "E-commerce", "UX/UI", "Web development", "Digital products"],
      photo: "/media/home-hero-4.webp",
    },
    {
      letter: "C /",
      title: "Creative & Content Production",
      body: "We turn ideas into visual stories and campaign assets — crafted for your brand, your audience and every channel.",
      tags: ["Creative direction", "Campaign concepts", "Photo & video", "Motion", "Social content"],
      photo: "/media/home-hero-3.webp",
    },
    {
      letter: "D /",
      title: "Marketing & Advertising",
      body: "We plan and deliver connected marketing that builds awareness, attracts the right people and turns attention into action.",
      tags: ["Marketing strategy", "Paid campaigns", "Social media", "Email marketing", "Go-to-market"],
      photo: "/media/home-hero-2.webp",
    },
    {
      letter: "E /",
      title: "SEO & Performance",
      body: "We improve how people find, experience and choose your business — using insight, measurement and continuous optimisation.",
      tags: ["SEO", "Lead generation", "CRO", "Analytics", "Performance optimisation"],
      photo: "/media/home-hero-1.webp",
    },
    {
      letter: "F /",
      title: "AI & Automation",
      body: "We connect emerging technology to practical business needs — simplifying workflows and helping teams work smarter.",
      tags: ["AI assistants", "Automation", "Integrations", "AI workflows"],
      photo: "/media/home-hero-4.webp",
    },
  ],
};

export const numbers = {
  label: "( Bocharov® in numbers )",
  items: [
    // Numbers from the client (2026-11-17); Figma still shows XX placeholders.
    { to: 700, decimals: 0, suffix: "+", label: "Projects delivered", note: "Brands, platforms and campaigns across Europe and the US." },
    { to: 5, decimals: 1, suffix: "", label: "Rating on Clutch", note: "Verified client reviews. Placeholder until the profile is live." },
    { to: 93, decimals: 0, suffix: "%", label: "Faster production", note: "How much sooner content ships with our AI pipeline vs. a classic studio." },
  ],
};

export const selectedWork = {
  title: "Selected work",
  cta: "All projects",
  ctaHref: "/work",
  featured: {
    title: "PulseFit — fitness that listens to your body",
    number: "01",
    tags: "Health & fitness · AI app · iOS · Apple Watch",
    image: { src: "/media/case-pulsefit-wide.webp", alt: "Athlete stretching against a green background", width: 2720, height: 1520 },
    href: "/work/pulsefit",
    // Mobile card (324:5128) frames the athlete differently from the wide desktop photo.
    mobileImage: { src: "/media/case-pulsefit-mobile.webp", width: 700, height: 876 },
  },
  pair: [
    {
      title: "IndustryLens — look closer",
      number: "02",
      tags: "B2B SaaS · Brand identity · Guidelines",
      image: { src: "/media/industrylens-card.webp", alt: "IndustryLens poster on a city wall", width: 1348, height: 1520 },
      href: "/work/industrylens",
    },
    {
      title: "NOVA — an assistant that doesn’t stop at an answer",
      number: "03",
      tags: "AI product · UX/UI · Brand",
      image: { src: "/media/case-nova-card.webp", alt: "NOVA app on a phone next to an iridescent orb", width: 1348, height: 1520 },
      href: "/work/nova",
    },
  ],
  graaho: {
    title: "Graaho — the intelligent enterprise, explained",
    number: "04",
    tags: "Enterprise AI & cloud · Web design",
    image: { src: "/media/case-graaho-home.webp", alt: "Graaho website on desktop and mobile", width: 2720, height: 1440 },
    href: "/work/graaho",
  },
};

export const process = {
  title: "The process",
  steps: [
    {
      number: "01",
      title: "Discovery",
      body: "We listen first: goals, audience, market, constraints.",
      ai: "AI: market & competitor scan in days, not weeks",
    },
    {
      number: "02",
      title: "Strategy",
      body: "Positioning, concept and roadmap for brand, product and growth.",
      ai: "AI: rapid concept and message testing",
    },
    {
      number: "03",
      title: "Design & Build",
      body: "Identity, website, content — crafted and engineered in-house.",
      ai: "AI: generative visuals, prototyping, QA",
    },
    {
      number: "04",
      title: "Launch & Grow",
      body: "Campaigns, SMM and SEO; we measure and improve every month.",
      ai: "AI: automated reporting and optimisation",
    },
  ],
};

const quote =
  "“Real client quote from Clutch goes here — one or two lines about results and how it felt to work together.”";

/**
 * Home sections that can be switched off without touching the layout.
 * Reviews hold placeholder quotes until real Clutch reviews arrive — set `reviews: false` to hide.
 */
export const homeSections = {
  reviews: true,
};

export const reviews = {
  title: "Client reflections",
  rating: "5.0 ★★★★★",
  ratingNote: "XX VERIFIED REVIEWS ON CLUTCH",
  items: [
    { quote, role: "Head of Marketing, Beauty brand", photo: "/media/home-review-1.webp" },
    { quote, role: "CEO, Real estate developer", photo: "/media/home-review-2.webp" },
    { quote, role: "Founder, Hospitality group", photo: "/media/home-review-3.webp" },
  ],
};

export const industries = {
  label: "( Industries we know )",
  text: "Beauty / Real Estate / Hospitality / Healthcare / E-commerce / Tech & SaaS",
};

/** Home contact block: the title; the sentence form itself is shared (content/brief.ts, components/brief/BriefForm.tsx). */
export const contact = {
  title: "Let’s talk.",
};

export const faq = {
  title: "Questions, answered.",
  items: [
    {
      q: "How do you use AI — and where do humans decide?",
      a: "AI speeds up research, concepts and production. Strategy, taste and every final call stay with our senior team.",
    },
    {
      q: "Can you take the whole thing — brand, site, content and marketing?",
      a: "Yes. One team runs it end to end, so nothing gets lost between vendors.",
    },
    { q: "How long does a typical project take?" },
    { q: "Do you work with companies outside Europe?" },
  ] as Array<{ q: string; a?: string }>,
};
