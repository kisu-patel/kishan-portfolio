/**
 * SINGLE SOURCE OF TRUTH for portfolio content shared by the canvas frames
 * (components/frames/*.tsx) and the mobile film reel (components/mobile/*).
 * Both import from here — edit a stat, project, or contact detail in ONE place.
 *
 * NOTE: the presentation deck (components/PresentationSlides.tsx) keeps its OWN
 * curated copy and presentation-only structures (module grid, CSS mockups) and
 * is NOT wired to this module yet — see CLAUDE.md ("THREE separate render paths").
 * Canonical facts sourced from the frames, app/resume/page.tsx, and me/details.md.
 */

export interface MobileSection {
  id: string
  label: string
}

/** Reel order — mirrors lib/frames.ts ORDER so the experience matches desktop. */
export const SECTIONS: MobileSection[] = [
  { id: 'about', label: 'About' },
  { id: 'work', label: 'Work' },
  { id: 'services', label: 'Services' },
  { id: 'process', label: 'Process' },
  { id: 'experience', label: 'Experience' },
  { id: 'toolkit', label: 'Toolkit' },
  { id: 'contact', label: 'Contact' },
]

export const PROFILE = {
  name: 'Kishan S. Patel',
  firstName: 'Kishan',
  lastName: 'S. Patel',
  role: 'Product Designer',
  company: 'Motadata',
  product: 'ObserveOps',
  location: 'Ahmedabad, Gujarat, India',
  photo: '/kishan-profile.png',
  bio: 'Product designer at Motadata, working on ObserveOps — an IT infrastructure monitoring platform used by enterprises. My work spans end-to-end: research, information architecture, high-fidelity UI, and design-system maintenance.',
}

export interface Stat {
  val: number
  suffix: string
  unit: string
  label: string
}

export const STATS: Stat[] = [
  { val: 4, suffix: '+', unit: 'yrs', label: 'At Motadata' },
  { val: 20, suffix: '+', unit: 'mod', label: 'Modules shipped' },
  { val: 5, suffix: '', unit: 'tools', label: 'Design tools' },
]

/** Convenience: the tenure stat as a display string, e.g. "4+". */
export const TENURE = `${STATS[0].val}${STATS[0].suffix}`

export const TOOLS = ['Figma', 'Adobe XD', 'Illustrator', 'Photoshop', 'After Effects']

export const SPECS = [
  'Product Design', 'UX Research', 'Dashboard UI',
  'Design Systems', 'Enterprise UX', 'Information Architecture',
]

export const CURRENT_ROLE = {
  company: 'Motadata',
  title: 'UX Designer',
  period: 'Oct 2024 — Present',
  blurb: 'Sole UX designer for ObserveOps. Designed the RUM Module end-to-end, plus Metric Explorer, Dashboard system, Global Filter, Topology, and more.',
}

/** A product screen captured in both themes (paths under /public). */
export interface WorkScreen {
  light: string
  dark: string
  label: string
  caption: string
  /** CSS aspect-ratio of the image, e.g. '1504 / 784' (default '1411 / 802') */
  ratio?: string
  /** 'contain' for tall phone shots, so they aren't cropped in the mobile reel (default 'cover') */
  fit?: 'cover' | 'contain'
}

export interface Project {
  id: string
  index: string
  title: string
  subtitle: string
  year: string
  type: string
  scope: string
  process: boolean[] // [Research, Wireframe, Design, Ship]
  outcome: string
  contributions: string[]
  tags: string[]
  /** Optional case-study block (problem → solution + product screens) */
  problem?: string
  solution?: string
  screens?: WorkScreen[]
  /** Optional link to the live project, shown as a "View live ↗" button */
  link?: { href: string; label: string }
  /** Optional public code repository, shown as a "View code" button next to the live link */
  repo?: string
}

export const PROCESS_LABELS = ['Research', 'Wireframe', 'Design', 'Ship']

