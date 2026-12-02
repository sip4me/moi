import { LegalPage } from '../components/legal/LegalPage';
import { PRIVACY, PRIVACY_EFFECTIVE, PRIVACY_INTRO } from '../lib/legal/privacy';

/** usemoi.com/privacy: Moi's Privacy Policy. Each section links as /privacy#<section-id>. */
export default function Privacy() {
  return <LegalPage title="Privacy Policy" effective={PRIVACY_EFFECTIVE} intro={PRIVACY_INTRO} sections={PRIVACY} other={{ label: 'Terms of Use', href: '/terms' }} />;
}
