export const instant = false;

export default function StudioConnectorsPage() {
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="studio-page-title">AI Connectors</h1>
      <p className="studio-page-sub">
        Connect external assistants when configured. SHALMAD does not invent connector success —
        options appear only when the server enables them.
      </p>
      <div className="studio-empty">No connectors configured yet.</div>
    </div>
  );
}
