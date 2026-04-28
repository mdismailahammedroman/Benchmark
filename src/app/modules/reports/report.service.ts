import crypto from "node:crypto";
import { existsSync } from "node:fs";
import * as fs from "node:fs/promises";
import path from "node:path";
import { Types } from "mongoose";
import { StatusCodes } from "http-status-codes";
import { Event } from "../event/event.model";
import { AppError } from "../../helpers/AppError";
import { Company } from "../company/company.model";
import { Project } from "../project/project.model";
import { Report } from "./report.model";
import {
  ReportStatus,
  ReportType,
  type IReportFilter,
} from "./report.interface";
import { Section } from "../sections/section.model";
import { SurveyReading } from "../surveyReading/survey.model";
import { Target } from "../target/target.model";
import { User } from "../user/user.model";
import { userRole } from "../user/user.interface";
import { pdfGenerator } from "./pdf-generator.service";
import { envVar } from "../../config/envVar";

type AxisKey = "easting" | "northing" | "level";
type Vector3 = Record<AxisKey, number>;
type RagStatus = Record<AxisKey, "green" | "amber" | "red">;
type ReportQueryParams = Record<string, unknown>;
type AuthenticatedUser = Awaited<ReturnType<typeof getUserOrThrow>>;
type AccessibleReport = Awaited<ReturnType<typeof getAccessibleReportOrThrow>>;

const REPORT_STORAGE_DIR = path.join(process.cwd(), "logs", "reports");
const DEFAULT_SHARE_EXPIRY_DAYS = 7;
const MAX_SHARE_EXPIRY_DAYS = 30;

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
  easting:
    source?.easting === "red" || source?.easting === "amber"
      ? source.easting
      : "green",
  northing:
    source?.northing === "red" || source?.northing === "amber"
      ? source.northing
      : "green",
  level:
    source?.level === "red" || source?.level === "amber"
      ? source.level
      : "green",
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
  project: {
    address?: string | null;
    reference?: string | null;
    surveyCount?: number | null;
    additionalInfo?: string | null;
  },
  earliestSurveyDate: Date | null,
  latestSurveyDate: Date | string | null,
) => {
  const lines = [
    project.address ? `Project address: ${project.address}` : null,
    project.reference ? `Project reference: ${project.reference}` : null,
    earliestSurveyDate
      ? `Baseline reading date: ${formatDateLabel(earliestSurveyDate)}`
      : null,
    latestSurveyDate
      ? `Last survey date: ${formatDateLabel(latestSurveyDate)}`
      : null,
    project.surveyCount ? `Total surveys recorded: ${project.surveyCount}` : null,
    project.additionalInfo || null,
  ].filter(Boolean);

  return lines.join("\n\n");
};

const getUserOrThrow = async (userId: string) => {
  const user = await User.findById(userId)
    .select("fullName email phoneNumber address currentCompany role")
    .lean();

  if (!user) {
    throw new AppError(StatusCodes.NOT_FOUND, "User not found");
  }

  return user;
};

const getProjectOrThrow = async (projectId: string) => {
  if (!Types.ObjectId.isValid(projectId)) {
    throw new AppError(StatusCodes.BAD_REQUEST, "Invalid project ID format");
  }

  const project = await Project.findOne({
    _id: new Types.ObjectId(projectId),
    isDeleted: false,
  }).lean();

  if (!project) {
    throw new AppError(
      StatusCodes.NOT_FOUND,
      `Project not found with ID: ${projectId}`,
    );
  }

  return project;
};

const ensureProjectAccess = (
  user: AuthenticatedUser,
  project: {
    _id: Types.ObjectId;
    company: Types.ObjectId;
    owner: Types.ObjectId;
  },
) => {
  if (user.role === userRole.ADMIN) {
    return;
  }

  const userId = user._id.toString();
  const currentCompanyId = user.currentCompany?.toString() ?? null;
  const projectCompanyId = project.company.toString();
  const projectOwnerId = project.owner.toString();

  if (projectOwnerId === userId) {
    return;
  }

  if (!currentCompanyId) {
    throw new AppError(StatusCodes.BAD_REQUEST, "Select company first");
  }

  if (projectCompanyId !== currentCompanyId) {
    throw new AppError(StatusCodes.FORBIDDEN, "Unauthorized project access");
  }
};

