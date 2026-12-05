/**
 * EverNest home screen widgets (iPhone). Each layout runs in Apple's widget extension, not in
 * the app: it can only use @expo/ui SwiftUI views, gets all its data from props, and can't use
 * anything defined outside its own function. The app fills the props in lib/widgetSync.ts.
 *
 * Not available in Expo Go: only load this file through lib/widgetSync.ts, which checks first.
 */
import { AccessoryWidgetBackground, HStack, Image, Spacer, Text, VStack, ZStack } from '@expo/ui/swift-ui';
import {
  background,
  clipShape,
  clipped,
  containerBackground,
  font,
  foregroundStyle,
  frame,
  lineLimit,
  minimumScaleFactor,
  padding,
  resizable,
  aspectRatio,
  widgetAccentedRenderingMode,
  widgetURL,
} from '@expo/ui/swift-ui/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';

/** Everything the widgets show. Empty strings mean "nothing to show". */
export type NestWidgetProps = {
  /** Child's first name; empty when signed out or no nest yet. */
  name: string;
  /** Big age number, like "08" or "3". Empty when no birthday. */
  ageBig: string;
  /** Unit under the number, like "months", "weeks" or "years". */
  ageUnit: string;
  momentCount: number;
  /** On this day, or the latest moment when nothing happened on this day before. */
  otdLabel: string;
  otdTitle: string;
  otdImage: string;
  otdUrl: string;
  latestTitle: string;
  latestImage: string;
  latestUrl: string;
  next1Title: string;
  next1Hint: string;
  next1Url: string;
  next2Title: string;
  next2Hint: string;
};

export const EMPTY_WIDGET_PROPS: NestWidgetProps = {
  name: '',
  ageBig: '',
  ageUnit: '',
  momentCount: 0,
  otdLabel: '',
  otdTitle: '',
  otdImage: '',
  otdUrl: 'evernest://',
  latestTitle: '',
  latestImage: '',
  latestUrl: 'evernest://',
  next1Title: '',
  next1Hint: '',
  next1Url: 'evernest://add',
  next2Title: '',
  next2Hint: '',
};

/*
 * iOS style notes: system font (SF Pro), 16 pt margins, SF Symbols, and every widget reads
 * env.widgetRenderingMode. In tinted and clear home screens (iOS 18 and 26) the system drops
 * backgrounds and tints content, so colors switch to iOS's own primary/secondary styles and
 * photos stay visible with widgetAccentedRenderingMode.
 */

