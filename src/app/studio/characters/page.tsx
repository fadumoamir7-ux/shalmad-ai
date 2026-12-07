import Link from "next/link";

export const instant = false;

export default function StudioCharactersPage() {
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="studio-page-title">Characters</h1>
      <p className="studio-page-sub">
        Save faces and looks you reuse across ads. Empty until you upload — no demo characters.
      </p>
      <div className="studio-empty">
        No characters yet. Upload stills from{" "}
        <Link href="/studio/assets" className="text-ink underline">
          Assets
        </Link>{" "}
        after R2 is configured.
      </div>
    </div>
  );
}
