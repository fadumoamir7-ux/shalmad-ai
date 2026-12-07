export default function AdminLoading() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-[100] h-[2px]">
      <div className="nav-progress-run h-full bg-slate-900 shadow-[0_0_8px_rgba(15,23,42,0.35)]" />
    </div>
  );
}
