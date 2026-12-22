import type { ParticipationActor } from "../rooms/participation-auth.ts";
export type ParticipantActor = ParticipationActor & { kind: "participant" };
