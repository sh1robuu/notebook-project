export type ClassroomPrivacy = "full" | "short" | "group" | "alias";
export type ClassroomData = {
  state: "active" | "ended" | "deleting" | "deleted";
  privacy: ClassroomPrivacy;
  sourceTaskIds: string[];
  revision: number;
  cleanup: "none" | "pending" | "complete";
  retentionDays: number;
};
export type ClassroomDataCommand =
  | {type:"settings";expectedRevision:number;privacy:ClassroomPrivacy;sourceTaskIds:string[]}
  | {type:"delete";confirmTitle:string};