/** 1. On this day: a past moment's photo filling the widget, with its title on top. */
const OnThisDay = (p: NestWidgetProps, env: WidgetEnvironment) => {
  'widget';
  const tinted = !!env.widgetRenderingMode && env.widgetRenderingMode !== 'fullColor';
  const dark = env.colorScheme === 'dark';
  const ink = tinted ? ({ type: 'hierarchical', style: 'primary' } as const) : dark ? '#F4F5F0' : '#1D1D1B';
  const orange = tinted ? ({ type: 'hierarchical', style: 'secondary' } as const) : '#EE6A3C';
  const paper = dark ? '#161716' : '#F6F7F3';
  const small = env.widgetFamily === 'systemSmall';
  const large = env.widgetFamily === 'systemLarge';
  const fill = [frame({ maxWidth: 100000, maxHeight: 100000 })];

  const header = (
    <HStack spacing={4}>
      <Image systemName="clock.arrow.circlepath" size={11} color={tinted ? undefined : '#EE6A3C'} />
      <Text modifiers={[font({ size: 11, weight: 'bold' }), foregroundStyle(orange)]}>ON THIS DAY</Text>
    </HStack>
  );

  if (!p.name || !p.otdTitle) {
    return (
      <VStack alignment="leading" spacing={4} modifiers={[containerBackground(paper, 'widget'), padding({ all: 16 }), ...fill, widgetURL(p.name ? 'evernest://add' : 'evernest://')]}>
        {header}
        <Spacer />
        <Text modifiers={[font({ size: small ? 15 : 18, weight: 'semibold' }), foregroundStyle(ink)]}>
          {p.name ? `Your first moments with ${p.name} will show up here` : 'Open EverNest to see your memories here'}
        </Text>
      </VStack>
    );
  }

  if (!p.otdImage) {
    return (
      <VStack alignment="leading" spacing={4} modifiers={[containerBackground(paper, 'widget'), padding({ all: 16 }), ...fill, widgetURL(p.otdUrl)]}>
        {header}
        <Spacer />
        <Text modifiers={[font({ size: 13, weight: 'semibold' }), foregroundStyle(orange)]}>{p.otdLabel}</Text>
        <Text modifiers={[font({ size: small ? 17 : 22, weight: 'semibold' }), foregroundStyle(ink), lineLimit(3), minimumScaleFactor(0.8)]}>{p.otdTitle}</Text>
      </VStack>
    );
  }

  return (
    <ZStack modifiers={[containerBackground('#1D1D1B', 'widget'), ...fill, widgetURL(p.otdUrl)]}>
      <Image uiImage={p.otdImage} modifiers={[resizable(), widgetAccentedRenderingMode('fullColor'), aspectRatio({ contentMode: 'fill' }), ...fill, clipped()]} />
      <VStack
        modifiers={[
          ...fill,
          background({ type: 'linearGradient', colors: ['#00000000', '#00000000', '#00000099'], startPoint: { x: 0.5, y: 0 }, endPoint: { x: 0.5, y: 1 } }),
        ]}
      >
        <Spacer />
      </VStack>
      <VStack alignment="leading" spacing={3} modifiers={[padding({ all: small ? 12 : 16 }), frame({ maxWidth: 100000, maxHeight: 100000, alignment: 'bottomLeading' })]}>
        <Text modifiers={[font({ size: 10, weight: 'bold' }), foregroundStyle('#FFFFFF'), padding({ horizontal: 7, vertical: 3 }), background(tinted ? '#FFFFFF33' : '#EE6A3C'), clipShape('capsule')]}>
          {p.otdLabel.toUpperCase()}
        </Text>
        <Text modifiers={[font({ size: small ? 16 : large ? 24 : 20, weight: 'semibold' }), foregroundStyle('#FFFFFF'), lineLimit(2), minimumScaleFactor(0.8)]}>
          {p.otdTitle}
        </Text>
      </VStack>
    </ZStack>
  );
};

/** 2. Age counter: "08 months with Andrea", on ink like the app icon; medium adds the latest photo. Also on the Lock Screen. */
const AgeCounter = (p: NestWidgetProps, env: WidgetEnvironment) => {
  'widget';
  const tinted = !!env.widgetRenderingMode && env.widgetRenderingMode !== 'fullColor';
  const white = tinted ? ({ type: 'hierarchical', style: 'primary' } as const) : '#FFFFFF';
  const orange = tinted ? ({ type: 'hierarchical', style: 'secondary' } as const) : '#EE6A3C';
  const fill = [frame({ maxWidth: 100000, maxHeight: 100000 })];
  const url = widgetURL('evernest://');
  const big = p.ageBig || String(p.momentCount);
  const unit = p.ageBig ? p.ageUnit : p.momentCount === 1 ? 'moment' : 'moments';

  if (env.widgetFamily === 'accessoryInline') {
    return <Text modifiers={[url]}>{p.name ? `${Number(big)} ${unit} with ${p.name}` : 'EverNest'}</Text>;
  }

  if (env.widgetFamily === 'accessoryRectangular') {
    return (
      <VStack alignment="leading" spacing={0} modifiers={[containerBackground('transparent', 'widget'), frame({ maxWidth: 100000, alignment: 'leading' }), url]}>
        <Text modifiers={[font({ size: 13, weight: 'semibold' }), foregroundStyle(({ type: 'hierarchical', style: 'secondary' } as const))]}>EverNest</Text>
        <Text modifiers={[font({ size: 22, weight: 'semibold' }), lineLimit(1), minimumScaleFactor(0.6)]}>{p.name ? `${big} ${unit}` : 'Open the app'}</Text>
        {p.name ? <Text modifiers={[font({ size: 13, weight: 'medium' }), lineLimit(1)]}>with {p.name}</Text> : null}
      </VStack>
    );
  }

  if (!p.name) {
    return (
      <VStack alignment="leading" modifiers={[containerBackground('#1D1D1B', 'widget'), padding({ all: 16 }), ...fill, url]}>
        <Text modifiers={[font({ size: 13, weight: 'bold' }), foregroundStyle(orange)]}>EverNest</Text>
        <Spacer />
        <Text modifiers={[font({ size: 15, weight: 'semibold' }), foregroundStyle(white)]}>Open the app to add your little one</Text>
      </VStack>
    );
  }

  const counter = (
    <VStack alignment="leading" spacing={0}>
      <Text modifiers={[font({ size: 64, weight: 'semibold' }), foregroundStyle(white), minimumScaleFactor(0.5), lineLimit(1)]}>{big}</Text>
      <Text modifiers={[font({ size: 15, weight: 'bold' }), foregroundStyle(orange)]}>{unit}</Text>
      <Text modifiers={[font({ size: 15, weight: 'semibold' }), foregroundStyle(white), lineLimit(1), minimumScaleFactor(0.7)]}>with {p.name}</Text>
    </VStack>
  );

  if (env.widgetFamily === 'systemMedium' && p.latestImage) {
    return (
      <HStack spacing={14} modifiers={[containerBackground('#1D1D1B', 'widget'), padding({ all: 16 }), ...fill, url]}>
        {counter}
        <Spacer />
        <Image uiImage={p.latestImage} modifiers={[resizable(), widgetAccentedRenderingMode('fullColor'), aspectRatio({ contentMode: 'fill' }), frame({ width: 124, height: 124 }), clipShape('roundedRectangle', 18)]} />
      </HStack>
    );
  }

  return (
    <VStack alignment="leading" modifiers={[containerBackground('#1D1D1B', 'widget'), padding({ all: 16 }), ...fill, url]}>
      <Spacer />
      {counter}
    </VStack>
  );
};

