type DoctorAvatarProps = {
  photoUrl?: string | null;
  initials: string;
  alt: string;
  className?: string;
  textClassName?: string;
};

export function DoctorAvatar({
  photoUrl,
  initials,
  alt,
  className = "h-9 w-9",
  textClassName = "text-label-lg",
}: DoctorAvatarProps) {
  const src = photoUrl?.trim();
  const showPhoto = Boolean(src);

  return (
    <div
      className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary font-medium text-on-primary ${className} ${
        showPhoto ? "" : textClassName
      }`}
    >
      {showPhoto ? (
        // Profile photos are served from the backend/CDN; plain img avoids remote host config.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={alt} className="h-full w-full object-cover" />
      ) : (
        <span aria-hidden>{initials}</span>
      )}
    </div>
  );
}