export type ReviewAspect = '16:9' | '9:16';

export type ReviewDirection =
  | 'bottom-to-top'
  | 'top-to-bottom'
  | 'right-to-left'
  | 'left-to-right'
  | 'alternating'
  | 'diagonal-up'
  | 'pop-stack'
  | 'screen-flood'
  | 'screen-grid-fill';

export type ReviewCardTheme =
  | 'youtube-dark'
  | 'clean-light'
  | 'frosted-glass'
  | 'five-star-gold'
  | 'shorts-translucent'
  | 'forum-thread';

export type ReviewTemplateId =
  | 'yt-step-up'
  | 'viral-screen-flood'
  | 'rapid-mosaic-wall'
  | 'shorts-cascade'
  | 'top-drop-feed'
  | 'left-to-right-rail'
  | 'right-to-left-news'
  | 'zigzag-debate'
  | 'diagonal-3d-rise'
  | 'spotlight-pop-stack'
  | 'verified-5star'
  | 'reddit-thread';

export type ReviewFontFamily =
  | 'Plus Jakarta Sans'
  | 'DM Sans'
  | 'Outfit'
  | 'Manrope'
  | 'Noto Nastaliq Urdu';

export type ReviewSentiment = 'positive' | 'negative';

export type ReviewContentFormat = 'emoji-only' | 'text-only' | 'emoji-and-text';

export interface AvatarPersona {
  id: string;
  defaultName: string;
  bgA: string;
  bgB: string;
  skin: string;
  hair: string;
  shirt: string;
  hairStyle: 'short' | 'wavy' | 'bun' | 'curly' | 'parted' | 'cap' | 'hijab' | 'bob';
  glasses?: boolean;
  beard?: boolean;
}

export interface ReviewCommentItem {
  id: string;
  /** Persona ID for unique built-in avatar DP */
  avatarId: string;
  /** Person name / @handle (blurred by default for privacy) */
  authorName: string;
  /** Editable comment / review body text */
  text: string;
  /** Editable timestamp like "2 days ago" */
  timeAgo: string;
  /** Editable likes count string like "1.4K" */
  likes: string;
  /** Editable replies label like "24 replies" */
  replies: string;
  /** Optional 1..5 star rating (0 = hidden) */
  rating: number;
  /** Optional small accent tag like "Top Review" or "" */
  badge: string;
  /** Sentiment mood of this review comment */
  sentiment?: ReviewSentiment;
  /** Optional sentiment highlight color dot/tint */
  highlightColor?: string;
}

export interface ReviewCommentsConfig {
  aspect: ReviewAspect;
  templateId: ReviewTemplateId;
  direction: ReviewDirection;
  cardTheme: ReviewCardTheme;
  fontFamily: ReviewFontFamily;
  /** Selected review type: Positive Reviews or Negative Reviews */
  sentimentMode: ReviewSentiment;
  /** Background video / image blur in pixels (0..42) */
  bgBlur: number;
  /** Dark scrim opacity over blurred video (0..0.85) */
  bgDim: number;
  /** Subtle zoom on background video (1.0..1.4) */
  bgZoom: number;
  /** When true, omits background video/backdrop for transparent overlay in Master Studio */
  transparentBg: boolean;
  /** Default blurred DP & blurred commenter names for documentary/review privacy style */
  blurAvatars: boolean;
  blurNames: boolean;
  /** Privacy blur intensity in px (2..18) */
  privacyBlurPx: number;
  /** Seconds each comment stays as the active step before the next comment steps in */
  stepInterval: number;
  /** Seconds for the smooth step-in / shift animation */
  transitionSec: number;
  /** Maximum simultaneous cards visible in the stack (1..5) */
  maxVisible: number;
  /** Extra hold seconds after the last comment arrives */
  endHoldSec: number;
  /** Card size multiplier (0.7..1.25) */
  cardScale: number;
  /** Vertical/horizontal spacing multiplier (0.75..1.4) */
  cardGap: number;
  /** Show 5-star row on comments that have rating > 0 */
  showStars: boolean;
  /** Show like/reply footer row */
  showReactions: boolean;
  /** Highlight newest active comment brighter/larger than older stepped comments */
  spotlightActive: boolean;
  /** Subtle drop shadow & depth on comment cards */
  cardShadow: boolean;
  /** Optional header kicker text above feed (e.g. "VIEWER REVIEWS") — empty by default */
  headerTitle: string;
  /** Comments list */
  comments: ReviewCommentItem[];
}

