import { Router } from "express";
import {
  getAttendanceReportHandler,
  getAttendanceSheetHandler,
  saveAttendanceHandler,
} from "../controllers/attendance.controller.js";
import { requireAuth } from "../middleware/auth.js";
import { requireRole } from "../middleware/require-role.js";

export const attendanceRouter = Router();

attendanceRouter.use(requireAuth);
attendanceRouter.use(requireRole("ADMIN", "TEACHER"));

attendanceRouter.get("/sheet", getAttendanceSheetHandler);
attendanceRouter.post("/sheet", saveAttendanceHandler);
attendanceRouter.get("/report", getAttendanceReportHandler);
