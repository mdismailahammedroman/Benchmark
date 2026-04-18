/* eslint-disable @typescript-eslint/no-explicit-any */
import { AppError } from "../../helpers/AppError";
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
const listSections = async (projectId: string) => {
  return Section.find({ project: projectId }).sort({ order: 1 });
};

// ── singel section  ─────────────────────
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
  listSections,
  getSection,
  updateSection,
  deleteSection,
  reorderSection,
};