/** Shared by the canvas WorkFrame, the presentation Work slide (via WorkShowcase) and the mobile Work scene. */
export const PROJECTS: Project[] = [
  {
    id: 'rum', index: '01', title: 'RUM Module', year: '2023', type: 'New module',
    subtitle: 'Real User Monitoring (RUM)',
    scope: 'End-to-end · Full module',
    process: [true, true, true, true],
    outcome: 'Improved data visibility, simplified issue identification, enhanced user behaviour analysis, and helped teams better understand application performance and deliver a smoother user experience.',
    problem:
      'Users faced challenges analyzing complex user experience data, identifying application performance issues, tracking errors, and understanding user behaviour across different browsers and devices.',
    solution:
      'Designed an intuitive and user-friendly monitoring interface with interactive dashboards, advanced filtering, session replay, error tracking, browser analytics, and user behaviour visualizations to simplify data analysis.',
    screens: [
      { light: '/work/rum/overview-light.jpg', dark: '/work/rum/overview-dark.jpg',          label: 'Overview',          caption: 'Sessions, views, errors and Apdex at a glance, page-view treemap and Core Web Vitals (LCP, FCP, CLS, INP).' },
      { light: '/work/rum/session-replay-light.jpg', dark: '/work/rum/session-replay-dark.jpg',    label: 'Session Replay',    caption: 'Replays a real user session next to its event timeline — views, clicks, errors, rage and dead clicks.' },
      { light: '/work/rum/sessions-explorer-light.jpg', dark: '/work/rum/sessions-explorer-dark.jpg', label: 'Sessions Explorer', caption: 'Event-level drill-down with a time histogram, attribute filters and per-session vitals.' },
      { light: '/work/rum/browsers-light.jpg', dark: '/work/rum/browsers-dark.jpg',          label: 'Browsers',          caption: 'Error share, error count, loading time and INP trends broken down by browser.' },
      { light: '/work/rum/explorer-light.jpg', dark: '/work/rum/explorer-dark.jpg',          label: 'RUM Explorer',      caption: 'Every registered web and mobile app as a health tile — loading time, LCP, Apdex and error count.' },
    ],
    contributions: [
      'Led user research with engineering & product stakeholders to scope data requirements and define monitoring workflows',
      'Designed the complete IA: RUM Explorer, Overview, Browsers, Demographics, Session Replay and Sessions Explorer',
      'Built UI from scratch — drill-down dashboards, trend visualisations, and threshold alert design',
      'Maintained component consistency with the ObserveOps design system throughout delivery',
    ],
    tags: ['Research-led', 'Dashboard', 'Data Viz', 'Enterprise'],
  },
  {
    id: 'dashboard', index: '02', title: 'AI Dashboards', year: '2026', type: 'Redesign + AI',
    subtitle: 'Dashboard module with an AI assistant — ObserveOps',
    scope: 'Lead designer · Research → prototype',
    process: [true, true, true, true],
    outcome: 'From reading 100+ widgets by hand to an AI summary on top and a widget built from one sentence.',
    problem:
      'Dashboards had grown to 100+ widgets each, so on-call engineers scrolled through charts to work out what actually needed attention. Building a widget meant knowing the exact counter names and walking a long form, and every chart type had its own fixed legend and layout — so teams copied old dashboards instead of building the one they needed.',
    solution:
      'A redesigned dashboard with an AI layer: an AI Summary card that reads every widget and links straight to the ones that need attention, and an AI chat that understands the dashboard in context (@-mentions, time range) and builds a real widget from a sentence — shown with its query, then Accept / Edit before anything changes. Around it: a searchable widget library, groups you can drag, resize and style, a chart-view editor with 13+ styles and flexible legends, and undo, version history and layout settings.',
    screens: [
      { light: '/work/dashboard-ai/overview-light.jpg', dark: '/work/dashboard-ai/overview-dark.jpg', ratio: '1411 / 823', label: 'AI Summary',     caption: 'An AI Summary card reads all 108 widgets and links each finding to the widget behind it.' },
      { light: '/work/dashboard-ai/ai-chat-light.jpg',  dark: '/work/dashboard-ai/ai-chat-dark.jpg',  ratio: '1411 / 823', label: 'AI Chat',        caption: 'Ask in plain words — the AI checks the counters, builds the widget, and waits for Accept / Edit.' },
      { light: '/work/dashboard-ai/widgets-light.jpg',  dark: '/work/dashboard-ai/widgets-dark.jpg',  ratio: '1411 / 823', label: 'Widget Library', caption: 'Add New Widget: search, recently used, and every widget type with its own artwork.' },
      { light: '/work/dashboard-ai/live-light.jpg',     dark: '/work/dashboard-ai/live-dark.jpg',     label: 'Live Dashboard', caption: 'The shipped dashboard: health, performance grid, thresholds on time-series, and summary tables.' },
    ],
    contributions: [
      'Researched the live module and docs end-to-end — every action, drawer and widget type — before redesigning it',
      'Designed the AI Summary card and the AI chat flow: context chips, follow-ups, and plan → approve before changes',
      'Redesigned the widget library, group editing and the chart-view editor (13+ chart styles, legend controls)',
      'Built the interactive prototype in light and dark on the design system’s real components',
    ],
    tags: ['AI UX', 'Dashboards', 'Data Viz', 'Prototype'],
  },
  {
    id: 'metric', index: '03', title: 'Metric Explorer', year: '2023', type: 'Redesign',
    subtitle: 'Query & Visualisation Redesign — ObserveOps',
    scope: 'Redesign · Existing module',
    process: [false, true, true, true],
    outcome: 'Reduced query-building friction — cleaner visual hierarchy and progressive disclosure validated by engineering walkthroughs.',
    contributions: [
      'Audited pain points via stakeholder walkthroughs and a heuristic evaluation of the existing query builder',
      'Simplified complex multi-metric query interface using progressive disclosure and contextual filters',
      'Redesigned chart types, time range selectors, comparison views, and metric grouping interactions',
      'Documented updated interaction patterns as reusable components in the ObserveOps design system',
    ],
    tags: ['Redesign', 'Query UI', 'Data Viz', 'Figma'],
  },
  {
    id: 'elements', index: '04', title: 'Coded Design System', year: '2026', type: 'AI-built',
    subtitle: 'Web Component library — built with Claude Code',
    scope: 'Contributor · Components & docs',
    process: [true, false, true, true],
    outcome: '60 framework-agnostic components with live playgrounds in light and dark — and AI tools now build screens from the real library.',
    problem:
      'The design system lived in Figma while the product was built screen by screen, so the same controls were re-created with small differences — and AI coding assistants guessed at generic components and colours instead of using the real ones.',
    solution:
      'Using Claude Code, I contributed components to a coded, framework-agnostic Web Component library: tables, charts, filters, app chrome and AI-assistant surfaces, all built on design tokens with matching light and dark themes. Each component ships with a live playground, props panel and usage / accessibility docs, and a “Build with AI” setup (MCP server + rules file) lets any AI coding tool build new screens from the real components.',
    screens: [
      { light: '/work/design-system/catalogue-light.jpg',     dark: '/work/design-system/catalogue-dark.jpg',     ratio: '1504 / 784', label: 'Catalogue',     caption: '60 framework-agnostic Web Components, grouped into foundations, layout and components.' },
      { light: '/work/design-system/table-light.jpg',         dark: '/work/design-system/table-dark.jpg',         ratio: '1504 / 784', label: 'Table',         caption: 'Live examples beside a props panel — toggle selection, sorting, grouping and variants in real time.' },
      { light: '/work/design-system/charts-light.jpg',        dark: '/work/design-system/charts-dark.jpg',        ratio: '1504 / 784', label: 'Charts',        caption: 'Token-driven time-series charts (line, area, bars) with playground controls for every option.' },
      { light: '/work/design-system/build-with-ai-light.jpg', dark: '/work/design-system/build-with-ai-dark.jpg', ratio: '1504 / 784', label: 'Build with AI', caption: 'Install the packages, add the rules file — and an AI coding assistant builds screens from the real components.' },
    ],
    contributions: [
      'Contributed production components to the library with Claude Code — from the shipped UI to a working, documented Web Component',
      'Built on design tokens only — every colour resolves to a token, with matching light and dark themes',
      'Documented each component with a live playground, props panel, usage, accessibility and changelog tabs',
      'Kept components consistent with the Figma design system so design and code stay one source of truth',
    ],
    tags: ['Claude Code', 'Web Components', 'Design Tokens', 'Light + Dark'],
  },
  {
    id: 'medsurg', index: '05', title: 'MedSurg Supply', year: '2026', type: 'Learning project',
    subtitle: 'Order, delivery & billing for a surgical-supply shop',
    scope: 'Self-initiated · Research → clickable prototype',
    process: [true, true, true, false],
    link: { href: 'https://kisu-patel.github.io/Medsurg_supply/', label: 'View live' },
    repo: 'https://github.com/kisu-patel/Medsurg_supply',
    outcome: 'A clickable prototype of one admin portal and one mobile app with three sign-ins, where every screen works with sample data.',
    problem:
      'A small surgical-supply shop that sells gloves, syringes and sutures to hospitals and clinics took orders by phone, WhatsApp and paper notebooks. Stock and expiry dates lived in a notebook, GST bills were typed by hand, customers kept calling to ask where their order was, and credit and dues were tracked on paper.',
    solution:
      'One admin portal for the shop desk and one mobile app with three kinds of sign-in: hospitals and clinics, delivery staff, and the owner. Every channel feeds one order list that moves through the same five steps in every app (New → Confirmed → Packed → Out for delivery → Delivered). Stock is tracked by batch and expiry, the GST invoice is made when the order is packed, delivery is proved with OTP, signature and photo, and each customer has a ledger and a credit limit.',
    screens: [
      { light: '/work/medsurg/admin-dashboard.jpg', dark: '/work/medsurg/admin-dashboard.jpg', ratio: '16 / 10', label: 'Admin Dashboard', caption: 'Today’s orders, order value, dispatch and stock alerts, with a “Needs attention” list that links to each issue.' },
      { light: '/work/medsurg/app-customer.jpg',    dark: '/work/medsurg/app-customer.jpg',    ratio: '16 / 10', fit: 'contain', label: 'Customer App', caption: 'Hospitals and clinics place orders and follow each one through the five steps, so they don’t need to call.' },
      { light: '/work/medsurg/app-delivery.jpg',    dark: '/work/medsurg/app-delivery.jpg',    ratio: '16 / 10', fit: 'contain', label: 'Delivery App', caption: 'Delivery staff see their route and record proof of delivery with an OTP, signature and photo.' },
      { light: '/work/medsurg/app-admin.jpg',       dark: '/work/medsurg/app-admin.jpg',       ratio: '16 / 10', fit: 'contain', label: 'Owner App',    caption: 'The owner sees orders, stock and dues on the go.' },
    ],
    contributions: [
      'Mapped how orders, stock, billing and delivery work today and where each step breaks',
      'Designed the information architecture for an admin portal and a mobile app with three roles',
      'Designed one five-step order status that looks the same in every app',
      'Built a clickable prototype with sample data and published it on GitHub Pages',
    ],
    tags: ['Learning', 'B2B', 'Mobile + Web', 'Prototype'],
  },
]

