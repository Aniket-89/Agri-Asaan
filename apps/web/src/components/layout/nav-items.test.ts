import { describe, expect, it } from "vitest";

import { bottomNavItems, navItemsForRole, withProfile } from "./nav-items";

const labels = (items: { label: string }[]) => items.map((item) => item.label);

describe("withProfile", () => {
  it("adds Profile last for roles without it", () => {
    expect(labels(withProfile(navItemsForRole("pilot")))).toEqual(["home", "myJobs", "profile"]);
  });

  it("leaves a farmer's tabs alone", () => {
    const farmer = navItemsForRole("farmer");
    expect(withProfile(farmer)).toBe(farmer);
    expect(labels(farmer).filter((label) => label === "profile")).toHaveLength(1);
  });

  it("puts Profile under More when the bar is full", () => {
    const admin = withProfile(navItemsForRole("organization_admin"));
    const bottom = bottomNavItems(admin);
    expect(bottom.more).toBe(true);
    expect(labels(admin.slice(bottom.items.length)).at(-1)).toBe("profile");
  });
});
