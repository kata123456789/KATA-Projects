"use client";

import { TransientError } from "@/components/layout/TransientError";

export default function DiscoverError({ retry }: { error: unknown; retry: () => void }) {
  return <TransientError title="Projects are temporarily unavailable" retry={retry} />;
}
