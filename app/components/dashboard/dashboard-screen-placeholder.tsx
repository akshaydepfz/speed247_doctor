import type { ReactNode } from "react";

export function DashboardScreenPlaceholder({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children?: ReactNode;
}) {
  return (
    <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-gutter-lg p-gutter-md lg:p-gutter-lg">
      <header className="flex flex-col gap-gutter-xs border-b border-outline pb-gutter-lg">
        <h1 className="text-headline-lg font-semibold text-on-surface">{title}</h1>
        <p className="max-w-2xl text-body-md text-on-surface-variant">
          {description}
        </p>
      </header>
      {children ?? (
        <div className="rounded-md border border-dashed border-outline-strong bg-surface-container p-gutter-xl text-center">
          <p className="text-body-md text-on-surface-variant">
            This screen matches your Stitch design and will be implemented in the
            next pass. Overview is live — use the sidebar to explore routes.
          </p>
        </div>
      )}
    </main>
  );
}