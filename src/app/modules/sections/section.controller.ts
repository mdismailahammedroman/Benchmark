// modules/sections/section.controller.ts
import type { Request, Response } from "express";
import { catchAsync } from "../../utils/catchAsync";
import { sectionService } from "./section.service";
import { sendResponse } from "../../utils/sendResponse";

const createSection = catchAsync(async (req: Request, res: Response) => {
  const userId = (req.user as { userId: string }).userId;
  const result = await sectionService.createSection(
    userId,
    req.params.projectId as string,
    req.body
  );

  sendResponse(res, {
    success: true,
    statusCode: 201,
    message: "Section created successfully",
    data: result,
  });
});

const adminListSections = catchAsync(async (req: Request, res: Response) => {
  const result = await sectionService.adminListSections(
    req.params.projectId as string,
    req.query
  );

  sendResponse(res, {
    success: true,
    statusCode: 200,
    message: "Sections fetched successfully",
    data: result,
  });
});

const myProjectSections = catchAsync(async (req: Request, res: Response) => {
  const userId = (req.user as { userId: string }).userId;
  const result = await sectionService.myProjectSections(
    userId,
    req.params.projectId as string,
    req.query
  );

  sendResponse(res, {
    success: true,
    statusCode: 200,
    message: "Project sections fetched successfully",
    data: result,
  });
});

const getSection = catchAsync(async (req: Request, res: Response) => {
  const result = await sectionService.getSection(req.params.id as string);

  sendResponse(res, {
    success: true,
    statusCode: 200,
    message: "Section fetched successfully",
    data: result,
  });
});

const updateSection = catchAsync(async (req: Request, res: Response) => {
  const result = await sectionService.updateSection(req.params.id as string, req.body);

  sendResponse(res, {
    success: true,
    statusCode: 200,
    message: "Section updated successfully",
    data: result,
  });
});

const deleteSection = catchAsync(async (req: Request, res: Response) => {
  await sectionService.deleteSection(req.params.id as string);

  sendResponse(res, {
    success: true,
    statusCode: 200,
    message: "Section deleted successfully",
  });
});

// ✅ Fixed: reorder sections - body থেকে sections array নেবে
const reorderSections = catchAsync(async (req: Request, res: Response) => {
  const { sections } = req.body;

  if (!sections || !Array.isArray(sections)) {
    return sendResponse(res, {
      success: false,
      statusCode: 400,
      message: "Invalid request. 'sections' array required.",
    });
  }

  const result = await sectionService.reorderSections(sections);

  sendResponse(res, {
    success: true,
    statusCode: 200,
    message: result.message,
    data: result,
  });
});

// Get sections with targets (for report)
const getSectionsWithTargets = catchAsync(async (req: Request, res: Response) => {
  const result = await sectionService.getSectionsWithTargets(req.params.projectId as string);

  sendResponse(res, {
    success: true,
    statusCode: 200,
    message: "Sections with targets fetched successfully",
    data: result,
  });
});

export const sectionController = {
  createSection,
  adminListSections,
  myProjectSections,
  getSection,
  updateSection,
  deleteSection,
  reorderSections,
  getSectionsWithTargets,
};