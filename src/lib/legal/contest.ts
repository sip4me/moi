import type { Section } from './terms';

/**
 * Official rules for the Moi Look Contest, shown at /contest.
 * A judged contest of skill: winners are chosen on merit, not by chance, and no purchase is needed.
 * Before launch: have a lawyer review, and fill in the sponsor's legal name and address.
 */
export const CONTEST_EFFECTIVE = 'December 3, 2026';

export const CONTEST_INTRO: string[] = [
  'Recreate a look on Moi for a share of $20,000 in beauty products. The Moi Look Contest runs December 5 to 25, 2026.',
  '**No purchase necessary.** A purchase or a paid Moi plan does not improve your chances of winning. This is a contest of skill judged on the criteria below, not a sweepstakes or a game of chance.',
];

export const CONTEST: Section[] = [
  {
    id: 'how-to-enter',
    title: 'How to Enter',
    body: [
      { ol: [
        'Open Moi at usemoi.com and create a free account.',
        'Pick a look, from Moi’s Looks or your own inspiration.',
        'Recreate it, take a clear photo of your finished look, and upload it in the Moi app as your contest entry.',
        'Add a short caption with the products and steps you used.',
      ] },
      'One entry per person. Entries must be received between 12:00 a.m. Pacific Time on December 5, 2026 and 11:59 p.m. Pacific Time on December 25, 2026.',
    ],
  },
  {
    id: 'who-can-enter',
    title: 'Who Can Enter',
    body: [
      [
        'Legal residents of the 50 United States and the District of Columbia who are 18 or older when they enter.',
        'Employees of Moi, their immediate families and anyone involved in running the contest cannot enter.',
        'Void where prohibited.',
      ],
    ],
  },
  {
    id: 'judging',
    title: 'Judging Criteria',
    body: [
      'A panel chosen by Moi scores every eligible entry out of 100:',
      [
        '**Creativity (40 points).** Your own take on the look: styling, colour choices and the details that make it yours.',
        '**Accuracy (30 points).** How closely your finished look matches the look you chose to recreate.',
        '**Skill (30 points).** Technique and finish: blending, placement, neatness and how well the look holds together.',
      ],
      'Ties are broken by the higher Creativity score. The judges’ decisions are final.',
    ],
  },
  {
    id: 'prizes',
    title: 'Prizes',
    body: [
      'The top 10 entries share $20,000 in beauty products, chosen with each winner using Moi:',
      [
        '**1st place:** $6,000 in beauty products.',
        '**2nd place:** $4,000 in beauty products.',
        '**3rd place:** $3,000 in beauty products.',
        '**4th to 10th place:** $1,000 in beauty products each.',
      ],
      'Prizes cannot be exchanged for cash. Winners are responsible for any taxes on their prize.',
    ],
  },
  {
    id: 'entry-rules',
    title: 'Entry Rules',
    body: [
      [
        'Your entry must be your own original work and show you, or the person who did the look with their permission.',
        'No nudity, hateful content, or content that copies someone else’s photo.',
        'Do not edit the photo in ways that change the look itself, such as filters that alter the makeup or hair.',
        'Moi may disqualify entries that break these rules.',
      ],
    ],
  },
  {
    id: 'winners',
    title: 'Winners',
    body: [
      'Winners will be told by email by January 9, 2027 and must reply within 7 days to claim their prize, or an alternate winner may be chosen.',
    ],
  },
  {
    id: 'your-entry',
    title: 'Your Entry and Your Privacy',
    body: [
      'You keep ownership of your photo. By entering, you allow Moi to show your entry, with your first name, in the app and on Moi’s social channels during and after the contest. Your entry is handled as described in our Privacy Policy.',
      'Questions? Email hello@usemoi.com.',
    ],
  },
];