export interface ReviewTemplateMeta {
  id: ReviewTemplateId;
  nameEn: string;
  nameUr: string;
  descEn: string;
  descUr: string;
  direction: ReviewDirection;
  cardTheme: ReviewCardTheme;
  defaultBlurBg: number;
  defaultDim: number;
  defaultStepInterval: number;
  defaultTransitionSec: number;
  defaultMaxVisible: number;
  showStars: boolean;
  showReactions: boolean;
  spotlightActive: boolean;
  accent: string;
}

export const AVATAR_PERSONAS: AvatarPersona[] = [
  {
    id: 'p1',
    defaultName: '@daniel_k92',
    bgA: '#1D4ED8',
    bgB: '#0F172A',
    skin: '#F1C29B',
    hair: '#271A14',
    shirt: '#38BDF8',
    hairStyle: 'short',
    beard: true,
  },
  {
    id: 'p2',
    defaultName: '@sara.m_reviews',
    bgA: '#BE185D',
    bgB: '#4C0519',
    skin: '#E8B08A',
    hair: '#1F1612',
    shirt: '#F472B6',
    hairStyle: 'wavy',
  },
  {
    id: 'p3',
    defaultName: '@hamza_tech04',
    bgA: '#047857',
    bgB: '#022C22',
    skin: '#C98E63',
    hair: '#171311',
    shirt: '#34D399',
    hairStyle: 'parted',
    glasses: true,
    beard: true,
  },
  {
    id: 'p4',
    defaultName: '@emma.w_design',
    bgA: '#7C3AED',
    bgB: '#2E1065',
    skin: '#F7D2B8',
    hair: '#92400E',
    shirt: '#C084FC',
    hairStyle: 'bun',
    glasses: true,
  },
  {
    id: 'p5',
    defaultName: '@omar.builds',
    bgA: '#B45309',
    bgB: '#451A03',
    skin: '#A56A43',
    hair: '#111827',
    shirt: '#FBBF24',
    hairStyle: 'cap',
    beard: true,
  },
  {
    id: 'p6',
    defaultName: '@chloe_vlogs',
    bgA: '#0E7490',
    bgB: '#083344',
    skin: '#F5CBB0',
    hair: '#D97706',
    shirt: '#22D3EE',
    hairStyle: 'bob',
  },
  {
    id: 'p7',
    defaultName: '@bilal.craft',
    bgA: '#334155',
    bgB: '#0F172A',
    skin: '#D69E72',
    hair: '#1E1B18',
    shirt: '#60A5FA',
    hairStyle: 'curly',
  },
  {
    id: 'p8',
    defaultName: '@ayesha.notes',
    bgA: '#9D174D',
    bgB: '#3B0764',
    skin: '#E1A982',
    hair: '#1C1917',
    shirt: '#F9A8D4',
    hairStyle: 'hijab',
  },
  {
    id: 'p9',
    defaultName: '@marcus_daily',
    bgA: '#0F766E',
    bgB: '#134E4A',
    skin: '#7C4B2C',
    hair: '#0F0E0E',
    shirt: '#2DD4BF',
    hairStyle: 'short',
    glasses: true,
  },
  {
    id: 'p10',
    defaultName: '@nina_studio',
    bgA: '#C2410C',
    bgB: '#431407',
    skin: '#F2C6A5',
    hair: '#451A03',
    shirt: '#FB923C',
    hairStyle: 'wavy',
  },
  {
    id: 'p11',
    defaultName: '@zain.media',
    bgA: '#4338CA',
    bgB: '#1E1B4B',
    skin: '#C68C61',
    hair: '#141414',
    shirt: '#818CF8',
    hairStyle: 'parted',
  },
  {
    id: 'p12',
    defaultName: '@hannah.b',
    bgA: '#15803D',
    bgB: '#052E16',
    skin: '#F6D5BE',
    hair: '#78350F',
    shirt: '#4ADE80',
    hairStyle: 'bun',
  },
];

