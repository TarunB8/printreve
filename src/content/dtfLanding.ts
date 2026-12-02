export const brand = {
  name: 'Printreve',
  wordmark: 'PRINTREVE',
  tagline: 'Your design our print',
  phoneDisplay: '+91 78277 55835',
  whatsapp: '917827755835',
  greeting: 'Hi Printreve! I’d like to talk about a print order.',
};

export const nav = [
  { label: 'Range', href: '#range' },
  { label: 'Process', href: '#process' },
  { label: 'What is DTF', href: '#why-dtf' },
  { label: 'Studio', href: '#studio' },
  { label: 'FAQ', href: '#faq' },
];

export const LANDING_CHAPTERS = [
  'top',
  'range',
  'process',
  'why-dtf',
  'studio',
  'voices',
  'faq',
  'contact',
] as const;

export type LandingChapterId = (typeof LANDING_CHAPTERS)[number];

export function getChapterLabel(id: LandingChapterId): string {
  const idx = LANDING_CHAPTERS.indexOf(id);
  const total = String(LANDING_CHAPTERS.length).padStart(2, '0');
  const num = String((idx >= 0 ? idx : 0) + 1).padStart(2, '0');
  return `${num} / ${total}`;
}

export const hero = {
  title: 'YOUR DESIGN',
  title2: 'OUR PRINT',
  kicker: 'DTF printing for tees, hoodies & caps',
  site: 'Printreve DTF Studio · Made to order',
};

export const intro = {
  eyebrow: 'The range',
  heading: 'Wear what you drew.',
  body: 'Send us your artwork and we press it into soft, stretch-friendly, full-colour prints — one piece or a thousand.',
};

export const range = [
  {
    tag: 'Tees',
    title: 'T-shirts',
    body: 'Crew and round-neck cuts in cotton and blends. Full-colour prints that stay soft to the touch.',
    href: '/shop?category=t-shirts',
    garment: 'tee' as const,
    color: '#111318',
  },
  {
    tag: 'Hoodies',
    title: 'Hoodies',
    body: 'Heavy fleece, big chest and back prints that flex with the fabric.',
    href: '/shop?category=hoodies',
    garment: 'hoodie' as const,
    color: '#1c2a4a',
  },
  {
    tag: 'Caps',
    title: 'Caps',
    body: 'Front-panel logos and small marks, pressed on with precision.',
    href: '/shop?category=caps',
    garment: 'cap' as const,
    color: '#1f5a3a',
  },
  {
    tag: 'Soon',
    title: 'More on the way',
    body: 'Tote bags, sweatshirts, jackets and more — the same press, new canvases.',
    href: '/shop',
    garment: 'soon' as const,
    color: '#141720',
    soon: true,
  },
];

export const process = {
  eyebrow: 'The process',
  heading: 'From file to fabric, drawn as you scroll.',
  counterLabel: 'Heat press',
  counterNote: 'Typical press temperature',
  legs: [
    {
      step: 'Step 1',
      title: 'Artwork',
      body: 'You send a PNG or vector file. We check size, resolution and colours, and mock it up on your garment.',
    },
    {
      step: 'Step 2',
      title: 'Print on film',
      body: 'CMYK inks and a white underbase are printed, mirrored, onto clear PET film.',
    },
    {
      step: 'Step 3',
      title: 'Powder',
      body: 'Hot-melt adhesive powder is shaken onto the wet ink and the excess is cleared away.',
    },
    {
      step: 'Step 4',
      title: 'Cure',
      body: 'The film passes under a heater, melting the powder into a smooth adhesive layer.',
    },
    {
      step: 'Step 5',
      title: 'Press & peel',
      body: 'Heat and pressure bond the print to the fabric — typically around 160 °C for about 15 seconds. Peel the film and it’s done.',
    },
  ],
};

