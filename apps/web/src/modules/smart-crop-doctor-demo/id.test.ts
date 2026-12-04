import { describe, expect, it } from "vitest";

import { createId } from "./id";

describe("createId", () => {
  it("creates a UUID using getRandomValues without relying on randomUUID", () => {
    const id = createId((bytes) => {
      bytes.fill(0);
      return bytes;
    });

    expect(id).toBe("00000000-0000-4000-8000-000000000000");
  });
});