export const REVIEW_TEMPLATES: ReviewTemplateMeta[] = [
  {
    id: 'yt-step-up',
    nameEn: 'YouTube Step-Up Stack',
    nameUr: 'یوٹیوب اسٹیپ اپ اسٹیک',
    descEn: 'Comments glide in from the bottom one by one, stepping previous reviews upward.',
    descUr: 'کمنٹس ایک ایک کر کے نیچے سے اوپر کی طرف سٹیپ بائ سٹیپ موو کرتے ہیں۔',
    direction: 'bottom-to-top',
    cardTheme: 'youtube-dark',
    defaultBlurBg: 18,
    defaultDim: 0.36,
    defaultStepInterval: 2.1,
    defaultTransitionSec: 0.55,
    defaultMaxVisible: 4,
    showStars: false,
    showReactions: true,
    spotlightActive: true,
    accent: '#3B82F6',
  },
  {
    id: 'viral-screen-flood',
    nameEn: 'Viral Screen Flood (Fast Full Cover)',
    nameUr: 'وائرل اسکرین فلڈ (تیز مکمل کور)',
    descEn: 'Multiple comments pop in rapidly from every angle until they flood and cover the entire screen.',
    descUr: 'متعدد کمنٹس تیزی سے ہر طرف پاپ ہو کر پوری اسکرین کو بھر دیتے ہیں۔',
    direction: 'screen-flood',
    cardTheme: 'youtube-dark',
    defaultBlurBg: 16,
    defaultDim: 0.34,
    defaultStepInterval: 0.22,
    defaultTransitionSec: 0.28,
    defaultMaxVisible: 18,
    showStars: false,
    showReactions: true,
    spotlightActive: true,
    accent: '#EF4444',
  },
  {
    id: 'rapid-mosaic-wall',
    nameEn: 'Rapid Review Wall (Grid Cover)',
    nameUr: 'تیز ریویو وال (مکمل گرڈ کور)',
    descEn: 'Clean multi-column wall of comments snapping fast across the screen to cover every corner.',
    descUr: 'کمنٹس تیزی سے کالموں میں پاپ ہو کر پوری اسکرین پر ریویو وال بنا دیتے ہیں۔',
    direction: 'screen-grid-fill',
    cardTheme: 'clean-light',
    defaultBlurBg: 18,
    defaultDim: 0.4,
    defaultStepInterval: 0.2,
    defaultTransitionSec: 0.26,
    defaultMaxVisible: 12,
    showStars: true,
    showReactions: true,
    spotlightActive: false,
    accent: '#2563EB',
  },
  {
    id: 'verified-5star',
    nameEn: '5-Star Customer Reviews',
    nameUr: '5 اسٹار کسٹمر ریویوز',
    descEn: 'Crisp editorial review cards with gold star ratings stepping upward smoothly.',
    descUr: 'صاف سفید ریویو کارڈز گولڈ اسٹارز کے ساتھ نیچے سے اوپر چلتے ہیں۔',
    direction: 'bottom-to-top',
    cardTheme: 'five-star-gold',
    defaultBlurBg: 20,
    defaultDim: 0.42,
    defaultStepInterval: 2.3,
    defaultTransitionSec: 0.58,
    defaultMaxVisible: 3,
    showStars: true,
    showReactions: true,
    spotlightActive: true,
    accent: '#F59E0B',
  },
  {
    id: 'shorts-cascade',
    nameEn: 'Shorts Glass Cascade',
    nameUr: 'شارٹس گلاس کاسکیڈ',
    descEn: 'Frosted glass comment bubbles rising swiftly from bottom to top for Reels & Shorts.',
    descUr: 'شفاف گلاس کمنٹس تیزی سے نیچے سے اوپر ابھرتے ہیں (شارٹس اور ریلز اسٹائل)۔',
    direction: 'bottom-to-top',
    cardTheme: 'frosted-glass',
    defaultBlurBg: 16,
    defaultDim: 0.28,
    defaultStepInterval: 1.75,
    defaultTransitionSec: 0.45,
    defaultMaxVisible: 4,
    showStars: false,
    showReactions: true,
    spotlightActive: true,
    accent: '#EC4899',
  },
  {
    id: 'zigzag-debate',
    nameEn: 'Zig-Zag Reaction Feed',
    nameUr: 'زگ زیگ ری ایکشن فیڈ',
    descEn: 'Comments step upward alternating left and right like a viral audience debate.',
    descUr: 'کمنٹس بائیں اور دائیں باری باری آ کر اوپر کی طرف موو کرتے ہیں۔',
    direction: 'alternating',
    cardTheme: 'shorts-translucent',
    defaultBlurBg: 18,
    defaultDim: 0.34,
    defaultStepInterval: 2.0,
    defaultTransitionSec: 0.55,
    defaultMaxVisible: 4,
    showStars: false,
    showReactions: true,
    spotlightActive: true,
    accent: '#8B5CF6',
  },
  {
    id: 'top-drop-feed',
    nameEn: 'Top-Down Drop Feed',
    nameUr: 'اوپر سے نیچے ڈراپ فیڈ',
    descEn: 'Fresh comments drop cleanly from the top edge pushing earlier comments downward.',
    descUr: 'نئے کمنٹس اوپر سے نیچے کی طرف آتے ہیں اور پرانے نیچے سرکتے جاتے ہیں۔',
    direction: 'top-to-bottom',
    cardTheme: 'clean-light',
    defaultBlurBg: 18,
    defaultDim: 0.4,
    defaultStepInterval: 2.1,
    defaultTransitionSec: 0.52,
    defaultMaxVisible: 4,
    showStars: true,
    showReactions: true,
    spotlightActive: true,
    accent: '#0EA5E9',
  },
  {
    id: 'right-to-left-news',
    nameEn: 'Right → Left Carousel',
    nameUr: 'دائیں سے بائیں سلائیڈ',
    descEn: 'Review cards glide step-by-step from the right side across the spotlight to the left.',
    descUr: 'ریویو کارڈز دائیں جانب سے آ کر درمیان میں رک کر بائیں طرف موو کرتے ہیں۔',
    direction: 'right-to-left',
    cardTheme: 'youtube-dark',
    defaultBlurBg: 16,
    defaultDim: 0.35,
    defaultStepInterval: 2.2,
    defaultTransitionSec: 0.58,
    defaultMaxVisible: 3,
    showStars: true,
    showReactions: true,
    spotlightActive: true,
    accent: '#10B981',
  },
  {
    id: 'left-to-right-rail',
    nameEn: 'Left → Right Showcase',
    nameUr: 'بائیں سے دائیں شوکیس',
    descEn: 'Comments slide in horizontally from the left and advance step-by-step toward the right.',
    descUr: 'کمنٹس بائیں جانب سے داخل ہو کر سٹیپ بائ سٹیپ دائیں طرف چلتے ہیں۔',
    direction: 'left-to-right',
    cardTheme: 'frosted-glass',
    defaultBlurBg: 16,
    defaultDim: 0.32,
    defaultStepInterval: 2.2,
    defaultTransitionSec: 0.58,
    defaultMaxVisible: 3,
    showStars: true,
    showReactions: true,
    spotlightActive: true,
    accent: '#06B6D4',
  },
  {
    id: 'diagonal-3d-rise',
    nameEn: 'Diagonal Depth Rise',
    nameUr: 'ترچھا 3D رائز',
    descEn: 'Comments glide diagonally upward with gentle depth tilt and documentary spotlight.',
    descUr: 'کمنٹس ترچھے زاویے سے نیچے سے اوپر کی طرف گہرائی کے ساتھ موو کرتے ہیں۔',
    direction: 'diagonal-up',
    cardTheme: 'youtube-dark',
    defaultBlurBg: 20,
    defaultDim: 0.38,
    defaultStepInterval: 2.1,
    defaultTransitionSec: 0.6,
    defaultMaxVisible: 4,
    showStars: false,
    showReactions: true,
    spotlightActive: true,
    accent: '#6366F1',
  },
  {
    id: 'spotlight-pop-stack',
    nameEn: 'Center Pop Proof Pile',
    nameUr: 'سینٹر پاپ پروف اسٹیک',
    descEn: 'Each review pops right into the center with subtle tilt, stacking over previous proof.',
    descUr: 'ہر ریویو اسکرین کے بیچ میں پاپ ہو کر ایک کے اوپر ایک اسٹیک بنتا ہے۔',
    direction: 'pop-stack',
    cardTheme: 'clean-light',
    defaultBlurBg: 22,
    defaultDim: 0.44,
    defaultStepInterval: 2.0,
    defaultTransitionSec: 0.5,
    defaultMaxVisible: 4,
    showStars: true,
    showReactions: true,
    spotlightActive: true,
    accent: '#F97316',
  },
  {
    id: 'reddit-thread',
    nameEn: 'Forum Thread Upvotes',
    nameUr: 'فورم تھریڈ کمنٹس',
    descEn: 'Community discussion thread with upvote rail stepping upward over blurred footage.',
    descUr: 'کمیونٹی فورم اسٹائل کمنٹس اپ ووٹس کے ساتھ نیچے سے اوپر چلتے ہیں۔',
    direction: 'bottom-to-top',
    cardTheme: 'forum-thread',
    defaultBlurBg: 18,
    defaultDim: 0.42,
    defaultStepInterval: 2.15,
    defaultTransitionSec: 0.52,
    defaultMaxVisible: 4,
    showStars: false,
    showReactions: true,
    spotlightActive: true,
    accent: '#EA580C',
  },
];

