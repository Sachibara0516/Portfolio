import type { ProjectSlug } from './projects';

export interface Discipline {
  id: string;
  name: string;
  practice: string;
  carries: string;
  project: ProjectSlug;
  /** Position on the thread map, in a 600 × 520 space. */
  at: readonly [number, number];
}

export const disciplines: Discipline[] = [
  {
    id: 'support',
    name: 'IT support',
    practice: 'At Concentrix I diagnosed hardware, software and network issues, and documented each incident and how it was resolved.',
    carries: 'It taught me what a good record needs: the symptom, the device, the owner and the next step.',
    project: 'resolve',
    at: [108, 128],
  },
  {
    id: 'technology',
    name: 'Information technology',
    practice: 'My degree covers the systems underneath: programming, databases, networks and security monitoring.',
    carries: 'Knowing what a system can really do keeps my designs buildable.',
    project: 'pyrewall',
    at: [318, 74],
  },
  {
    id: 'design',
    name: 'UI/UX design',
    practice: 'I design in Figma and prototype in the browser, so states, errors and small screens get worked out early.',
    carries: 'It gives the technical side a shape people can follow, one decision at a time.',
    project: 'carepath',
    at: [498, 208],
  },
  {
    id: 'teaching',
    name: 'Teaching English',
    practice: 'At 51Talk I ran interactive lessons and adapted them to different proficiency levels and cultural backgrounds.',
    carries: 'Teaching shows you quickly when an explanation isn’t working. I look for the same signs in an interface.',
    project: 'studysync',
    at: [416, 430],
  },
  {
    id: 'finance',
    name: 'Financial advisory',
    practice: 'At Pru Life UK I assess what clients need, recommend suitable solutions and keep their records in order.',
    carries: 'People share more once they understand what they’re looking at. Clarity comes before persuasion.',
    project: 'finwell',
    at: [148, 398],
  },
];
