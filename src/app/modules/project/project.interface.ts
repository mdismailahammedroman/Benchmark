import type mongoose from "mongoose";

export enum ProjectStatus {
  PENDING = "pending",
  INPROGRESS = "inProgress",
  COMPLETED = "completed",
}

export enum SectionName {
  FRONT = "Front",
  SIDE = "Side",
  REAR = "Rear",
}

export interface Threshold {
  eastingWarning: number;
  northingWarning: number;
  levelWarning: number;
  eastingAlert: number;
  northingAlert: number;
  levelAlert: number;
}

export interface IProject {
  clientId: mongoose.Types.ObjectId;
  projectName: string;
  reference: string;
  frequency: string;
  instrumentation: string;
  warning: IWarning;
  alert: IAlert;
  sections: ISection[];
  projectStatus: ProjectStatus;
  baselineData: IBaselineData[];
  createdAt?: Date;
  updatedAt?: Date;
}

export interface IBaselineData {
  pointId: string;
  E: number;
  N: number;
  Z: number;
}

export interface IWarning {
  easting: number;
  northing: number;
  level: number;
}

export interface IAlert {
  easting: number;
  northing: number;
  level: number;
}

export interface ISection {
  sectionName: SectionName;
  targets: ITarget[];
}

export interface ITarget {
  targetName: string;
  readings: ITargetReading;
  movementFromBase: IMovementData;
  movementFromPrevious: IMovementData;
}

export interface ITargetReading {
  E: number;
  N: number;
  Z: number;
}

export interface IMovementData {
  E: number;
  N: number;
  Z: number;
}

// interface ITriggerLimit {
//   alert: number; 
//   warning: number; 
//   normal: number; 
// }


// interface IEvent {
//   eventDate: Date; 
//   description: string; 
//   weather: string; 
//   surveyor: string; 
// }


// interface ISectionReport {
//   sectionName: string; 
//   targets: ITarget[]; 
//   status: string; 
//   targetCount: number; 
//   breachWarningTargets: string[]; 
// }