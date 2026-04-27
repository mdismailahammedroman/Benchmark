import { Event } from "../event/event.model";
/* eslint-disable @typescript-eslint/no-explicit-any */
import { Types } from "mongoose";
import { StatusCodes } from "http-status-codes";
import { AppError } from "../../helpers/AppError";
import { User } from "../user/user.model";
import { Company } from "../company/company.model";
import { Project } from "../project/project.model";
import { Section } from "../sections/section.model";
import { Target } from "../target/target.model";
import { SurveyReading } from "../surveyReading/survey.model";

type AxisKey = "easting" | "northing" | "level";

type Vector3 = Record<AxisKey, number>;
type RagStatus = Record<AxisKey, "green" | "amber" | "red">;

const emptyVector = (): Vector3 => ({
  easting: 0,
  northing: 0,
  level: 0,
});

const emptyRagStatus = (): RagStatus => ({
  easting: "green",
  northing: "green",
  level: "green",
});

const toNumber = (value: unknown) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const roundReading = (value: unknown, digits = 3) =>
  Number(toNumber(value).toFixed(digits));

const vectorFromSource = (source?: Partial<Vector3> | null) => ({
  easting: toNumber(source?.easting),
  northing: toNumber(source?.northing),
  level: toNumber(source?.level),
});

const vectorToMillimetres = (source?: Partial<Vector3> | null) => ({
  easting: Math.round(toNumber(source?.easting) * 1000),
  northing: Math.round(toNumber(source?.northing) * 1000),
  level: Math.round(toNumber(source?.level) * 1000),
});

const readingVector = (source?: Partial<Vector3> | null) => ({
  easting: roundReading(source?.easting),
  northing: roundReading(source?.northing),
  level: roundReading(source?.level),
});

const ragFromSource = (source?: Partial<RagStatus> | null): RagStatus => ({
  easting: source?.easting === "red" || source?.easting === "amber" ? source.easting : "green",
  northing: source?.northing === "red" || source?.northing === "amber" ? source.northing : "green",
  level: source?.level === "red" || source?.level === "amber" ? source.level : "green",
});

const getOverallStatus = (ragStatus: RagStatus) => {
  if (
    ragStatus.easting === "red" ||
    ragStatus.northing === "red" ||
    ragStatus.level === "red"
  ) {
    return "ALERT";
  }

  if (
    ragStatus.easting === "amber" ||
    ragStatus.northing === "amber" ||
    ragStatus.level === "amber"
  ) {
    return "WARNING";
  }

  return "NORMAL";
};

const pad = (value: number) => String(value).padStart(2, "0");

const formatDateLabel = (date: unknown) => {
  if (!date) return "N/A";

  const parsedDate = new Date(date as string | number | Date);
  if (Number.isNaN(parsedDate.getTime())) return "N/A";

  return `${pad(parsedDate.getUTCDate())}/${pad(parsedDate.getUTCMonth() + 1)}/${parsedDate.getUTCFullYear()}`;
};

const getMaxDate = (dates: Array<Date | string | null | undefined>) => {
  const validDates = dates
    .filter(Boolean)
    .map((value) => new Date(value as string | Date))
    .filter((value) => !Number.isNaN(value.getTime()));

  if (!validDates.length) return null;

  return new Date(Math.max(...validDates.map((value) => value.getTime())));
};

const getMinDate = (dates: Array<Date | string | null | undefined>) => {
  const validDates = dates
    .filter(Boolean)
    .map((value) => new Date(value as string | Date))
    .filter((value) => !Number.isNaN(value.getTime()));

  if (!validDates.length) return null;

  return new Date(Math.min(...validDates.map((value) => value.getTime())));
};

const buildTargetSummary = (
  targetName: string,
  latestSurveyDate: Date | string | null,
  movementFromBaseMm: Vector3,
  targetStatus: string,
) => {
  const statusText =
    targetStatus === "ALERT"
      ? "This target is above the alert trigger level."
      : targetStatus === "WARNING"
        ? "This target is above the warning trigger level."
        : "This target is within the permitted trigger limits.";

  return `${targetName} was last surveyed on ${formatDateLabel(latestSurveyDate)}. Movement from base was E ${movementFromBaseMm.easting}mm, N ${movementFromBaseMm.northing}mm and Z ${movementFromBaseMm.level}mm. ${statusText}`;
};

const buildSectionSummary = (
  sectionName: string,
  lastSurveyDate: Date | string | null,
  liveTargets: number,
  warningCount: number,
  alertCount: number,
) => {
  let statusLine = "All targets are within the permitted trigger limits.";

  if (alertCount > 0) {
    statusLine = `${alertCount} target(s) are breaching the alert trigger level.`;
  } else if (warningCount > 0) {
    statusLine = `${warningCount} target(s) are breaching the warning trigger level.`;
  }

  return `${sectionName} was surveyed on ${formatDateLabel(lastSurveyDate)}. There are ${liveTargets} live targets. ${statusLine}`;
};

