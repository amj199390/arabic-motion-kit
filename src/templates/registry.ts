/**
 * React-free list of templates: what the CLI, tests and docs know about each one.
 * The Remotion root (src/Root.tsx) registers the matching compositions.
 */
import type {z} from 'zod';
import type {Format} from './common';
import {kineticCaptionsSchema} from './KineticCaptions/schema';
import {listRevealSchema} from './ListReveal/schema';
import {lowerThirdSchema} from './LowerThird/schema';
import {quoteCardSchema} from './QuoteCard/schema';
import {statCounterSchema} from './StatCounter/schema';
import {titleRevealSchema} from './TitleReveal/schema';

export type TemplateInfo = {
  /** Composition id, used on the command line. */
  readonly id: string;
  readonly title: string;
  readonly titleAr: string;
  readonly description: string;
  readonly schema: z.ZodObject<z.ZodRawShape>;
  readonly defaultFormat: Format;
  /** Can render with a transparent background for use as an overlay. */
  readonly transparentProp: {readonly key: string; readonly value: string} | null;
  /** Example props file in examples/props/. */
  readonly example: string;
};

export const templates: readonly TemplateInfo[] = [
  {
    id: 'TitleReveal',
    title: 'Title reveal',
    titleAr: 'عنوان متحرك',
    description:
      'Kinetic headline: kicker, word-by-word title with *emphasis*, growing accent rule, subtitle.',
    schema: titleRevealSchema,
    defaultFormat: 'landscape',
    transparentProp: null,
    example: 'examples/props/title-reveal.json',
  },
  {
    id: 'LowerThird',
    title: 'Lower third',
    titleAr: 'شريط تعريفي',
    description:
      'Name and role plate that wipes in from the reading side. Renders transparent for your editor.',
    schema: lowerThirdSchema,
    defaultFormat: 'landscape',
    transparentProp: {key: 'background', value: 'transparent'},
    example: 'examples/props/lower-third.json',
  },
  {
    id: 'KineticCaptions',
    title: 'Kinetic captions',
    titleAr: 'ترجمة متحركة',
    description:
      'Word-by-word captions from SRT, VTT or Whisper JSON in six styles (pill, karaoke, underline, color, boxed, reveal).',
    schema: kineticCaptionsSchema,
    defaultFormat: 'portrait',
    transparentProp: {key: 'background', value: 'transparent'},
    example: 'examples/props/kinetic-captions.json',
  },
  {
    id: 'QuoteCard',
    title: 'Quote card',
    titleAr: 'بطاقة اقتباس',
    description: 'Quotation revealed word by word under a large guillemet, with author and source.',
    schema: quoteCardSchema,
    defaultFormat: 'square',
    transparentProp: null,
    example: 'examples/props/quote-card.json',
  },
  {
    id: 'StatCounter',
    title: 'Stat counter',
    titleAr: 'عداد أرقام',
    description:
      'Number that counts up in Arabic-Indic or Latin digits, with optional progress ring.',
    schema: statCounterSchema,
    defaultFormat: 'landscape',
    transparentProp: null,
    example: 'examples/props/stat-counter.json',
  },
  {
    id: 'ListReveal',
    title: 'List reveal',
    titleAr: 'قائمة نقاط',
    description: 'Numbered points that slide in one by one, timed to narration.',
    schema: listRevealSchema,
    defaultFormat: 'portrait',
    transparentProp: null,
    example: 'examples/props/list-reveal.json',
  },
];

export const templateIds = templates.map((t) => t.id);

export const findTemplate = (id: string): TemplateInfo | undefined =>
  templates.find((t) => t.id.toLowerCase() === id.toLowerCase().replace(/[-_\s]/g, '')) ??
  templates.find((t) => t.id.toLowerCase() === id.toLowerCase());