export interface Service {
  num: string
  title: string
  focus: string
  description: string
  deliverables: string[]
}

export const SERVICES: Service[] = [
  {
    num: '01',
    title: 'Product UX Design',
    focus: 'Enterprise · SaaS · Dashboard UI',
    description: 'End-to-end product design for complex data-heavy platforms — from IA and user flows to polished high-fidelity interfaces.',
    deliverables: ['User flows', 'Wireframes', 'Hi-fi UI', 'Component library'],
  },
  {
    num: '02',
    title: 'UX Research',
    focus: 'Interviews · Audit · Synthesis',
    description: 'Structured research that turns stakeholder ambiguity into clear design direction — interviews, journey maps, competitive audits.',
    deliverables: ['User interviews', 'Journey maps', 'Personas', 'Design brief'],
  },
  {
    num: '03',
    title: 'UI & Visual Design',
    focus: 'Figma · Design Systems · Specs',
    description: 'Pixel-precise interfaces grounded in system-level thinking. I build reusable components and maintain consistency at scale.',
    deliverables: ['Design system', 'Mockups', 'Dev specs', 'Assets'],
  },
  {
    num: '04',
    title: 'Prototyping & Handoff',
    focus: 'Figma · Interactive · Specs',
    description: 'Interactive Figma prototypes for stakeholder validation and usability testing, with annotated developer handoff.',
    deliverables: ['Click prototypes', 'Usability tests', 'Annotations', 'Dev ready'],
  },
]

