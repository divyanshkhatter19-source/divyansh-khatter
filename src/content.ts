/**
 * Every word, link and project fact on the site lives here.
 * Rule: only confirmed facts. If something is missing, write TODO so it stays visible.
 */

export type RoomId =
  | 'intro'
  | 'bake-hugs'
  | 'creatorops'
  | 'amber'
  | 'commit-criminals'
  | 'skills'
  | 'divora'
  | 'hackathons'
  | 'about'
  | 'contact';

export interface Screen {
  src: string;
  alt: string;
  width: number;
  height: number;
  kind: 'desktop' | 'phone';
}

export interface Project {
  id: Extract<RoomId, 'bake-hugs' | 'creatorops' | 'amber' | 'commit-criminals'>;
  name: string;
  kind: string;
  problem: string;
  built: string[];
  role: string;
  /** Team projects say what we built, not what I built. */
  byTeam?: boolean;
  stack: string[];
  liveUrl: string;
  /** Shown next to the live link when the visitor should know something before clicking. */
  liveNote?: string;
  object: { label: string; description: string };
  screens: Screen[];
  screensNote?: string;
}

export interface HackathonEntry {
  name: string;
  /** ISO date, used for <time>. The first day, if it ran for more than one. */
  date: string;
  dateLabel: string;
  detail: string;
}

export interface Skill {
  name: string;
  proof?: string;
}

export const site = {
  title: 'Divyansh Khatter, web developer and designer',
  description:
    'Divyansh Khatter designs and builds websites and web apps. He founded a company, Divora, and studies CS & AI. See four live projects inside a 3D palace.',
  url: 'https://divyansh-khatter.vercel.app',
} as const;

export const person = {
  firstName: 'Divyansh',
  lastName: 'Khatter',
  pitch: 'I build websites that stay open in your mind.',
  /** \u2011 is a hyphen that keeps “AI-assisted” on one line. */
  intro:
    'First-year B.Tech CS & AI student at Newton School of Technology, Delhi NCR. I’m from Jaipur. I design websites and build them with AI\u2011assisted development.',
  /** Only shown with the 3D, where the objects respond. */
  hint: 'Drag any 3D object.',
  email: 'divyanshkhatter19@gmail.com',
  github: 'https://github.com/divyanshkhatter19-source',
  linkedin: 'https://www.linkedin.com/in/divyansh-khatter-732903432',
  phone: { label: '+91 99825 44221', url: 'tel:+919982544221' },
  /** TODO: link to the resume. The Resume button appears as soon as this is not empty. */
  resumeUrl: '',
} as const;

export const nav = [
  { label: 'Projects', target: 'bake-hugs' },
  { label: 'Skills', target: 'skills' },
  { label: 'Hackathons', target: 'hackathons' },
  { label: 'About', target: 'about' },
  { label: 'Contact', target: 'contact' },
] as const satisfies readonly { label: string; target: RoomId }[];

