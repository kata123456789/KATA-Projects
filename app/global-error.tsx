"use client";

import { TransientError } from "@/components/layout/TransientError";
import "./globals.css";

export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return <html lang="en"><body><main><TransientError retry={retry} /></main></body></html>;
}
