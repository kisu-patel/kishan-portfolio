/**
 * Plain-language wording for the 3D desk theme, written for visitors who don't know design or IT words.
 * Facts (dates, employer, stats, project details) still come from lib/content.ts; only the phrasing lives here.
 */
export const STOPS = [
  { id: 'home', label: 'Home' },
  { id: 'about', label: 'About me' },
  { id: 'work', label: 'My work' },
  { id: 'services', label: 'How I can help' },
  { id: 'process', label: 'How I work' },
  { id: 'experience', label: 'Experience' },
  { id: 'toolkit', label: 'Tools' },
  { id: 'contact', label: 'Contact' },
] as const

/** Keyed by project id in lib/content.ts */
export const PLAIN_PROJECTS: Record<string, { name: string; line: string }> = {
  rum: { name: 'See your website the way visitors do', line: 'Shows a company how real people use its website, and where it is slow or broken.' },
  dashboard: { name: 'Dashboards you can talk to', line: 'Ask for a chart in plain words and the AI builds it. A short summary points to what needs attention.' },
  metric: { name: 'Charts without the headache', line: 'A simpler way to choose the numbers you care about and see them as a chart.' },
  elements: { name: 'One shared box of parts', line: '60 ready-made buttons, tables and charts, so every screen looks and works the same way.' },
  medsurg: { name: 'Orders for a medical shop', line: 'One place for a surgical-supply shop to take orders, track stock, deliver and send bills.' },
}

/** Plain captions for the project pictures, by the picture's label in lib/content.ts (which has the technical wording) */
export const PLAIN_SHOTS: Record<string, string> = {
  'Overview': 'How many people visited, how fast the pages loaded and how many errors they met.',
  'Session Replay': 'Watch what one visitor did, with every click and error listed beside it.',
  'Sessions Explorer': 'Search every visit and see what happened, and when.',
  'Browsers': 'Compare speed and errors in Chrome, Safari, Firefox and others.',
  'RUM Explorer': 'All of a company’s websites and apps in one place, with how healthy each one is.',
  'AI Summary': 'The AI reads the whole dashboard and tells you what needs attention.',
  'AI Chat': 'Ask for a chart in plain words. The AI makes it, and you accept or edit it.',
  'Widget Library': 'Pick a new chart or number from a list with pictures.',
  'Live Dashboard': 'The finished dashboard: health, speed and warnings together.',
  'Catalogue': 'All 60 parts in one place, sorted into groups.',
  'Table': 'Try a table with different settings and see it change right away.',
  'Charts': 'Line, area and bar charts that share one style.',
  'Build with AI': 'Steps for using an AI assistant to build screens from these parts.',
  'Admin Dashboard': 'Today’s orders, deliveries and stock, with a list of what needs attention.',
  'Customer App': 'Hospitals and clinics place orders and follow them, so they don’t need to call.',
  'Delivery App': 'Delivery staff see their route and record each delivery with a code, signature and photo.',
  'Owner App': 'The owner checks orders, stock and unpaid bills on the go.',
}

/** Same order as SERVICES in lib/content.ts. `card` is the short text on the paper card in the scene. */
export const PLAIN_SERVICES = [
  { card: 'Design it\nstart to finish', name: 'Design your product, start to finish', line: 'From the first idea to finished screens your developers can build.' },
  { card: 'Ask real\npeople', name: 'Find out what people need', line: 'I talk to the people who use it, so we solve the right problem.' },
  { card: 'Make it clear\nand good-looking', name: 'Make it clear and good-looking', line: 'Clean, consistent screens that are easy to understand.' },
  { card: 'Try it before\nyou build it', name: 'Try it before you build it', line: 'A clickable sample you can test, before anyone spends time on code.' },
]

/** Same order as STEPS in lib/content.ts */
export const PLAIN_STEPS = [
  { name: 'Listen', line: 'I ask questions until the problem is clear.' },
  { name: 'Plan', line: 'I decide what goes where, before drawing anything.' },
  { name: 'Sketch', line: 'I draw quick, rough screens and get feedback early.' },
  { name: 'Design', line: 'I turn the best sketch into finished screens.' },
  { name: 'Hand over', line: 'I give developers clear instructions and stay to help.' },
]