export const REVIEW_DIRECTIONS: Array<{
  id: ReviewDirection;
  labelEn: string;
  labelUr: string;
}> = [
  { id: 'bottom-to-top', labelEn: 'Bottom → Top', labelUr: 'نیچے سے اوپر' },
  { id: 'top-to-bottom', labelEn: 'Top → Bottom', labelUr: 'اوپر سے نیچے' },
  { id: 'right-to-left', labelEn: 'Right → Left', labelUr: 'دائیں سے بائیں' },
  { id: 'left-to-right', labelEn: 'Left → Right', labelUr: 'بائیں سے دائیں' },
  { id: 'alternating', labelEn: 'Zig-Zag Up', labelUr: 'زگ زیگ اوپر' },
  { id: 'diagonal-up', labelEn: 'Diagonal Rise', labelUr: 'ترچھا اوپر' },
  { id: 'pop-stack', labelEn: 'Center Pop Stack', labelUr: 'سینٹر پاپ اسٹیک' },
  { id: 'screen-flood', labelEn: 'Fast Screen Flood', labelUr: 'تیز اسکرین فلڈ' },
  { id: 'screen-grid-fill', labelEn: 'Rapid Grid Wall', labelUr: 'تیز گرڈ وال' },
];

export const REVIEW_CARD_THEMES: Array<{
  id: ReviewCardTheme;
  labelEn: string;
  labelUr: string;
  swatch: string;
}> = [
  { id: 'youtube-dark', labelEn: 'YouTube Dark', labelUr: 'یوٹیوب ڈارک', swatch: '#18181B' },
  { id: 'clean-light', labelEn: 'Clean White', labelUr: 'سفید کلین', swatch: '#FFFFFF' },
  { id: 'frosted-glass', labelEn: 'Frosted Glass', labelUr: 'شفاف گلاس', swatch: '#334155' },
  { id: 'five-star-gold', labelEn: '5-Star Gold', labelUr: '5 اسٹار گولڈ', swatch: '#FEF3C7' },
  { id: 'shorts-translucent', labelEn: 'Reels Dark', labelUr: 'ریلز ڈارک', swatch: '#1E1B4B' },
  { id: 'forum-thread', labelEn: 'Forum Thread', labelUr: 'فورم تھریڈ', swatch: '#1E293B' },
];

