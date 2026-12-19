import Image from "next/image";

/** Public app mark — `public/logo.png` */
export const SPEED_LOGO_SRC = "/logo.png";

type SpeedLogoMarkProps = {
  size?: number;
  className?: string;
  priority?: boolean;
};

export function SpeedLogoMark({
  size = 36,
  className = "",
  priority = false,
}: SpeedLogoMarkProps) {
  return (
    <Image
      src={SPEED_LOGO_SRC}
      alt=""
      width={size}
      height={size}
      priority={priority}
      className={`shrink-0 rounded-lg object-cover ${className}`}
    />
  );
}