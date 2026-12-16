export type Project = {
  id: string;
  /** Short label shown on the nav pill — usually the same as `name`. */
  pill: string;
  name: string;
  role: string;
  year: string;
  description: string;
  tech: string[];
  /** Screenshot/photo paths for the dialog's Images tab. Dummy wireframe mockups until real screenshots exist. */
  images: string[];
  /** Optional one-line caption per image (same order), shown over the screenshot on the laptop screen. */
  captions?: string[];
  /** Public path to a walkthrough video for the dialog's Walkthrough tab. Undefined until real media exists. */
  video?: string;
  /** Optional chapters for the laptop screen's Walkthrough tab (played in order; the first is also `video`). */
  videos?: { title: string; src: string }[];
  /** Which device chrome the dialog frames this project's images/video in. */
  frame: 'browser' | 'phone';
};

export const PROJECTS: Project[] = [
  {
    id: 'arth-website',
    pill: 'ARTH Website',
    name: 'ARTH Website',
    role: 'Founder',
    year: '2025',
    description:
      'ARTH is a platform I founded to make tree-planting simple, personal, and trackable. Users can pledge to plant trees, log their plantings, and build a visible record of their environmental impact over time, turning a one-off good deed into an ongoing habit.',
    tech: ['Tech stack coming soon'],
    images: [
      '/projects/arth-website-1.svg',
      '/projects/arth-website-2.svg',
      '/projects/arth-website-3.svg',
      '/projects/arth-website-4.svg',
    ],
    frame: 'browser',
  },
  {
    id: 'arth-mobile',
    pill: 'ARTH Mobile App',
    name: 'ARTH Mobile App',
    role: 'Founder',
    year: '2025',
    description:
      'The native mobile companion to ARTH, bringing the same tree-pledging and tracking experience to phones, built so logging a new tree takes seconds, not a sit-down session.',
    tech: ['Tech stack coming soon'],
    images: [
      '/projects/arth-mobile-1.svg',
      '/projects/arth-mobile-2.svg',
      '/projects/arth-mobile-3.svg',
      '/projects/arth-mobile-4.svg',
    ],
    video: '/projects/arth-mobile-walkthrough.mp4',
    frame: 'phone',
  },
  {
    id: 'factoryshield',
    pill: 'FactoryShield',
    name: 'FactoryShield',
    role: 'Role to be added',
    year: '2025',
    description:
      'An ERP dashboard built for a company performing third-party inspections of construction machinery (cranes and similar heavy equipment) and issuing the government-mandated certificates that keep them legally operational. The system manages inspection scheduling, records, and certificate issuance in one place.',
    tech: ['React', 'TypeScript', 'Vite', 'Tailwind CSS', 'Flask', 'PostgreSQL', 'SQLAlchemy', 'JWT auth', 'PDF generation', 'Playwright'],
    images: [
      '/projects/factoryshield/clients.png',
      '/projects/factoryshield/machinery.png',
      '/projects/factoryshield/certificates.png',
      '/projects/factoryshield/generator.png',
      '/projects/factoryshield/invoice.png',
      '/projects/factoryshield/portal.png',
    ],
    captions: [
      'Client directory: filters, renewals and Excel export',
      'Client profile: machinery inventory, invoicing and payments at a glance',
      'Issued certificates: site, operator and inspection certificates in one register',
      'Certificate generator: click-to-edit certificates with signature and stamp',
      'GST tax invoices: generated, previewed and downloaded as PDF',
      'Client portal: certificates, equipment and renewal alerts for the customer',
    ],
    video: '/projects/factoryshield/videos/public-website.mp4',
    videos: [
      { title: 'Public website', src: '/projects/factoryshield/videos/public-website.mp4' },
      { title: 'Product tour', src: '/projects/factoryshield/videos/product-tour.mp4' },
      { title: 'Dashboard and search', src: '/projects/factoryshield/videos/dashboard-and-smart-search.mp4' },
      { title: 'Clients and machinery', src: '/projects/factoryshield/videos/clients-sites-machinery.mp4' },
      { title: 'Inspections and forms', src: '/projects/factoryshield/videos/inspections-and-statutory-forms.mp4' },
      { title: 'Certificates', src: '/projects/factoryshield/videos/certificate-generator.mp4' },
      { title: 'Renewals and schedule', src: '/projects/factoryshield/videos/renewals-and-scheduling.mp4' },
      { title: 'Billing and quotations', src: '/projects/factoryshield/videos/billing-payments-quotations.mp4' },
      { title: 'Analytics', src: '/projects/factoryshield/videos/analytics-insights.mp4' },
      { title: 'Settings and team', src: '/projects/factoryshield/videos/settings-team-and-admin.mp4' },
      { title: 'Client portal', src: '/projects/factoryshield/videos/client-portal.mp4' },
      { title: 'Mobile', src: '/projects/factoryshield/videos/mobile-experience.mp4' },
    ],
    frame: 'browser',
  },
];