export interface Step {
  number: string
  label: string
  focus: string
  description: string
  output: string
}

export const STEPS: Step[] = [
  {
    number: '01', label: 'Research', focus: 'Understand',
    description: 'User interviews, stakeholder walkthroughs, competitive audits. Turn ambiguity into a clear problem statement.',
    output: 'Problem brief · Journey map',
  },
  {
    number: '02', label: 'Information Architecture', focus: 'Structure',
    description: 'Define the data model and navigation hierarchy before touching visual design. Structure first, aesthetics second.',
    output: 'IA map · User flows',
  },
  {
    number: '03', label: 'Wireframe', focus: 'Validate',
    description: 'Low-fidelity flows tested with stakeholders to validate structure and edge cases without wasting polish.',
    output: 'Lo-fi prototype · Feedback',
  },
  {
    number: '04', label: 'High-Fidelity UI', focus: 'Design',
    description: 'Pixel-precise Figma screens with system-level component thinking — consistent, scalable, and dev-ready.',
    output: 'Hi-fi screens · Component library',
  },
  {
    number: '05', label: 'Handoff & Ship', focus: 'Deliver',
    description: 'Annotated dev specs, interaction notes, asset exports. Stay available through implementation for pixel-perfect output.',
    output: 'Specs · Dev annotation · QA',
  },
]

export interface TimelineItem {
  role: string
  company: string
  period: string
  type: string
  accent: boolean
  live: boolean
  /** Earlier job title at the same company (shown under the current one) */
  previous?: { title: string; period: string }
  bullets: string[]
}

