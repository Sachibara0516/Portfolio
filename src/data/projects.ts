import type { ImageMetadata } from 'astro';

export type ProjectSlug = 'pyrewall' | 'studysync' | 'carepath' | 'finwell' | 'resolve';

export const fields = { it: 'IT & security', education: 'Education', health: 'Health & finance' } as const;
export type Field = keyof typeof fields;

export interface Project {
  slug: ProjectSlug;
  name: string;
  category: string;
  /** Filter on the home page. */
  field: Field;
  /** Short status labels. */
  labels: string[];
  /** Meco's part and the dates, as written in the CV. */
  role: string;
  period?: string;
  summary: string;
  purpose: string;
  solution: string;
  features: { title: string; text: string }[];
  decisions: { title: string; text: string }[];
  status: string;
  builtWith: string[];
  source: { label: string; href: string };
  alt: { main: string; detail: string };
}

const files = import.meta.glob<{ default: ImageMetadata }>('../assets/projects/*.png', { eager: true });
export const shot = (slug: ProjectSlug, kind: 'main' | 'detail' | 'mobile') => {
  const file = files[`../assets/projects/${slug}-${kind}.png`];
  if (!file) throw new Error(`Missing screenshot: ${slug}-${kind}.png. Run "npm run capture".`);
  return file.default;
};

const web = ['HTML', 'CSS', 'JavaScript'];

