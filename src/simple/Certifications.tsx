import { SectionHeading } from './SectionHeading';
import { CertificateStack, type Certificate } from './CertificateStack';

const CERTS: Certificate[] = [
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

export function Certifications() {
  return (
    <section className="w-full px-4 pb-16 sm:px-8 sm:pb-20 lg:px-12 lg:pb-24">
      <SectionHeading kicker="Recognition" title="Certifications" />
      <CertificateStack certs={CERTS} kicker="Recognition" title="Certifications" />
    </section>
  );
}
