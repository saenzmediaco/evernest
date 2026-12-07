import Svg, { G, Path } from 'react-native-svg';
import { View, type ViewStyle } from 'react-native';

/**
 * The EverNest logo, drawn as vectors so it is sharp at every size.
 * Symbol: "Crossing ribbons", four thin curved ribbons that cross like a woven nest
 * (coral, soft coral, blue, teal from top to bottom).
 * Wordmark: "EverNest" in Poppins SemiBold, outlined. Source files live in /branding.
 */

const RIBBONS = [
  { d: 'M12,56.0 C14,74.0 30,82.0 50,82.0 C70,82.0 86,74.0 88,56.0', rotate: -6, cx: 50, cy: 70 },
  { d: 'M12,61.4 C14,83.0 30,91.0 50,91.0 C70,91.0 86,83.0 88,61.4', rotate: 6, cx: 50, cy: 79 },
  { d: 'M12,66.8 C14,92.0 30,100.0 50,100.0 C70,100.0 86,92.0 88,66.8', rotate: -6, cx: 50, cy: 88 },
  { d: 'M12,72.2 C14,101.0 30,109.0 50,109.0 C70,109.0 86,101.0 88,72.2', rotate: 6, cx: 50, cy: 97 },
];
export const RIBBON_COLORS = ["#F06455", "#E9A18C", "#536ACB", "#36A99A"];
const BOX = 100;
const FIT = 'translate(-6.956 -41.587) scale(1.13486)';
/** Empty space above and below the ribbons inside the square box, as a share of its size. */
const TOP = 0.1516;

const WORDMARK = 'M209 -585V-410H444V-299H209V-114H474V0H69V-699H474V-585Z M822.0 -129 962.0 -554H1111.0L906.0 0H736.0L532.0 -554H682.0Z M1691.0 -235H1286.0Q1291.0 -175 1328.0 -141.0Q1365.0 -107 1419.0 -107Q1497.0 -107 1530.0 -174H1681.0Q1657.0 -94 1589.0 -42.5Q1521.0 9 1422.0 9Q1342.0 9 1278.5 -26.5Q1215.0 -62 1179.5 -127.0Q1144.0 -192 1144.0 -277Q1144.0 -363 1179.0 -428.0Q1214.0 -493 1277.0 -528.0Q1340.0 -563 1422.0 -563Q1501.0 -563 1563.5 -529.0Q1626.0 -495 1660.5 -432.5Q1695.0 -370 1695.0 -289Q1695.0 -259 1691.0 -235ZM1550.0 -329Q1549.0 -383 1511.0 -415.5Q1473.0 -448 1418.0 -448Q1366.0 -448 1330.5 -416.5Q1295.0 -385 1287.0 -329Z M2097.0 -562V-415H2060.0Q1994.0 -415 1960.5 -384.0Q1927.0 -353 1927.0 -276V0H1787.0V-554H1927.0V-468Q1954.0 -512 1997.5 -537.0Q2041.0 -562 2097.0 -562Z M2778.0 0H2638.0L2321.0 -479V0H2181.0V-699H2321.0L2638.0 -219V-699H2778.0Z M3417.0 -235H3012.0Q3017.0 -175 3054.0 -141.0Q3091.0 -107 3145.0 -107Q3223.0 -107 3256.0 -174H3407.0Q3383.0 -94 3315.0 -42.5Q3247.0 9 3148.0 9Q3068.0 9 3004.5 -26.5Q2941.0 -62 2905.5 -127.0Q2870.0 -192 2870.0 -277Q2870.0 -363 2905.0 -428.0Q2940.0 -493 3003.0 -528.0Q3066.0 -563 3148.0 -563Q3227.0 -563 3289.5 -529.0Q3352.0 -495 3386.5 -432.5Q3421.0 -370 3421.0 -289Q3421.0 -259 3417.0 -235ZM3276.0 -329Q3275.0 -383 3237.0 -415.5Q3199.0 -448 3144.0 -448Q3092.0 -448 3056.5 -416.5Q3021.0 -385 3013.0 -329Z M3483.0 -175H3624.0Q3628.0 -143 3655.5 -122.0Q3683.0 -101 3724.0 -101Q3764.0 -101 3786.5 -117.0Q3809.0 -133 3809.0 -158Q3809.0 -185 3781.5 -198.5Q3754.0 -212 3694.0 -228Q3632.0 -243 3592.5 -259.0Q3553.0 -275 3524.5 -308.0Q3496.0 -341 3496.0 -397Q3496.0 -443 3522.5 -481.0Q3549.0 -519 3598.5 -541.0Q3648.0 -563 3715.0 -563Q3814.0 -563 3873.0 -513.5Q3932.0 -464 3938.0 -380H3804.0Q3801.0 -413 3776.5 -432.5Q3752.0 -452 3711.0 -452Q3673.0 -452 3652.5 -438.0Q3632.0 -424 3632.0 -399Q3632.0 -371 3660.0 -356.5Q3688.0 -342 3747.0 -327Q3807.0 -312 3846.0 -296.0Q3885.0 -280 3913.5 -246.5Q3942.0 -213 3943.0 -158Q3943.0 -110 3916.5 -72.0Q3890.0 -34 3840.5 -12.5Q3791.0 9 3725.0 9Q3657.0 9 3603.0 -15.5Q3549.0 -40 3517.5 -82.0Q3486.0 -124 3483.0 -175Z M4211.0 -439V-171Q4211.0 -143 4224.5 -130.5Q4238.0 -118 4270.0 -118H4335.0V0H4247.0Q4070.0 0 4070.0 -172V-439H4004.0V-554H4070.0V-691H4211.0V-554H4335.0V-439Z';
const WX = 69, WY = -699, WW = 4266.0, WH = 708, CAP = 701;

