import type { ClassroomPrivacy } from "../../src/modules/classroom/data-controls-types.ts";

/** Only for public/presentation copies. Authorization and roster IDs remain unchanged. */
export function classroomDisplayName(
  privacy: ClassroomPrivacy,
  id: string,
  name: string,
  group: string | null,
): string {
  const alias = "Học sinh " + id.slice(0, 8);
  if (privacy === "alias") return alias;
  if (privacy === "group") return group || alias;
  if (privacy === "short") return name.trim().split(/\s+/u).at(-1) || alias;
  return name;
}
