"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ChevronDown, X } from "lucide-react";

import { CreateImageSelectionWorkspace } from "@/components/studio/create-image-selection-workspace";
import { CreateVideoWorkspace } from "@/components/studio/create-video-workspace";

export function CreateStudioMediaWorkspace({
  credits,
  initialMedia,
}: {
  credits: number;
  initialMedia: "image" | "video";
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlMedia = searchParams.get("media");

  const [media, setMedia] = useState<"image" | "video">(initialMedia);
  const [mediaOpen, setMediaOpen] = useState(false);

  // When the user navigates between /studio/image?media=..., keep the UI in sync.
  useEffect(() => {
    if (urlMedia === "video") setMedia("video");
    else setMedia("image");
  }, [urlMedia]);

  function setMediaAndUrl(next: "image" | "video") {
    setMedia(next);
    setMediaOpen(false);
    router.replace(`/studio/image?media=${next}`, { scroll: false });
  }

  return (
    <div className="scm-root">
      <div className="scm-floating">
        <button
          type="button"
          className="scm-floatingBtn"
          onClick={() => setMediaOpen(true)}
          aria-haspopup="dialog"
          aria-expanded={mediaOpen}
        >
          <span>{media === "image" ? "Image" : "Video"}</span>
          <ChevronDown className="size-4" />
        </button>
      </div>

      {media === "image" ? (
        <CreateImageSelectionWorkspace credits={credits} />
      ) : (
        <CreateVideoWorkspace credits={credits} />
      )}

      {mediaOpen ? (
        <div className="scm-modal" role="dialog" aria-modal="true" aria-label="Select media">
          <button type="button" className="scm-modalBg" aria-label="Close" onClick={() => setMediaOpen(false)} />
          <div className="scm-modalCard">
            <div className="scm-modalHead">
              <b>Select</b>
              <button type="button" className="scm-iconBtn" aria-label="Close" onClick={() => setMediaOpen(false)}>
                <X className="size-4" />
              </button>
            </div>
            <div className="scm-modalBody">
              <button
                type="button"
                className={`scm-mediaRow ${media === "image" ? "is-on" : ""}`}
                onClick={() => setMediaAndUrl("image")}
              >
                Image Studio
              </button>
              <button
                type="button"
                className={`scm-mediaRow ${media === "video" ? "is-on" : ""}`}
                onClick={() => setMediaAndUrl("video")}
              >
                Video Studio
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

