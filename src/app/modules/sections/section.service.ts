/* eslint-disable @typescript-eslint/no-explicit-any */
import { AppError } from "../../helpers/AppError";
import { QueryBuilder } from "../../utils/queryBuilder";
import { Project } from "../project/project.model";
import { User } from "../user/user.model";
import type { ISection } from "./section.interface";
import { Section } from "./section.model";

// ── create section  ─────────────────────

const createSection = async (
  userId: string,
  projectId: string,
  payload: Partial<ISection>,
) => {
  const user = await User.findById(userId);
  if (!user || !user.currentCompany)
    throw new AppError(400, "Select company first");

  const project = await Project.findById(projectId);
  if (!project) throw new AppError(404, "Project not found");

  if (!project.company.equals(user.currentCompany)) {
    throw new AppError(403, "Unauthorized");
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
    .populate("project", "name reference") // project fields
    .populate("company", "name email"); // company fields

  return populatedSection;
};

// ── list section  ─────────────────────

const adminListSections = async (
  projectId: string,
  queryParams: Record<string, unknown>,
) => {
  const project = await Project.findById(projectId);

  if (!project) {
    throw new AppError(404, "Project not found");
  }

  const baseQuery = Section.find({ project: projectId });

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
  });

  const queryBuilder = new QueryBuilder(baseQuery, queryParams)
    .search(["name"])
    .filter()
    .sort()
    .fields()
    .paginate();

  const sections = await queryBuilder.build();

  return sections;
};

// ── single section  ─────────────────────
const getSection = async (id: string) => {
  const sec = await Section.findById(id);
  if (!sec) throw new AppError(404, "Section not found");
  return sec;
};

// ── update section  ─────────────────────
const updateSection = async (id: string, payload: Partial<ISection>) => {
  const sec = await Section.findByIdAndUpdate(id, payload, { returnDocument: "after",runValidators:true });
  if (!sec) throw new AppError(404, "Section not found");
  return sec;
};

// ── Delete section  ─────────────────────
const deleteSection = async (id: string) => {
  const sec = await Section.findByIdAndDelete(id);
  if (!sec) throw new AppError(404, "Section not found");
  return sec;
};

// ── REORDER section  ─────────────────────

const reorderSection = async (projectId: string, sections: any[]) => {
  const bulk = sections.map((s) => ({
    updateOne: {
      filter: { _id: s.id, project: projectId },
      update: { order: s.order },
    },
  }));

  await Section.bulkWrite(bulk);
};
export const sectionService = {
  createSection,
  adminListSections,
  myProjectSections,
  getSection,
  updateSection,
  deleteSection,
  reorderSection,
};
