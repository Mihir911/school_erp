import { Navigate, Route, Routes } from "react-router-dom";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { RequireAdmin } from "@/components/auth/RequireAdmin";
import { RequireRole } from "@/components/auth/RequireRole";
import { AppLayout } from "@/components/layout/AppLayout";
import { AcademicYears } from "@/pages/AcademicYears";
import { Attendance } from "@/pages/Attendance";
import { AttendanceReport } from "@/pages/AttendanceReport";
import { FeeCollection } from "@/pages/FeeCollection";
import { FeeDues } from "@/pages/FeeDues";
import { FeePayments } from "@/pages/FeePayments";
import { FeeStructurePage } from "@/pages/FeeStructure";
import { Classes } from "@/pages/Classes";
import { Dashboard } from "@/pages/Dashboard";
import { Login } from "@/pages/Login";
import { NotFound } from "@/pages/NotFound";
import { Staff } from "@/pages/Staff";
import { StudentProfile } from "@/pages/StudentProfile";
import { Students } from "@/pages/Students";

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="students" element={<Students />} />
        <Route path="students/:id" element={<StudentProfile />} />
        <Route
          path="attendance"
          element={
            <RequireRole roles={["ADMIN", "TEACHER"]}>
              <Attendance />
            </RequireRole>
          }
        />
        <Route
          path="attendance/report"
          element={
            <RequireRole roles={["ADMIN", "TEACHER"]}>
              <AttendanceReport />
            </RequireRole>
          }
        />
        <Route
          path="fees"
          element={<Navigate to="/fees/collect" replace />}
        />
        <Route
          path="fees/collect"
          element={
            <RequireRole roles={["ADMIN", "ACCOUNTANT"]}>
              <FeeCollection />
            </RequireRole>
          }
        />
        <Route
          path="fees/dues"
          element={
            <RequireRole roles={["ADMIN", "ACCOUNTANT"]}>
              <FeeDues />
            </RequireRole>
          }
        />
        <Route
          path="fees/payments"
          element={
            <RequireRole roles={["ADMIN", "ACCOUNTANT"]}>
              <FeePayments />
            </RequireRole>
          }
        />
        <Route
          path="fees/structure"
          element={
            <RequireAdmin>
              <FeeStructurePage />
            </RequireAdmin>
          }
        />
        <Route
          path="academic-years"
          element={
            <RequireAdmin>
              <AcademicYears />
            </RequireAdmin>
          }
        />
        <Route
          path="classes"
          element={
            <RequireAdmin>
              <Classes />
            </RequireAdmin>
          }
        />
        <Route
          path="staff"
          element={
            <RequireAdmin>
              <Staff />
            </RequireAdmin>
          }
        />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
