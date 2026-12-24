"use client";

import LoadError from "@/components/LoadError";

// Catches what the dashboard's own boundary cannot: errors thrown by its layout.
export default function RootError({ retry }) {
  return <main className="mx-auto max-w-3xl px-5 py-20"><LoadError retry={retry} /></main>;
}
