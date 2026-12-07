export function AdminPageHeader({
  title,
  description,
}: {
  title: string;
  description?: string;
}) {
  return (
    <div className="mb-6">
      <h1 className="font-display text-[2.35rem] leading-none tracking-tight text-foreground md:text-[2.75rem]">
        {title}
      </h1>
      {description ? (
        <p className="mt-2 max-w-2xl text-[14px] leading-relaxed text-muted-foreground">
          {description}
        </p>
      ) : null}
    </div>
  );
}
