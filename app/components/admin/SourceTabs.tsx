import { Segmented } from "capsomer/react/segmented";

export type SourceTab = "upload" | "url";

/** An upload-or-URL field's label and the switch between the two. */
export function SourceTabs({
  label,
  tab,
  onChange,
}: {
  label: string;
  tab: SourceTab;
  onChange: (tab: SourceTab) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="font-display text-sm font-medium text-ink">{label}</span>
      <Segmented
        legend={`${label} input method`}
        value={tab}
        onChange={onChange}
        hideLegend
        options={[
          { value: "upload", label: "Upload" },
          { value: "url", label: "URL" },
        ]}
      />
    </div>
  );
}