export const REVIEW_FONT_OPTIONS: ReviewFontFamily[] = [
  'Plus Jakarta Sans',
  'DM Sans',
  'Outfit',
  'Manrope',
  'Noto Nastaliq Urdu',
];

const POSITIVE_EMOJI_ONLY = [
  '🔥🔥🔥',
  '❤️❤️❤️🙌',
  '💯👏🔥',
  '😍✨🔥',
  '👌💯🙌',
  '🤩👏👏👏',
  '🙌🔥💯',
  '❤️🔥😍',
];

const POSITIVE_TEXT_ONLY = [
  'Honestly the most accurate breakdown I have watched all year. Everything matches real-world results.',
  'I was super skeptical before trying it myself, but after three weeks the quality completely blew me away.',
  'Zero fluff, straight to the point. Easily worth every single penny.',
  'Came back after a full month of daily use just to leave this review — still running flawlessly.',
  'Finally a genuine review section where real buyers share what actually happens after week one.',
  'Best decision I made this year, hands down. Build quality is on another level.',
  'Everyone in the comments is saying the exact same thing and for good reason.',
  'Tried three alternatives before this one and nothing even comes close.',
];

const POSITIVE_EMOJI_AND_TEXT = [
  'Absolutely unreal quality, blown away!! 🔥💯',
  '10/10 would buy again without thinking twice 🙌✨',
  'Everyone in the comments is right about this one 😍👏',
  'Mind blown!! Easily the best upgrade this year 🤯🔥',
  'Cleanest design and works right out of the box 👌❤️',
  'Stop scrolling and just get it already 😂🔥',
  'Obsessed with how smooth this turned out 🤩🙌',
  'Literally zero complaints after 2 months 💯✨',
];

