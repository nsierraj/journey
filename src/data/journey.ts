// Every page renders from this file. To add a stop, add an entry to `stops`
// and pick an existing `scene` — no drawing code needs to change.
//
// Source of truth for facts: career-ops-data/cv.md and career-history/.
// Respect the Do Not Claim guardrails in modes/_profile.md (no trading-systems
// or high-availability claims for the exchange years, no OSS authorship, etc.).

export type Scene =
  | 'colonial' // León: domes, bell towers, hills
  | 'bajio' // Silao: auto plant, agave
  | 'desert' // the drive north: mesas, yucca
  | 'skyline' // New York: towers, water towers
  | 'harbor' // Jersey City: skyline across the water, cranes
  | 'coast' // Miami: ocean, palms
  | 'suburb' // Miami: new homes and palms
  | 'atlanta' // Atlanta: towers and pines
  | 'workshop' // side projects: a garage by the road
  | 'open'; // the road ahead

/** Highway sign colors, used for meaning: green = career, brown = side projects, orange = what's next. */
export type SignKind = 'guide' | 'recreation' | 'construction';

export interface Counter {
  label: string;
  before: string;
  after: string;
}

export interface Link {
  label: string;
  href: string;
  note?: string;
}

export interface Stop {
  id: string;
  /** Shown on the exit tab, e.g. "1994". */
  exit?: string;
  place: string;
  org?: string;
  role?: string;
  dates?: string;
  bullets?: string[];
  links?: Link[];
  scene: Scene;
  sign?: SignKind;
  /** Before → after numbers, shown on a message board right after this stop. */
  counters?: Counter[];
  /** Pull-through sign with an arrow instead of an exit tab. */
  arrow?: 'up';
  /** Label on the route rail when there's no exit year. Defaults to `place`. */
  short?: string;
  /** Skills picked up here, collected in the HUD backpack. Use only words already in this stop's bullets. */
  pack?: string[];
  /** One line of story under the bullets. Restates facts already on the sign; never adds new ones. */
  aside?: string;
  /** A short aside shown next to the HUD clock while this stop is on screen. Keep it under ~36 characters. */
  clockNote?: string;
  /** The city pin this stop sits on in the closing route map. */
  pin?: PinId;
  /** A few words for the route map, drawn from this stop's bullets or counters. */
  takeaway?: string;
}

/** City pins for the closing route map. Stops too close to tell apart on the map share a pin. */
export const pins = {
  leon: { label: 'León and Silao', lon: -101.6, lat: 21.1 },
  nyc: { label: 'New York and Jersey City', lon: -74.0, lat: 40.7 },
  miami: { label: 'Miami', lon: -80.2, lat: 25.8 },
  atlanta: { label: 'Atlanta', lon: -84.4, lat: 33.75 },
} as const;
export type PinId = keyof typeof pins;

/** A side project, shown as its own roadside sign after the workshop. Facts come from the project's repo. */
export interface Project {
  id: string;
  name: string;
  /** When it started, e.g. "Nov 2026" or "Since Aug 2026". */
  date: string;
  blurb: string;
  tech: string[];
  links: Link[];
}

export const profile = {
  name: 'Amado Sierra',
  title: 'Director of Software Engineering',
  focus: 'Platform engineering, DevOps, ServiceNow and AI enablement',
  thesis: 'I build the platforms other people’s work runs on.',
  location: 'Atlanta, GA',
  email: 'sierra.amado@gmail.com',
  linkedin: 'https://www.linkedin.com/in/amadosierra',
  github: 'https://github.com/nsierraj',
  blog: 'https://nsierraj.github.io',
  repo: 'https://github.com/nsierraj/journey',
};