/** 3. Quick add: a big orange + that opens straight to adding a moment. Also on the Lock Screen. */
const QuickAdd = (p: NestWidgetProps, env: WidgetEnvironment) => {
  'widget';
  const tinted = !!env.widgetRenderingMode && env.widgetRenderingMode !== 'fullColor';
  const dark = env.colorScheme === 'dark';
  const ink = tinted ? ({ type: 'hierarchical', style: 'primary' } as const) : dark ? '#F4F5F0' : '#1D1D1B';
  const muted = tinted ? ({ type: 'hierarchical', style: 'secondary' } as const) : dark ? '#B1B6AC' : '#5E625B';
  const paper = dark ? '#161716' : '#F6F7F3';
  const url = widgetURL('evernest://add');

  if (env.widgetFamily === 'accessoryCircular') {
    return (
      <ZStack modifiers={[containerBackground('transparent', 'widget'), url]}>
        <AccessoryWidgetBackground />
        <Image systemName="plus" size={24} />
      </ZStack>
    );
  }

  return (
    <VStack alignment="leading" modifiers={[containerBackground(paper, 'widget'), padding({ all: 16 }), frame({ maxWidth: 100000, maxHeight: 100000 }), url]}>
      <ZStack modifiers={[frame({ width: 58, height: 58 }), background(tinted ? ({ type: 'hierarchical', style: 'tertiary' } as const) : '#EE6A3C'), clipShape('circle')]}>
        <Image systemName="plus" size={28} color={tinted ? undefined : '#FFFFFF'} />
      </ZStack>
      <Spacer />
      <Text modifiers={[font({ size: 17, weight: 'semibold' }), foregroundStyle(ink)]}>Add a moment</Text>
      {p.name ? <Text modifiers={[font({ size: 13, weight: 'medium' }), foregroundStyle(muted), lineLimit(1)]}>for {p.name}</Text> : null}
    </VStack>
  );
};

