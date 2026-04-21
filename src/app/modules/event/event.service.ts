import { Event } from './event.model';
import { AppError } from '../../helpers/AppError';
import { StatusCodes } from 'http-status-codes';
import type { IEvent } from './event.interface';


// Create Event─────────────────────
const createEvent = async (userId: string, payload: Partial<IEvent>) => {
  const event = await Event.create({
    ...payload,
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