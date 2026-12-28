import { createNeonClient } from "@/integrations/neon/client";

export function createSecondaryClient() {
  return createNeonClient({ persistSession: false });
}
