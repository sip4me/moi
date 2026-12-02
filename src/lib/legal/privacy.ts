import type { Section } from './terms';

/** Moi Privacy Policy, rendered at /privacy. Same structure as the Terms: each section has its own link (/privacy#<id>). */
export const PRIVACY_EFFECTIVE = 'November 17, 2026';

export const PRIVACY_INTRO: string[] = [
  'This Privacy Policy explains how Moi ("Moi," "we," "us" or "our") collects, uses, shares and protects personal data when you use the Moi website and web app at usemoi.com, the Moi mobile apps, and related services (together, the "Service"). It also explains the rights and choices available to you.',
  'The Service is intended only for adults aged 18 and over. This Policy should be read together with our Terms of Use.',
];

export const PRIVACY: Section[] = [
  {
    id: '1-collection-of-personal-data',
    title: 'Collection of Personal Data',
    body: [
      'We collect the following categories of personal data:',
      [
        '**Account information.** Your email address when you save your account or sign in, and an account identifier. If you start without signing up, we create a private guest account so your routine can be saved.',
        '**Profile and routine information.** The answers you give us, such as the areas you care about (hair, skin, makeup, body), hair type and texture, goals, preferences and budget, and the routines, products, steps and saved items you add.',
        '**Messages to Moi.** The questions and messages you send in the chat and the replies you receive. Your chat history is kept on your device so you can return to it.',
        '**Photos.** Photos you choose to provide, such as hair and scalp scan photos, inspiration looks and shelf photos. Photos you take to scan a product label are read on your device to find the barcode or ingredient list and are not uploaded, unless you choose to submit a product that is missing from our catalogue, in which case that photo is uploaded with your submission.',
        '**Payment information.** If you subscribe to Moi Royal on the web, payments are processed by Stripe. We receive your subscription status, plan and billing period, but not your full card number.',
        '**Sharing and social features.** Routines you choose to share, routines you follow, and, where you use joint streaks in the routine tracker, your first name and whether you completed a routine step each day.',
        '**Notifications.** If you allow notifications, a push subscription token for your device, the reminder time you choose, and a record of the reminders we send.',
        '**Usage and technical data.** Information about how you use the Service, such as the shopping links you open, and technical data such as IP address, browser and device type, and logs collected automatically by our hosting providers to run and secure the Service.',
        '**Communications.** The content of emails you send to us and our replies.',
      ],
      'We do not knowingly collect personal data from anyone under 18.',
    ],
  },
  {
    id: '2-uses-of-personal-data',
    title: 'Uses of Personal Data',
    body: [
      'We use personal data, as permitted under applicable data protection laws, to:',
      [
        '**Provide the Service.** Create and maintain your account, build and save your routines, answer your questions, read the photos you provide, show product fit and gaps, and keep your account in sync across devices.',
        '**Personalize recommendations.** Match routines, products and picks to the information you have given us.',
        '**Process payments.** Manage your Moi Royal subscription, including renewals, reminders and cancellations.',
        '**Communicate with you.** Send the reminders and notifications you have turned on, service messages about your account, and replies to your requests.',
        '**Maintain safety and security.** Detect, prevent and investigate fraud, abuse, security incidents and violations of our Terms.',
        '**Improve the Service.** Understand how features are used and fix problems. We do not use your photos or messages to train artificial intelligence models.',
        '**Meet legal obligations.** Comply with applicable law, respond to lawful requests and enforce our rights.',
      ],
      'We do not sell your personal data, and we do not use your photos in advertising.',
    ],
  },
  {
    id: '3-recipients-and-third-party-data-sources',
    title: 'Recipients and Third-Party Data Sources',
    body: [
      'We share personal data only as described below:',
      [
        '**Service providers.** Companies that process data on our behalf to run the Service, under contracts that limit their use of it: Supabase (database, file storage, sign-in and server functions), Vercel (website hosting), Stripe (payments), Resend (email delivery) and browser push services (notifications).',
        '**AI processing.** When you send Moi a message or a photo to read, the content is sent to Anthropic’s API to generate a reply. Under Anthropic’s commercial terms, this content is not used to train its models and is deleted from its systems within a limited period, generally 30 days, unless retained longer for safety or legal reasons.',
        '**People you choose to share with.** When you share a routine or invite a friend, the people you share with can see what you chose to share.',
        '**Retailers.** When you open a shopping link, you leave Moi for the retailer’s site, which handles your purchase under its own privacy policy. We may learn that a link was opened, and retailers may tell us that a qualifying purchase occurred, without sharing your payment details with us.',
        '**Legal and safety.** Authorities or other parties when required by law, or when needed to protect the rights, safety or property of our users, Moi or others.',
        '**Business transfers.** A buyer or successor in connection with a merger, acquisition or reorganization, subject to this Policy.',
      ],
      '**Third-party data sources.** Product names, ingredient lists and product images come in part from Open Beauty Facts, an open database. This information describes products, not you.',
    ],
  },
  {
    id: '4-rights-and-choices',
    title: 'Rights and Choices',
    body: [
      'Depending on where you live, you may have the right to:',
      [
        '**Access** the personal data we hold about you and receive a copy in a portable format.',
        '**Correct** inaccurate personal data. You can update most information yourself in your profile.',
        '**Delete** your personal data. You can delete your account at any time from your profile settings, which deletes your account data and photos.',
        '**Object to or restrict** certain processing, and **withdraw consent** where processing is based on consent.',
        '**Opt out** of reminders and notifications in your settings or your device settings.',
      ],
      'To make a request, email hello@usemoi.com. We may need to verify your identity before responding. We will not discriminate against you for exercising your rights. If you are not satisfied with our response, you may complain to your local data protection authority.',
    ],
  },
  {
    id: '5-data-transfers',
    title: 'Data Transfers',
    body: [
      'Moi is based in the United States, and our service providers process data in the United States and other countries. Where we transfer personal data from the European Economic Area, the United Kingdom or Switzerland, we rely on appropriate safeguards, such as the European Commission’s Standard Contractual Clauses, as required by law.',
    ],
  },
  {
    id: '6-data-retention-and-security',
    title: 'Data Retention and Security',
    body: [
      [
        '**Retention.** We keep your account, routine and photo data for as long as your account is active. When you delete your account, we delete this data from our active systems promptly, and from backups within 30 days, except where we must keep certain records, such as payment records, to meet legal, tax or accounting obligations.',
        '**Guest accounts.** Data in a guest account that has not been saved may be deleted after a period of inactivity.',
        '**On your device.** Your chat history and some routine data are stored in your browser or app. Clearing your browser data or deleting the app removes them from that device.',
        '**Security.** We protect your data with encryption in transit and at rest, access controls that limit each account to its own data, and private storage for your photos. No system is completely secure, but we work to protect your information and will notify you of a breach where the law requires.',
      ],
    ],
  },
  {
    id: '7-children',
    title: 'Children',
    body: [
      'The Service is intended only for adults. You must be at least 18 years old, or the age of majority where you live if higher, to use it. We do not knowingly collect personal data from anyone under 18. If we learn that we have collected personal data from someone under 18, we will delete it and close the account. If you believe a minor has provided us with personal data, contact us at hello@usemoi.com.',
    ],
  },
  {
    id: '8-changes-to-our-privacy-policy',
    title: 'Changes to Our Privacy Policy',
    body: [
      'We may update this Policy from time to time. If we make a material change, we will notify you in the Service or by email before it takes effect and update the effective date above. Your continued use of the Service after a change takes effect means the updated Policy applies.',
    ],
  },
  {
    id: '9-contact-information',
    title: 'Contact Information',
    body: [
      'If you have questions about this Policy or how we handle your personal data, contact Moi at hello@usemoi.com.',
    ],
  },
  {
    id: '10-legal-bases-for-processing',
    title: 'Legal Bases for Processing',
    body: [
      'Where laws such as the EU or UK General Data Protection Regulation apply, we rely on the following legal bases:',
      [
        '**Contract.** To provide the Service you request, including your account, routines, chat, photo reading and subscription.',
        '**Legitimate interests.** To keep the Service safe and secure, prevent fraud and abuse, and understand and improve how the Service works, where these interests are not overridden by your rights.',
        '**Consent.** For notifications and any other processing where we ask for your consent. You may withdraw consent at any time.',
        '**Legal obligation.** To comply with applicable laws, such as tax and accounting requirements.',
      ],
      'Information about your hair, skin or scalp may be considered sensitive in some jurisdictions. We use it only to provide the Service you ask for, and where required, with your explicit consent.',
    ],
  },
  {
    id: '11-regional-supplemental-disclosures',
    title: 'Regional Supplemental Disclosures',
    body: [
      '**California.** In the past 12 months, we have collected the categories of personal information described in Section 1, including identifiers, commercial information (subscription records), internet activity, and photos and related information, for the business purposes described in Section 2, and disclosed them to the service providers described in Section 3. We do not sell or share personal information for cross-context behavioral advertising, and we do not use sensitive personal information to infer characteristics about you. California residents may request to know, correct or delete their personal information by emailing hello@usemoi.com.',
      '**Other U.S. states.** Residents of states with comprehensive privacy laws may exercise the rights described in Section 4 and may appeal a decision on a request by replying to our response at hello@usemoi.com.',
      '**European Economic Area, United Kingdom and Switzerland.** Moi is the controller of your personal data. You have the rights described in Section 4, and you may lodge a complaint with your local supervisory authority.',
    ],
  },
];
