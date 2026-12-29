/** `related` points to the role, project or certificate behind each group. */
export const skills = [
  {
    group: 'UI/UX and multimedia',
    text: 'Interfaces, layouts and visual material that put the important thing first.',
    items: ['Figma', 'Canva', 'CapCut', 'OpenShot'],
    related: [{ label: 'CarePath', href: '/projects/carepath/' }, { label: 'FinWell', href: '/projects/finwell/' }, { label: 'Canva certificates', href: '#credentials' }],
  },
  {
    group: 'IT support and infrastructure',
    text: 'Hands-on help for people and machines: hardware, software, accounts and connections, written down so the fix can be repeated.',
    items: ['Technical support', 'Helpdesk operations', 'Hardware troubleshooting', 'Software troubleshooting', 'Network troubleshooting', 'Windows administration', 'Active Directory and organizational units', 'User account management', 'IT asset management', 'Remote desktop support', 'Operating system installation', 'System maintenance', 'Technical documentation'],
    related: [{ label: 'Concentrix internship', href: '#experience' }, { label: 'Computer Systems Servicing NC II', href: '#credentials' }, { label: 'Resolve', href: '/projects/resolve/' }],
  },
  {
    group: 'Programming and development',
    text: 'Desktop, web and database work, from a small script to a working prototype.',
    items: ['C++', 'Python', 'JavaScript', 'HTML5', 'CSS3', 'SQL', 'MySQL', 'SQLite', 'Supabase', 'Git', 'GitHub', 'API integration'],
    related: [{ label: 'PyreWall', href: '/projects/pyrewall/' }, { label: 'StudySync', href: '/projects/studysync/' }, { label: 'C++ Practitioner certificate', href: '#credentials' }],
  },
  {
    group: 'Cybersecurity',
    text: 'Making network activity visible, so someone can read what is happening and act on it.',
    items: ['Firewall management', 'Network monitoring', 'Packet analysis', 'Traffic logging'],
    related: [{ label: 'PyreWall', href: '/projects/pyrewall/' }, { label: 'Red Team Leaders certificates', href: '#credentials' }],
  },
  {
    group: 'English teaching',
    text: 'Lessons for young learners from different cultures, adjusted to the age and level of the child in front of me.',
    items: ['ESL instruction for young learners', 'Multicultural teaching', 'Phonics and pronunciation', 'Grammar and vocabulary development', 'Conversational English', 'Student engagement and motivation', 'Interactive lesson delivery', 'Classroom management', 'Differentiated instruction', 'Student assessment and feedback'],
    related: [{ label: '51Talk', href: '#experience' }, { label: 'Sangson International', href: '#experience' }, { label: 'TESOL certificate', href: '#credentials' }],
  },
];

/** Icons in public/stack.svg. `dark` and `light` are the logo colour on each theme. */
export const logos = [
  [
    { id: 'python', name: 'Python', dark: '#5b9bd0', light: '#3776ab' },
    { id: 'javascript', name: 'JavaScript', dark: '#f7df1e', light: '#a88b00' },
    { id: 'cpp', name: 'C++', dark: '#4f9bd6', light: '#00599c' },
    { id: 'html', name: 'HTML5', dark: '#e34f26', light: '#e34f26' },
    { id: 'css', name: 'CSS3', dark: '#a583c9', light: '#663399' },
    { id: 'qt', name: 'PyQt6', dark: '#41cd52', light: '#2a8a35' },
    { id: 'figma', name: 'Figma', dark: '#ff8a65', light: '#d5421c' },
  ],
  [
    { id: 'mysql', name: 'MySQL', dark: '#7aa7c9', light: '#3d6d92' },
    { id: 'sqlite', name: 'SQLite', dark: '#7aa3b6', light: '#003b57' },
    { id: 'supabase', name: 'Supabase', dark: '#3fcf8e', light: '#23805a' },
    { id: 'git', name: 'Git', dark: '#f03c2e', light: '#d4301f' },
    { id: 'github', name: 'GitHub', dark: '#f2f1ee', light: '#181717' },
    { id: 'windows', name: 'Windows', dark: '#4aa8ea', light: '#0067b8' },
  ],
];