/** 4. Coming up: the next firsts to watch for, based on the child's age. Tapping starts that moment. */
const ComingUp = (p: NestWidgetProps, env: WidgetEnvironment) => {
  'widget';
  const tinted = !!env.widgetRenderingMode && env.widgetRenderingMode !== 'fullColor';
  const dark = env.colorScheme === 'dark';
  const ink = tinted ? ({ type: 'hierarchical', style: 'primary' } as const) : dark ? '#F4F5F0' : '#1D1D1B';
  const muted = tinted ? ({ type: 'hierarchical', style: 'secondary' } as const) : dark ? '#B1B6AC' : '#5E625B';
  const orange = tinted ? ({ type: 'hierarchical', style: 'secondary' } as const) : '#EE6A3C';
  const paper = dark ? '#161716' : '#F6F7F3';
  const card = tinted ? ({ type: 'hierarchical', style: 'quinary' } as const) : dark ? '#202220' : '#FFFFFF';
  const fill = frame({ maxWidth: 100000, maxHeight: 100000, alignment: 'topLeading' });
  const medium = env.widgetFamily === 'systemMedium';

  const header = (
    <HStack spacing={4}>
      <Image systemName="sparkles" size={11} color={tinted ? undefined : '#EE6A3C'} />
      <Text modifiers={[font({ size: 11, weight: 'bold' }), foregroundStyle(orange), lineLimit(1)]}>
        {medium && p.name ? `COMING UP FOR ${p.name.toUpperCase()}` : 'COMING UP'}
      </Text>
    </HStack>
  );

  if (!p.next1Title) {
    return (
      <VStack alignment="leading" spacing={4} modifiers={[containerBackground(paper, 'widget'), padding({ all: 16 }), fill, widgetURL('evernest://')]}>
        {header}
        <Spacer />
        <Text modifiers={[font({ size: 15, weight: 'semibold' }), foregroundStyle(ink)]}>
          {p.name ? `Add ${p.name}'s birthday in EverNest to see what's next` : 'Open EverNest to see what’s next'}
        </Text>
      </VStack>
    );
  }

  if (medium) {
    return (
      <VStack alignment="leading" spacing={8} modifiers={[containerBackground(paper, 'widget'), padding({ all: 16 }), fill, widgetURL(p.next1Url)]}>
        {header}
        <HStack spacing={10}>
          <VStack alignment="leading" spacing={2} modifiers={[padding({ all: 12 }), frame({ maxWidth: 100000, maxHeight: 100000, alignment: 'topLeading' }), background(card), clipShape('roundedRectangle', 16)]}>
            <Text modifiers={[font({ size: 16, weight: 'semibold' }), foregroundStyle(ink), lineLimit(2)]}>{p.next1Title}</Text>
            <Text modifiers={[font({ size: 12, weight: 'medium' }), foregroundStyle(muted), lineLimit(3)]}>{p.next1Hint}</Text>
          </VStack>
          {p.next2Title ? (
            <VStack alignment="leading" spacing={2} modifiers={[padding({ all: 12 }), frame({ maxWidth: 100000, maxHeight: 100000, alignment: 'topLeading' }), background(card), clipShape('roundedRectangle', 16)]}>
              <Text modifiers={[font({ size: 16, weight: 'semibold' }), foregroundStyle(ink), lineLimit(2)]}>{p.next2Title}</Text>
              <Text modifiers={[font({ size: 12, weight: 'medium' }), foregroundStyle(muted), lineLimit(3)]}>{p.next2Hint}</Text>
            </VStack>
          ) : null}
        </HStack>
      </VStack>
    );
  }

  return (
    <VStack alignment="leading" spacing={4} modifiers={[containerBackground(paper, 'widget'), padding({ all: 16 }), fill, widgetURL(p.next1Url)]}>
      {header}
      <Spacer />
      <Text modifiers={[font({ size: 18, weight: 'semibold' }), foregroundStyle(ink), lineLimit(2), minimumScaleFactor(0.8)]}>{p.next1Title}</Text>
      <Text modifiers={[font({ size: 12, weight: 'medium' }), foregroundStyle(muted), lineLimit(2)]}>{p.next1Hint}</Text>
    </VStack>
  );
};

export const OnThisDayWidget = createWidget('OnThisDay', OnThisDay, EMPTY_WIDGET_PROPS);
export const AgeCounterWidget = createWidget('AgeCounter', AgeCounter, EMPTY_WIDGET_PROPS);
export const QuickAddWidget = createWidget('QuickAdd', QuickAdd, EMPTY_WIDGET_PROPS);
export const ComingUpWidget = createWidget('ComingUp', ComingUp, EMPTY_WIDGET_PROPS);
export const ALL_WIDGETS = [OnThisDayWidget, AgeCounterWidget, QuickAddWidget, ComingUpWidget];
