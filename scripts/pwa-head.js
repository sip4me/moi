// Adds the home-screen (PWA) tags to every exported page. Run after `npx expo export -p web`.
const fs = require('fs'), path = require('path');
const TAGS = [
  '<link rel="manifest" href="/manifest.json?v=4"/>',
  '<link rel="apple-touch-icon" sizes="180x180" href="/icons/v4/apple-touch-icon.png"/>',
  '<meta name="apple-mobile-web-app-title" content="Moi"/>',
  '<meta name="apple-mobile-web-app-capable" content="yes"/>',
  '<meta name="mobile-web-app-capable" content="yes"/>',
  '<meta name="theme-color" content="#FFFFFF"/>',
  '<meta name="apple-mobile-web-app-status-bar-style" content="default"/>',
  // Link preview (iMessage, WhatsApp, Instagram DMs, X): the share card's cover.
  '<meta property="og:type" content="website"/>',
  '<meta property="og:site_name" content="Moi"/>',
  '<meta property="og:title" content="Recreate a look. Win $20,000 of beauty products."/>',
  '<meta property="og:description" content="Recreate a look on Moi for a chance to win $20,000 of beauty products. Dec 5–25, 2026."/>',
  '<meta property="og:image" content="https://usemoi.com/og-contest.jpg"/>',
  '<meta property="og:image:width" content="1200"/>',
  '<meta property="og:image:height" content="1200"/>',
  '<meta property="og:image:alt" content="Moi: Recreate a look. Win $20,000 of beauty products. Dec 5–25, 2026."/>',
  '<meta name="twitter:card" content="summary_large_image"/>',
  '<meta name="twitter:image" content="https://usemoi.com/og-contest.jpg"/>',
  // No selecting/copying page content, no long-press image previews or dragging; inputs still work normally.
  '<style id="moi-protect">html,body,#root{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}' +
    'img{-webkit-user-drag:none;user-drag:none;-webkit-touch-callout:none;pointer-events:none}' +
    'input,textarea,[contenteditable="true"]{-webkit-user-select:text;user-select:text;-webkit-touch-callout:default}</style>',
].join('');
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => (e.isDirectory() ? walk(path.join(d, e.name)) : e.name.endsWith('.html') ? [path.join(d, e.name)] : []));
let n = 0;
for (const f of walk(path.join(__dirname, '..', 'dist'))) {
  let h = fs.readFileSync(f, 'utf8');
  if (h.includes('rel="manifest"')) continue;
  h = h.replace('</head>', TAGS + '</head>').replace(/<title>[^<]*<\/title>/, '<title>Moi · The right beauty routine</title>');
  if (!h.includes('<title>')) h = h.replace('</head>', '<title>Moi · The right beauty routine</title></head>');
  h = h.replace('content="width=device-width, initial-scale=1, shrink-to-fit=no"', 'content="width=device-width, initial-scale=1, viewport-fit=cover"');
  fs.writeFileSync(f, h); n++;
}
console.log(`PWA tags added to ${n} pages`);
