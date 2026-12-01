import React from 'react';
import {Composition, Folder} from 'remotion';
import {withSafeAreaGuides} from './components/SafeAreaGuides';
import './theme/fonts';
import {KineticCaptions} from './templates/KineticCaptions/KineticCaptions';
import {
  calculateKineticCaptionsMetadata,
  kineticCaptionsSchema,
} from './templates/KineticCaptions/schema';
import {ListReveal} from './templates/ListReveal/ListReveal';
import {calculateListRevealMetadata, listRevealSchema} from './templates/ListReveal/schema';
import {LowerThird} from './templates/LowerThird/LowerThird';
import {calculateLowerThirdMetadata, lowerThirdSchema} from './templates/LowerThird/schema';
import {QuoteCard} from './templates/QuoteCard/QuoteCard';
import {calculateQuoteCardMetadata, quoteCardSchema} from './templates/QuoteCard/schema';
import {StatCounter} from './templates/StatCounter/StatCounter';
import {calculateStatCounterMetadata, statCounterSchema} from './templates/StatCounter/schema';
import {TitleReveal} from './templates/TitleReveal/TitleReveal';
import {calculateTitleRevealMetadata, titleRevealSchema} from './templates/TitleReveal/schema';

/** Each template, with the optional safe-area overlay (amk still --guides). */
const TitleRevealWithGuides = withSafeAreaGuides(TitleReveal);
const QuoteCardWithGuides = withSafeAreaGuides(QuoteCard);
const LowerThirdWithGuides = withSafeAreaGuides(LowerThird);
const KineticCaptionsWithGuides = withSafeAreaGuides(KineticCaptions);
const StatCounterWithGuides = withSafeAreaGuides(StatCounter);
const ListRevealWithGuides = withSafeAreaGuides(ListReveal);

/**
 * Every template is one composition. Width, height and duration come from
 * `calculateMetadata`, driven by the `format` prop and the content, so the
 * values below are only placeholders.
 */