export const projects: Project[] = [
  {
    id: 'bake-hugs',
    name: 'Bake Hugs',
    kind: 'Website for a home bakery in Jaipur. Everything is eggless and free of refined sugar.',
    problem:
      'A home bakery sells in different sizes, at different prices, and some bakes can only travel within the city. A customer needs all of that answered before they order.',
    built: [
      'A 3D cookie in the hero, and 3D bakes down the menu',
      'A menu with sizes and prices',
      'Delivery dates worked out from the customer’s PIN code',
      'Ordering through WhatsApp with the order already written out',
      'Order tracking',
    ],
    role: 'I designed and built all of it.',
    stack: ['Next.js', 'React', 'TypeScript', 'React Three Fiber', 'GSAP', 'Supabase'],
    liveUrl: 'https://bake-hugs.vercel.app/',
    object: { label: 'cookie', description: 'A chocolate chunk cookie with a dark drizzle.' },
    screens: [
      {
        src: '/work/bake-hugs-desktop.webp',
        alt: 'Bake Hugs home page: the headline “Baked with love” beside a large 3D cookie',
        width: 1440,
        height: 900,
        kind: 'desktop',
      },
      {
        src: '/work/bake-hugs-menu.webp',
        alt: 'Bake Hugs menu: a cookie with size options, a price and an add button',
        width: 1440,
        height: 900,
        kind: 'desktop',
      },
      {
        src: '/work/bake-hugs-phone.webp',
        alt: 'Bake Hugs home page on a phone',
        width: 585,
        height: 1266,
        kind: 'phone',
      },
    ],
  },
  {
    id: 'creatorops',
    name: 'CreatorOps',
    kind: 'Web app for talent agencies that manage social media creators.',
    problem:
      'One brand deal touches an email thread, a posting date, a commission and a creator’s payout. An agency has to keep all four in step, for every creator it manages.',
    built: [
      'A pipeline that follows each brand deal from first email to payment',
      'A posting calendar',
      'A ledger that splits every deal into agency commission and creator payout',
      'The frontend, the backend and the database',
    ],
    role: 'I designed and built it end to end, frontend and backend.',
    stack: ['React', 'TypeScript', 'Node.js', 'Express', 'PostgreSQL', 'Tailwind CSS'],
    liveUrl: 'https://creatorops-tawny.vercel.app/',
    liveNote: 'Opens on the sign-in page. The screens here show what is behind it.',
    object: {
      label: 'ledger',
      description: 'A dashboard panel with a bar that splits a deal into commission and payout.',
    },
    screens: [
      {
        src: '/work/creatorops-overview.webp',
        alt: 'CreatorOps overview: paid deals, open pipeline and the posts going live next',
        width: 1440,
        height: 1085,
        kind: 'desktop',
      },
      {
        src: '/work/creatorops-calendar.webp',
        alt: 'CreatorOps calendar: a month of sponsored and organic posts',
        width: 1440,
        height: 1085,
        kind: 'desktop',
      },
      {
        src: '/work/creatorops-phone.webp',
        alt: 'CreatorOps overview on a phone',
        width: 585,
        height: 1266,
        kind: 'phone',
      },
    ],
    screensNote: 'Names and amounts in these screens are sample data.',
  },
  {
    id: 'amber',
    name: 'AmBEr',
    kind: 'EdTech platform for Class 11 and 12 chemistry: CBSE, JEE and NEET.',
    problem:
      'Molecules have a shape. Textbooks print them flat, so students memorise angles they have never seen.',
    built: [
      'A 3D intro',
      'Molecules you can rotate',
      'A Molecule Lab that builds a molecule from its formula',
      'Chapter modules',
      'Quizzes',
    ],
    role: 'I designed and built all of it.',
    stack: ['React', 'TypeScript', 'three.js', 'React Three Fiber', 'GSAP', '3Dmol.js'],
    liveUrl: 'https://amber-seven-sigma.vercel.app/',
    object: { label: 'molecule', description: 'A ball-and-stick model of caffeine, C8H10N4O2.' },
    screens: [
      {
        src: '/work/amber-desktop.webp',
        alt: 'AmBEr home page: a glossy water molecule beside the line “See why water bends at 104.5°”',
        width: 1440,
        height: 900,
        kind: 'desktop',
      },
      {
        src: '/work/amber-lab.webp',
        alt: 'AmBEr lesson titled “Predict first”, with the water molecule turned to one side',
        width: 1440,
        height: 900,
        kind: 'desktop',
      },
      {
        src: '/work/amber-phone.webp',
        alt: 'AmBEr home page on a phone',
        width: 585,
        height: 1266,
        kind: 'phone',
      },
    ],
  },
  {
    id: 'commit-criminals',
    name: 'Commit Criminals',
    kind: 'A tool that checks GitHub issues and pull requests against the code they are about.',
    problem:
      'A bug report can point to a file that does not exist, or to line 9999 of a file with 619 lines. Someone has to check all of that before they can fix anything.',
    built: [
      'A checker that splits a report into separate claims',
      'A search for each claim in the code, tests, docs and commit history',
      'A verdict and a confidence score for every claim, with the evidence behind it',
      'A 3D table of the claims and their evidence',
    ],
    role: 'I built it in a team of four at Hacktoberfest Hack Day Sonipat. After the event, I redesigned the interface and put it live.',
    byTeam: true,
    stack: ['Python', 'FastAPI', 'JavaScript', 'three.js'],
    liveUrl: 'https://commit-criminals.vercel.app/',
    liveNote: 'It has sample reports, so you can try it in one click.',
    object: { label: 'marker', description: 'A yellow evidence marker with the number 1, and four cards tied to it by thread.' },
    screens: [
      {
        src: '/work/commit-criminals-desktop.webp',
        alt: 'Commit Criminals home page: the headline “Check the report before you chase the bug” beside a 3D table of numbered claims',
        width: 1440,
        height: 900,
        kind: 'desktop',
      },
      {
        src: '/work/commit-criminals-result.webp',
        alt: 'Commit Criminals result: the repository contradicts parts of a report, with the evidence listed under each claim',
        width: 1440,
        height: 900,
        kind: 'desktop',
      },
      {
        src: '/work/commit-criminals-phone.webp',
        alt: 'Commit Criminals result on a phone',
        width: 585,
        height: 1266,
        kind: 'phone',
      },
    ],
    screensNote: 'These screens show the sample report that comes with the tool.',
  },
];

