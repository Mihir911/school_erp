import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import { ApiError } from "@/api/client";
import type { ClassSummary, Section } from "@/api/classes";
import type {
  CreateStudentInput,
  StudentEnrollmentSummary,
  UpdateStudentInput,
} from "@/api/students";
import { FormError } from "@/components/common/FormError";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

type StudentFormSource = {
  id: string;
  admissionNo: string;
  firstName: string;
  lastName: string;
  dateOfBirth: string | null;
  guardianName: string | null;
  guardianPhone: string | null;
  address: string | null;
  currentEnrollment: StudentEnrollmentSummary | null;
};

const studentSchema = z.object({
  admissionNo: z
    .string()
    .trim()
    .min(1, "Admission number is required")
    .max(50),
  firstName: z.string().trim().min(1, "First name is required").max(100),
  lastName: z.string().trim().min(1, "Last name is required").max(100),
  dateOfBirth: z.string(),
  guardianName: z.string().trim().max(120),
  guardianPhone: z.string().trim().max(30),
  address: z.string().trim().max(500),
  classId: z.string(),
  sectionId: z.string(),
  rollNo: z
    .string()
    .trim()
    .refine(
      (value) => value === "" || /^\d+$/.test(value),
      "Roll number must be a whole number",
    )
    .refine(
      (value) =>
        value === "" || (Number(value) >= 1 && Number(value) <= 10000),
      "Roll number must be between 1 and 10000",
    ),
});

type StudentFormValues = z.infer<typeof studentSchema>;

const NO_SECTION = "NO_SECTION";

