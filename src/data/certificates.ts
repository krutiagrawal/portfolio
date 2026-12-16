export type Certificate = {
  name: string;
  org: string;
  src: string;
  alt: string;
};

export const CERTS: Certificate[] = [
  {
    name: 'Machine Learning Specialization',
    org: 'Stanford & DeepLearning.AI',
    src: '/certificates/ml-certificate.jpg',
    alt: 'Machine Learning Specialization certificate from Stanford University and DeepLearning.AI',
  },
  {
    name: 'Microsoft Associate for Python Development',
    org: 'Microsoft',
    src: '/certificates/microsoft-certificate.jpg',
    alt: 'Microsoft Certified Associate for Python Development certificate',
  },
  {
    name: 'Full Stack Development',
    org: 'ITVedant',
    src: '/certificates/fullstack-certificate.jpg',
    alt: 'Full Stack Development certificate from ITVedant',
  },
];