const parseObjectIdArray = (
  values?: Types.ObjectId[] | string[] | null,
): Types.ObjectId[] => {
  if (!Array.isArray(values)) return [];

  return values
    .map((value) => value.toString())
    .filter((value) => Types.ObjectId.isValid(value))
    .map((value) => new Types.ObjectId(value));
};

const buildDateRangeFilter = (
  startDate?: Date | string | null,
  endDate?: Date | string | null,
) => {
  const range: Record<string, Date> = {};

  if (startDate) {
    const parsedStart = new Date(startDate);
    if (!Number.isNaN(parsedStart.getTime())) {
      range.$gte = parsedStart;
    }
  }

  if (endDate) {
    const parsedEnd = new Date(endDate);
    if (!Number.isNaN(parsedEnd.getTime())) {
      range.$lte = parsedEnd;
    }
  }

  return Object.keys(range).length ? range : undefined;
};

const slugify = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "") || "report";

const ensureReportsDirectory = async () => {
  await fs.mkdir(REPORT_STORAGE_DIR, { recursive: true });
};

const buildPdfFileName = (reportNumber: string, projectName: string) =>
  `${reportNumber}_${slugify(projectName)}.pdf`;

const toRelativePdfPath = (fileName: string) =>
  path.posix.join("logs", "reports", fileName);

const toAbsolutePdfPath = (pdfUrl: string) =>
  path.isAbsolute(pdfUrl) ? pdfUrl : path.join(process.cwd(), pdfUrl);

const generateReportNumber = async () => {
  const year = new Date().getUTCFullYear();
  const yearStart = new Date(Date.UTC(year, 0, 1));
  const nextYearStart = new Date(Date.UTC(year + 1, 0, 1));

  const count = await Report.countDocuments({
    createdAt: { $gte: yearStart, $lt: nextYearStart },
  });

  return `RPT-${year}-${String(count + 1).padStart(4, "0")}`;
};

const getEffectiveReportStatus = (report: {
  status: ReportStatus;
  expiresAt?: Date | null;
}) => {
  if (report.expiresAt && new Date(report.expiresAt).getTime() <= Date.now()) {
    return ReportStatus.EXPIRED;
  }

  return report.status;
};

const buildSharedLinks = (shareToken?: string | null) => {
  if (!shareToken) {
    return {
      apiPath: null,
      frontendUrl: null,
    };
  }

  return {
    apiPath: `/api/v1/report/shared/${shareToken}`,
    frontendUrl: `${envSafeFrontendUrl()}/shared-report/${shareToken}`,
  };
};

const envSafeFrontendUrl = () => {
  const frontendUrl = envVar.Frontend_URL?.trim();
  return frontendUrl ? frontendUrl.replace(/\/+$/, "") : "";
};

