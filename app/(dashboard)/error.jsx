"use client";

import LoadError from "@/components/LoadError";

export default function DashboardError({ retry }) {
  return <LoadError retry={retry} />;
}
