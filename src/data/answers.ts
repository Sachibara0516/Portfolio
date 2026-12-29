import { certificates, education } from './credentials';
import { experience } from './experience';
import { profile } from './profile';
import { projects } from './projects';
import { skills } from './skills';

export interface Answer { id: string; question: string; keys: string; text: string; links: { label: string; href: string }[]; suggest?: boolean }

const role = (company: string) => experience.find((item) => item.company === company)!;
const support = role('Concentrix');
const now = experience[0];

/** Built from the same data as the pages, so an answer can never disagree with them. */
export const answers: Answer[] = [
  { id: 'projects', suggest: true, question: 'Which projects can I try?', keys: 'project projects work portfolio demo demos try build built app apps', text: `Five, and each one runs in the browser with sample data: ${projects.map(({ name }) => name).join(', ')}.`, links: [{ label: 'Open the projects', href: '/#work' }] },
  { id: 'design', suggest: true, question: 'Do you design interfaces?', keys: 'ui ux design designer interface figma canva prototype prototypes screen screens wireframe', text: 'Yes. CarePath, FinWell and Resolve are interface concepts with working prototypes, and each case study explains the decisions behind the screens.', links: [{ label: 'CarePath case study', href: '/projects/carepath/' }, { label: 'FinWell case study', href: '/projects/finwell/' }] },
  { id: 'support', suggest: true, question: 'What IT support experience do you have?', keys: 'it support network networking helpdesk technical troubleshooting hardware concentrix intern internship windows active directory', text: `I was an ${support.role} at ${support.company}, ${support.period}. ${support.points[0]}`, links: [{ label: 'See my experience', href: '/#experience' }, { label: 'See my skills', href: '/#skills' }] },
  { id: 'certificates', suggest: true, question: 'What are you certified in?', keys: 'certificate certificates certified certification credentials tesda nc ii red team tesol', text: `${certificates.map(({ title }) => title).join(', ')}, and Teaching English to Speakers of Other Languages (TESOL).`, links: [{ label: 'View the certificates', href: '/#credentials' }] },
  { id: 'contact', suggest: true, question: 'How do I reach you?', keys: 'contact email reach message hire hiring available availability talk call write', text: profile.email ? 'Email is the quickest way. The contact section has the address and a button that copies it.' : 'You can find me on GitHub. The contact section has the link.', links: [{ label: 'Go to contact', href: '/#contact' }, { label: 'GitHub', href: profile.github }] },
  { id: 'education', question: 'Where did you study?', keys: 'study studied school college university degree education graduate gwa cum laude honours', text: `${education[0].title}, ${education[0].school}, ${education[0].period}. I graduated Cum Laude with a GWA of 1.40.`, links: [{ label: 'See my education', href: '/#credentials' }] },
  { id: 'now', question: 'What are you doing now?', keys: 'now current currently today finance financial advisor insurance pru life job', text: `I’m a ${now.role} at ${now.company}, since March 2026. Nothing on this site is financial advice.`, links: [{ label: 'See my experience', href: '/#experience' }] },
  { id: 'teaching', question: 'Have you taught English?', keys: 'english teach teacher teaching taught esl tesol 51talk sangson children phonics lesson lessons communication', text: `Yes, to children, as an ESL teacher at 51Talk (${role('51Talk').period}) and Sangson International (${role('Sangson International').period}). I also hold a TESOL certificate.`, links: [{ label: 'See my experience', href: '/#experience' }] },
  { id: 'code', question: 'Which languages and tools do you use?', keys: 'code coding programming language languages tools stack python javascript sql mysql html css git supabase developer development skills skill', text: `${skills.find(({ group }) => group === 'Programming and development')!.items.join(', ')}.`, links: [{ label: 'See all my skills', href: '/#skills' }] },
  { id: 'security', question: 'What have you done in security?', keys: 'security cybersecurity firewall packet attack threat', text: `${projects.find(({ slug }) => slug === 'pyrewall')!.summary} I also hold certificates from Red Team Leaders.`, links: [{ label: 'PyreWall case study', href: '/projects/pyrewall/' }] },
  ...projects.map(({ slug, name, summary, status, live }) => ({ id: slug, question: `What is ${name}?`, keys: `${slug} ${name.toLowerCase()}`, text: `${summary} Status: ${status.charAt(0).toLowerCase()}${status.slice(1).replace(/\.$/, '')}.`, links: [{ label: `${name} case study`, href: `/projects/${slug}/` }, { label: live ? 'Open the site' : 'Open the demo', href: live ?? `/demos/${slug}/` }] })),
];
