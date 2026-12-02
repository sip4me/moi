/**
 * Moi Terms of Use. Rendered at /terms with a numbered contents list; each section has its own link (/terms#<id>).
 * Text formatting: "**Lead.** rest" bolds the lead-in; a string[] is a bulleted list; { ol } is a numbered list.
 */
export type Block = string | string[] | { ol: string[] };
export type Section = { id: string; title: string; body: Block[] };

export const TERMS_EFFECTIVE = 'November 17, 2026';
export const SUPPORT_EMAIL = 'hello@usemoi.com';

export const TERMS_INTRO: string[] = [
  'Welcome to Moi. These Terms of Use (the "Terms") form a binding agreement between you and Moi ("Moi," "we," "us" or "our"). They govern your access to and use of the Moi website and web app at usemoi.com, the Moi mobile apps, and the features, content and services we make available through them (together, the "Service").',
  'Please read these Terms carefully, together with our Privacy Policy, which explains how we collect, use and protect your information.',
];

export const TERMS: Section[] = [
  {
    id: '1-acceptance-of-these-terms',
    title: 'Acceptance of These Terms',
    body: [
      'By creating an account, beginning onboarding, or otherwise accessing or using the Service, you agree to be bound by these Terms. If you do not agree, do not use the Service.',
      [
        '**Eligibility.** The Service is intended only for adults. You must be at least 18 years old (or the age of majority where you live, if higher) to create an account or use the Service. By using the Service, you confirm that you meet this requirement. If we learn that a user is under 18, we will close the account and delete its data.',
        '**Personal accounts.** Your routines and recommendations are built for you. Do not create an account for, or share your account with, another person.',
        '**Location.** The Service is operated from the United States. If you access it from elsewhere, you are responsible for complying with your local laws.',
        '**App stores.** If you download Moi from the Apple App Store or Google Play, that store’s terms also govern your download and in-app purchases. Apple and Google are not responsible for the Service or for providing support for it.',
      ],
    ],
  },
  {
    id: '2-moi-is-not-medical-advice',
    title: 'Moi Is Not Medical Advice',
    body: [
      'Moi provides general beauty, hair-care, skincare and wellness information. Moi is not a medical service and does not diagnose, treat, cure or prevent any disease or condition, including hair loss, alopecia, scalp or skin conditions, or nutritional deficiencies.',
      [
        '**Estimates, not measurements.** Scan readings, routine scores, product fit, gap reports, plans and progress views are estimates based on the information and photos you provide. They may be inaccurate.',
        '**Food and nutrition.** Recipes, meal ideas and nutrient amounts are general guidance with approximate values and are not a diet plan. Consult a doctor before changing your diet if you are pregnant, have a medical condition or food allergy, or take medication. Do not take supplements, including iron, unless a healthcare professional advises it.',
        '**Products and ingredients.** Always read the product label, follow its directions and patch test before trying something new. Stop using any product that irritates your skin or scalp.',
        '**When to see a professional.** Consult a doctor or dermatologist if you notice sudden or patchy hair loss, shedding in clumps, scalp pain, redness or sores, or symptoms that do not improve. In an emergency, call your local emergency number.',
      ],
      'Decisions about what to try are yours. Use of the Service does not create a doctor–patient or any other professional relationship.',
    ],
  },
  {
    id: '3-your-account',
    title: 'Your Account',
    body: [
      [
        '**Guest use.** You may begin using Moi without signing up. We create a private guest account so your routine can be saved. If you clear your browser or delete the app before saving your account with an email address, your data may be lost.',
        '**Signing in.** You sign in with a one-time code sent to your email address. Keep access to that email account secure and do not share your codes. You are responsible for all activity under your account.',
        '**Accurate information.** Your recommendations depend on your answers. Keep them current in your profile so your routine stays suited to you.',
        '**Shared routines and invitations.** You may share a routine or invite a friend using a link you send yourself. Only share with people you know who would welcome it. When you share a routine, the people you share it with can see its contents. Where the routine tracker offers joint streaks, a streak partner sees only your first name and whether you completed a routine step that day.',
        '**Deleting your account.** You may delete your account and its data at any time from your profile settings.',
      ],
    ],
  },
  {
    id: '4-your-content',
    title: 'Your Content',
    body: [
      '"Your Content" means the information you provide to the Service, including your answers, photos (such as hair, scalp, shelf and inspiration photos), messages to Moi, saved items and notes.',
      [
        '**Ownership.** You retain all rights in Your Content.',
        '**License to us.** You grant Moi a limited, non-exclusive, royalty-free license to store, process and display Your Content solely to provide the Service to you, such as building your routine, answering your questions, showing your progress and keeping your account in sync across devices. We do not sell your photos or use them in advertising.',
        '**Your responsibilities.** Upload only photos of yourself, or of someone who has consented. Do not upload content that is unlawful or that you do not have the right to share.',
        '**Privacy.** Our Privacy Policy describes how we collect, use, retain and delete your information.',
      ],
    ],
  },
  {
    id: '5-products-brands-and-third-party-information',
    title: 'Products, Brands and Third-Party Information',
    body: [
      [
        '**Product data.** Product names, ingredient lists and images come in part from Open Beauty Facts, an open database maintained by volunteers, made available under the Open Database License, with product images under Creative Commons BY-SA. This data may be incomplete, out of date or inaccurate, and manufacturers change formulas. Always check the label of the product you have.',
        '**No endorsement.** Brand and product names are used only to identify products and are trademarks of their respective owners. Showing a product, or giving it a fit score, does not mean that its maker sponsors Moi or that the product is safe for you.',
        '**Shopping links and commissions.** Some product links take you to third-party retailers. Moi may earn a commission when you buy through these links, at no extra cost to you. As an Amazon Associate, Moi earns from qualifying purchases. Prices and availability are set by the retailer, and purchases are made with the retailer, not with Moi.',
        '**Looks, trends and recipes.** Inspiration looks, trending styles and recipes are general ideas. Follow any safety notes and use your own judgment.',
        '**Third-party sites.** We are not responsible for the content, policies or practices of websites and services we link to.',
      ],
    ],
  },
  {
    id: '6-subscriptions-billing-and-cancellation',
    title: 'Subscriptions, Billing and Cancellation',
    body: [
      'Certain features require a paid subscription ("Moi Royal"). Before you subscribe, we show you the price, the billing period and that the subscription renews automatically, and you subscribe only by agreeing to the automatic renewal.',
      [
        '**Automatic renewal.** Your subscription renews at the end of each billing period at the price shown when you subscribed, until you cancel. We charge the payment method on file. Payments on the web are processed by Stripe.',
        '**Introductory offers.** If you subscribe at an introductory or discounted price, the offer terms, including when the regular price begins, are shown before you pay.',
        '**Free trials.** If we offer a free trial, you will not be charged during the trial. Unless you cancel before it ends, it converts to a paid subscription at the price shown when the trial began.',
        '**Reminders and price changes.** We will remind you before each annual renewal and at least once a year for any plan. We will notify you clearly and in advance of any price change, and you may cancel before it takes effect.',
        '**Cancel anytime.** If you subscribed on the web, you can cancel online from your profile at any time, in the same number of steps it took to subscribe. If we present an offer when you cancel, the option to cancel remains available alongside it. If you subscribed through Apple or Google, cancel in your App Store or Google Play subscription settings.',
        '**After cancellation.** You keep Moi Royal until the end of the billing period you paid for. Your account then moves to the free version, and your routines and data remain.',
        '**Refunds.** Except where required by law, payments are non-refundable, including for partially used periods. If you believe you were charged in error, contact us at hello@usemoi.com within 30 days. Purchases made through an app store are subject to that store’s refund policy.',
        '**Taxes.** Prices may not include sales tax or VAT. Where applicable, tax is added at checkout.',
      ],
    ],
  },
  {
    id: '7-acceptable-use',
    title: 'Acceptable Use',
    body: [
      'You may use the Service only for your own personal, non-commercial purposes. You agree not to:',
      {
        ol: [
          'Copy, reproduce, republish, sell or redistribute Moi’s content, including routines, recommendations, recipes, illustrations, stickers, icons, the Moi name, logo or crown, or the Service’s design, except by using the sharing features we provide.',
          'Scrape, crawl, index or collect data from the Service using bots, scripts or other automated means, or download the product database in bulk.',
          'Reverse engineer, decompile or attempt to extract the source code, rules or recommendation logic of the Service, except where the law expressly permits it.',
          'Use the Service or its content to build or train a competing product or any machine learning or artificial intelligence model.',
          'Circumvent security measures, usage limits, paywalls or access controls, or access another person’s account or data.',
          'Use invitations, shared links or joint streaks to send spam or to harass anyone.',
          'Upload anything unlawful, harmful or infringing, or impersonate another person.',
          'Interfere with or disrupt the Service, overload it, or introduce malware.',
        ],
      },
      'We may suspend or terminate accounts that violate these rules.',
    ],
  },
  {
    id: '8-our-intellectual-property',
    title: 'Our Intellectual Property',
    body: [
      'The Service and everything in it other than Your Content belongs to Moi or its licensors and is protected by copyright, trademark and other laws. This includes the Moi name, logo and crown mark, the Service’s design, text, illustrations, stickers, icons and recipes, and our recommendation engine and its rules. Subject to these Terms, we grant you a personal, revocable, non-transferable license to use the Service. All rights not expressly granted are reserved.',
      '**Feedback.** If you send us ideas or suggestions, we may use them without obligation or compensation to you.',
      '**Copyright complaints.** If you believe content in the Service infringes your copyright, email hello@usemoi.com with the information required by the U.S. Digital Millennium Copyright Act.',
    ],
  },
  {
    id: '9-changes-availability-and-termination',
    title: 'Changes, Availability and Termination',
    body: [
      [
        '**Changes to the Service.** We continually improve Moi, so features, recommendations and content may change or be discontinued. If a change materially reduces a paid feature you use, we will tell you in advance.',
        '**Changes to these Terms.** If we make a material change to these Terms, we will notify you in the Service or by email at least 30 days before it takes effect. Continuing to use the Service after that date means you accept the updated Terms. If you do not agree, you may stop using the Service and cancel your subscription.',
        '**Availability.** We work to keep the Service available, but it may be interrupted, for example during maintenance or outages. Reminders and notifications may be delayed or may not arrive, so do not rely on them for anything important.',
        '**Termination.** You may stop using the Service and delete your account at any time. We may suspend or terminate your access if you breach these Terms, if required by law, or if we discontinue the Service. If we terminate a paid subscription without cause, we will refund the unused portion.',
        '**Survival.** Sections 2, 4 (as to licenses already exercised), 5, 8, 10 and 11 survive termination of these Terms.',
      ],
    ],
  },
  {
    id: '10-disclaimers-and-limitation-of-liability',
    title: 'Disclaimers and Limitation of Liability',
    body: [
      '**As is.** To the fullest extent permitted by law, the Service is provided "as is" and "as available," without warranties of any kind, express or implied, including warranties of merchantability, fitness for a particular purpose, accuracy and non-infringement. We do not promise any particular result for your hair, skin or health.',
      '**Limitation of liability.** To the fullest extent permitted by law, Moi and its team will not be liable for any indirect, incidental, special, consequential or punitive damages, or for any loss of data, profits or goodwill, arising out of or relating to your use of the Service. Our total liability for any claim relating to the Service is limited to the greater of (a) the amount you paid us in the 12 months before the claim arose and (b) US$50.',
      '**Your statutory rights.** Some jurisdictions do not allow certain exclusions or limitations, so some of the above may not apply to you. Nothing in these Terms limits liability that cannot be limited by law, including liability for fraud or for death or personal injury caused by negligence, or your rights as a consumer.',
      '**Indemnity.** To the extent permitted by law, you agree to cover our reasonable costs of any third-party claim arising from your breach of these Terms or misuse of the Service.',
    ],
  },
  {
    id: '11-disputes-and-contact',
    title: 'Disputes and Contact',
    body: [
      [
        '**Contact us first.** Most concerns can be resolved quickly. Email hello@usemoi.com and allow us 30 days to try to resolve the matter before starting a formal claim.',
        '**Governing law.** These Terms are governed by the laws of the State of California, without regard to its conflict of laws rules. Consumers keep any protections provided by the laws of the place where they live.',
        '**Venue.** Any claim relating to the Service will be brought in the state or federal courts located in California, and you may also bring a claim in small claims court where you live.',
        '**Entire agreement.** These Terms and our Privacy Policy are the entire agreement between you and Moi regarding the Service. If any provision is found unenforceable, the remaining provisions remain in effect. Our failure to enforce a provision is not a waiver. You may not assign these Terms; we may assign them in connection with a merger, acquisition or reorganization.',
        '**Contact.** Moi, hello@usemoi.com.',
      ],
    ],
  },
];