const NEGATIVE_EMOJI_ONLY = [
  '👎👎👎',
  '😡🤬',
  '💀😭👎',
  '🗑️💔',
  '🤦‍♂️👎',
  '😒🙄👎',
  '🤡💀',
  '😤❌👎',
];

const NEGATIVE_TEXT_ONLY = [
  'Stopped working properly after just four days. Complete waste of money.',
  'Looks great in the ads, completely disappointing once you actually hold it.',
  'Customer support never even replied to my refund request after two weeks.',
  'Save your money and skip this one. Way too overhyped for what you get.',
  'Broke during the very first week. Quality control is basically nonexistent.',
  'Not even close to what was promised in the launch video.',
  'I genuinely regret buying this and had to send it back immediately.',
  'Feels cheap and glitchy right out of the box. Do not recommend.',
];

const NEGATIVE_EMOJI_AND_TEXT = [
  'Worst purchase I made all year 😡👎',
  'How is anyone actually recommending this?? 💀🗑️',
  'Broke in 3 days flat… absolute scam 🤦‍♂️❌',
  'Total disappointment, returning mine tomorrow 😤💔',
  'Overpriced hype and zero quality 🙄👎',
  'Do NOT fall for the marketing on this one 🚨😡',
  'Mine arrived damaged and support ghosted me 😭👎',
  'Literally unusable after the latest update 🤬💀',
];

const RANDOM_TIME_LABELS = [
  '3 days ago',
  '2 days ago',
  '1 day ago',
  '18 hours ago',
  '9 hours ago',
  '5 hours ago',
  '2 hours ago',
  '45 mins ago',
  '12 mins ago',
];

