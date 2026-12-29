import type { ImageMetadata } from 'astro';
import { url } from '../lib/url';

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
  /** Address of the project's own site. Without one, the demo is the copy in public/demos. */
  live?: string;
  /** Text in the frame's address bar when the screenshot is not a web page. */
  window?: string;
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
    slug: 'carepath',
    name: 'CarePath',
    category: 'Healthcare UI/UX',
    field: 'health',
    labels: ['Design concept'],
    role: 'I designed the appointment website, its booking form and the pages around it.',
    summary: 'An appointment booking website that puts the form first and asks three things: the care, the visit and the date.',
    purpose: 'Booking care can be stressful before a page even loads. Jargon and long forms make it harder, most of all for people who are unwell.',
    solution: 'The booking form sits beside the headline, so nobody has to look for it. Services, clinicians, the steps and common questions follow below for anyone who wants to read first.',
    features: [
      { title: 'Booking on the first screen', text: 'Type of care, video or clinic visit, and a preferred date.' },
      { title: 'Times in the same place', text: 'Sample times appear under the form, with a prompt when the date is missing.' },
      { title: 'Services and care team', text: 'Four kinds of care and three sample clinicians, each summed up on one card.' },
      { title: 'Questions answered', text: 'A short FAQ covers changing a visit and says CarePath is not for emergencies.' },
    ],
    decisions: [
      { title: 'Plain words first', text: 'Choices such as “Follow-up visit” and “Prescription review” replace a list of departments.' },
      { title: 'One main action', text: 'A single solid green button marks the next step on each screen.' },
      { title: 'Every field keeps its label', text: 'Labels stay visible above the fields while people fill them in.' },
    ],
    status: 'Original design concept, published as its own website. The clinicians, ratings and times are samples, and no clinic is connected.',
    live: 'https://sachibara0516.github.io/CarePath/',
    builtWith: web,
    source: { label: 'CarePath repository', href: 'https://github.com/Sachibara0516/CarePath' },
    alt: { main: 'CarePath home page with the headline Find care that fits your life beside the appointment form', detail: 'CarePath appointment form filled in, with sample times listed below' },
  },
  {
    slug: 'finwell',
    name: 'FinWell',
    category: 'Financial technology UI/UX',
    field: 'health',
    labels: ['Design concept'],
    role: 'I designed the dashboard and how it explains goals, progress and planning.',
    summary: 'A financial wellness website built around one dashboard: the month, how it is divided and how close the goal is.',
    purpose: 'Financial screens often assume the vocabulary they should be explaining. People leave without knowing what they have, what is planned, or what they could change.',
    solution: 'FinWell puts the answer first, in everyday words: what is available, how the month is divided, and how far along the goal is. Sliders let people test a change and see its effect.',
    features: [
      { title: 'Adjustable monthly plan', text: 'Three sliders for needs, goals and flexible spending, with amounts that update as they move.' },
      { title: 'Goal progress', text: 'An emergency fund shown as a bar and in pesos, with an estimate of the months left.' },
      { title: 'Savings calculator', text: 'Turns a goal, the amount saved and a number of months into a monthly amount.' },
      { title: 'Hide values', text: 'One button blurs the amounts for shared screens and public places.' },
    ],
    decisions: [
      { title: 'Everyday labels', text: 'Needs, goals and flexible spending, in place of accounting terms.' },
      { title: 'Estimates say so', text: 'Projections use the word “about”, and the FAQ explains that they are not financial advice.' },
      { title: 'Answer before analysis', text: 'Income, planned and available come first. The sliders sit below for anyone who wants to change something.' },
    ],
    status: 'Original design concept with sample figures, published as its own website. It is not a financial product and gives no advice.',
    live: 'https://sachibara0516.github.io/FinWell/',
    builtWith: web,
    source: { label: 'FinWell repository', href: 'https://github.com/Sachibara0516/FinWell' },
    alt: { main: 'FinWell home page with the headline Plan today, feel better about tomorrow, beside the monthly plan dashboard', detail: 'FinWell savings calculator with a goal amount, amount saved, months and the monthly result' },
  },
  {
    slug: 'resolve',
    name: 'Resolve',
    category: 'IT service management UI/UX',
    field: 'it',
    labels: ['Design concept'],
    role: 'I designed the workspace that organizes ticket intake, priority, status and resolution.',
    summary: 'A service desk website that keeps every ticket, its priority and its progress on one board.',
    purpose: 'Support work breaks down when requests are scattered, urgent ones look like all the others, or a ticket’s status lives in someone’s memory.',
    solution: 'Resolve puts the queue on the first screen: four counts, a search box and a board with three columns. Help articles sit below, for problems that don’t need a ticket.',
    features: [
      { title: 'Quick intake', text: 'A new ticket needs an issue title, a requester and a priority.' },
      { title: 'Shared board', text: 'New, in progress and resolved, side by side.' },
      { title: 'Search and filters', text: 'Search ticket text as you type, or narrow the board to one priority.' },
      { title: 'Knowledge base', text: 'Short help articles for common problems such as passwords, VPN and monitors.' },
    ],
    decisions: [
      { title: 'Priority and status stay separate', text: 'One says how urgent a ticket is, the other says where it is. They never share a label.' },
      { title: 'Priority in words and colour', text: 'Each open ticket names its priority as well as showing it with a coloured edge.' },
      { title: 'Context before the click', text: 'Each card shows the issue, the requester and the priority without opening it.' },
    ],
    status: 'Original design concept with sample tickets, published as its own website.',
    live: 'https://sachibara0516.github.io/Resolve/',
    builtWith: web,
    source: { label: 'Resolve repository', href: 'https://github.com/Sachibara0516/Resolve' },
    alt: { main: 'Resolve home page with the headline Resolve issues, keep everyone moving, beside the support queue', detail: 'Resolve form for creating a support ticket' },
  },
  {
    slug: 'pyrewall',
    name: 'PyreWall',
    category: 'Cybersecurity and network technology',
    field: 'it',
    labels: ['Desktop app', 'Web demo'],
    role: 'I designed the firewall dashboard: how it presents network traffic, threats, rules and filtering controls.',
    period: 'September 2025 – November 2025',
    summary: 'A Python-based next generation firewall, with a desktop dashboard for traffic, devices, threats and rules.',
    purpose: 'Firewall software is dense by nature. Traffic, alerts and rules compete for attention, and the event that matters can be hard to pick out.',
    solution: 'The app opens on an overview of counts and recent activity. Each job then has its own tab: network control, threats, firewall rules, history and settings.',
    features: [
      { title: 'System overview', text: 'Blocked websites, devices, rules, threats and the latest activity on one page of cards.' },
      { title: 'Network control', text: 'Website blocking, a download and upload graph, connected devices and app signatures in four panels.' },
      { title: 'Rules and threats', text: 'Allow or block by address, port and protocol, and read alerts with their severity.' },
      { title: 'Searchable history', text: 'Look up past actions by user, action, description or date.' },
    ],
    decisions: [
      { title: 'Status always in view', text: 'Running or stopped is written in the header of every tab, beside the start and stop buttons.' },
      { title: 'Cards lead to the detail', text: 'Selecting an overview card opens the tab behind it.' },
      { title: 'One colour per kind of action', text: 'Blue for everyday actions, green to start or allow, red to remove or block.' },
    ],
    status: 'Working desktop application. The screenshots show the app itself with sample data. The web demo is a separate browser version and looks different',
    window: 'Pyrewall NGFW, desktop app',
    builtWith: ['Python', 'PyQt6', 'SQLite', 'WinDivert'],
    source: { label: 'Desktop application source', href: 'https://github.com/Sachibara/Pyrewall' },
    alt: { main: 'PyreWall desktop app on the Network Control tab, with website blocking, a traffic graph, devices and app signatures', detail: 'PyreWall desktop app on the Overview tab, with recent activity and counts for websites, devices, rules and threats' },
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
    status: 'Interactive web prototype. Here, sign-in is simulated and data stays in your browser. The repository has the newer version, with real accounts.',
    builtWith: web,
    source: { label: 'StudySync repository', href: 'https://github.com/Sachibara0516/StudySyncRemod' },
    alt: { main: 'StudySync student dashboard with a calendar, weekly scores, today’s tasks and announcements', detail: 'StudySync calendar page with a to-do list beside the month view' },
  },
];

export const projectBySlug = (slug: ProjectSlug) => {
  const project = projects.find((item) => item.slug === slug);
  if (!project) throw new Error(`Unknown project: ${slug}`);
  return project;
};

const site = new URL(import.meta.env.SITE).host;
/** Where a project opens, and what its screenshot frame says. */
export const demo = ({ slug, name, live, window }: Project) => ({
  link: live ? { href: live, target: '_blank', rel: 'noopener noreferrer', 'aria-label': `Open site: ${name} (opens in a new tab)` } : { href: url(`/demos/${slug}/`), 'aria-label': `Explore demo: ${name}` },
  text: live ? 'Open site ↗' : 'Explore demo ↗',
  address: window ?? live?.replace(/^https:\/\/|\/$/g, '') ?? `${site}/demos/${slug}`,
});
