import { Router } from "express";
import {
  createFeeHeadHandler,
  createFeePaymentHandler,
  deleteFeeHeadHandler,
  getFeeReceiptHandler,
  getFeeStructureHandler,
  listDuesHandler,
  listFeeHeadsHandler,
  listFeePaymentsHandler,
  saveFeeStructureHandler,
  updateFeeHeadHandler,
} from "../controllers/fees.controller.js";
import { requireAuth } from "../middleware/auth.js";
import { requireRole } from "../middleware/require-role.js";

export const feesRouter = Router();

feesRouter.use(requireAuth, requireRole("ADMIN", "ACCOUNTANT"));

feesRouter.get("/heads", listFeeHeadsHandler);
feesRouter.post("/heads", createFeeHeadHandler);
feesRouter.patch("/heads/:id", updateFeeHeadHandler);
feesRouter.delete("/heads/:id", deleteFeeHeadHandler);

feesRouter.get("/structure", getFeeStructureHandler);
feesRouter.put("/structure", saveFeeStructureHandler);

feesRouter.get("/dues", listDuesHandler);

feesRouter.get("/payments", listFeePaymentsHandler);
feesRouter.post("/payments", createFeePaymentHandler);
feesRouter.get("/payments/:id/receipt", getFeeReceiptHandler);
