import type { ImageMetadata } from 'astro';
import cssNcii from '../assets/certificates/css-nc-ii.png';
import educator from '../assets/certificates/cybersecurity-educator.png';
import cpp from '../assets/certificates/cpp-practitioner.png';
import redTeam from '../assets/certificates/red-team-operations.png';
import canva from '../assets/certificates/canva-essentials.png';
import graphicDesign from '../assets/certificates/graphic-design-essentials.png';

export const education = [
  { title: 'Bachelor of Science in Information Technology', school: 'Pamantasan ng Lungsod ng San Pablo', period: 'August 2022 – June 2026', mark: 'BSIT', note: 'Cum Laude · GWA 1.40' },
  { title: 'Computer Systems Servicing NC II', school: 'Marcelino Fule Memorial College', period: 'May 2026 – June 2026', mark: 'NC II', note: '' },
  { title: 'Senior High School', school: 'Capellan Institute of Technology', period: 'August 2019 – June 2021', mark: 'SHS', note: 'CSS NC II qualified' },
  // From the ESL CV, which gives no issuer or date. Add the image to `certificates` when there is one.
  { title: 'Teaching English to Speakers of Other Languages', school: 'TESOL certificate', period: 'Certificate', mark: 'TESOL', note: '' },
];

export interface Certificate {
  id: string;
  title: string;
  issuer: string;
  issued: string;
  image: ImageMetadata;
  note?: string;
}

/** Issuers and dates are transcribed from the certificate images themselves. */
export const certificates: Certificate[] = [
  { id: 'css-nc-ii', title: 'Computer Systems Servicing NC II', issuer: 'TESDA', issued: 'June 2026', image: cssNcii, note: 'Cropped to keep the ID photo and certificate number private.' },
  { id: 'cybersecurity-educator', title: 'Certified Cybersecurity Educator Professional', issuer: 'Red Team Leaders', issued: 'December 2025', image: educator },
  { id: 'red-team-operations', title: 'Certified Red Team Operations Management', issuer: 'Red Team Leaders', issued: 'December 2025', image: redTeam },
  { id: 'cpp-practitioner', title: 'Certified C++ Practitioner', issuer: 'Red Team Leaders', issued: 'December 2025', image: cpp },
  { id: 'canva-essentials', title: 'Canva Essentials', issuer: 'Canva Design School', issued: 'October 2026', image: canva },
  { id: 'graphic-design-essentials', title: 'Graphic Design Essentials', issuer: 'Canva Design School', issued: 'October 2026', image: graphicDesign },
];