const buildRecommendedActions = (projectStatus: string) => {
  if (projectStatus === "ALERT") {
    return "Immediate engineering review is recommended. Inspect all alert targets and consider increasing monitoring frequency.";
  }

  if (projectStatus === "WARNING") {
    return "Review the warning targets closely and continue monitoring at the current or a higher survey frequency.";
  }

  return "All targets are currently within trigger limits. Continue the scheduled monitoring programme.";
};

const buildProjectSummaryText = (
  projectName: string,
  lastSurveyDate: Date | string | null,
  totalSections: number,
  totalTargets: number,
  totalWarningCount: number,
  totalAlertCount: number,
) => {
  let breachText = "No live targets are breaching the current trigger limits.";

  if (totalAlertCount > 0) {
    breachText = `${totalAlertCount} live target(s) are breaching the alert trigger limit.`;
  } else if (totalWarningCount > 0) {
    breachText = `${totalWarningCount} live target(s) are breaching the warning trigger limit.`;
  }

  return `${projectName} was surveyed on ${formatDateLabel(lastSurveyDate)}. There are ${totalSections} section(s) with ${totalTargets} live target(s). ${breachText}`;
};

const buildAdditionalInformation = (
  project: any,
  earliestSurveyDate: Date | null,
  latestSurveyDate: Date | string | null,
) => {
  const lines = [
    project.address ? `Project address: ${project.address}` : null,
    project.reference ? `Project reference: ${project.reference}` : null,
    earliestSurveyDate ? `Baseline reading date: ${formatDateLabel(earliestSurveyDate)}` : null,
    latestSurveyDate ? `Last survey date: ${formatDateLabel(latestSurveyDate)}` : null,
    project.surveyCount ? `Total surveys recorded: ${project.surveyCount}` : null,
    project.additionalInfo || null,
  ].filter(Boolean);

  return lines.join("\n\n");
};

