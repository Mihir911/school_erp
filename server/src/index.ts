import { env } from "./config/env.js";
import express, { type Request, type Response } from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { authRouter } from "./routes/auth.routes.js";
import { academicYearsRouter } from "./routes/academic-years.routes.js";
import { attendanceRouter } from "./routes/attendance.routes.js";
import { classesRouter } from "./routes/classes.routes.js";
import { dashboardRouter } from "./routes/dashboard.routes.js";
import { feesRouter } from "./routes/fees.routes.js";
import { sectionsRouter } from "./routes/sections.routes.js";
import { staffRouter } from "./routes/staff.routes.js";
import { studentsRouter } from "./routes/students.routes.js";
import { errorHandler, notFoundHandler } from "./middleware/error-handler.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const app = express();

app.set("trust proxy", 1);

app.use(
  cors({
    origin: env.CLIENT_ORIGIN,
    credentials: true,
  }),
);
app.use(express.json());
app.use(cookieParser());

app.get("/api/health", (_req: Request, res: Response) => {
  res.json({ data: { status: "ok" } });
});

app.use("/api/auth", authRouter);
app.use("/api/dashboard", dashboardRouter);
app.use("/api/academic-years", academicYearsRouter);
app.use("/api/classes", classesRouter);
app.use("/api/sections", sectionsRouter);
app.use("/api/staff", staffRouter);
app.use("/api/students", studentsRouter);
app.use("/api/attendance", attendanceRouter);
app.use("/api/fees", feesRouter);

if (env.NODE_ENV === "production") {
  const clientDistPath = path.resolve(__dirname, "../../client/dist");
  app.use("/api", notFoundHandler);
  app.use(express.static(clientDistPath));
  app.get(/^(?!\/api(?:\/|$)).*/, (_req, res) => {
    res.sendFile(path.join(clientDistPath, "index.html"));
  });
} else {
  app.use(notFoundHandler);
}

app.use(errorHandler);

app.listen(env.PORT, "0.0.0.0", () => {
  console.log(`Server listening on 0.0.0.0:${env.PORT}`);
});
