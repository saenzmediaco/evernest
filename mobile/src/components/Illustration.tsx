import Svg, { Circle, Ellipse, G, Path, Rect, Text as SvgText } from 'react-native-svg';
import { View, type StyleProp, type ViewStyle } from 'react-native';

/**
 * Cut-paper illustrations: flat shapes in the moment colors, no outlines.
 * Drawn on a 120 x 120 box. Add a new one by adding a key to ART.
 */
const OR = '#F06455';
const SUN = '#FFC94D';
const SKY = '#8EC3F2';
const SAGE = '#9ED089';
const LAV = '#C9B2F5';
const PEACH = '#FFA77A';
const W = '#FFFFFF';
const SHADOW = 'rgba(29,29,27,0.08)';

const TINT = { sun: '#FFF3D3', sky: '#E4F1FD', sage: '#EAF6E3', peach: '#FFEADF', lav: '#F1EBFD' } as const;

type Art = { tint: keyof typeof TINT; draw: () => React.ReactNode };

const ART = {
  blocks: {
    tint: 'sage',
    draw: () => (
      <>
        <Rect x={22} y={66} width={34} height={34} rx={6} fill={SKY} transform="rotate(-3 39 83)" />
        <Rect x={62} y={66} width={34} height={34} rx={6} fill={SUN} transform="rotate(4 79 83)" />
        <Rect x={42} y={28} width={34} height={34} rx={6} fill={OR} transform="rotate(9 59 45)" />
        <Circle cx={79} cy={83} r={7} fill={W} />
        <Path d="M32 92 L39 74 L46 92Z" fill={W} />
      </>
    ),
  },
  ball: {
    tint: 'sky',
    draw: () => (
      <>
        <Ellipse cx={60} cy={102} rx={30} ry={5} fill={SHADOW} />
        <Circle cx={60} cy={58} r={36} fill={OR} />
        <Path d="M24 58 A36 36 0 0 1 60 22 L60 58Z" fill={SUN} />
        <Path d="M60 58 L96 58 A36 36 0 0 1 60 94Z" fill={SKY} />
        <Circle cx={60} cy={58} r={8} fill={W} />
      </>
    ),
  },
  book: {
    tint: 'sun',
    draw: () => (
      <>
        <Path d="M60 42 C46 33 30 33 18 37 L18 90 C30 86 46 87 60 96 Z" fill={SAGE} />
        <Path d="M60 42 C74 33 90 33 102 37 L102 90 C90 86 74 87 60 96 Z" fill={SUN} />
        <Circle cx={38} cy={60} r={8} fill={OR} />
        <Path d="M72 56 h20 M72 66 h16 M72 76 h18" stroke={W} strokeWidth={4} strokeLinecap="round" />
      </>
    ),
  },
  bubbles: {
    tint: 'lav',
    draw: () => (
      <>
        <Circle cx={68} cy={46} r={24} fill={SKY} />
        <Circle cx={36} cy={74} r={15} fill={LAV} />
        <Circle cx={82} cy={88} r={10} fill={SUN} />
        <Circle cx={42} cy={34} r={6} fill={OR} />
        <Path d="M56 36 a14 14 0 0 1 10 -8" stroke={W} strokeWidth={4} strokeLinecap="round" fill="none" />
      </>
    ),
  },
  drum: {
    tint: 'peach',
    draw: () => (
      <>
        <Path d="M28 56 L28 86 C28 96 92 96 92 86 L92 56Z" fill={OR} />
        <Ellipse cx={60} cy={56} rx={32} ry={11} fill={SUN} />
        <Path d="M32 66 L44 86 L56 66 L68 86 L80 66 L88 80" stroke={W} strokeWidth={3.5} strokeLinejoin="round" strokeLinecap="round" fill="none" />
        <Rect x={68} y={20} width={6} height={34} rx={3} fill={SKY} transform="rotate(28 71 37)" />
        <Circle cx={84} cy={22} r={7} fill={SKY} />
      </>
    ),
  },
  music: {
    tint: 'lav',
    draw: () => (
      <>
        <Rect x={50} y={28} width={7} height={52} rx={3} fill={LAV} />
        <Rect x={50} y={26} width={36} height={14} rx={5} fill={LAV} transform="rotate(-10 68 33)" />
        <Rect x={79} y={22} width={7} height={50} rx={3} fill={LAV} />
        <Ellipse cx={44} cy={82} rx={13} ry={10} fill={OR} />
        <Ellipse cx={74} cy={74} rx={13} ry={10} fill={SUN} />
        <Circle cx={26} cy={40} r={5} fill={SKY} />
        <Circle cx={98} cy={92} r={4} fill={SAGE} />
      </>
    ),
  },
  chat: {
    tint: 'sky',
    draw: () => (
      <>
        <Rect x={16} y={28} width={58} height={40} rx={20} fill={SKY} />
        <Path d="M28 62 L22 78 L42 66Z" fill={SKY} />
        <Rect x={50} y={56} width={54} height={36} rx={18} fill={PEACH} />
        <Path d="M92 86 L98 100 L80 90Z" fill={PEACH} />
        <Circle cx={34} cy={48} r={4} fill={W} />
        <Circle cx={46} cy={48} r={4} fill={W} />
        <Circle cx={58} cy={48} r={4} fill={W} />
        <Path d="M66 74 h22" stroke={W} strokeWidth={4} strokeLinecap="round" />
      </>
    ),
  },
  mirror: {
    tint: 'lav',
    draw: () => (
      <>
        <Rect x={54} y={78} width={12} height={30} rx={6} fill={OR} />
        <Ellipse cx={60} cy={52} rx={30} ry={34} fill={LAV} />
        <Ellipse cx={60} cy={52} rx={21} ry={25} fill={SKY} />
        <Path d="M48 40 a14 14 0 0 1 9 -9" stroke={W} strokeWidth={4} strokeLinecap="round" fill="none" />
        <Circle cx={96} cy={26} r={5} fill={SUN} />
      </>
    ),
  },
  rattle: {
    tint: 'sun',
    draw: () => (
      <>
        <Rect x={57} y={60} width={10} height={44} rx={5} fill={OR} transform="rotate(-20 62 82)" />
        <Circle cx={52} cy={44} r={26} fill={SUN} />
        <Circle cx={44} cy={38} r={5} fill={W} />
        <Circle cx={58} cy={50} r={5} fill={W} />
        <Circle cx={60} cy={34} r={4} fill={W} />
        <Path d="M86 30 q8 6 0 14 M94 24 q12 12 0 26" stroke={SKY} strokeWidth={4} strokeLinecap="round" fill="none" />
      </>
    ),
  },
  peekaboo: {
    tint: 'peach',
    draw: () => (
      <>
        <Circle cx={60} cy={60} r={32} fill={PEACH} />
        <Circle cx={49} cy={56} r={4} fill="#1D1D1B" />
        <Circle cx={71} cy={56} r={4} fill="#1D1D1B" />
        <Path d="M22 72 C34 64 46 76 60 68 C74 60 86 74 98 66 L100 104 L20 104Z" fill={SKY} />
        <Circle cx={36} cy={88} r={4} fill={W} />
        <Circle cx={62} cy={92} r={4} fill={W} />
        <Circle cx={86} cy={86} r={4} fill={W} />
      </>
    ),
  },
  tree: {
    tint: 'sage',
    draw: () => (
      <>
        <Circle cx={92} cy={28} r={10} fill={SUN} />
        <Rect x={55} y={66} width={10} height={36} rx={4} fill={PEACH} />
        <Circle cx={60} cy={52} r={26} fill={SAGE} />
        <Circle cx={42} cy={64} r={14} fill={SAGE} />
        <Circle cx={78} cy={64} r={14} fill={SAGE} />
        <Rect x={14} y={100} width={92} height={6} rx={3} fill={SAGE} opacity={0.6} />
      </>
    ),
  },
  crayons: {
    tint: 'sun',
    draw: () => (
      <>
        <G transform="rotate(-16 40 64)">
          <Rect x={32} y={44} width={14} height={50} rx={3} fill={SKY} />
          <Path d="M32 44 L39 28 L46 44Z" fill={SKY} />
        </G>
        <G transform="rotate(4 60 60)">
          <Rect x={53} y={40} width={14} height={54} rx={3} fill={OR} />
          <Path d="M53 40 L60 24 L67 40Z" fill={OR} />
        </G>
        <G transform="rotate(20 80 64)">
          <Rect x={73} y={44} width={14} height={50} rx={3} fill={SAGE} />
          <Path d="M73 44 L80 28 L87 44Z" fill={SAGE} />
        </G>
        <Path d="M20 104 C40 96 60 108 100 100" stroke={LAV} strokeWidth={5} strokeLinecap="round" fill="none" />
      </>
    ),
  },
  shapes: {
    tint: 'sky',
    draw: () => (
      <>
        <Rect x={18} y={60} width={36} height={36} rx={7} fill={SUN} />
        <Circle cx={84} cy={78} r={19} fill={OR} />
        <Path d="M60 22 L82 58 L38 58Z" fill={SKY} />
        <Circle cx={36} cy={78} r={7} fill={W} />
      </>
    ),
  },
  box: {
    tint: 'peach',
    draw: () => (
      <>
        <Rect x={24} y={50} width={72} height={52} rx={5} fill={PEACH} />
        <Path d="M24 50 L12 34 L58 34 L60 50Z" fill={OR} />
        <Path d="M96 50 L108 34 L62 34 L60 50Z" fill={SUN} />
        <Rect x={42} y={64} width={36} height={22} rx={4} fill={W} opacity={0.85} />
        <Circle cx={40} cy={102} r={9} fill={SKY} />
        <Circle cx={80} cy={102} r={9} fill={SKY} />
      </>
    ),
  },
  hat: {
    tint: 'lav',
    draw: () => (
      <>
        <Ellipse cx={60} cy={84} rx={46} ry={12} fill={SUN} />
        <Path d="M34 82 C34 50 42 40 60 40 C78 40 86 50 86 82Z" fill={LAV} />
        <Rect x={34} y={70} width={52} height={9} fill={OR} />
        <Circle cx={80} cy={38} r={9} fill={PEACH} />
      </>
    ),
  },
  bucket: {
    tint: 'sun',
    draw: () => (
      <>
        <Path d="M26 50 L34 98 L74 98 L82 50Z" fill={SKY} />
        <Rect x={22} y={44} width={64} height={10} rx={5} fill={OR} />
        <Path d="M30 46 C30 20 78 20 78 46" stroke={OR} strokeWidth={4} fill="none" />
        <Rect x={90} y={40} width={6} height={42} rx={3} fill={SAGE} transform="rotate(16 93 61)" />
        <Path d="M88 80 C80 92 94 104 104 96 C110 90 102 78 94 78Z" fill={SAGE} />
        <Ellipse cx={54} cy={104} rx={40} ry={5} fill={SUN} />
      </>
    ),
  },
  dough: {
    tint: 'sage',
    draw: () => (
      <>
        <Path d="M18 86 C18 66 38 60 52 66 C62 54 86 56 92 70 C106 72 106 96 90 98 L26 98 C18 98 16 92 18 86Z" fill={LAV} />
        <Circle cx={44} cy={42} r={14} fill={OR} />
        <Path d="M70 30 C80 22 96 30 92 44 C88 56 70 54 68 44 C67 38 68 33 70 30Z" fill={SUN} />
        <Circle cx={46} cy={82} r={4} fill={W} />
        <Circle cx={64} cy={78} r={4} fill={W} />
      </>
    ),
  },
  count: {
    tint: 'peach',
    draw: () => (
      <>
        <SvgText x={14} y={88} fontSize={50} fontWeight="700" fill={OR}>1</SvgText>
        <SvgText x={44} y={78} fontSize={50} fontWeight="700" fill={SKY}>2</SvgText>
        <SvgText x={78} y={92} fontSize={50} fontWeight="700" fill={SAGE}>3</SvgText>
        <Circle cx={30} cy={30} r={5} fill={SUN} />
      </>
    ),
  },
  heart: {
    tint: 'peach',
    draw: () => (
      <>
        <Path d="M60 98 C30 78 16 62 16 46 C16 32 26 24 38 24 C48 24 56 30 60 38 C64 30 72 24 82 24 C94 24 104 32 104 46 C104 62 90 78 60 98Z" fill={OR} />
        <Path d="M86 28 C80 22 72 26 72 32 C72 40 86 46 86 46 C86 46 100 40 100 32 C100 26 92 22 86 28Z" fill={SUN} />
        <Path d="M36 46 a10 10 0 0 1 8 -8" stroke={W} strokeWidth={4} strokeLinecap="round" fill="none" />
      </>
    ),
  },
  kitchen: {
    tint: 'sky',
    draw: () => (
      <>
        <Ellipse cx={58} cy={64} rx={36} ry={12} fill={SUN} />
        <Path d="M22 64 C22 92 94 92 94 64Z" fill={OR} />
        <Rect x={92} y={60} width={22} height={8} rx={4} fill={OR} />
        <Rect x={50} y={18} width={8} height={42} rx={4} fill={SKY} transform="rotate(20 54 39)" />
        <Ellipse cx={46} cy={20} rx={9} ry={12} fill={SKY} transform="rotate(20 46 20)" />
      </>
    ),
  },
  envelope: {
    tint: 'peach',
    draw: () => (
      <>
        <Rect x={16} y={34} width={88} height={60} rx={8} fill={SUN} />
        <Path d="M16 42 L60 72 L104 42 L104 42 C104 38 101 34 96 34 L24 34 C19 34 16 38 16 42Z" fill={OR} />
        <Path d="M60 64 C50 56 46 50 50 46 C53 43 58 45 60 48 C62 45 67 43 70 46 C74 50 70 56 60 64Z" fill={W} />
      </>
    ),
  },
  camera: {
    tint: 'sky',
    draw: () => (
      <>
        <Rect x={16} y={38} width={88} height={58} rx={12} fill={SKY} />
        <Rect x={40} y={28} width={28} height={14} rx={4} fill={SKY} />
        <Circle cx={60} cy={67} r={20} fill={OR} />
        <Circle cx={60} cy={67} r={9} fill={W} />
        <Circle cx={90} cy={50} r={5} fill={SUN} />
      </>
    ),
  },
} satisfies Record<string, Art>;

export type ArtName = keyof typeof ART;

export function Illustration({ name, size = 84, tinted = true, style }: { name: ArtName; size?: number; tinted?: boolean; style?: StyleProp<ViewStyle> }) {
  const art: Art = ART[name] ?? ART.blocks;
  return (
    <View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={[tinted && { backgroundColor: TINT[art.tint], borderRadius: 16, alignItems: 'center', justifyContent: 'center' }, style]}
    >
      <Svg width={size} height={size} viewBox="0 0 120 120">
        {art.draw()}
      </Svg>
    </View>
  );
}
