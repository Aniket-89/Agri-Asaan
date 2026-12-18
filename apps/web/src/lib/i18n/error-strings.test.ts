import { describe, expect, it } from "vitest";

import { LOCALES } from "./config";
import { ERROR_STRINGS, errorStringsFor } from "./error-strings";

describe("error page strings", () => {
  it("cover every locale with the same, non-empty keys", () => {
    const keys = Object.keys(ERROR_STRINGS.en).sort();
    for (const locale of LOCALES) {
      const strings = ERROR_STRINGS[locale];
      expect(Object.keys(strings).sort()).toEqual(keys);
      expect(Object.values(strings).every((value) => value.trim() !== "")).toBe(true);
    }
  });

  it("fall back to English for anything but Hindi", () => {
    expect(errorStringsFor("hi").locale).toBe("hi");
    expect(errorStringsFor("fr").locale).toBe("en");
    expect(errorStringsFor(undefined).locale).toBe("en");
  });
});
