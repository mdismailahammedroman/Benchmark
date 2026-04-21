
import type { Request, Response } from "express";
import { catchAsync } from "../../utils/catchAsync";
import { sectionService } from "./section.service";
import { sendResponse } from "../../utils/sendResponse";

// ── create section  ─────────────────────
const createSection = catchAsync(async (req: Request, res: Response, ) => {
  const userId = (req.user as {userId:string}).userId;
  const result = await sectionService.createSection(userId, req.params.projectId as string, req.body);

  sendResponse(res, {
    success: true,
    statusCode: 201,
    message: "Section created",
    data: result,
  });
});


// ── list section  ─────────────────────
const adminListSections = catchAsync(async (req: Request, res: Response) => {
  const result = await sectionService.adminListSections(
    req.params.projectId as string, req.query
  );

  sendResponse(res, {
    success: true,
    statusCode: 200,
    message: "Admin sections fetched",
    data: result,
  });
});

const myProjectSections = catchAsync(async (req: Request, res: Response) => {
  const userId = (req.user as {userId:string}).userId;

  const result = await sectionService.myProjectSections(
    userId,
    req.params.projectId as string,
    req.query
  );

  sendResponse(res, {
    success: true,
    statusCode: 200,
    message: "My project sections fetched",
    data: result,
  });
});

// ── singel section  ─────────────────────
const getSection = catchAsync(async (req: Request, res: Response) => {
  const result = await sectionService.getSection(req.params.id as string);

  sendResponse(res, {
    success: true,
    statusCode: 200,
    message: "Section fetched",
    data: result,
  });
});

// ── update section  ─────────────────────
const updateSection = catchAsync(async (req: Request, res: Response) => {
  const result = await sectionService.updateSection(req.params.id as string, req.body);

  sendResponse(res, {
    success: true,
    statusCode: 200,
    message: "Section updated",
    data: result,
  });
});


// ── Delete section  ─────────────────────
const deleteSection = catchAsync(async (req: Request, res: Response) => {
  await sectionService.deleteSection(req.params.id as string);

  sendResponse(res, {
    success: true,
    statusCode: 200,
    message: "Section deleted",
  });
});

// ── REORDER section  ─────────────────────
const reorderSection = catchAsync(async (req: Request, res: Response) => {
  const { projectId, sections } = req.body;

  await sectionService.reorderSection(projectId, sections);

  sendResponse(res, {
    success: true,
    statusCode: 200,
    message: "Sections reordered",
  });
});

export const sectionController = {
  createSection,
  adminListSections,
  myProjectSections,
  getSection,
  updateSection,
  deleteSection,
  reorderSection, //after done code then final review
};