export const stops: Stop[] = [
  {
    id: 'leon',
    exit: '1994',
    place: 'León, Guanajuato',
    org: 'Instituto Tecnológico de León and Televisa',
    role: 'Computer engineering student, then IT developer',
    dates: 'Jan 1994 – Aug 1996',
    bullets: [
      'BS in Computer Engineering, Instituto Tecnológico de León, 1995',
      'Started at Televisa a year before graduating',
      'Installed the company’s first computer network',
      'Maintained the purchasing and asset-tracking software',
    ],
    scene: 'colonial',
    pack: ['Computer networks'],
    aside: 'Televisa’s first computer network? I installed it.',
    pin: 'leon',
    takeaway: 'Televisa’s first network',
    clockNote: 'Starts in college, not at payday.',
  },
  {
    id: 'bajio',
    exit: '1996',
    place: 'Silao and León',
    org: 'EDS and Banco del Bajío',
    role: 'Developer',
    dates: 'Aug 1996 – May 2000',
    bullets: [
      'EDS: main technical contact for network issues at a car plant',
      'Built the plant’s help desk app and an inventory-tracking database',
      'Banco del Bajío: helped launch the bank’s Internet banking, in JavaScript, PHP, C and HTML',
    ],
    scene: 'bajio',
    pack: ['JavaScript', 'PHP', 'C', 'HTML'],
    aside: 'A help desk, then a bank login: platforms other people’s work ran on.',
    pin: 'leon',
    takeaway: 'Helped launch Internet banking',
  },
  {
    id: 'north',
    place: 'New York',
    role: 'Moved from León to the New York area in 2000',
    scene: 'desert',
    arrow: 'up',
    short: 'North',
    clockNote: 'Out in May, in in May. No gap.',
  },
  {
    id: 'nbcu',
    exit: '2000',
    place: 'New York, NY',
    org: 'NBCUniversal',
    role: 'Software developer (consultant)',
    dates: 'May 2000 – Mar 2004',
    bullets: [
      'Built and maintained applications in C++',
      'Automated operations workflows in BMC Remedy, my first ITSM platform',
    ],
    scene: 'skyline',
    pack: ['C++', 'BMC Remedy'],
    aside: 'First ITSM platform. Not the last.',
    pin: 'nyc',
    takeaway: 'First ITSM platform: BMC Remedy',
  },
  {
    id: 'ise',
    exit: '2004',
    place: 'New York, NY',
    org: 'International Securities Exchange',
    role: 'Senior software developer',
    dates: 'Mar 2004 – May 2012',
    bullets: [
      'Lead developer for the ITSM platform: change, release, incident, problem and the CMDB',
      'Built the company-wide request system, from onboarding to procurement',
      'Worked in BMC Remedy, then in ServiceNow from 2009',
      'Internal Customer Service Award, 2007',
    ],
    scene: 'skyline',
    pack: ['ITSM', 'CMDB', 'ServiceNow'],
    aside: 'Remedy in, ServiceNow from 2009. Same lane, new car.',
    pin: 'nyc',
    takeaway: 'Internal Customer Service Award',
  },
  {
    id: 'directedge',
    exit: '2012',
    place: 'Jersey City, NJ',
    org: 'Direct Edge, later BATS Global Markets',
    role: 'Senior ServiceNow developer',
    dates: 'Jun 2012 – Jan 2015',
    bullets: [
      'Designed ITIL processes for the catalog, incidents, changes, problems and assets',
      'Built the CMDB with Discovery, custom feeds and asset integration',
      'Delivered request workflows for new hires, separations, access and member onboarding',
    ],
    scene: 'harbor',
    pack: ['ITIL', 'Discovery'],
    aside: 'Another CMDB, this time with Discovery doing the walking.',
    pin: 'nyc',
    takeaway: 'A CMDB built with Discovery',
  },
  {
    id: 'lennar-2015',
    exit: '2015',
    place: 'Miami, FL',
    org: 'Lennar',
    role: 'Senior ServiceNow developer and administrator',
    dates: 'Mar 2015 – Dec 2016',
    bullets: [
      'Joined as the only ServiceNow technical resource, the day the contract was signed',
      'Built the ITSM foundation and the CMDB, and moved ~200 ITIL users off the old service desk tool',
      'Set the platform’s design standards: out of the box first, reusable subflows, decision tables over hardcoded logic',
    ],
    scene: 'coast',
    pack: ['Reusable subflows', 'Decision tables'],
    aside: 'Joined the day the contract was signed. A team of one.',
    pin: 'miami',
    takeaway: '~200 ITIL users moved over',
  },
  {
    id: 'lennar-2016',
    exit: '2016',
    place: 'Miami, FL',
    org: 'Lennar',
    role: 'Senior manager, ServiceNow development and ITSM',
    dates: 'Dec 2016 – Mar 2022',
    bullets: [
      'Grew the ServiceNow practice into a 14-person team and ran the platform as a product',
      'Led the COVID health and safety app used daily by 10,000+ employees to keep job sites open',
      'Brought 8,000+ laptops, 50+ stockrooms and 2,000+ servers under asset tracking',
      'Found 99% of approval requests were approved, then removed the low-risk steps',
    ],
    scene: 'suburb',
    pack: ['Asset tracking'],
    aside: 'One person became fourteen.',
    pin: 'miami',
    takeaway: 'ServiceNow team: 1 → 14',
    counters: [{ label: 'ServiceNow team', before: '1 person', after: '14 people' }],
  },
  {
    id: 'lennar-2022',
    exit: '2022',
    place: 'Atlanta, GA',
    org: 'Lennar',
    role: 'Director of Software Engineering',
    dates: 'Mar 2022 – Aug 2026',
    bullets: [
      'Founded the DevOps practice from zero, serving ~500 developers on AWS and Azure',
      'Launched a Backstage developer portal whose golden paths every AWS team uses',
      'Led teams of up to 24 people and a $1M–$2M platform portfolio',
      'Scaled GitHub Copilot to 300+ developers at 64% active use',
      'Delivered the AI platform on AWS (SageMaker, Bedrock, AgentCore) and led the Claude Code rollout across IT',
    ],
    scene: 'atlanta',
    pack: ['DevOps', 'AWS', 'Azure', 'Backstage', 'GitHub Copilot', 'SageMaker', 'Bedrock', 'AgentCore', 'Claude Code'],
    aside: 'The platform turned into the road other teams build on.',
    pin: 'atlanta',
    takeaway: 'DevOps for ~500 developers',
    counters: [
      { label: 'Cloud environment setup', before: '2 weeks', after: 'hours' },
      { label: 'Deployments', before: 'ad hoc', after: '25–50 a week' },
      { label: 'CI/CD availability', before: '99.5%', after: '99.9%' },
    ],
  },
  {
    id: 'workshop',
    place: 'Workshop',
    role: 'Things I build and write on my own time',
    links: [{ label: 'GitHub', href: 'https://github.com/nsierraj', note: 'Code for everything down this road' }],
    scene: 'workshop',
    sign: 'recreation',
    clockNote: 'Nights and weekends. Off the clock.',
    pack: ['Astro'],
  },
  {
    id: 'next',
    place: 'Next stop',
    short: 'Next',
    role: 'Under construction',
    bullets: [
      'Looking for Director or Senior Director roles in platform engineering, developer experience, DevOps or AI enablement',
      'Based in Atlanta, open to remote across the US',
    ],
    scene: 'open',
    sign: 'construction',
    clockNote: 'Clock paused. Your move.',
  },
];