/** First title at Motadata, as on LinkedIn. Also used by the presentation Experience slide. */
export const PREVIOUS_ROLE = { title: 'Associate UX Designer', period: 'Jul 2022 — Oct 2024' }

export const TIMELINE: TimelineItem[] = [
  {
    role: 'UX Designer',
    company: 'Motadata',
    period: 'Oct 2024 — Present',
    type: 'Full-time',
    accent: true,
    live: true,
    previous: PREVIOUS_ROLE,
    bullets: [
      'Sole UX designer on ObserveOps — IT infrastructure monitoring platform',
      'Designed the full RUM Module from research to final UI delivery',
      'Redesigned Metric Explorer, Dashboard creation, Global Filter, Topology, Trap',
      'Maintains and evolves the product design system in Figma',
    ],
  },
  {
    role: 'UI Designer',
    company: 'Internship · Ahmedabad',
    period: 'Feb 2022 — Apr 2022',
    type: 'Internship',
    accent: false,
    live: false,
    bullets: [
      'Completed a 2.5-month UI design internship',
      'Worked on interface design and visual component creation',
    ],
  },
  {
    role: 'Graphic Designer',
    company: 'Freelance',
    period: 'Dec 2021 — Feb 2022',
    type: 'Freelance',
    accent: false,
    live: false,
    bullets: ['Two months of freelance graphic design before moving to UI/UX'],
  },
  {
    role: 'MSc (CA & IT)',
    company: 'K. S. School of Business Management · Gujarat University',
    period: '2018 — 2023',
    type: 'Education',
    accent: false,
    live: false,
    bullets: [
      '5-year integrated course in Computer Applications & Information Technology',
      'Self-taught Photoshop, Illustrator, Adobe XD, and Figma during this period',
    ],
  },
]

/** Experience-sidebar skill groups (canvas-only). */
export const SKILLS_MAP = [
  { category: 'Design', items: TOOLS },
  { category: 'Process', items: ['UX Research', 'Wireframing', 'Prototyping', 'Usability Testing', 'Handoff'] },
]

export interface SkillDomain {
  area: string
  color: string
  icon: string
  note: string
  skills: string[]
}

export const SKILL_DOMAINS: SkillDomain[] = [
  {
    area: 'Research & Strategy', color: '#7ee8a8', icon: '◎', note: 'How I define the problem',
    skills: ['Stakeholder Interviews', 'Heuristic Audits', 'Competitive Analysis', 'Journey Mapping', 'Usability Testing', 'Scope Definition'],
  },
  {
    area: 'UI & Visual Design', color: '#c8a96e', icon: '◆', note: 'How I build the interface',
    skills: ['High-fidelity Screens', 'Data Visualisation', 'Dashboard Layouts', 'Typography', 'Icon Design', 'Responsive UI'],
  },
  {
    area: 'Systems & Craft', color: '#7eb8e8', icon: '▣', note: 'How I scale design',
    skills: ['Component Libraries', 'Design Tokens', 'Style Guides', 'Dev Handoff', 'Motion Guidelines', 'Documentation'],
  },
  {
    area: 'Prototyping & Motion', color: '#b87ee8', icon: '▶', note: 'How I communicate intent',
    skills: ['Interactive Figma Flows', 'Micro-interactions', 'After Effects', 'Clickable Prototypes', 'Annotated Specs'],
  },
]

export const METHODS = ['Design Thinking', 'Agile / Scrum', 'Atomic Design', 'JTBD', 'Lean UX']

export const AI_TOOLS = [
  { name: 'Claude', color: '#d97757' },
  { name: 'Gemini', color: '#4285F4' },
  { name: 'ChatGPT', color: '#10a37f' },
  { name: 'v0', color: '#ffffff' },
  { name: 'Bolt', color: '#7c3aed' },
]

export interface ContactLink {
  label: string
  value: string
  href: string
}

export const CONTACT_LINKS: ContactLink[] = [
  { label: 'Email', value: 'kishanpatel4999@gmail.com', href: 'mailto:kishanpatel4999@gmail.com' },
  { label: 'Behance', value: 'behance.net/kishanspatel', href: 'https://behance.net/kishanspatel' },
  { label: 'LinkedIn', value: 'linkedin.com/in/kishanspatel49', href: 'https://linkedin.com/in/kishanspatel49' },
]

export const CONTACT_BLURB =
  "Have a product to design or a UX problem to solve? Let's talk. I'm particularly comfortable with data-heavy enterprise platforms."
