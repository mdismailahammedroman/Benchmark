import type{ Request, Response } from 'express';
import { catchAsync } from '../../utils/catchAsync';
import { sendResponse } from '../../utils/sendResponse';
import { eventServices } from './event.service';
import { StatusCodes } from 'http-status-codes';


// ── Create Event ─────────────────────────────────────────────
const createEvent = catchAsync(async (req: Request, res: Response) => {
  const userId = (req.user as { userId: string }).userId;
  const result = await eventServices.createEvent(userId, req.body);
  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.CREATED,
    message: 'Event created successfully',
    data: result,
  });
});

// ── Get Event by ID ──────────────────────────────────────────

const getEventById = catchAsync(async (req: Request, res: Response) => {
  const eventId = req.params.id as string;
  const result = await eventServices.getEventById(eventId);
  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: 'Event fetched successfully',
    data: result,
  });
});

// ── Update Event ─────────────────────────────────────────────

const updateEvent = catchAsync(async (req: Request, res: Response) => {
  const eventId = req.params.id as string;
  const result = await eventServices.updateEvent(eventId, req.body);
  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: 'Event updated successfully',
    data: result,
  });
});

// ── delete Event ─────────────────────────────────────────────

const deleteEvent = catchAsync(async (req: Request, res: Response) => {
  const eventId = req.params.id as string;
  const result = await eventServices.deleteEvent(eventId);
  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: 'Event deleted successfully',
    data: result,
  });
});

// ── Get All Events (Admin Only) ──────────────────────────────
const getAllEvents = catchAsync(async (_req: Request, res: Response) => {
  const result = await eventServices.getAllEvents();
  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: 'All events fetched successfully',
    data: result,
  });
});

// ── Get Logged-in User Events ────────────────────────────────

const getUserEvents = catchAsync(async (req: Request, res: Response) => {
  const userId = (req.user as { userId: string }).userId;
  const result = await eventServices.getUserEvents(userId);
  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: 'User events fetched successfully',
    data: result,
  });
});

export const eventControllers = {
  createEvent,
  getEventById,
  updateEvent,
  deleteEvent,
  getAllEvents,
  getUserEvents,
};