function shuffleArray<T>(arr: readonly T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Generates a randomized set of Positive or Negative review comments that mixes:
 * - Only emojis
 * - Only text
 * - Both emojis & text
 * Every comment automatically gets a unique persona (blurred DP & blurred name by default).
 */
export function generateRandomReviewComments(
  sentiment: ReviewSentiment,
  count = 8
): ReviewCommentItem[] {
  const emojiPool = shuffleArray(
    sentiment === 'positive' ? POSITIVE_EMOJI_ONLY : NEGATIVE_EMOJI_ONLY
  );
  const textPool = shuffleArray(
    sentiment === 'positive' ? POSITIVE_TEXT_ONLY : NEGATIVE_TEXT_ONLY
  );
  const mixedPool = shuffleArray(
    sentiment === 'positive' ? POSITIVE_EMOJI_AND_TEXT : NEGATIVE_EMOJI_AND_TEXT
  );
  const personas = shuffleArray(AVATAR_PERSONAS);

  // Guarantee all 3 formats appear, then shuffle their sequence randomly
  const formats: ReviewContentFormat[] = [];
  const baseFormats: ReviewContentFormat[] = ['text-only', 'emoji-and-text', 'emoji-only'];
  for (let i = 0; i < count; i++) {
    if (i < 3) {
      formats.push(baseFormats[i]);
    } else {
      const r = Math.random();
      formats.push(r < 0.28 ? 'emoji-only' : r < 0.64 ? 'text-only' : 'emoji-and-text');
    }
  }
  const shuffledFormats = shuffleArray(formats);

  let ei = 0;
  let ti = 0;
  let mi = 0;

  return shuffledFormats.map((fmt, idx) => {
    const persona = personas[idx % personas.length];
    let text = '';
    if (fmt === 'emoji-only') {
      text = emojiPool[ei++ % emojiPool.length];
    } else if (fmt === 'text-only') {
      text = textPool[ti++ % textPool.length];
    } else {
      text = mixedPool[mi++ % mixedPool.length];
    }

    const likesNum =
      idx === 0
        ? `${(1.1 + Math.random() * 2.4).toFixed(1)}K`
        : String(Math.floor(85 + Math.random() * 860));
    const replyNum = Math.floor(3 + Math.random() * 34);
    const rating =
      sentiment === 'positive'
        ? Math.random() < 0.82
          ? 5
          : 4
        : Math.random() < 0.72
          ? 1
          : 2;

    const badge =
      idx === 0
        ? sentiment === 'positive'
          ? 'Top Review'
          : 'Critical'
        : Math.random() < 0.3
          ? sentiment === 'positive'
            ? 'Verified'
            : 'Warning'
          : '';

    return {
      id: `rc-${sentiment}-${Date.now()}-${idx}-${Math.floor(Math.random() * 999)}`,
      avatarId: persona.id,
      authorName: persona.defaultName,
      text,
      timeAgo: RANDOM_TIME_LABELS[idx % RANDOM_TIME_LABELS.length],
      likes: likesNum,
      replies: `${replyNum} replies`,
      rating,
      badge,
      sentiment,
    };
  });
}

export function createDefaultReviewComments(
  sentiment: ReviewSentiment = 'positive'
): ReviewCommentItem[] {
  return generateRandomReviewComments(sentiment, 8);
}

export function createDefaultReviewCommentsConfig(
  aspect: ReviewAspect = '16:9'
): ReviewCommentsConfig {
  const tpl = REVIEW_TEMPLATES[0];
  return {
    aspect,
    templateId: tpl.id,
    direction: tpl.direction,
    cardTheme: tpl.cardTheme,
    fontFamily: 'Plus Jakarta Sans',
    sentimentMode: 'positive',
    bgBlur: tpl.defaultBlurBg,
    bgDim: tpl.defaultDim,
    bgZoom: 1.08,
    transparentBg: false,
    // Both DP and Name are blurred by default as requested
    blurAvatars: true,
    blurNames: true,
    privacyBlurPx: 7,
    stepInterval: tpl.defaultStepInterval,
    transitionSec: tpl.defaultTransitionSec,
    maxVisible: tpl.defaultMaxVisible,
    endHoldSec: 1.8,
    cardScale: 1.0,
    cardGap: 1.0,
    showStars: tpl.showStars,
    showReactions: tpl.showReactions,
    spotlightActive: tpl.spotlightActive,
    cardShadow: true,
    headerTitle: '',
    comments: createDefaultReviewComments('positive'),
  };
}

export function isScreenCoverDirection(direction: ReviewDirection): boolean {
  return direction === 'screen-flood' || direction === 'screen-grid-fill';
}

export function getEffectiveStepCount(config: ReviewCommentsConfig): number {
  const baseCount = Math.max(1, config.comments.length);
  if (isScreenCoverDirection(config.direction)) {
    return Math.max(baseCount, Math.max(6, Math.round(config.maxVisible)));
  }
  return baseCount;
}

export function computeReviewTotalDuration(config: ReviewCommentsConfig): number {
  const count = getEffectiveStepCount(config);
  const hold = isScreenCoverDirection(config.direction)
    ? Math.max(2.0, config.endHoldSec)
    : config.endHoldSec;
  return Math.max(2.5, Number((count * config.stepInterval + hold).toFixed(2)));
}

export function getNextPersonaForIndex(index: number): AvatarPersona {
  return AVATAR_PERSONAS[index % AVATAR_PERSONAS.length];
}
