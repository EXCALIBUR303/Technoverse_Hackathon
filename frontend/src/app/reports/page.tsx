"use client";
import { useApi } from "@/lib/api";
import { ErrorBox, Loading, PageHeader, SimulatedBanner } from "@/components/ui/primitives";

export default function Reports() {
  const { data, error } = useApi<string>("/reports/summary");
  if (error) return <ErrorBox error={error} />;
  if (data === null) return <Loading what="report" />;
  return (
    <>
      <PageHeader eyebrow="Reports" title="Security summary" right={<a className="rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-white" download="configshield-summary.md" href={`data:text/markdown;charset=utf-8,${encodeURIComponent(data)}`}>Download Markdown</a>}>Generated from the live scoring, scanner, attack-path and incident state.</PageHeader>
      <pre className="card overflow-auto whitespace-pre-wrap p-6 text-sm">{data}</pre>
      <SimulatedBanner />
    </>
  );
}
