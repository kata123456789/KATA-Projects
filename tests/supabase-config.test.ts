import { afterEach, describe, expect, it, vi } from "vitest";
import { getSupabasePublicConfig } from "@/lib/supabase/config";

afterEach(() => vi.unstubAllEnvs());

describe("Supabase public configuration", () => {
  it("fails clearly when the URL or publishable key is absent", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "");

    expect(getSupabasePublicConfig).toThrow("Supabase is not configured");
  });

  it("returns only the public connection values", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://localhost:54321");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "test-publishable-key");

    expect(getSupabasePublicConfig()).toEqual({
      url: "http://localhost:54321",
      publishableKey: "test-publishable-key",
    });
  });
});