export const why = {
  eyebrow: 'DTF explained',
  heading: 'What is DTF printing?',
  body: 'Direct-to-Film: your design is printed in full colour onto a clear film, dusted with adhesive powder, cured, then heat-pressed onto the garment. No screens, no colour limits, and no need for a big minimum run.',
  terms: [
    { term: 'PET film', def: 'The clear carrier sheet your design is printed on first.' },
    { term: 'Adhesive powder', def: 'A hot-melt powder that becomes the glue between print and fabric.' },
    { term: 'Cure', def: 'Heating the powdered film so the adhesive melts into an even layer.' },
    { term: 'Heat press', def: 'Heat and pressure that transfer the design onto the garment.' },
    { term: 'Peel', def: 'Removing the film after pressing, leaving only the print on the fabric.' },
  ],
  benefits: [
    { title: 'Full colour & fine detail', body: 'Sharp gradients, crisp small typography, and photographic prints with a bright white underbase.' },
    { title: 'One piece or a batch', body: 'Zero setup plates mean single samples and multi-size team runs use the exact same press quality.' },
    { title: 'Vivid on darks & lights', body: 'Opaque white ink backing keeps colours punching through black, navy, forest and ivory garments.' },
    { title: 'Cotton, poly & blends', body: 'Bonds cleanly across 100% combed cotton, heavy French terry fleece, polyester and twill caps.' },
    { title: 'Soft, stretch-friendly', body: 'Cured transfer flexes with the weave without cracking when stretched or washed.' },
    { title: 'Pre-pressed durability', body: 'Bonded at 160 °C under even pressure so edges stay sealed wear after wear.' },
  ],
  goodToKnow: [
    { label: 'Files', value: 'Transparent PNG at 300 DPI or crisp vector (SVG / PDF / AI).' },
    { label: 'Typical press', value: 'Around 160 °C for ~15 seconds, cooled and peeled clean.' },
    { label: 'Care', value: 'Wash cold inside-out with mild detergent; avoid direct iron on the print.' },
  ],
};

export const studio = {
  eyebrow: 'Design studio',
  heading: 'Design it in 3D. Order directly.',
  body: 'Pick a garment and colour, drop in your artwork or text, then open our full 3D Studio to add to cart and track your order.',
  hint: 'Save designs to your account or place an instant order — our admin team reviews and shares live proofs.',
};

export const voices = {
  eyebrow: 'Voices',
  heading: 'Prints people keep wearing.',
  items: [
    {
      quote: 'The colours matched my screen exactly, and the print feels soft, not stiff.',
      name: 'Customer name',
      role: 'Streetwear brand',
      placeholder: true,
    },
    {
      quote: 'Ordered 40 tees for our college fest. Everyone asked where we got them.',
      name: 'Customer name',
      role: 'Student club',
      placeholder: true,
    },
    {
      quote: 'Fast replies on WhatsApp and a clear mock-up before anything was printed.',
      name: 'Customer name',
      role: 'Small business',
      placeholder: true,
    },
    {
      quote: 'The hoodie print still looks sharp after plenty of washes.',
      name: 'Customer name',
      role: 'Repeat customer',
      placeholder: true,
    },
  ],
};

export const faq = {
  eyebrow: 'FAQ',
  heading: 'Good questions.',
  items: [
    {
      q: 'What file should I send?',
      a: 'A PNG with a transparent background at 300 DPI works best. Vector files (SVG, PDF, AI) are even better for logos.',
    },
    {
      q: 'What is the minimum order?',
      a: 'You can order a single sample piece. Larger batches get a better per-piece rate. We confirm details on WhatsApp.',
    },
    {
      q: 'Which fabrics can you print on?',
      a: 'Cotton, polyester and most blends, in light or dark colours. Tell us your garment and we will confirm.',
    },
    {
      q: 'How do I wash a DTF print?',
      a: 'Turn the garment inside out, wash cold with a mild detergent, avoid bleach, and do not iron directly on the print.',
    },
    {
      q: 'Can I see it before you print?',
      a: 'Yes. Use the studio above or send your file on WhatsApp and we will share a mock-up first.',
    },
    {
      q: 'How long does an order take?',
      a: 'It depends on quantity and our queue. Message us your requirement and we will give you a timeline.',
    },
  ],
};

export const contact = {
  eyebrow: 'Talk to us',
  heading: 'Tell us what you want to print.',
  body: 'Message the team on WhatsApp — share your design, quantity and colours and we’ll reply with a quote and mock-up.',
};
