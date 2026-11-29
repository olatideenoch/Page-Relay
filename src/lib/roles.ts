// Demo role switcher. This changes what the demo SHOWS. It is NOT security: all data sits in the same browser.
export const ROLES = ["Teacher", "Learner", "School staff", "Bookshop", "Visitor"] as const;
export type Role = (typeof ROLES)[number];
export const ALL_TABS = ["Commons", "Pass-It-On", "Edition Bridge", "Notices", "Bookshop Desk"] as const;
export type DemoTab = (typeof ALL_TABS)[number];
const ALL: Role[] = [...ROLES];
const ACCESS: Record<string, Role[]> = {
  "/": ALL, "/demo": ALL, "/demos": ALL, "/evidence": ALL,
  "/guide": ["Teacher"], "/reader": ["Learner", "Teacher"], "/books": ["School staff"],
};
export const canSee = (role: Role, path: string) => (ACCESS[path] ?? []).includes(role);
const TABS: Record<Role, DemoTab[]> = {
  Teacher: ["Commons", "Edition Bridge"], Learner: ["Commons"],
  "School staff": ["Commons", "Pass-It-On", "Edition Bridge", "Notices"], Bookshop: ["Bookshop Desk"], Visitor: ["Commons", "Notices"],
};
export const tabsFor = (role: Role): DemoTab[] => TABS[role];
export const isRole = (x: unknown): x is Role => ROLES.includes(x as Role);
/** Who sees review/operate controls on a demo tab. Demo behaviour only, NOT security. Others are read-only (Report stays available). The Bookshop Desk is the Bookshop role's own screen. */
export const canReview = (role: Role, tab: DemoTab) => (tab === "Bookshop Desk" ? role === "Bookshop" : role === "School staff");