const serializeReport = (report: {
  _id: Types.ObjectId;
  reportNumber: string;
  title: string;
  description?: string | null;
  project:
    | Types.ObjectId
    | { _id: Types.ObjectId; name?: string; reference?: string | null };
  company?:
    | Types.ObjectId
    | { _id: Types.ObjectId; name?: string; email?: string | null };
  requestedBy?:
    | Types.ObjectId
    | { _id: Types.ObjectId; fullName?: string; email?: string | null };
  reportType: ReportType;
  filters?: IReportFilter;
  fromDate?: Date | null;
  toDate?: Date | null;
  includedTargets?: Types.ObjectId[];
  pdfUrl?: string | null;
  pdfFileName?: string | null;
  pdfSizeBytes?: number | null;
  status: ReportStatus;
  failureReason?: string | null;
  isPaid: boolean;
  priceGBP: number;
  downloadCount: number;
  lastDownloadedAt?: Date | null;
  expiresAt: Date;
  completedAt?: Date | null;
  shareToken?: string | null;
  shareTokenExpires?: Date | null;
  metadata?: {
    totalSections?: number;
    totalTargets?: number;
    totalReadings?: number;
    warningCount?: number;
    alertCount?: number;
    generatedAt?: Date;
    reportDuration?: number;
  } | null;
  createdAt: Date;
  updatedAt: Date;
}) => {
  const status = getEffectiveReportStatus(report);
  const project =
    report.project && typeof report.project === "object" && "_id" in report.project
      ? report.project
      : { _id: report.project as Types.ObjectId };
  const company =
    report.company && typeof report.company === "object" && "_id" in report.company
      ? report.company
      : report.company
        ? { _id: report.company as Types.ObjectId }
        : null;
  const requestedBy =
    report.requestedBy &&
    typeof report.requestedBy === "object" &&
    "_id" in report.requestedBy
      ? report.requestedBy
      : report.requestedBy
        ? { _id: report.requestedBy as Types.ObjectId }
        : null;
  const shareLinks = buildSharedLinks(report.shareToken);

  return {
    _id: report._id,
    reportNumber: report.reportNumber,
    title: report.title,
    description: report.description ?? null,
    project: {
      _id: project._id,
      name: "name" in project ? project.name ?? null : null,
      reference: "reference" in project ? project.reference ?? null : null,
    },
    company: company
      ? {
          _id: company._id,
          name: "name" in company ? company.name ?? null : null,
          email: "email" in company ? company.email ?? null : null,
        }
      : null,
    requestedBy: requestedBy
      ? {
          _id: requestedBy._id,
          fullName: "fullName" in requestedBy ? requestedBy.fullName ?? null : null,
          email: "email" in requestedBy ? requestedBy.email ?? null : null,
        }
      : null,
    reportType: report.reportType,
    filters: report.filters ?? {},
    fromDate: report.fromDate ?? null,
    toDate: report.toDate ?? null,
    includedTargets: report.includedTargets ?? [],
    pdfUrl: report.pdfUrl ?? null,
    pdfFileName: report.pdfFileName ?? null,
    pdfSizeBytes: report.pdfSizeBytes ?? null,
    status,
    isExpired: status === ReportStatus.EXPIRED,
    failureReason: report.failureReason ?? null,
    isPaid: report.isPaid,
    priceGBP: report.priceGBP,
    downloadCount: report.downloadCount,
    lastDownloadedAt: report.lastDownloadedAt ?? null,
    expiresAt: report.expiresAt,
    completedAt: report.completedAt ?? null,
    shareToken: report.shareToken ?? null,
    shareTokenExpires: report.shareTokenExpires ?? null,
    shareApiPath: shareLinks.apiPath,
    shareFrontendUrl: shareLinks.frontendUrl,
    downloadPath: `/api/v1/report/${report._id.toString()}/download`,
    statusPath: `/api/v1/report/${report._id.toString()}/status`,
    metadata: report.metadata ?? null,
    createdAt: report.createdAt,
    updatedAt: report.updatedAt,
  };
};

const getRequestedByUserId = (report: {
  requestedBy:
    | Types.ObjectId
    | {
        _id: Types.ObjectId;
      };
}) => {
  const requestedBy = report.requestedBy as Types.ObjectId | { _id: Types.ObjectId };

  if (requestedBy && typeof requestedBy === "object" && "_id" in requestedBy) {
    return requestedBy._id.toString();
  }

  return String(requestedBy);
};

const getProjectIdFromReport = (report: {
  project:
    | Types.ObjectId
    | {
        _id: Types.ObjectId;
      };
}) => {
  const project = report.project as Types.ObjectId | { _id: Types.ObjectId };

  if (project && typeof project === "object" && "_id" in project) {
    return project._id.toString();
  }

  return String(project);
};

const ensureReportAccessibleFilter = (user: AuthenticatedUser) => {
  if (user.role === userRole.ADMIN) {
    return {};
  }

  if (user.currentCompany) {
    return {
      $or: [{ company: user.currentCompany }, { requestedBy: user._id }],
    };
  }

  return { requestedBy: user._id };
};