export function StudentDialog({
  open,
  onOpenChange,
  student,
  classes,
  sections,
  onCreate,
  onUpdate,
  isSubmitting,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  student: StudentFormSource | null;
  classes: ClassSummary[];
  sections: Section[];
  onCreate?: (input: CreateStudentInput) => Promise<void>;
  onUpdate: (id: string, input: UpdateStudentInput) => Promise<void>;
  isSubmitting: boolean;
}) {
  const {
    control,
    register,
    handleSubmit,
    reset,
    setError,
    setValue,
    watch,
    formState: { errors },
  } = useForm<StudentFormValues>({
    resolver: zodResolver(studentSchema),
    defaultValues: {
      admissionNo: "",
      firstName: "",
      lastName: "",
      dateOfBirth: "",
      guardianName: "",
      guardianPhone: "",
      address: "",
      classId: "",
      sectionId: "",
      rollNo: "",
    },
  });

  const classId = watch("classId");
  const classSections = sections.filter(
    (section) => section.class.id === classId,
  );

  useEffect(() => {
    if (!open) return;

    const enrollment = student?.currentEnrollment ?? null;

    reset({
      admissionNo: student?.admissionNo ?? "",
      firstName: student?.firstName ?? "",
      lastName: student?.lastName ?? "",
      dateOfBirth: student?.dateOfBirth?.slice(0, 10) ?? "",
      guardianName: student?.guardianName ?? "",
      guardianPhone: student?.guardianPhone ?? "",
      address: student?.address ?? "",
      classId: enrollment?.class.id ?? classes[0]?.id ?? "",
      sectionId: enrollment?.section.id ?? "",
      rollNo: enrollment?.rollNo?.toString() ?? "",
    });
  }, [open, student, classes, reset]);

  const submit = handleSubmit(async (values) => {
    if (!values.sectionId) {
      if (!student || student.currentEnrollment) {
        setError("sectionId", {
          message: "Section is required",
        });
        return;
      }
    }

    const profile = {
      admissionNo: values.admissionNo,
      firstName: values.firstName,
      lastName: values.lastName,
      dateOfBirth: values.dateOfBirth ? values.dateOfBirth : null,
      guardianName: values.guardianName || null,
      guardianPhone: values.guardianPhone || null,
      address: values.address || null,
    };

    try {
      if (student) {
        const input: UpdateStudentInput = { ...profile };

        if (values.sectionId) {
          input.sectionId = values.sectionId;
          input.rollNo = values.rollNo ? Number(values.rollNo) : null;
        }

        await onUpdate(student.id, input);
      } else {
        if (!onCreate) {
          setError("root", {
            message: "Student creation is not available",
          });
          return;
        }

        await onCreate({
          ...profile,
          sectionId: values.sectionId,
          rollNo: values.rollNo ? Number(values.rollNo) : null,
        });
      }

      onOpenChange(false);
    } catch (error) {
      setError("root", {
        message:
          error instanceof ApiError
            ? error.message
            : "Unable to save student",
      });
    }
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {student ? "Edit student" : "Add student"}
          </DialogTitle>
          <DialogDescription>
            {student
              ? "Update the student profile and current enrollment."
              : "Create a student and enroll them in the current academic year."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="space-y-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="student-admission-no">Admission number</Label>
              <Input
                id="student-admission-no"
                placeholder="ADM-2026-0001"
                aria-invalid={Boolean(errors.admissionNo)}
                {...register("admissionNo")}
              />
              {errors.admissionNo ? (
                <p className="text-sm text-destructive">
                  {errors.admissionNo.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-2">
              <Label htmlFor="student-dob">Date of birth</Label>
              <Input
                id="student-dob"
                type="date"
                aria-invalid={Boolean(errors.dateOfBirth)}
                {...register("dateOfBirth")}
              />
              {errors.dateOfBirth ? (
                <p className="text-sm text-destructive">
                  {errors.dateOfBirth.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-2">
              <Label htmlFor="student-first-name">First name</Label>
              <Input
                id="student-first-name"
                aria-invalid={Boolean(errors.firstName)}
                {...register("firstName")}
              />
              {errors.firstName ? (
                <p className="text-sm text-destructive">
                  {errors.firstName.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-2">
              <Label htmlFor="student-last-name">Last name</Label>
              <Input
                id="student-last-name"
                aria-invalid={Boolean(errors.lastName)}
                {...register("lastName")}
              />
              {errors.lastName ? (
                <p className="text-sm text-destructive">
                  {errors.lastName.message}
                </p>
              ) : null}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="student-guardian-name">Guardian name</Label>
              <Input
                id="student-guardian-name"
                {...register("guardianName")}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="student-guardian-phone">Guardian phone</Label>
              <Input
                id="student-guardian-phone"
                {...register("guardianPhone")}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="student-address">Address</Label>
            <Textarea id="student-address" {...register("address")} />
          </div>

          <div className="border-t pt-4">
            <p className="mb-3 text-sm font-medium">Current enrollment</p>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor="student-class">Class</Label>
                <Controller
                  control={control}
                  name="classId"
                  render={({ field }) => (
                    <Select
                      value={field.value || "NONE"}
                      onValueChange={(value) => {
                        const nextClass = value === "NONE" ? "" : value;
                        field.onChange(nextClass);

                        const selectedSection = sections.find(
                          (section) => section.id === watch("sectionId"),
                        );

                        if (
                          !selectedSection ||
                          selectedSection.class.id !== nextClass
                        ) {
                          setValue("sectionId", "");
                        }
                      }}
                    >
                      <SelectTrigger id="student-class" className="w-full">
                        <SelectValue placeholder="Select class" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="NONE">No class</SelectItem>
                        {classes.map((schoolClass) => (
                          <SelectItem
                            key={schoolClass.id}
                            value={schoolClass.id}
                          >
                            {schoolClass.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
                {classes.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    No classes are available.
                  </p>
                ) : null}
              </div>

              <div className="space-y-2">
                <Label htmlFor="student-section">Section</Label>
                <Controller
                  control={control}
                  name="sectionId"
                  render={({ field }) => (
                    <Select
                      value={field.value || NO_SECTION}
                      onValueChange={(value) =>
                        field.onChange(value === NO_SECTION ? "" : value)
                      }
                      disabled={!classId}
                    >
                      <SelectTrigger
                        id="student-section"
                        className="w-full"
                        aria-invalid={Boolean(errors.sectionId)}
                      >
                        <SelectValue placeholder="Select section" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={NO_SECTION}>No section</SelectItem>
                        {classSections.map((section) => (
                          <SelectItem key={section.id} value={section.id}>
                            {section.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
                {errors.sectionId ? (
                  <p className="text-sm text-destructive">
                    {errors.sectionId.message}
                  </p>
                ) : null}
              </div>

              <div className="space-y-2">
                <Label htmlFor="student-roll-no">Roll number</Label>
                <Input
                  id="student-roll-no"
                  inputMode="numeric"
                  placeholder="Optional"
                  aria-invalid={Boolean(errors.rollNo)}
                  {...register("rollNo")}
                />
                {errors.rollNo ? (
                  <p className="text-sm text-destructive">
                    {errors.rollNo.message}
                  </p>
                ) : null}
              </div>
            </div>
          </div>

          <FormError message={errors.root?.message} />

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? (
                <Loader2 className="animate-spin" />
              ) : null}
              {student ? "Save changes" : "Create student"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
