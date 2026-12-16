import { CertificateStack } from './CertificateStack';

import { CERTS } from '@/data/certificates';

export function Certifications() {
  return (
    <section className="w-full px-4 pb-16 sm:px-8 sm:pb-20 lg:px-12 lg:pb-24">
      <CertificateStack certs={CERTS} kicker="Recognition" title="Certifications" />
    </section>
  );
}