export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Folder name="Titles">
        <Composition
          id="TitleReveal"
          component={TitleRevealWithGuides}
          schema={titleRevealSchema}
          calculateMetadata={calculateTitleRevealMetadata}
          durationInFrames={150}
          fps={30}
          width={1920}
          height={1080}
          defaultProps={{
            format: 'landscape' as const,
            theme: 'midnight' as const,
            kicker: 'الحلقة ١',
            title: 'اصنع *فيديو عربيًا* احترافيًا بسطر واحد',
            subtitle: 'قوالب حركة مفتوحة المصدر تُكتب من اليمين إلى اليسار',
            align: 'center' as const,
            animation: 'words' as const,
            pattern: true,
            holdSeconds: 2.5,
          }}
        />
        <Composition
          id="QuoteCard"
          component={QuoteCardWithGuides}
          schema={quoteCardSchema}
          calculateMetadata={calculateQuoteCardMetadata}
          durationInFrames={150}
          fps={30}
          width={1080}
          height={1080}
          defaultProps={{
            format: 'square' as const,
            theme: 'sand' as const,
            quote: 'من جدَّ وجد، ومن زرع *حصد*.',
            author: 'مثل عربي',
            source: '',
            pattern: true,
            holdSeconds: 2.5,
          }}
        />
      </Folder>
      <Folder name="Overlays">
        <Composition
          id="LowerThird"
          component={LowerThirdWithGuides}
          schema={lowerThirdSchema}
          calculateMetadata={calculateLowerThirdMetadata}
          durationInFrames={150}
          fps={30}
          width={1920}
          height={1080}
          defaultProps={{
            format: 'landscape' as const,
            theme: 'midnight' as const,
            name: 'سارة المنصوري',
            role: 'مصممة موشن جرافيك · الدار البيضاء',
            position: 'auto' as const,
            background: 'theme' as const,
            holdSeconds: 3,
          }}
        />
        <Composition
          id="KineticCaptions"
          component={KineticCaptionsWithGuides}
          schema={kineticCaptionsSchema}
          calculateMetadata={calculateKineticCaptionsMetadata}
          durationInFrames={210}
          fps={30}
          width={1080}
          height={1920}
          defaultProps={{
            format: 'portrait' as const,
            theme: 'midnight' as const,
            style: 'pill' as const,
            position: 'bottom' as const,
            maxWordsPerPage: 4,
            maxCharsPerPage: 26,
            background: 'theme' as const,
            videoSrc: '',
            audioSrc: '',
            tailSeconds: 0.6,
            captions: [
              {
                text: 'مرحبًا',
                startMs: 0,
                endMs: 450,
                timestampMs: 225,
                confidence: null,
              },
              {
                text: ' بكم',
                startMs: 450,
                endMs: 800,
                timestampMs: 625,
                confidence: null,
              },
              {
                text: ' في',
                startMs: 800,
                endMs: 1000,
                timestampMs: 900,
                confidence: null,
              },
              {
                text: ' عُدّة',
                startMs: 1000,
                endMs: 1450,
                timestampMs: 1225,
                confidence: null,
              },
              {
                text: ' الحركة',
                startMs: 1450,
                endMs: 1950,
                timestampMs: 1700,
                confidence: null,
              },
              {
                text: ' العربية.',
                startMs: 1950,
                endMs: 2600,
                timestampMs: 2275,
                confidence: null,
              },
              {
                text: ' اكتب',
                startMs: 2900,
                endMs: 3250,
                timestampMs: 3075,
                confidence: null,
              },
              {
                text: ' نصّك،',
                startMs: 3250,
                endMs: 3700,
                timestampMs: 3475,
                confidence: null,
              },
              {
                text: ' واختر',
                startMs: 3800,
                endMs: 4200,
                timestampMs: 4000,
                confidence: null,
              },
              {
                text: ' القالب،',
                startMs: 4200,
                endMs: 4750,
                timestampMs: 4475,
                confidence: null,
              },
              {
                text: ' ودع',
                startMs: 4850,
                endMs: 5100,
                timestampMs: 4975,
                confidence: null,
              },
              {
                text: ' الحاسوب',
                startMs: 5100,
                endMs: 5600,
                timestampMs: 5350,
                confidence: null,
              },
              {
                text: ' يُكمل',
                startMs: 5600,
                endMs: 5950,
                timestampMs: 5775,
                confidence: null,
              },
              {
                text: ' الباقي.',
                startMs: 5950,
                endMs: 6600,
                timestampMs: 6275,
                confidence: null,
              },
            ],
          }}
        />
      </Folder>
      <Folder name="Data">
        <Composition
          id="StatCounter"
          component={StatCounterWithGuides}
          schema={statCounterSchema}
          calculateMetadata={calculateStatCounterMetadata}
          durationInFrames={150}
          fps={30}
          width={1920}
          height={1080}
          defaultProps={{
            format: 'landscape' as const,
            theme: 'emerald' as const,
            value: 75,
            from: 0,
            decimals: 0,
            prefix: '',
            suffix: '٪',
            label: 'نسبة إنجاز المشروع',
            note: 'رقم توضيحي للمثال',
            digits: 'arabic' as const,
            ring: true,
            ringMax: 100,
            countSeconds: 2,
            holdSeconds: 2,
          }}
        />
        <Composition
          id="ListReveal"
          component={ListRevealWithGuides}
          schema={listRevealSchema}
          calculateMetadata={calculateListRevealMetadata}
          durationInFrames={180}
          fps={30}
          width={1080}
          height={1920}
          defaultProps={{
            format: 'portrait' as const,
            theme: 'ink' as const,
            title: 'ثلاث نصائح *لفيديو أوضح*',
            items: ['جملة قصيرة لكل مشهد', 'أبعِد النص عن حواف الشاشة', 'لون واحد فقط للتأكيد'],
            numbering: 'arabic' as const,
            itemSeconds: 0.9,
            holdSeconds: 2.5,
          }}
        />
      </Folder>
    </>
  );
};
