import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { View, type ViewStyle } from 'react-native';

/**
 * The EverNest logo, drawn as vectors so it is sharp at every size.
 * Symbol: "The Nest", eight soft squares in a ring around one round egg (a nest seen from above).
 * Wordmark: "EverNest" in Outfit SemiBold, outlined. Source files live in /branding.
 */

const SQUARES: [number, number][] = [
  [27.00, 0.00],
  [13.50, 13.50],
  [40.50, 13.50],
  [0.00, 27.00],
  [54.00, 27.00],
  [13.50, 40.50],
  [40.50, 40.50],
  [27.00, 54.00],
];
const SIZE = 10.0, RADIUS = 2.8;
const EGG = { x: 32.00, y: 32.00, r: 5.4 };
const BOX = 64.0;

const WORDMARK = 'M72 0V-703H208V0ZM172 0V-120H561V0ZM172 -301V-417H526V-301ZM172 -583V-703H556V-583Z M797.0 0 584.0 -483H728.0L881.0 -85H810.0L964.0 -483H1103.0L891.0 0Z M1360.0 10Q1284.0 10 1225.0 -22.5Q1166.0 -55 1131.5 -112.0Q1097.0 -169 1097.0 -242Q1097.0 -314 1130.5 -370.5Q1164.0 -427 1222.0 -460.5Q1280.0 -494 1351.0 -494Q1421.0 -494 1474.5 -462.5Q1528.0 -431 1558.5 -376.5Q1589.0 -322 1589.0 -253Q1589.0 -240 1587.5 -226.5Q1586.0 -213 1582.0 -196L1176.0 -195V-293L1521.0 -294L1468.0 -253Q1466.0 -296 1452.5 -325.0Q1439.0 -354 1413.5 -369.5Q1388.0 -385 1351.0 -385Q1312.0 -385 1283.0 -367.5Q1254.0 -350 1238.5 -318.5Q1223.0 -287 1223.0 -244Q1223.0 -200 1239.5 -167.5Q1256.0 -135 1287.0 -117.5Q1318.0 -100 1359.0 -100Q1396.0 -100 1426.0 -112.5Q1456.0 -125 1478.0 -150L1555.0 -73Q1520.0 -32 1469.5 -11.0Q1419.0 10 1360.0 10Z M1650.0 0V-483H1781.0V0ZM1781.0 -267 1730.0 -301Q1739.0 -390 1782.0 -441.5Q1825.0 -493 1906.0 -493Q1941.0 -493 1969.0 -481.5Q1997.0 -470 2020.0 -444L1938.0 -350Q1927.0 -362 1911.5 -368.0Q1896.0 -374 1876.0 -374Q1834.0 -374 1807.5 -347.5Q1781.0 -321 1781.0 -267Z M2078.0 0V-703H2173.0L2214.0 -567V0ZM2564.0 0 2147.0 -540 2173.0 -703 2590.0 -163ZM2564.0 0 2525.0 -132V-703H2662.0V0Z M3002.0 10Q2926.0 10 2867.0 -22.5Q2808.0 -55 2773.5 -112.0Q2739.0 -169 2739.0 -242Q2739.0 -314 2772.5 -370.5Q2806.0 -427 2864.0 -460.5Q2922.0 -494 2993.0 -494Q3063.0 -494 3116.5 -462.5Q3170.0 -431 3200.5 -376.5Q3231.0 -322 3231.0 -253Q3231.0 -240 3229.5 -226.5Q3228.0 -213 3224.0 -196L2818.0 -195V-293L3163.0 -294L3110.0 -253Q3108.0 -296 3094.5 -325.0Q3081.0 -354 3055.5 -369.5Q3030.0 -385 2993.0 -385Q2954.0 -385 2925.0 -367.5Q2896.0 -350 2880.5 -318.5Q2865.0 -287 2865.0 -244Q2865.0 -200 2881.5 -167.5Q2898.0 -135 2929.0 -117.5Q2960.0 -100 3001.0 -100Q3038.0 -100 3068.0 -112.5Q3098.0 -125 3120.0 -150L3197.0 -73Q3162.0 -32 3111.5 -11.0Q3061.0 10 3002.0 10Z M3458.0 11Q3417.0 11 3377.5 0.0Q3338.0 -11 3305.0 -30.5Q3272.0 -50 3248.0 -78L3326.0 -157Q3351.0 -129 3384.0 -115.0Q3417.0 -101 3457.0 -101Q3489.0 -101 3505.5 -110.0Q3522.0 -119 3522.0 -137Q3522.0 -157 3504.5 -168.0Q3487.0 -179 3459.0 -186.5Q3431.0 -194 3400.5 -203.5Q3370.0 -213 3342.0 -228.5Q3314.0 -244 3296.5 -271.5Q3279.0 -299 3279.0 -343Q3279.0 -389 3301.5 -423.0Q3324.0 -457 3366.0 -476.0Q3408.0 -495 3465.0 -495Q3525.0 -495 3573.5 -474.0Q3622.0 -453 3654.0 -411L3575.0 -332Q3553.0 -359 3525.5 -371.0Q3498.0 -383 3466.0 -383Q3437.0 -383 3421.5 -374.0Q3406.0 -365 3406.0 -349Q3406.0 -331 3423.5 -321.0Q3441.0 -311 3469.0 -303.5Q3497.0 -296 3527.5 -286.5Q3558.0 -277 3585.5 -260.0Q3613.0 -243 3630.5 -215.0Q3648.0 -187 3648.0 -143Q3648.0 -72 3597.0 -30.5Q3546.0 11 3458.0 11Z M3787.0 0V-684H3918.0V0ZM3674.0 -368V-483H4031.0V-368Z';
const WX = 72, WY = -703, WW = 3959, WH = 714;

/** Just the nest symbol. `size` is its width and height. The egg is orange unless `eggColor` says otherwise. */
export function NestSymbol({ size = 48, color, eggColor = '#EE6A3C' }: { size?: number; color: string; eggColor?: string }) {
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${BOX} ${BOX}`}>
      {SQUARES.map(([x, y], i) => (
        <Rect key={i} x={x} y={y} width={SIZE} height={SIZE} rx={RADIUS} fill={color} />
      ))}
      <Circle cx={EGG.x} cy={EGG.y} r={EGG.r} fill={eggColor} />
    </Svg>
  );
}

/** The EverNest name. `height` is the height of the capital letters. */
export function Wordmark({ height = 24, color }: { height?: number; color: string }) {
  const width = (height * WW) / WH;
  return (
    <Svg width={width} height={height} viewBox={`${WX} ${WY} ${WW} ${WH}`}>
      <Path d={WORDMARK} fill={color} />
    </Svg>
  );
}

/** Symbol and name together, side by side or stacked. */
export function Logo({
  color,
  eggColor,
  size = 40,
  layout = 'horizontal',
  style,
}: {
  color: string;
  eggColor?: string;
  size?: number;
  layout?: 'horizontal' | 'stacked';
  style?: ViewStyle;
}) {
  const stacked = layout === 'stacked';
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel="EverNest"
      style={[{ flexDirection: stacked ? 'column' : 'row', alignItems: 'center', gap: stacked ? size * 0.3 : size * 0.32 }, style]}
    >
      <NestSymbol size={size} color={color} eggColor={eggColor} />
      <Wordmark height={stacked ? size * 0.36 : size * 0.5} color={color} />
    </View>
  );
}