/** Newest first, in driving order after the workshop sign. */
export const projects: Project[] = [
  {
    id: 'journey',
    name: 'This site',
    date: 'Dec 2026',
    blurb: 'A scroll-driven drive along my career route, from León to Atlanta.',
    tech: ['Astro', 'TypeScript', 'Canvas'],
    links: [{ label: 'Code', href: 'https://github.com/nsierraj/journey' }],
  },
  {
    id: 'project-hop',
    name: 'Project Hop',
    date: 'Nov 2026',
    blurb: 'A road-and-river crossing game for the browser. Works offline, with no accounts and no tracking.',
    tech: ['TypeScript', 'Vite', 'PWA'],
    links: [
      { label: 'Play', href: 'https://nsierraj.github.io/project-hop/' },
      { label: 'Code', href: 'https://github.com/nsierraj/project-hop' },
    ],
  },
  {
    id: '1024',
    name: '1024',
    date: 'Oct 2026',
    blurb: 'A sliding-tile puzzle, built spec first to WCAG 2.2 AA. Works offline, with no tracking.',
    tech: ['JavaScript', 'HTML', 'CSS'],
    links: [
      { label: 'Play', href: 'https://nsierraj.github.io/1024-game/' },
      { label: 'Code', href: 'https://github.com/nsierraj/1024-game' },
    ],
  },
  {
    id: 'blog',
    name: 'Blog',
    date: 'Since Aug 2026',
    blurb: 'Notes on platforms, ITSM and AI at work.',
    tech: ['Jekyll', 'GitHub Pages'],
    links: [{ label: 'Read', href: 'https://nsierraj.github.io' }],
  },
];

