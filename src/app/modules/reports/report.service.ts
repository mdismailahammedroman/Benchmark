import { Event } from './../event/event.model';
/* eslint-disable @typescript-eslint/no-explicit-any */
// modules/report/report.service.ts
import { Types } from 'mongoose';
import { StatusCodes } from 'http-status-codes';
import { AppError } from '../../helpers/AppError';
import { User } from '../user/user.model';
import { Company } from '../company/company.model';
import { Project } from '../project/project.model';
import { Section } from '../sections/section.model';
import { Target } from '../target/target.model';
import { SurveyReading } from '../surveyReading/survey.model';


// ── Request Report Data ─────────────────────────────────────────────
const requestReport = async (userId: string, projectId: string) => {
  console.log("=== Starting report data fetch ===");
  console.log("UserId:", userId);
  console.log("ProjectId:", projectId);

  // ✅ 1. Validate ProjectId
  if (!Types.ObjectId.isValid(projectId)) {
    throw new AppError(StatusCodes.BAD_REQUEST, "Invalid project ID format");
  }

  // ✅ 2. Get User Info
  const user = await User.findById(userId)
    .select("fullName email phoneNumber address")
    .lean();

  if (!user) {
    throw new AppError(StatusCodes.NOT_FOUND, "User not found");
  }

  // ✅ 3. Get Project Info
  const project = await Project.findOne({
    _id: new Types.ObjectId(projectId),
    isDeleted: false,
  }).lean();

  if (!project) {
    throw new AppError(StatusCodes.NOT_FOUND, `Project not found with ID: ${projectId}`);
  }

  // ✅ 4. Get Company Info
  const company = await Company.findById(project.company)
    .select("name email phone website address logo reportBranding")
    .lean();

  // ✅ 5. Get All Sections
  const sections = await Section.find({
    project: new Types.ObjectId(projectId),
    isDeleted: false,
  })
    .sort({ order: 1 })
    .lean();

  // ✅ 6. Get All Targets
  const targets = await Target.find({
    project: new Types.ObjectId(projectId),
    isDeleted: false,
  }).lean();

  // ✅ 7. Get Latest Readings (Aggregate)
  const latestReadings = await SurveyReading.aggregate([
    {
      $match: {
        project: new Types.ObjectId(projectId),
        isDeleted: false,
      },
    },
    {
      $sort: { surveyDate: -1 },
    },
    {
      $group: {
        _id: "$target",
        latestReading: { $first: "$$ROOT" },
      },
    },
  ]);

  // ✅ 8. Get All Readings
  const allReadings = await SurveyReading.find({
    project: new Types.ObjectId(projectId),
    isDeleted: false,
  })
    .sort({ surveyDate: 1 })
    .lean();

  // ✅ 9. Get Events
  const events = await Event.find({
    project: new Types.ObjectId(projectId),
  })
    .sort({ eventDate: -1 })
    .lean();

  // ✅ 10. Process Sections with Targets
  let totalWarningCount = 0;
  let totalAlertCount = 0;
  const sectionsWithData = [];

  for (const section of sections) {
    const sectionTargets = targets.filter(
      (t) => t.section?.toString() === section._id.toString()
    );

    const targetsWithData = [];
    let sectionWarningCount = 0;
    let sectionAlertCount = 0;

    for (const target of sectionTargets) {
      const latest = latestReadings.find(
        (l) => l._id.toString() === target._id.toString()
      );

      const targetReadings = allReadings.filter(
        (r) => r.target.toString() === target._id.toString()
      );

      // Calculate movements
      let movementFromBase = { easting: 0, northing: 0, level: 0 };
      let movementFromPrevious = { easting: 0, northing: 0, level: 0 };
      let ragStatus = { easting: "green", northing: "green", level: "green" };

      if (latest && target.baseEasting !== null && target.baseEasting !== undefined) {
        movementFromBase = {
          easting: latest.latestReading.surveyReadings.easting - target.baseEasting,
          northing: latest.latestReading.surveyReadings.northing - (target.baseNorthing ?? 0),
          level: latest.latestReading.surveyReadings.level - (target.baseLevel ?? 0),
        };

        ragStatus = latest.latestReading.ragStatus || {
          easting: "green",
          northing: "green",
          level: "green",
        };

        // Previous movement
        if (targetReadings.length >= 2) {
          const prevReading = targetReadings[targetReadings.length - 2];
          if (prevReading && prevReading.surveyReadings) {
            movementFromPrevious = {
              easting: latest.latestReading.surveyReadings.easting - prevReading.surveyReadings.easting,
              northing: latest.latestReading.surveyReadings.northing - prevReading.surveyReadings.northing,
              level: latest.latestReading.surveyReadings.level - prevReading.surveyReadings.level,
            };
          }
        }

        // Count warnings and alerts
        if (ragStatus.easting === "amber" || ragStatus.northing === "amber" || ragStatus.level === "amber") {
          sectionWarningCount++;
          totalWarningCount++;
        }
        if (ragStatus.easting === "red" || ragStatus.northing === "red" || ragStatus.level === "red") {
          sectionAlertCount++;
          totalAlertCount++;
        }
      }

      // Timeline data
      const timeline = targetReadings.map((reading) => ({
        surveyDate: reading.surveyDate,
        movementFromBase: {
          easting: reading.movementFromBase?.easting || 0,
          northing: reading.movementFromBase?.northing || 0,
          level: reading.movementFromBase?.level || 0,
        },
        ragStatus: reading.ragStatus || { easting: "green", northing: "green", level: "green" },
      }));

      targetsWithData.push({
        _id: target._id,
        name: target.name,
        order: target.order,
        baseReadings: {
          easting: target.baseEasting,
          northing: target.baseNorthing ?? 0,
          level: target.baseLevel ?? 0,
        },
        latestReadings: latest
          ? {
              easting: latest.latestReading.surveyReadings.easting,
              northing: latest.latestReading.surveyReadings.northing,
              level: latest.latestReading.surveyReadings.level,
              surveyDate: latest.latestReading.surveyDate,
            }
          : null,
        movementFromBase,
        movementFromPrevious,
        ragStatus,
        timeline,
        allReadings: targetReadings.map((r) => ({
          surveyDate: r.surveyDate,
          readings: {
            easting: r.surveyReadings.easting,
            northing: r.surveyReadings.northing,
            level: r.surveyReadings.level,
          },
          movementFromBase: {
            easting: r.movementFromBase?.easting || 0,
            northing: r.movementFromBase?.northing || 0,
            level: r.movementFromBase?.level || 0,
          },
          ragStatus: r.ragStatus,
        })),
        hasBaseReading: target.hasBaseReading,
        firstSurveyed: target.firstSurveyedDate,
        lastSurveyed: target.lastSurveyedDate,
      });
    }

    let sectionStatus = "NORMAL";
    if (sectionAlertCount > 0) sectionStatus = "ALERT";
    else if (sectionWarningCount > 0) sectionStatus = "WARNING";

    sectionsWithData.push({
      _id: section._id,
      name: section.name,
      order: section.order,
      targets: targetsWithData,
      warningCount: sectionWarningCount,
      alertCount: sectionAlertCount,
      sectionStatus,
      liveTargets: sectionTargets.length,
    });
  }

  // ✅ 11. Calculate Project Status
  let projectStatus = "NORMAL";
  if (totalAlertCount > 0) projectStatus = "ALERT";
  else if (totalWarningCount > 0) projectStatus = "WARNING";

  // ✅ 12. Prepare Trigger Limits
  const warningMm = (project.thresholds?.eastingWarning || 0.005) * 1000;
  const alertMm = (project.thresholds?.eastingAlert || 0.008) * 1000;

  // ✅ 13. Return Complete Response
  return {
    user: {
      id: user._id,
      fullName: user.fullName,
      email: user.email,
      phoneNumber: user.phoneNumber,
      address: user.address,
    },
    company: {
      id: company?._id,
      name: company?.name,
      email: company?.email,
      phone: company?.phone,
      website: company?.website,
      address: company?.address,
      logo: company?.logo,
      branding: company?.reportBranding,
    },
    project: {
      id: project._id,
      name: project.name,
      reference: project.reference,

      frequency: project.frequency,
      instrumentation: project.instrumentation,
      additionalInfo: project.additionalInfo,
      status: project.status,
      lastSurveyDate: project.lastSurveyDate,
      hasBaseReadings: project.hasBaseReadings,
      surveyCount: project.surveyCount,
      createdAt: project.createdAt,
      updatedAt: project.updatedAt,
    },
    triggerLimits: {
      warning: {
        easting: `>= ${warningMm}mm`,
        northing: `>= ${warningMm}mm`,
        level: `>= ${warningMm}mm`,
        value: {
          easting: project.thresholds?.eastingWarning || 0.005,
          northing: project.thresholds?.northingWarning || 0.005,
          level: project.thresholds?.levelWarning || 0.005,
        },
      },
      alert: {
        easting: `>= ${alertMm}mm`,
        northing: `>= ${alertMm}mm`,
        level: `>= ${alertMm}mm`,
        value: {
          easting: project.thresholds?.eastingAlert || 0.008,
          northing: project.thresholds?.northingAlert || 0.008,
          level: project.thresholds?.levelAlert || 0.008,
        },
      },
      normal: {
        easting: `< ${warningMm}mm`,
        northing: `< ${warningMm}mm`,
        level: `< ${warningMm}mm`,
      },
    },
    projectSummary: {
      totalSections: sections.length,
      totalTargets: targets.length,
      totalWarningCount,
      totalAlertCount,
      sectionsWithWarning: sectionsWithData.filter((s) => s.warningCount > 0).length,
      sectionsWithAlert: sectionsWithData.filter((s) => s.alertCount > 0).length,
      projectStatus,
    },
    sections: sectionsWithData,
    events: events.map((event:any) => ({
      id: event._id,
      eventDate: event.eventDate,
      description: event.description,
      weather: event.weather,
      surveyor: event.surveyor,
    })),
    reportMetadata: {
      generatedAt: new Date(),
      reportTitle: `Movement Monitoring Report - ${project.name}`,
      generatedBy: user.fullName,
    },
  };
};

// ── Export Service ─────────────────────────────────────────────
export const ReportService = {
  requestReport,
  // listReport,
  // getReport,
  // downloadReport,
  // getReportStatus,
  // generateShareLink,
  // accessSharedReport,
  // deleteReport,
}