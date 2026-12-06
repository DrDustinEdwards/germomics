// An episode's audio: an uploaded MP3 (to media.germomics.com); the address must be on that origin. The byte size is R2's; duration and
// waveform peaks are worked out in the browser from the decoded file.
import { useRef, useState } from "react";
import { Icon, iconSpinner } from "capsomer/react/icons";
import { Field } from "capsomer/react/field";
import { SourceTabs } from "./SourceTabs";
import { UploadDropzone } from "./UploadDropzone";
import { decodePeaks, probeDuration } from "capsomer/behavior/player";
import { WaveformPreview } from "capsomer/react/player";
import { timecode } from "capsomer/behavior/time";

export type AudioState = {
  audioUrl: string;
  audioDuration: number | null;
  audioByteSize: number | null;
  audioMimeType: string | null;
  audioPeaks: number[] | null;
};

export function AudioField({
  postId,
  value,
  onChange,
}: {
  postId: number | string;
  value: AudioState;
  onChange: (next: Partial<AudioState>) => void;
}) {
  const [tab, setTab] = useState<"upload" | "url">(value.audioUrl ? "url" : "upload");
  const [analyzing, setAnalyzing] = useState(false);
  // The latest picked file's duration and waveform, held until its upload succeeds: a failed upload or an older, slower
  // decode never reaches the form.
  const analysis = useRef<{ id: number; result: Promise<Partial<AudioState>> } | null>(null);

  function pick(file: File) {
    const id = (analysis.current?.id ?? 0) + 1;
    setAnalyzing(true);
    const result = analyze(file).finally(() => {
      if (analysis.current?.id === id) setAnalyzing(false);
    });
    analysis.current = { id, result };
  }

  async function analyze(file: File): Promise<Partial<AudioState>> {
    const quick = await probeDuration(file);
    try {
      const decoded = await decodePeaks(await file.arrayBuffer());
      if (decoded)
        return { audioPeaks: decoded.peaks, audioDuration: Math.floor(decoded.duration) || quick };
    } catch {
      /* keep quick duration */
    }
    return quick ? { audioDuration: quick } : {};
  }

  async function uploaded(r: { url?: string; size?: number; contentType?: string }) {
    onChange({
      ...(await analysis.current?.result),
      audioUrl: r.url ?? "",
      audioByteSize: r.size ?? null,
      audioMimeType: r.contentType ?? "audio/mpeg",
    });
  }

  return (
    <div className="space-y-3">
      <SourceTabs label="Audio" tab={tab} onChange={setTab} />

      {value.audioUrl ? (
        <div className="space-y-2 rounded-xl border border-border bg-surface p-3">
          <p className="truncate font-mono text-[0.6875rem] text-muted">{value.audioUrl}</p>
          <div className="flex flex-wrap items-center gap-3 font-mono text-[0.6875rem] text-muted">
            <span>dur {timecode((value.audioDuration ?? 0) * 1000)}</span>
            <span>
              {value.audioByteSize ? `${(value.audioByteSize / 1e6).toFixed(1)} MB` : "size n/a"}
            </span>
            <span>{value.audioMimeType ?? "audio/mpeg"}</span>
            {analyzing ? (
              <span className="flex items-center gap-1 text-accent">
                <Icon d={iconSpinner} className="size-3 animate-spin" /> analyzing…
              </span>
            ) : null}
          </div>
          <WaveformPreview peaks={value.audioPeaks ?? []} label="Episode audio waveform" />
        </div>
      ) : null}

      {tab === "upload" ? (
        <UploadDropzone
          kind="audio"
          postId={postId}
          accept="audio/*"
          label="Upload MP3"
          onFilePicked={pick}
          onUploaded={(r) => void uploaded(r)}
        />
      ) : (
        <div className="space-y-3">
          <Field label="Audio URL">
            {(control) => (
              <input
                {...control}
                type="url"
                value={value.audioUrl}
                placeholder="https://media.germomics.com/…mp3"
                className="cap-input"
                onChange={(e) => onChange({ audioUrl: e.target.value })}
              />
            )}
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Duration (seconds)">
              {(control) => (
                <input
                  {...control}
                  type="number"
                  value={value.audioDuration ?? ""}
                  className="cap-input"
                  onChange={(e) =>
                    onChange({ audioDuration: e.target.value ? Number(e.target.value) : null })
                  }
                />
              )}
            </Field>
            <Field label="Byte size">
              {(control) => (
                <input
                  {...control}
                  type="number"
                  value={value.audioByteSize ?? ""}
                  className="cap-input"
                  onChange={(e) =>
                    onChange({ audioByteSize: e.target.value ? Number(e.target.value) : null })
                  }
                />
              )}
            </Field>
          </div>
        </div>
      )}
    </div>
  );
}
