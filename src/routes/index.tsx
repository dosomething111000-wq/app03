import { createFileRoute } from "@tanstack/react-router";
import { TrackerApp } from "@/components/tracker/shell";

export const Route = createFileRoute("/")({
  ssr: false,
  component: TrackerApp,
});
