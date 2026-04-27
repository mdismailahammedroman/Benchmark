import express from "express";
import { checkAuth } from "../../middleware/checkAuth.middleware";
import { userRole } from "../user/user.interface";
import { eventControllers } from "./event.controller";

export const router = express.Router();

// ── Create Event ─────────────────────────────────────────────
router.post("/", checkAuth(userRole.USER), eventControllers.createEvent);

// ── Get All Events (Admin Only) ──────────────────────────────
router.get("/", checkAuth(userRole.ADMIN), eventControllers.getAllEvents);

// ── Get Logged-in User Events ────────────────────────────────
router.get(
  "/my-events",
  checkAuth(userRole.USER),
  eventControllers.getUserEvents,
);

// ── Get Event by ID ──────────────────────────────────────────
router.get(
  "/:id",
  checkAuth(userRole.USER, userRole.ADMIN),
  eventControllers.getEventById,
);

// ── Update Event ─────────────────────────────────────────────
router.patch("/:id", checkAuth(userRole.USER), eventControllers.updateEvent);

// ── Delete Event ─────────────────────────────────────────────
router.delete("/:id", checkAuth(userRole.USER), eventControllers.deleteEvent);

export const eventRoutes = router;
