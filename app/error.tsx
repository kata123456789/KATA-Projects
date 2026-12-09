"use client";

import { TransientError } from "@/components/layout/TransientError";

export default function Error({ retry }: { error: unknown; retry: () => void }) {
  return <TransientError retry={retry} />;
}
