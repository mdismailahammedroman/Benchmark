import { Event } from './event.model';
import { AppError } from '../../helpers/AppError';
import { StatusCodes } from 'http-status-codes';
import type { IEvent } from './event.interface';
import { Project } from '../project/project.model';
import { User } from '../user/user.model';


// Create Event─────────────────────
const createEvent = async (userId: string, payload: Partial<IEvent>) => {
  // 1️⃣ user check
  const user = await User.findById(userId);

  if (!user) {
    throw new AppError(StatusCodes.NOT_FOUND, "User not found");
  }

  if (!user.currentCompany) {
    throw new AppError(StatusCodes.BAD_REQUEST, "Select company first");
  }

  const userCompanyId = user.currentCompany.toString();

  console.log("USER COMPANY:", userCompanyId);

  // 2️⃣ project fetch (IMPORTANT FIX)
  const project = await Project.findById(payload.project);

  if (!project || project.isDeleted) {
    throw new AppError(StatusCodes.NOT_FOUND, "Project not found");
  }

  console.log("PROJECT COMPANY:", project.company.toString());

  // 3️⃣ company validation (safe check)
  if (project.company.toString() !== userCompanyId) {
    throw new AppError(
      StatusCodes.FORBIDDEN,
      "Project does not belong to your company"
    );
  }

  // 4️⃣ create event
  const event = await Event.create({
    project: project._id,
    company: project.company, // 👈 IMPORTANT (from project)
    eventDate: payload.eventDate,
    description: payload.description,
    weather: payload.weather,
    surveyor: payload.surveyor,
    createdBy: userId,
    isDeleted: false,
  });

  return event;
};

// Get Event by ID ─────────────────────
const getEventById = async (eventId: string) => {
  const event = await Event.findById(eventId).populate('project').populate('company').populate('createdBy');
  if (!event || event.isDeleted) {
    throw new AppError(StatusCodes.NOT_FOUND, 'Event not found');
  }
  return event;
};

// Update Event ─────────────────────
const updateEvent = async (eventId: string, updateData: Partial<IEvent>) => {
  const event = await Event.findByIdAndUpdate(eventId, updateData, {
    new: true,
    runValidators: true,
  });
  if (!event || event.isDeleted) {
    throw new AppError(StatusCodes.NOT_FOUND, 'Event not found');
  }
  return event;
};

// Delete Event (soft delete)─────────────────────
const deleteEvent = async (eventId: string) => {
  const event = await Event.findByIdAndUpdate(eventId, { isDeleted: true }, { new: true });
  if (!event) {
    throw new AppError(StatusCodes.NOT_FOUND, 'Event not found');
  }
  return event;
};

// Get All Events ─────────────────────
const getAllEvents = async () => {
  const events = await Event.find({ isDeleted: false }).populate('project').populate('company');
  return events;
};

// Get Events by Logged-in User ─────────────────────
const getUserEvents = async (userId: string) => {
  const events = await Event.find({ createdBy: userId, isDeleted: false }).populate('project').populate('company');
  return events;
};

export const eventServices = {
  createEvent,
  getEventById,
  updateEvent,
  deleteEvent,
  getAllEvents,
  getUserEvents,
};