export const education = [
  { degree: 'MBA, Strategic Leadership', school: 'Florida International University' },
  { degree: 'BS, Computer Engineering', school: 'Instituto Tecnológico de León', year: '1995' },
];

export const certifications = [
  'Moveworks Academy: Agent Studio Developer, Level 1 (2026)',
  'ServiceNow Certified System Administrator',
  'ITIL v3 Foundation',
  'Microsoft Certified: Azure Fundamentals',
  'Lean Six Sigma Yellow Belt',
];

export const skills: { area: string; items: string }[] = [
  { area: 'Platform and cloud', items: 'AWS (Organizations, Control Tower, EKS, Lambda), Azure (AKS, Functions), Terraform and HCP Terraform, Kubernetes, Docker, Bicep' },
  { area: 'CI/CD and DevSecOps', items: 'GitHub Enterprise and Actions, Azure DevOps, Backstage, SonarQube, Snyk, Checkov, GitHub Advanced Security, DORA metrics' },
  { area: 'ServiceNow', items: 'ITSM, ITOM, CMDB and Discovery, Service Mapping, CSDM, SAM Pro, HAM Pro, GRC, Now Assist, AI Agent Studio, Performance Analytics' },
  { area: 'AI', items: 'AWS AgentCore, Amazon Bedrock, SageMaker, GitHub Copilot enablement, Claude Code rollout, responsible-AI guardrails' },
  { area: 'Languages', items: 'English (fluent), Spanish (native)' },
];

/** The scroll route: one segment per stop, a message board after any stop with counters,
 *  and a sign per side project after the workshop. */
export type Segment =
  | { type: 'title'; scene: Scene }
  | { type: 'stop'; stop: Stop; scene: Scene }
  | { type: 'vms'; stop: Stop; scene: Scene }
  | { type: 'project'; project: Project; scene: Scene }
  | { type: 'map'; scene: Scene };

export const route: Segment[] = [
  { type: 'title', scene: 'colonial' },
  ...stops.flatMap((stop): Segment[] => [
    { type: 'stop', stop, scene: stop.scene },
    ...(stop.counters ? [{ type: 'vms' as const, stop, scene: stop.scene }] : []),
    ...(stop.id === 'workshop' ? projects.map((project) => ({ type: 'project' as const, project, scene: stop.scene })) : []),
  ]),
  // The closing map covers the road, which keeps running underneath.
  { type: 'map', scene: 'open' },
];

// ---- Experience clock --------------------------------------------------------
// The HUD clock counts months on the road since the first stop's start date.
// A dated stop's segment shows its start month; an undated stop (the move north,
// the workshop, what's next) shows the end of the most recent dated stop, so the
// clock runs while you drive away from a job and holds once the dated route ends.
// Message boards and project signs sit between their neighbors.

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function monthOf(text: string): number {
  const [mon, year] = text.trim().split(/\s+/);
  const m = MONTHS.indexOf(mon);
  if (m < 0 || !/^\d{4}$/.test(year ?? '')) throw new Error(`Expected "Mon YYYY", got "${text}"`);
  return Number(year) * 12 + m;
}

/** `dates` like "Mar 2022 – Aug 2026" as absolute month numbers. */
function span(dates: string): [number, number] {
  const [from, to] = dates.split('–');
  if (!to) throw new Error(`Expected "Mon YYYY – Mon YYYY", got "${dates}"`);
  return [monthOf(from), monthOf(to)];
}

const clockStart = span(stops.find((s) => s.dates)!.dates!)[0];

/** Months on the road at each route segment, for the HUD clock. */
export const segmentMonths: number[] = (() => {
  let lastEnd = 0;
  const anchors = route.map((seg): number | null => {
    if (seg.type === 'title') return 0;
    if (seg.type !== 'stop') return null;
    if (!seg.stop.dates) return lastEnd;
    const [from, to] = span(seg.stop.dates);
    lastEnd = to - clockStart;
    return from - clockStart;
  });
  return anchors.map((v, i) => {
    if (v !== null) return v;
    let l = i - 1;
    while (anchors[l] === null) l--;
    let r = i + 1;
    while (r < anchors.length && anchors[r] === null) r++;
    const lv = anchors[l]!;
    const rv = r < anchors.length ? anchors[r]! : lv;
    return lv + ((rv - lv) * (i - l)) / (r - l);
  });
})();
