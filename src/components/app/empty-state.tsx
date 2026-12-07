import Link from "next/link";

export function EmptyState(props: {
  title: string;
  description: string;
  actionHref?: string;
  actionLabel?: string;
}) {
  return (
    <div className="rounded-[20px] border border-dashed border-[var(--line-2)] bg-[var(--s2)] px-6 py-14 text-center">
      <h2 className="text-[18px] font-medium text-ink">{props.title}</h2>
      <p className="mx-auto mt-2 max-w-md text-[14px] text-muted">{props.description}</p>
      {props.actionHref && props.actionLabel ? (
        <Link
          href={props.actionHref}
          className="mt-6 inline-flex h-[38px] items-center rounded-full bg-ink px-[17px] text-[13px] font-medium text-on-ink"
        >
          {props.actionLabel}
        </Link>
      ) : null}
    </div>
  );
}
