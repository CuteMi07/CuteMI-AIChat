import { RobotMark } from '@/components/RobotMark';

/** Native fallback until expo-gl 3D path is wired up. */
export function ChillKawaHero({ size = 128 }: { size?: number }) {
  return <RobotMark size={size} />;
}
