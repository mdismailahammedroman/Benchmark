// modules/sections/section.service.ts
/* eslint-disable @typescript-eslint/no-explicit-any */
import { AppError } from "../../helpers/AppError";
import { QueryBuilder } from "../../utils/queryBuilder";
import { Project } from "../project/project.model";
import { User } from "../user/user.model";
import { Target } from "../target/target.model";
import type { ISection } from "./section.interface";
import { Section } from "./section.model";
import { Types } from "mongoose";

// ── create section ─────────────────────
const createSection = async (
  userId: string,
  projectId: string,
  payload: Partial<ISection>,
) => {
  const user = await User.findById(userId);
  if (!user || !user.currentCompany) {
    throw new AppError(400, "Select company first");
  }

  const project = await Project.findById(projectId);
  if (!project) throw new AppError(404, "Project not found");

  if (!project.company.equals(user.currentCompany)) {
    throw new AppError(403, "Unauthorized");
  }

  // Check duplicate section name
  const existingSection = await Section.findOne({
    project: projectId,
    name: payload.name,
    isDeleted: false,
  });

  if (existingSection) {
    throw new AppError(409, `Section with name "${payload.name}" already exists`);
  }

  const last = await Section.findOne({ project: projectId }).sort("-order");
  const order = last ? last.order + 1 : 1;

  const section = await Section.create({
    name: payload.name,
    project: projectId,
    company: user.currentCompany,
    order,
  });

  const populatedSection = await Section.findById(section._id)
    .populate("project", "name reference")
    .populate("company", "name email");

  return populatedSection;
};

// ── admin list sections ─────────────────────
const adminListSections = async (
  projectId: string,
  queryParams: Record<string, unknown>,
) => {
  const project = await Project.findById(projectId);
  if (!project) {
    throw new AppError(404, "Project not found");
  }

  const baseQuery = Section.find({ project: projectId, isDeleted: false });

  const queryBuilder = new QueryBuilder(baseQuery, queryParams)
    .search(["name"])
    .filter()
    .sort()
    .fields()
    .paginate();

  const sections = await queryBuilder
    .build()
    .populate("project", "name reference")
    .populate("company", "name");

  return sections;
};

// ── my project sections (user) ─────────────────────
const myProjectSections = async (
  userId: string,
  projectId: string,
  queryParams: Record<string, unknown>,
) => {
  const user = await User.findById(userId);

  if (!user?.currentCompany) {
    throw new AppError(400, "Select company first");
  }

  const project = await Project.findOne({
    _id: projectId,
    company: user.currentCompany,
    isDeleted: false,
  });

  if (!project) {
    throw new AppError(403, "Unauthorized project");
  }

  const baseQuery = Section.find({
    project: projectId,
    company: user.currentCompany,
    isDeleted: false,
  });

  const queryBuilder = new QueryBuilder(baseQuery, queryParams)
    .search(["name"])
    .filter()
    .sort()
    .fields()
    .paginate();

  const sections = await queryBuilder.build();

  // Get target count for each section
  const sectionsWithCount = await Promise.all(
    sections.map(async (section) => {
      const targetCount = await Target.countDocuments({
        section: section._id,
        isDeleted: false,
      });
      return {
        ...section.toObject(),
        targetCount,
      };
    })
  );

  return sectionsWithCount;
};

// ── single section ─────────────────────
const getSection = async (id: string) => {
  const section = await Section.findById(id)
    .populate("project", "name reference")
    .populate("company", "name");
  
  if (!section) throw new AppError(404, "Section not found");
  return section;
};

// ── update section ─────────────────────
const updateSection = async (id: string, payload: Partial<ISection>) => {
  const section = await Section.findByIdAndUpdate(
    id, 
    { name: payload.name }, 
    { returnDocument: "after", runValidators: true }
  );
  if (!section) throw new AppError(404, "Section not found");
  return section;
};

// ── Delete section (with cleanup) ─────────────────────
const deleteSection = async (id: string) => {
  const section = await Section.findById(id);
  if (!section) throw new AppError(404, "Section not found");

  // ✅ Check if section has targets
  const targetCount = await Target.countDocuments({
    section: id,
    isDeleted: false,
  });

  if (targetCount > 0) {
    throw new AppError(409, `Cannot delete section with ${targetCount} targets. Move or delete targets first.`);
  }

  // ✅ Soft delete section
  const deleted = await Section.findByIdAndUpdate(
    id,
    { isDeleted: true, deletedAt: new Date() },
    { new: true }
  );

  return deleted;
};

// ── REORDER sections ─────────────────────
const reorderSections = async (sections: { id: string; order: number }[]) => {
  if (!sections || sections.length === 0) {
    throw new AppError(400, "No sections data provided");
  }

  const bulkOps = sections.map((s) => ({
    updateOne: {
      filter: { _id: new Types.ObjectId(s.id) },
      update: { order: s.order },
    },
  }));

  const result = await Section.bulkWrite(bulkOps);
  
  if (result.modifiedCount === 0) {
    throw new AppError(400, "Failed to reorder sections");
  }

  return { message: "Sections reordered successfully", modifiedCount: result.modifiedCount };
};

// ── Get sections with target details (for report) ─────────────────────
const getSectionsWithTargets = async (projectId: string) => {
  const sections = await Section.find({
    project: projectId,
    isDeleted: false,
  }).sort({ order: 1 });

  const sectionsWithData = [];

  for (const section of sections) {
    const targets = await Target.find({
      section: section._id,
      isDeleted: false,
    }).sort({ order: 1 });

    sectionsWithData.push({
      _id: section._id,
      name: section.name,
      order: section.order,
      targetCount: targets.length,
      targets: targets.map(t => ({
        id: t._id,
        name: t.name,
        order: t.order,
        hasBaseReading: t.hasBaseReading,
      })),
    });
  }

  return sectionsWithData;
};

export const sectionService = {
  createSection,
  adminListSections,
  myProjectSections,
  getSection,
  updateSection,
  deleteSection,
  reorderSections,
  getSectionsWithTargets,
};