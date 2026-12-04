import { LegalPage } from '../components/legal/LegalPage';
import { CONTEST, CONTEST_EFFECTIVE, CONTEST_INTRO } from '../lib/legal/contest';

/** usemoi.com/contest: the Moi Look Contest, its rules and how it's judged. */
export default function Contest() {
  return <LegalPage title="Moi Look Contest: Official Rules" effective={CONTEST_EFFECTIVE} intro={CONTEST_INTRO} sections={CONTEST} other={{ label: 'Terms of Use', href: '/terms' }} />;
}
