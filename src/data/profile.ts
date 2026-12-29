export const profile = {
  name: 'Meco E. Buendia',
  shortName: 'Meco Buendia',
  initials: 'MB',
  headline: 'Meco Buendia designs the screens people use and supports the systems behind them.',
  titles: ['UI/UX Designer', 'IT Network Support', 'Licensed Financial Advisor', 'ESL Teacher'],
  hero: {
    now: 'Now: Licensed Financial Advisor at Pru Life UK',
    does: ['design interfaces', 'build prototypes', 'troubleshoot systems', 'explain things'],
    proof: ['BSIT · Cum Laude · GWA 1.40', 'IT Network Support intern, Concentrix', '5 projects, each with a demo', '7 certificates'],
  },
  description:
    'Portfolio of Meco E. Buendia, a Cum Laude BS Information Technology graduate working in UI/UX design and IT network support, with experience in financial advisory and English teaching.',
  // Already public on the previous version of this site. Change or empty it here;
  // the contact section falls back to GitHub when it is blank.
  email: '',
  github: 'https://github.com/Sachibara0516',
  about: [
    'Most of my work sits between a system and the person trying to use it. When I design an interface, I decide what someone needs to see, and in what order. As an IT support intern at Concentrix, I was on the other side of the same problem: tracing why a machine or a connection had failed.',
    'Advising clients at Pru Life UK and teaching English to children at 51Talk and Sangson International call for one skill in two different rooms. Listen first, find out what the person already understands, then explain the next step in words they would use themselves.',
  ],
} as const;
