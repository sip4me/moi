import { LegalPage } from '../components/legal/LegalPage';
import { TERMS, TERMS_EFFECTIVE, TERMS_INTRO } from '../lib/legal/terms';

/** usemoi.com/terms: Moi's Terms of Use. Each section links as /terms#<section-id>. */
export default function Terms() {
  return <LegalPage title="Terms of Use" effective={TERMS_EFFECTIVE} intro={TERMS_INTRO} sections={TERMS} other={{ label: 'Privacy Policy', href: '/privacy' }} />;
}