const getAccessibleReportOrThrow = async (
  userId: string,
  reportId: string,
) => {
  if (!Types.ObjectId.isValid(reportId)) {
    throw new AppError(StatusCodes.BAD_REQUEST, "Invalid report ID format");
  }

  const user = await getUserOrThrow(userId);
  const accessFilter = ensureReportAccessibleFilter(user);

  const report = await Report.findOne({
    _id: new Types.ObjectId(reportId),
    ...accessFilter,
  })
    .populate("project", "name reference")
    .populate("company", "name email")
    .populate("requestedBy", "fullName email");

  if (!report) {
    throw new AppError(StatusCodes.NOT_FOUND, "Report not found");
  }

  return report;
};

const buildReportData = async (
  userId: string,
  projectId: string,
  filters?: IReportFilter,
  skipAccessCheck = false,
) => {
  const user = await getUserOrThrow(userId);
  const project = await getProjectOrThrow(projectId);

  if (!skipAccessCheck) {
    ensureProjectAccess(user, project);
  }

  const company = await Company.findById(project.company)
    .select("name email phone website address logo reportBranding")
    .lean();

  const requestedSectionIds = parseObjectIdArray(filters?.sections);
  const requestedTargetIds = parseObjectIdArray(filters?.targets);
  const dateRangeFilter = buildDateRangeFilter(
    filters?.startDate,
    filters?.endDate,
  );

  const sectionQuery: Record<string, unknown> = {
    project: project._id,
    isDeleted: false,
  };

  if (requestedSectionIds.length) {
    sectionQuery._id = { $in: requestedSectionIds };
  }

  const sections = await Section.find(sectionQuery).sort({ order: 1 }).lean();
  const sectionIds = sections.map((section) => section._id);

  const targetQuery: Record<string, unknown> = {
    project: project._id,
    isDeleted: false,
  };

  if (sectionIds.length) {
    targetQuery.section = { $in: sectionIds };
  } else if (requestedSectionIds.length) {
    targetQuery.section = { $in: [] };
  }

  if (requestedTargetIds.length) {
    targetQuery._id = { $in: requestedTargetIds };
  }

  const targets = await Target.find(targetQuery)
    .sort({ order: 1, name: 1 })
    .lean();
  const targetIds = targets.map((target) => target._id);

  const readingQuery: Record<string, unknown> = {
    project: project._id,
    isDeleted: false,
  };

  if (targetIds.length) {
    readingQuery.target = { $in: targetIds };
  } else {
    readingQuery.target = { $in: [] };
  }

  if (dateRangeFilter) {
    readingQuery.surveyDate = dateRangeFilter;
  }

  const allReadings = await SurveyReading.find(readingQuery)
    .sort({ surveyDate: 1 })
    .lean();

  const eventQuery: Record<string, unknown> = {
    project: project._id,
    isDeleted: false,
  };

  if (dateRangeFilter) {
    eventQuery.eventDate = dateRangeFilter;
  }

  const events = await Event.find(eventQuery).sort({ eventDate: -1 }).lean();

  const readingsByTarget = new Map<string, typeof allReadings>();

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

  const sectionsWithData = sections
    .map((section) => {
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
          const previousTimelineReading =
            index > 0 ? targetReadings[index - 1] : null;

          const movementFromPreviousMeters =
            reading.movementFromPrevious ??
            (previousTimelineReading
              ? {
                  easting:
                    toNumber(reading.surveyReadings?.easting) -
                    toNumber(previousTimelineReading.surveyReadings?.easting),
                  northing:
                    toNumber(reading.surveyReadings?.northing) -
                    toNumber(previousTimelineReading.surveyReadings?.northing),
                  level:
                    toNumber(reading.surveyReadings?.level) -
                    toNumber(previousTimelineReading.surveyReadings?.level),
                }
              : emptyVector());

          return {
            surveyDate: reading.surveyDate,
            visitNumber: index + 1,
            readings: readingVector(reading.surveyReadings),
            movementFromBase: vectorFromSource(reading.movementFromBase),
            movementFromBaseMm: vectorToMillimetres(reading.movementFromBase),
            movementFromPrevious: vectorFromSource(movementFromPreviousMeters),
            movementFromPreviousMm: vectorToMillimetres(
              movementFromPreviousMeters,
            ),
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
        imageUrl: (section as { imageUrl?: string | null }).imageUrl ?? null,
        imageBase64:
          (section as { imageBase64?: string | null }).imageBase64 ?? null,
        sitePlanImage:
          (section as { sitePlanImage?: string | null }).sitePlanImage ?? null,
        drawingImage:
          (section as { drawingImage?: string | null }).drawingImage ?? null,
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
    })
    .filter((section) => section.targets.length > 0 || !requestedTargetIds.length);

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

  const chartRangeMm =
    Math.max(
      10,
      warningThresholdMm.easting,
      warningThresholdMm.northing,
      warningThresholdMm.level,
      alertThresholdMm.easting,
      alertThresholdMm.northing,
      alertThresholdMm.level,
    ) + 2;

  const recommendedActions = buildRecommendedActions(projectStatus);
  const totalReadings = allReadings.length;

  return {
    user: {
      id: user._id,
      fullName: user.fullName,
      email: user.email,
      phoneNumber: user.phoneNumber,
      address: user.address,
    },
    company: {
      id: company?._id ?? null,
      name: company?.name ?? null,
      email: company?.email ?? null,
      phone: company?.phone ?? null,
      website: company?.website ?? null,
      address: company?.address ?? null,
      logo: company?.logo ?? null,
      branding: company?.reportBranding ?? null,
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
      totalSections: sectionsWithData.length,
      totalTargets: targets.length,
      totalReadings,
      totalWarningCount,
      totalAlertCount,
      sectionsWithWarning: sectionsWithData.filter(
        (section) => section.warningCount > 0,
      ).length,
      sectionsWithAlert: sectionsWithData.filter(
        (section) => section.alertCount > 0,
      ).length,
      projectStatus,
      summaryText: buildProjectSummaryText(
        project.name,
        latestSurveyDate,
        sectionsWithData.length,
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
    events: events.map(
      (event: {
        _id: Types.ObjectId;
        eventDate?: Date | null;
        description?: string | null;
        weather?: string | null;
        surveyor?: string | null;
      }) => ({
        id: event._id,
        eventDate: event.eventDate ?? null,
        description: event.description ?? null,
        weather: event.weather ?? null,
        surveyor: event.surveyor ?? null,
      }),
    ),
    reportMetadata: {
      generatedAt: new Date(),
      generatedBy: user.fullName,
      reportTitle: `Movement Monitoring Report - ${project.name}`,
    },
  };
};

const createStoredReport = async (
  userId: string,
  projectId: string,
  filters?: IReportFilter,
) => {
  const user = await getUserOrThrow(userId);
  const project = await getProjectOrThrow(projectId);

  ensureProjectAccess(user, project);

  const reportData = await buildReportData(userId, projectId, filters);
  const reportNumber = await generateReportNumber();
  const fileName = buildPdfFileName(reportNumber, reportData.project.name);
  const pdfRelativePath = toRelativePdfPath(fileName);

  const report = await Report.create({
    reportNumber,
    title: reportData.reportMetadata.reportTitle,
    description: `Generated PDF report for ${reportData.project.name}`,
    project: project._id,
    company: project.company,
    requestedBy: user._id,
    reportType: ReportType.PROJECT_SUMMARY,
    filters: {
      startDate: filters?.startDate ?? undefined,
      endDate: filters?.endDate ?? undefined,
      sections: parseObjectIdArray(filters?.sections),
      targets: parseObjectIdArray(filters?.targets),
      includeCharts: filters?.includeCharts ?? true,
      includeRawData: filters?.includeRawData ?? false,
    },
    fromDate: filters?.startDate ?? undefined,
    toDate: filters?.endDate ?? undefined,
    includedTargets: reportData.sections.flatMap(
      (section: { targets: Array<{ _id: Types.ObjectId }> }) =>
        section.targets.map((target) => target._id),
    ),
    pdfUrl: pdfRelativePath,
    pdfFileName: fileName,
    status: ReportStatus.PROCESSING,
    isPaid: true,
    priceGBP: 0,
    metadata: {
      totalSections: reportData.projectSummary.totalSections,
      totalTargets: reportData.projectSummary.totalTargets,
      totalReadings: reportData.projectSummary.totalReadings,
      warningCount: reportData.projectSummary.totalWarningCount,
      alertCount: reportData.projectSummary.totalAlertCount,
      generatedAt: reportData.reportMetadata.generatedAt,
      reportDuration: 0,
    },
  });

  const startedAt = Date.now();

  try {
    const pdfBuffer = await pdfGenerator.generateFromData(reportData);

    await ensureReportsDirectory();
    await fs.writeFile(path.join(REPORT_STORAGE_DIR, fileName), pdfBuffer);

    const completedReport = await Report.findByIdAndUpdate(
      report._id,
      {
        status: ReportStatus.COMPLETED,
        failureReason: null,
        completedAt: new Date(),
        pdfUrl: pdfRelativePath,
        pdfFileName: fileName,
        pdfSizeBytes: pdfBuffer.byteLength,
        metadata: {
          totalSections: reportData.projectSummary.totalSections,
          totalTargets: reportData.projectSummary.totalTargets,
          totalReadings: reportData.projectSummary.totalReadings,
          warningCount: reportData.projectSummary.totalWarningCount,
          alertCount: reportData.projectSummary.totalAlertCount,
          generatedAt: reportData.reportMetadata.generatedAt,
          reportDuration: Date.now() - startedAt,
        },
      },
      { new: true },
    )
      .populate("project", "name reference")
      .populate("company", "name email")
      .populate("requestedBy", "fullName email");

    if (!completedReport) {
      throw new AppError(StatusCodes.NOT_FOUND, "Report not found after save");
    }

    return {
      report: completedReport,
      pdfBuffer,
      fileName,
    };
  } catch (error) {
    await Report.findByIdAndUpdate(report._id, {
      status: ReportStatus.FAILED,
      failureReason:
        error instanceof Error ? error.message : "Failed to generate PDF",
    });
    throw error;
  }
};

const requestReport = async (
  userId: string,
  projectId: string,
  filters?: IReportFilter,
) => buildReportData(userId, projectId, filters);

const listReport = async (userId: string, queryParams: ReportQueryParams) => {
  const user = await getUserOrThrow(userId);
  const accessFilter = ensureReportAccessibleFilter(user);
  const page = Math.max(1, Number(queryParams.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(queryParams.limit) || 10));
  const skip = (page - 1) * limit;
  const now = new Date();

  const andConditions: Record<string, unknown>[] = [];

  if (Object.keys(accessFilter).length) {
    andConditions.push(accessFilter);
  }

  if (typeof queryParams.status === "string" && queryParams.status.trim()) {
    const requestedStatus = queryParams.status.trim();

    if (requestedStatus === ReportStatus.EXPIRED) {
      andConditions.push({ expiresAt: { $lte: now } });
    } else {
      andConditions.push({ status: requestedStatus, expiresAt: { $gt: now } });
    }
  }

  if (typeof queryParams.isPaid === "string") {
    if (queryParams.isPaid === "true") andConditions.push({ isPaid: true });
    if (queryParams.isPaid === "false") andConditions.push({ isPaid: false });
  }

  if (
    typeof queryParams.projectId === "string" &&
    Types.ObjectId.isValid(queryParams.projectId)
  ) {
    andConditions.push({ project: new Types.ObjectId(queryParams.projectId) });
  }

  if (typeof queryParams.search === "string" && queryParams.search.trim()) {
    const searchRegex = new RegExp(queryParams.search.trim(), "i");
    andConditions.push({
      $or: [{ title: searchRegex }, { reportNumber: searchRegex }],
    });
  }

  const filters =
    andConditions.length > 0 ? { $and: andConditions } : {};

  const [reports, totalCount] = await Promise.all([
    Report.find(filters)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate("project", "name reference")
      .populate("company", "name email")
      .populate("requestedBy", "fullName email"),
    Report.countDocuments(filters),
  ]);

  return {
    data: reports.map((report) => serializeReport(report.toObject())),
    meta: {
      totalCount,
      totalPages: Math.ceil(totalCount / limit) || 1,
      currentPage: page,
      limit,
    },
  };
};

const getReport = async (userId: string, reportId: string) => {
  const report = await getAccessibleReportOrThrow(userId, reportId);
  return serializeReport(report.toObject());
};

const getReportStatus = async (userId: string, reportId: string) => {
  const report = await getAccessibleReportOrThrow(userId, reportId);
  const serialized = serializeReport(report.toObject());

  return {
    _id: serialized._id,
    reportNumber: serialized.reportNumber,
    status: serialized.status,
    isExpired: serialized.isExpired,
    completedAt: serialized.completedAt,
    failureReason: serialized.failureReason,
    downloadCount: serialized.downloadCount,
    lastDownloadedAt: serialized.lastDownloadedAt,
    expiresAt: serialized.expiresAt,
    pdfFileName: serialized.pdfFileName,
  };
};

const readExistingPdfBuffer = async (report: AccessibleReport) => {
  if (!report.pdfUrl) {
    return null;
  }

  const absolutePath = toAbsolutePdfPath(report.pdfUrl);

  if (!existsSync(absolutePath)) {
    return null;
  }

  return fs.readFile(absolutePath);
};

const regenerateStoredReportPdf = async (report: AccessibleReport) => {
  const requestedByUserId = getRequestedByUserId(report);
  const projectId = getProjectIdFromReport(report);
  const reportData = await buildReportData(
    requestedByUserId,
    projectId,
    report.filters,
    true,
  );
  const pdfBuffer = await pdfGenerator.generateFromData(reportData);
  const fileName =
    report.pdfFileName ??
    buildPdfFileName(report.reportNumber, reportData.project.name);
  const pdfRelativePath = toRelativePdfPath(fileName);

  await ensureReportsDirectory();
  await fs.writeFile(path.join(REPORT_STORAGE_DIR, fileName), pdfBuffer);

  await Report.findByIdAndUpdate(report._id, {
    status: ReportStatus.COMPLETED,
    failureReason: null,
    completedAt: new Date(),
    pdfUrl: pdfRelativePath,
    pdfFileName: fileName,
    pdfSizeBytes: pdfBuffer.byteLength,
    metadata: {
      totalSections: reportData.projectSummary.totalSections,
      totalTargets: reportData.projectSummary.totalTargets,
      totalReadings: reportData.projectSummary.totalReadings,
      warningCount: reportData.projectSummary.totalWarningCount,
      alertCount: reportData.projectSummary.totalAlertCount,
      generatedAt: reportData.reportMetadata.generatedAt,
      reportDuration: report.metadata?.reportDuration ?? 0,
    },
  });

  return {
    pdfBuffer,
    fileName,
  };
};

const downloadReport = async (userId: string, reportId: string) => {
  const report = await getAccessibleReportOrThrow(userId, reportId);

  if (getEffectiveReportStatus(report) === ReportStatus.EXPIRED) {
    throw new AppError(StatusCodes.GONE, "This report has expired");
  }

  const existingPdf = await readExistingPdfBuffer(report);
  const regenerated =
    existingPdf === null ? await regenerateStoredReportPdf(report) : null;
  const pdfBuffer = regenerated?.pdfBuffer ?? existingPdf;
  const fileName =
    regenerated?.fileName ?? report.pdfFileName ?? `${report.reportNumber}.pdf`;

  if (!pdfBuffer) {
    throw new AppError(StatusCodes.NOT_FOUND, "Report PDF is not available");
  }

  await Report.findByIdAndUpdate(report._id, {
    $inc: { downloadCount: 1 },
    $set: { lastDownloadedAt: new Date() },
  });

  return {
    pdfBuffer,
    fileName,
  };
};

const generateProjectPDF = async (userId: string, projectId: string) => {
  const reportData = await buildReportData(userId, projectId);
  const pdfBuffer = await pdfGenerator.generateFromData(reportData);

  return {
    pdfBuffer,
    fileName: `report_${slugify(reportData.project.name)}.pdf`,
  };
};

const downloadProjectPDF = async (userId: string, projectId: string) => {
  const { report, pdfBuffer, fileName } = await createStoredReport(
    userId,
    projectId,
  );

  await Report.findByIdAndUpdate(report._id, {
    $inc: { downloadCount: 1 },
    $set: { lastDownloadedAt: new Date() },
  });

  return {
    pdfBuffer,
    fileName,
    report: serializeReport(report.toObject()),
  };
};

const generateShareLink = async (
  userId: string,
  reportId: string,
  expiresInDays = DEFAULT_SHARE_EXPIRY_DAYS,
) => {
  const report = await getAccessibleReportOrThrow(userId, reportId);

  if (getEffectiveReportStatus(report) === ReportStatus.EXPIRED) {
    throw new AppError(
      StatusCodes.GONE,
      "Cannot create a share link for an expired report",
    );
  }

  const clampedDays = Math.min(
    MAX_SHARE_EXPIRY_DAYS,
    Math.max(1, Math.floor(expiresInDays) || DEFAULT_SHARE_EXPIRY_DAYS),
  );
  const shareToken = crypto.randomBytes(24).toString("hex");
  const shareTokenExpires = new Date(
    Date.now() + clampedDays * 24 * 60 * 60 * 1000,
  );

  const updatedReport = await Report.findByIdAndUpdate(
    report._id,
    {
      shareToken,
      shareTokenExpires,
    },
    { new: true },
  )
    .populate("project", "name reference")
    .populate("company", "name email")
    .populate("requestedBy", "fullName email");

  if (!updatedReport) {
    throw new AppError(StatusCodes.NOT_FOUND, "Report not found");
  }

  const shareLinks = buildSharedLinks(shareToken);

  return {
    report: serializeReport(updatedReport.toObject()),
    shareToken,
    shareApiPath: shareLinks.apiPath,
    shareFrontendUrl: shareLinks.frontendUrl,
    shareTokenExpires,
  };
};

const accessSharedReport = async (shareToken: string) => {
  const report = await Report.findOne({
    shareToken,
  })
    .populate("project", "name reference")
    .populate("company", "name email")
    .populate("requestedBy", "fullName email");

  if (!report) {
    throw new AppError(StatusCodes.NOT_FOUND, "Shared report not found");
  }

  if (
    !report.shareTokenExpires ||
    new Date(report.shareTokenExpires).getTime() <= Date.now()
  ) {
    throw new AppError(StatusCodes.GONE, "This share link has expired");
  }

  if (getEffectiveReportStatus(report) === ReportStatus.EXPIRED) {
    throw new AppError(StatusCodes.GONE, "This report has expired");
  }

  const requestedByUserId = getRequestedByUserId(report);
  const projectId = getProjectIdFromReport(report);
  const reportData = await buildReportData(
    requestedByUserId,
    projectId,
    report.filters,
    true,
  );

  return {
    report: serializeReport(report.toObject()),
    reportData,
  };
};

const deleteReport = async (userId: string, reportId: string) => {
  const report = await getAccessibleReportOrThrow(userId, reportId);

  if (report.pdfUrl) {
    const absolutePath = toAbsolutePdfPath(report.pdfUrl);

    if (existsSync(absolutePath)) {
      await fs.unlink(absolutePath).catch(() => null);
    }
  }

  await Report.findByIdAndUpdate(report._id, {
    isDeleted: true,
    deletedAt: new Date(),
  });
};

export const ReportService = {
  requestReport,
  listReport,
  getReport,
  downloadReport,
  generateProjectPDF,
  downloadProjectPDF,
  getReportStatus,
  generateShareLink,
  accessSharedReport,
  deleteReport,
};