export const skills: { main: Skill[]; also: { name: string; skills: Skill[] }; note: string } = {
  main: [
    { name: 'Front-end design', proof: 'Every screen on this site' },
    { name: 'React', proof: 'Bake Hugs, CreatorOps, AmBEr' },
    { name: 'JavaScript', proof: 'Commit Criminals, The Reader Side' },
    { name: 'TypeScript', proof: 'Bake Hugs, CreatorOps, AmBEr' },
    { name: 'three.js / React Three Fiber', proof: 'Bake Hugs, AmBEr, this palace' },
    { name: 'WebGL', proof: 'The shaders you are scrolling through' },
    { name: 'GSAP', proof: 'Bake Hugs, AmBEr, this site' },
    { name: 'Node.js', proof: 'The CreatorOps backend' },
  ],
  also: {
    name: 'Also',
    skills: [{ name: 'Python' }, { name: 'Bash' }, { name: 'Applied AI' }],
  },
  note: 'Every project named here is live, so you can check.',
};

export const divora = {
  heading: 'I also run a company.',
  body: 'I founded Divora. We design and develop websites for businesses in India.',
  url: 'https://divorawebstudio.in/',
};

export const hackathons = {
  heading: 'Hackathons taught me to work with the clock running.',
  body: 'A hackathon ends when the time does, finished or not. So I learned to scope fast, decide before I have all the information, and ship something that works before the clock runs out.',
  entries: [
    {
      name: 'Scratchathon 2026',
      date: '2026-09-22',
      dateLabel: '22 September 2026',
      detail: 'A college-level games hackathon organised by Newton School of Technology.',
    },
    {
      name: 'Hacktoberfest Hack Day Sonipat',
      date: '2026-10-31',
      dateLabel: '31 October 2026',
      detail: 'In person, with Rishihood University.',
    },
    {
      name: 'Game On Night: Imagine the Impossible',
      date: '2026-11-20',
      dateLabel: '20 November 2026',
      detail: 'Run under the Google Student Ambassador Program at Rishihood University.',
    },
    {
      name: 'Caffeine Code 2026',
      date: '2026-11-28',
      dateLabel: '28–29 November 2026',
      detail: 'A 24-hour hackathon organised by GDG on Campus, Rishihood University.',
    },
  ] satisfies HackathonEntry[],
  more: 'And many more.',
};

export const about = {
  heading: 'Off the clock, I read novels.',
  paragraphs: [
    'I’m a first-year B.Tech student in Computer Science and AI at Newton School of Technology, Delhi NCR. I’m from Jaipur, the pink city, so I built this site out of it.',
    'I build websites and web apps, I take part in hackathons, and I read novels.',
  ],
  book: {
    title: 'A Thousand Splendid Suns',
    author: 'Khaled Hosseini',
    line: 'My favourite is on top of the stack.',
    invite: 'Open it.',
  },
  library: {
    heading: 'So I built a library, for fun.',
    body: 'The Reader Side is a 3D library of the novels I read. You scroll down the aisle, spin the books and open them. I built it so people can suggest my next novel. It has no business purpose. I went all in anyway.',
    url: 'https://reader-side.vercel.app/',
    screen: {
      src: '/work/reader-side.webp',
      alt: 'The Reader Side: a 3D library aisle lined with books, with A Thousand Splendid Suns floating in the middle',
      width: 1440,
      height: 900,
    },
  },
  photo: { src: '/divyansh.webp', alt: 'Divyansh Khatter in a navy suit and tie, smiling', width: 620, height: 791 },
};

export const contact = {
  heading: 'Let’s build something.',
  body: 'I’m open to front-end, full-stack, UI/UX and product design roles. I also build websites for businesses through my company, Divora. Tell me what you need.',
};

export const colophon =
  'The gates are a nod to the City Palace in Jaipur. The sundial is a nod to Jantar Mantar. Type is Anek Latin by Ek Type.';
