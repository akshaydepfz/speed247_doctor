import { SpeedLogoMark } from "../speed-logo-mark";

export function PanelBrandIcon({
  className,
  size = 32,
}: {
  className?: string;
  size?: number;
}) {
  return <SpeedLogoMark size={size} className={className} />;
}