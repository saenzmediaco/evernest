import { useTheme } from '../lib/ThemeContext';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

type P = { size?: number; color?: string };

/** Every EverNest outline icon uses this one line weight, with rounded ends. */
export const STROKE = 1.75;

export function PhotoIcon({ size = 30, color: c }: P) {
  const { colors } = useTheme();
  const color = c ?? colors.muted;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={STROKE} strokeLinecap="round" strokeLinejoin="round">
      <Rect x={3} y={4} width={18} height={16} rx={3} />
      <Circle cx={9} cy={10} r={2} />
      <Path d="M21 16l-5-5-9 9" />
    </Svg>
  );
}

export function CameraIcon({ size = 30, color: c }: P) {
  const { colors } = useTheme();
  const color = c ?? colors.ink;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={STROKE} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M4 8h3l2-3h6l2 3h3v11H4z" />
      <Circle cx={12} cy={13} r={3.5} />
    </Svg>
  );
}

export function PlayIcon({ size = 28, color = '#FFFFFF' }: P) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
      <Path d="M8 5v14l11-7z" />
    </Svg>
  );
}

export function BackIcon({ size = 20, color: c }: P) {
  const { colors } = useTheme();
  const color = c ?? colors.ink;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M15 18l-6-6 6-6" />
    </Svg>
  );
}

export function TimelineIcon({ size = 22, color }: P) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={STROKE} strokeLinejoin="round" strokeLinecap="round">
      <Circle cx={6} cy={6} r={2} />
      <Circle cx={6} cy={18} r={2} />
      <Path d="M6 8v8M11 6h9M11 18h9" />
    </Svg>
  );
}

export function PlusIcon({ size = 26, color = '#FFFFFF' }: P) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.2} strokeLinecap="round">
      <Path d="M12 5v14M5 12h14" />
    </Svg>
  );
}

export function BookIcon({ size = 22, color }: P) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={STROKE} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M4 5c3-1 6-1 8 1 2-2 5-2 8-1v14c-3-1-6-1-8 1-2-2-5-2-8-1z" />
      <Path d="M12 6v14" />
    </Svg>
  );
}

export function FamilyIcon({ size = 22, color }: P) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={STROKE} strokeLinejoin="round" strokeLinecap="round">
      <Circle cx={9} cy={8} r={3} />
      <Circle cx={17} cy={9} r={2.3} />
      <Path d="M3 19c0-3 3-5 6-5s6 2 6 5M15 14c3 0 6 1.5 6 4.5" />
    </Svg>
  );
}

export function HeartIcon({ size = 22, color = '#F06455', filled }: P & { filled?: boolean }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill={filled ? color : 'none'} stroke={color} strokeWidth={STROKE} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />
    </Svg>
  );
}

export function ChevronDown({ size = 16, color: c }: P) {
  const { colors } = useTheme();
  const color = c ?? colors.muted;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M6 9l6 6 6-6" />
    </Svg>
  );
}

export function GearIcon({ size = 20, color: c }: P) {
  const { colors } = useTheme();
  const color = c ?? colors.ink;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={STROKE} strokeLinecap="round" strokeLinejoin="round">
      <Circle cx={12} cy={12} r={3} />
      <Path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </Svg>
  );
}

export function SearchIcon({ size = 20, color: c }: P) {
  const { colors } = useTheme();
  const color = c ?? colors.ink;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={STROKE} strokeLinecap="round" strokeLinejoin="round">
      <Circle cx={10.5} cy={10.5} r={6.5} />
      <Path d="M15.5 15.5 21 21" />
    </Svg>
  );
}

export function PauseIcon({ size = 20, color = '#FFFFFF' }: P) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
      <Rect x={6} y={5} width={4} height={14} rx={1} />
      <Rect x={14} y={5} width={4} height={14} rx={1} />
    </Svg>
  );
}

export function MicIcon({ size = 20, color: c }: P) {
  const { colors } = useTheme();
  const color = c ?? colors.ink;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={STROKE} strokeLinecap="round" strokeLinejoin="round">
      <Rect x={9} y={3} width={6} height={11} rx={3} />
      <Path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" />
    </Svg>
  );
}

export function LockIcon({ size = 20, color: c }: P) {
  const { colors } = useTheme();
  const color = c ?? colors.ink;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={STROKE} strokeLinecap="round" strokeLinejoin="round">
      <Rect x={5} y={10.5} width={14} height={10} rx={2.5} />
      <Path d="M8.5 10.5V7.5a3.5 3.5 0 0 1 7 0v3" />
    </Svg>
  );
}

export function EnvelopeIcon({ size = 20, color: c }: P) {
  const { colors } = useTheme();
  const color = c ?? colors.ink;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={STROKE} strokeLinecap="round" strokeLinejoin="round">
      <Rect x={3} y={5.5} width={18} height={13} rx={2.5} />
      <Path d="m4 7 8 6 8-6" />
    </Svg>
  );
}

export function PenIcon({ size = 18, color: c }: P) {
  const { colors } = useTheme();
  const color = c ?? colors.ink;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={STROKE} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4z" />
      <Path d="m13.5 6.5 4 4" />
    </Svg>
  );
}

export function MusicIcon({ size = 20, color: c }: P) {
  const { colors } = useTheme();
  const color = c ?? colors.ink;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={STROKE} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M9 18V6l11-2v12" />
      <Circle cx={6.5} cy={18} r={2.5} />
      <Circle cx={17.5} cy={16} r={2.5} />
    </Svg>
  );
}

/** EverNest's own Home icon: a nest bowl seen from the side, with two crossing ribbons like the logo. */
export function NestIcon({ size = 22, color: c }: P) {
  const { colors } = useTheme();
  const color = c ?? colors.ink;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={STROKE} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M3.5 10.5h17c0 4.7-3.8 8.5-8.5 8.5s-8.5-3.8-8.5-8.5z" />
      <Path d="M6.5 13.5c3.5 2.5 7.5 2.5 11-1.5M6.5 12.5c3.5-1.5 7.5-.5 11 3" />
    </Svg>
  );
}