const requestReport = async (userId: string, projectId: string) => {
  if (!Types.ObjectId.isValid(projectId)) {
    throw new AppError(StatusCodes.BAD_REQUEST, "Invalid project ID format");
  }

  const projectObjectId = new Types.ObjectId(projectId);

  const user = await User.findById(userId)
    .select("fullName email phoneNumber address")
    .lean();

  if (!user) {
    throw new AppError(StatusCodes.NOT_FOUND, "User not found");
  }

  const project = await Project.findOne({
    _id: projectObjectId,
    isDeleted: false,
  }).lean();

  if (!project) {
    throw new AppError(StatusCodes.NOT_FOUND, `Project not found with ID: ${projectId}`);
  }

  const company = await Company.findById(project.company)
    .select("name email phone website address logo reportBranding")
    .lean();

  const sections = await Section.find({
    project: projectObjectId,
    isDeleted: false,
  })
    .sort({ order: 1 })
    .lean();

  const targets = await Target.find({
    project: projectObjectId,
    isDeleted: false,
  })
    .sort({ order: 1, name: 1 })
    .lean();

  const allReadings = await SurveyReading.find({
    project: projectObjectId,
    isDeleted: false,
  })
    .sort({ surveyDate: 1 })
    .lean();

  const events = await Event.find({
    project: projectObjectId,
    isDeleted: false,
  })
    .sort({ eventDate: -1 })
    .lean();

  const readingsByTarget = new Map<string, any[]>();

  for (const reading of allReadings) {
    const targetId = reading.target.toString();
    const existingReadings = readingsByTarget.get(targetId);

    if (existingReadings) {
      existingReadings.push(reading);
      continue;
    }

    readingsByTarget.set(targetId, [reading]);
  }

  let totalWarningCount = 0;
  let totalAlertCount = 0;
  const latestSurveyDate = getMaxDate([
    ...allReadings.map((reading) => reading.surveyDate),
    project.lastSurveyDate ?? null,
  ]);
  const earliestSurveyDate = getMinDate(
    allReadings.map((reading) => reading.surveyDate),
  );

  const sectionsWithData = sections.map((section) => {
    const sectionTargets = targets.filter(
      (target) => target.section?.toString() === section._id.toString(),
    );

    const targetsWithData = sectionTargets.map((target) => {
      const targetReadings = readingsByTarget.get(target._id.toString()) ?? [];
      const latestReading = targetReadings[targetReadings.length - 1] ?? null;
      const previousReading =
        targetReadings.length > 1
          ? targetReadings[targetReadings.length - 2]
          : null;

      const timeline = targetReadings.map((reading, index) => {
        const previousReading = index > 0 ? targetReadings[index - 1] : null;

        const movementFromPreviousMeters =
          reading.movementFromPrevious ??
          (previousReading
            ? {
                easting:
                  toNumber(reading.surveyReadings?.easting) -
                  toNumber(previousReading.surveyReadings?.easting),
                northing:
                  toNumber(reading.surveyReadings?.northing) -
                  toNumber(previousReading.surveyReadings?.northing),
                level:
                  toNumber(reading.surveyReadings?.level) -
                  toNumber(previousReading.surveyReadings?.level),
              }
            : emptyVector());

        return {
          surveyDate: reading.surveyDate,
          visitNumber: index + 1,
          readings: readingVector(reading.surveyReadings),
          movementFromBase: vectorFromSource(reading.movementFromBase),
          movementFromBaseMm: vectorToMillimetres(reading.movementFromBase),
          movementFromPrevious: vectorFromSource(movementFromPreviousMeters),
          movementFromPreviousMm: vectorToMillimetres(movementFromPreviousMeters),
          ragStatus: ragFromSource(reading.ragStatus),
        };
      });

      const latestMovementFromBaseFallback = latestReading
        ? {
            easting:
              toNumber(latestReading.surveyReadings?.easting) -
              toNumber(target.baseEasting),
            northing:
              toNumber(latestReading.surveyReadings?.northing) -
              toNumber(target.baseNorthing),
            level:
              toNumber(latestReading.surveyReadings?.level) -
              toNumber(target.baseLevel),
          }
        : emptyVector();

      const movementFromBase = latestReading
        ? vectorFromSource(
            latestReading.movementFromBase ?? latestMovementFromBaseFallback,
          )
        : emptyVector();
      const movementFromBaseMm = vectorToMillimetres(movementFromBase);

      const latestMovementFromPreviousFallback =
        latestReading && previousReading
          ? {
              easting:
                toNumber(latestReading.surveyReadings?.easting) -
                toNumber(previousReading.surveyReadings?.easting),
              northing:
                toNumber(latestReading.surveyReadings?.northing) -
                toNumber(previousReading.surveyReadings?.northing),
              level:
                toNumber(latestReading.surveyReadings?.level) -
                toNumber(previousReading.surveyReadings?.level),
            }
          : emptyVector();

      const movementFromPrevious = latestReading
        ? vectorFromSource(
            latestReading.movementFromPrevious ??
              latestMovementFromPreviousFallback,
          )
        : emptyVector();
      const movementFromPreviousMm = vectorToMillimetres(movementFromPrevious);

      const ragStatus = latestReading
        ? ragFromSource(latestReading.ragStatus)
        : emptyRagStatus();
      const targetStatus = getOverallStatus(ragStatus);

      return {
        _id: target._id,
        name: target.name,
        order: target.order,
        sectionName: section.name,
        baseReadings: {
          easting: roundReading(target.baseEasting),
          northing: roundReading(target.baseNorthing),
          level: roundReading(target.baseLevel),
        },
        latestReadings: latestReading
          ? {
              easting: roundReading(latestReading.surveyReadings?.easting),
              northing: roundReading(latestReading.surveyReadings?.northing),
              level: roundReading(latestReading.surveyReadings?.level),
              surveyDate: latestReading.surveyDate,
            }
          : null,
        movementFromBase,
        movementFromBaseMm,
        movementFromPrevious,
        movementFromPreviousMm,
        ragStatus,
        targetStatus,
        timeline,
        hasBaseReading: target.hasBaseReading,
        firstSurveyed: target.firstSurveyedDate,
        lastSurveyed: latestReading?.surveyDate ?? target.lastSurveyedDate,
        summaryText: buildTargetSummary(
          target.name,
          latestReading?.surveyDate ?? target.lastSurveyedDate ?? null,
          movementFromBaseMm,
          targetStatus,
        ),
      };
    });

    const warningTargets = targetsWithData.filter(
      (target) => target.targetStatus === "WARNING",
    );
    const alertTargets = targetsWithData.filter(
      (target) => target.targetStatus === "ALERT",
    );

    totalWarningCount += warningTargets.length;
    totalAlertCount += alertTargets.length;

    const sectionStatus =
      alertTargets.length > 0
        ? "ALERT"
        : warningTargets.length > 0
          ? "WARNING"
          : "NORMAL";

    const sectionLastSurveyDate = getMaxDate(
      targetsWithData.map((target) => target.lastSurveyed),
    );

    return {
      _id: section._id,
      name: section.name,
      order: section.order,
      description: `Monitoring section with ${sectionTargets.length} live target(s).`,
      imageUrl: (section as any).imageUrl ?? null,
      imageBase64: (section as any).imageBase64 ?? null,
      sitePlanImage: (section as any).sitePlanImage ?? null,
      drawingImage: (section as any).drawingImage ?? null,
      targets: targetsWithData,
      liveTargets: sectionTargets.length,
      lastSurveyDate: sectionLastSurveyDate,
      warningCount: warningTargets.length,
      alertCount: alertTargets.length,
      warningTargets,
      alertTargets,
      warningTargetsDisplay: warningTargets.length
        ? warningTargets.map((target) => target.name).join(" | ")
        : "None",
      alertTargetsDisplay: alertTargets.length
        ? alertTargets.map((target) => target.name).join(" | ")
        : "None",
      sectionStatus,
      summaryText: buildSectionSummary(
        section.name,
        sectionLastSurveyDate,
        sectionTargets.length,
        warningTargets.length,
        alertTargets.length,
      ),
    };
  });

  const projectStatus =
    totalAlertCount > 0
      ? "ALERT"
      : totalWarningCount > 0
        ? "WARNING"
        : "NORMAL";

  const warningThresholdMm = {
    easting: Math.round(toNumber(project.thresholds?.eastingWarning) * 1000),
    northing: Math.round(toNumber(project.thresholds?.northingWarning) * 1000),
    level: Math.round(toNumber(project.thresholds?.levelWarning) * 1000),
  };

  const alertThresholdMm = {
    easting: Math.round(toNumber(project.thresholds?.eastingAlert) * 1000),
    northing: Math.round(toNumber(project.thresholds?.northingAlert) * 1000),
    level: Math.round(toNumber(project.thresholds?.levelAlert) * 1000),
  };

  const chartRangeMm = Math.max(
    10,
    warningThresholdMm.easting,
    warningThresholdMm.northing,
    warningThresholdMm.level,
    alertThresholdMm.easting,
    alertThresholdMm.northing,
    alertThresholdMm.level,
  ) + 2;

  const recommendedActions = buildRecommendedActions(projectStatus);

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
      address: project.address,
      frequency: project.frequency,
      instrumentation: project.instrumentation,
      additionalInfo: project.additionalInfo,
      status: project.status,
      lastSurveyDate: latestSurveyDate,
      hasBaseReadings: project.hasBaseReadings,
      surveyCount: project.surveyCount,
      createdAt: project.createdAt,
      updatedAt: project.updatedAt,
    },
    triggerLimits: {
      chartRangeMm,
      warning: {
        easting: `>= ${warningThresholdMm.easting}mm`,
        northing: `>= ${warningThresholdMm.northing}mm`,
        level: `>= ${warningThresholdMm.level}mm`,
        mm: warningThresholdMm,
        value: {
          easting: toNumber(project.thresholds?.eastingWarning),
          northing: toNumber(project.thresholds?.northingWarning),
          level: toNumber(project.thresholds?.levelWarning),
        },
      },
      alert: {
        easting: `>= ${alertThresholdMm.easting}mm`,
        northing: `>= ${alertThresholdMm.northing}mm`,
        level: `>= ${alertThresholdMm.level}mm`,
        mm: alertThresholdMm,
        value: {
          easting: toNumber(project.thresholds?.eastingAlert),
          northing: toNumber(project.thresholds?.northingAlert),
          level: toNumber(project.thresholds?.levelAlert),
        },
      },
      normal: {
        easting: `< ${warningThresholdMm.easting}mm`,
        northing: `< ${warningThresholdMm.northing}mm`,
        level: `< ${warningThresholdMm.level}mm`,
      },
    },
    projectSummary: {
      totalSections: sections.length,
      totalTargets: targets.length,
      totalWarningCount,
      totalAlertCount,
      sectionsWithWarning: sectionsWithData.filter((section) => section.warningCount > 0).length,
      sectionsWithAlert: sectionsWithData.filter((section) => section.alertCount > 0).length,
      projectStatus,
      summaryText: buildProjectSummaryText(
        project.name,
        latestSurveyDate,
        sections.length,
        targets.length,
        totalWarningCount,
        totalAlertCount,
      ),
    },
    recommendedActions,
    additionalInformation: buildAdditionalInformation(
      project,
      earliestSurveyDate,
      latestSurveyDate,
    ),
    sections: sectionsWithData,
    events: events.map((event: any) => ({
      id: event._id,
      eventDate: event.eventDate,
      description: event.description,
      weather: event.weather,
      surveyor: event.surveyor,
    })),
    reportMetadata: {
      generatedAt: new Date(),
      generatedBy: user.fullName,
      reportTitle: `Movement Monitoring Report - ${project.name}`,
    },
  };
};

export const ReportService = {
  requestReport,
};