/**
 * Just the symbol, in a square of `size`. Four colors by default; pass `color` for a one-color version.
 * Ribbons get a little thicker at small sizes so they stay visible.
 */
export function NestSymbol({ size = 48, color, crop = false }: { size?: number; color?: string; crop?: boolean }) {
  const stroke = Math.min(6.5, Math.max(4.2, (1.3 * BOX) / size));
  const h = crop ? size * (1 - 2 * TOP) : size;
  const vb = crop ? `0 ${BOX * TOP} ${BOX} ${BOX * (1 - 2 * TOP)}` : `0 0 ${BOX} ${BOX}`;
  return (
    <Svg width={size} height={h} viewBox={vb}>
      <G transform={FIT}>
        {RIBBONS.map((r, i) => (
          <Path
            key={i}
            d={r.d}
            fill="none"
            stroke={color ?? RIBBON_COLORS[i]}
            strokeWidth={stroke}
            strokeLinecap="round"
            transform={`rotate(${r.rotate} ${r.cx} ${r.cy})`}
          />
        ))}
      </G>
    </Svg>
  );
}

/** The EverNest name. `height` is the height of the capital letters. */
export function Wordmark({ height = 24, color }: { height?: number; color: string }) {
  const k = height / CAP;
  return (
    <Svg width={WW * k} height={WH * k} viewBox={`${WX} ${WY} ${WW} ${WH}`}>
      <Path d={WORDMARK} fill={color} />
    </Svg>
  );
}

/** Symbol and name together, side by side or stacked. `color` is the name's color; `symbolColor` makes the symbol one color. */
export function Logo({
  color,
  symbolColor,
  size = 40,
  layout = 'horizontal',
  style,
}: {
  color: string;
  symbolColor?: string;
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
      style={[{ flexDirection: stacked ? 'column' : 'row', alignItems: 'center', gap: stacked ? size * 0.12 : size * 0.08 }, style]}
    >
      <NestSymbol size={size} color={symbolColor} crop />
      <Wordmark height={stacked ? size * 0.2 : size * (1 - 2 * TOP) * 0.42} color={color} />
    </View>
  );
}
