/**
 * External links. Leave a value empty and Settings shows "Coming soon" instead of a dead link.
 * The Notion pages must be published (Share → Publish) so people without Notion can open them.
 */
export const LINKS = {
  terms: 'https://usemoi.com/terms',
  privacy: 'https://usemoi.com/privacy',
  contact: 'mailto:hello@usemoi.com',
};

/** Opens a link in a new tab on the web (so the app stays open) and in the browser on phones. */
export function openLink(url: string) {
  if (!url) return;
  if (typeof window !== 'undefined' && typeof window.open === 'function') window.open(url, '_blank', 'noopener');
  else import('react-native').then(({ Linking }) => Linking.openURL(url));
}