export const projects: Project[] = [
  {
    slug: 'pyrewall',
    name: 'PyreWall',
    category: 'Cybersecurity and network technology',
    field: 'it',
    labels: ['Desktop app', 'Web demo'],
    role: 'I designed the firewall dashboard: how it presents network traffic, security events, rules and filtering controls.',
    period: 'September 2025 – November 2025',
    summary: 'A Python-based next generation firewall, with a dashboard that puts traffic, security events and rules in one readable view.',
    purpose: 'Firewall software is dense by nature. Traffic, alerts and rules compete for attention, and the event that matters can be hard to pick out.',
    solution: 'The dashboard answers questions in order: is the network healthy, what has changed, and what needs action. Detail stays one step away until someone asks for it.',
    features: [
      { title: 'Network overview', text: 'Packets, blocked threats, active connections and latency, summarised at the top of the screen.' },
      { title: 'Traffic over time', text: 'One chart that switches between an hour, a day and a week.' },
      { title: 'Searchable security events', text: 'Filter by IP, event or port, with severity shown in words as well as colour.' },
      { title: 'Rule switches beside the event', text: 'Each event sits next to the rule behind it, so the response is where the problem is.' },
    ],
    decisions: [
      { title: 'Status is never colour alone', text: 'Labels and position repeat every status, so the screen still works for people who can’t tell the colours apart.' },
      { title: 'Health before detail', text: 'The overview carries the signals needed now. Events have a view of their own.' },
      { title: 'Grounded in the real application', text: 'The desktop version has tabs for overview, network control, threats, rules and history. The web prototype follows that structure.' },
    ],
    status: 'Working desktop application, with an interactive web prototype of the dashboard',
    builtWith: ['Python', 'PyQt6', 'SQLite', 'WinDivert'],
    source: { label: 'Desktop application source', href: 'https://github.com/Sachibara/Pyrewall' },
    alt: { main: 'PyreWall dashboard showing network metrics, a traffic chart, a protection score and security events', detail: 'PyreWall security events table with severity labels and rule switches' },
  },
  {
    slug: 'studysync',
    name: 'StudySync',
    category: 'Education technology and learning management',
    field: 'education',
    labels: ['Web prototype'],
    role: 'I designed the responsive workspace for tasks, calendars, group collaboration, notifications and study planning.',
    period: 'September 2025 – October 2025',
    summary: 'An academic workspace that brings tasks, calendars, group work and progress together for students and professors.',
    purpose: 'Coursework tends to be scattered: deadlines in one place, group files in another, announcements somewhere else. Students spend time looking for work before they can start it.',
    solution: 'StudySync opens on a single dashboard with today’s tasks, the calendar, recent scores and class announcements. Subjects, progress and groups each have their own page behind it.',
    features: [
      { title: 'Student and professor entry', text: 'Each role has its own sign-in path, with checks on the student number format.' },
      { title: 'Calendar and to-do list', text: 'Add and remove tasks, and see them on the dates they are due.' },
      { title: 'Group spaces', text: 'Create a group, invite members by student number, list shared files and chat.' },
      { title: 'Announcements and notification settings', text: 'Teacher posts appear on the dashboard, and notifications are controlled in settings.' },
    ],
    decisions: [
      { title: 'Start with today', text: 'The first screen shows what is due now. Planning tools come after it.' },
      { title: 'Keep notes with the lesson', text: 'Private notes sit inside each module, next to the material they are about.' },
      { title: 'Remember where things were', text: 'Tasks, notes and groups are saved in the browser, so the prototype keeps its state between visits.' },
    ],
    status: 'Interactive web prototype. Sign-in is simulated and data stays in your browser.',
    builtWith: web,
    source: { label: 'Prototype source', href: 'https://github.com/Sachibara0516/Portfolio/tree/main/public/demos/studysync' },
    alt: { main: 'StudySync student dashboard with a calendar, weekly scores, today’s tasks and announcements', detail: 'StudySync calendar page with a to-do list beside the month view' },
  },
  {
    slug: 'carepath',
    name: 'CarePath',
    category: 'Healthcare UI/UX',
    field: 'health',
    labels: ['Design concept'],
    role: 'I designed the appointment website, its choices and the guided booking flow.',
    summary: 'An accessible appointment booking concept with clear choices, visible costs and one decision at a time.',
    purpose: 'Booking care can be stressful before a page even loads. Jargon, hidden costs and long forms make it harder, most of all for people who are unwell or use assistive technology.',
    solution: 'Three short steps: choose the kind of help, pick a time, review everything. The cost appears before confirmation, and nothing is booked until the last step.',
    features: [
      { title: 'Guided three-step booking', text: 'One question per screen, with progress and a way back at every step.' },
      { title: 'Cost shown up front', text: 'The estimate appears while choosing a time and again on the review screen.' },
      { title: 'Contrast and text size controls', text: 'Both stay in the header, and apply immediately.' },
      { title: 'Emergency guidance in context', text: 'The review step explains that booking is not for emergencies, where people are most likely to read it.' },
    ],
    decisions: [
      { title: 'Plain words first', text: '“What can we help with?” does more than a list of departments.' },
      { title: 'Selection has several cues', text: 'Border, background and state all change together, so a choice never depends on colour.' },
      { title: 'Focus follows the step', text: 'Moving on takes keyboard and screen reader users to the new heading, not back to the top.' },
    ],
    status: 'Original design concept. No clinic, patient record or medical system is connected.',
    builtWith: web,
    source: { label: 'CarePath repository', href: 'https://github.com/Sachibara0516/CarePath' },
    alt: { main: 'CarePath booking screen asking what kind of help is needed, with four options', detail: 'CarePath time selection step with the cost estimate and available times' },
  },
  {
    slug: 'finwell',
    name: 'FinWell',
    category: 'Financial technology UI/UX',
    field: 'health',
    labels: ['Design concept'],
    role: 'I designed the dashboard and how it explains goals, progress and planning.',
    summary: 'A financial wellness dashboard concept that makes goals, progress and a monthly plan easier to understand.',
    purpose: 'Financial screens often assume the vocabulary they should be explaining. People leave without knowing what they have, what is planned, or what they could change.',
    solution: 'FinWell puts the answer first, in everyday words: what is available, how the month is divided, and how far along the goal is. Sliders let people test a change and see its effect.',
    features: [
      { title: 'Adjustable monthly plan', text: 'Move three categories and see the amounts update, with a prompt when the plan no longer adds up.' },
      { title: 'Goal progress', text: 'An emergency fund shown as a percentage and as pesos.' },
      { title: 'What-if planner', text: 'Change the monthly contribution to see how the estimated date moves.' },
      { title: 'Hide values', text: 'One button blurs the amounts for shared screens and public places.' },
    ],
    decisions: [
      { title: 'Everyday labels', text: 'Essentials, goals and flexible spending, in place of accounting terms.' },
      { title: 'Scenarios admit their limits', text: 'The planner says it is an illustration, right beside the numbers.' },
      { title: 'Answer before analysis', text: 'What is available comes first. The breakdown sits below it for anyone who wants to know why.' },
    ],
    status: 'Original design concept with sample figures. It is not a financial product and gives no advice.',
    builtWith: web,
    source: { label: 'FinWell repository', href: 'https://github.com/Sachibara0516/FinWell' },
    alt: { main: 'FinWell overview with available money, a monthly plan and an emergency fund goal', detail: 'FinWell goals view with goal progress and the what-if planner' },
  },
  {
    slug: 'resolve',
    name: 'Resolve',
    category: 'IT service management UI/UX',
    field: 'it',
    labels: ['Design concept'],
    role: 'I designed the workspace that organizes ticket intake, status, ownership and resolution.',
    summary: 'A service desk workspace concept that keeps ticket intake, status and ownership visible from report to resolution.',
    purpose: 'Support work breaks down when details are missing, nobody is sure who owns a ticket, or its status lives in someone’s memory.',
    solution: 'Resolve puts every ticket on one board with its device, priority and owner. Intake asks only for details that help someone diagnose the problem.',
    features: [
      { title: 'Structured intake', text: 'A short form asks for the symptom, the device or service, the priority and what has been tried.' },
      { title: 'Shared board', text: 'New, in progress and resolved, with counts that update as tickets move.' },
      { title: 'Search and filters', text: 'Find tickets by person or device, or narrow the board to high priority or your own.' },
      { title: 'Ownership on every card', text: 'Unassigned tickets are counted at the top, so they are hard to miss.' },
    ],
    decisions: [
      { title: 'Priority and status stay separate', text: 'One says how urgent a ticket is, the other says where it is. They never share a label.' },
      { title: 'No drag and drop required', text: 'Status changes through a labelled menu that works with a keyboard.' },
      { title: 'Context before the click', text: 'Each card shows enough to triage without opening it.' },
    ],
    status: 'Original design concept with sample tickets.',
    builtWith: web,
    source: { label: 'Resolve repository', href: 'https://github.com/Sachibara0516/Resolve' },
    alt: { main: 'Resolve service desk board with new, in progress and resolved tickets', detail: 'Resolve form for creating a support ticket' },
  },
];

export const projectBySlug = (slug: ProjectSlug) => {
  const project = projects.find((item) => item.slug === slug);
  if (!project) throw new Error(`Unknown project: ${slug}`);
  return project;
};
