import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import { ApiError } from "@/api/client";
import type {
  ClassSummary,
  CreateSectionInput,
  Section,
  UpdateSectionInput,
} from "@/api/classes";
import type { StaffMember } from "@/api/staff";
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

const sectionSchema = z.object({
  classId: z.string().min(1, "Class is required"),
  name: z.string().trim().min(1, "Section name is required").max(20),
  classTeacherId: z.string().min(1),
});

type SectionFormValues = z.infer<typeof sectionSchema>;

const UNASSIGNED = "UNASSIGNED";

export function SectionDialog({
  open,
  onOpenChange,
  section,
  classes,
  teachers,
  onCreate,
  onUpdate,
  isSubmitting,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  section: Section | null;
  classes: ClassSummary[];
  teachers: StaffMember[];
  onCreate: (input: CreateSectionInput) => Promise<void>;
  onUpdate: (id: string, input: UpdateSectionInput) => Promise<void>;
  isSubmitting: boolean;
}) {
  const {
    control,
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<SectionFormValues>({
    resolver: zodResolver(sectionSchema),
    defaultValues: { classId: "", name: "", classTeacherId: UNASSIGNED },
  });

  useEffect(() => {
    if (!open) return;

    reset(
      section
        ? {
            classId: section.class.id,
            name: section.name,
            classTeacherId: section.classTeacher?.id ?? UNASSIGNED,
          }
        : {
            classId: classes[0]?.id ?? "",
            name: "",
            classTeacherId: UNASSIGNED,
          },
    );
  }, [open, section, classes, reset]);

  const submit = handleSubmit(async (values) => {
    const input = {
      classId: values.classId,
      name: values.name,
      classTeacherId:
        values.classTeacherId === UNASSIGNED ? null : values.classTeacherId,
    };

    try {
      if (section) {
        await onUpdate(section.id, input);
      } else {
        await onCreate(input);
      }
      onOpenChange(false);
    } catch (error) {
      setError("root", {
        message:
          error instanceof ApiError
            ? error.message
            : "Unable to save section",
      });
    }
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {section ? "Edit section" : "New section"}
          </DialogTitle>
          <DialogDescription>
            {section
              ? "Update the section name or assign a class teacher."
              : "Add a section to a class and assign a class teacher."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="space-y-4" noValidate>
          <div className="space-y-2">
            <Label htmlFor="section-class">Class</Label>
            <Controller
              control={control}
              name="classId"
              render={({ field }) => (
                <Select
                  value={field.value}
                  onValueChange={field.onChange}
                >
                  <SelectTrigger id="section-class" className="w-full">
                    <SelectValue placeholder="Select class" />
                  </SelectTrigger>
                  <SelectContent>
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
            {errors.classId ? (
              <p className="text-sm text-destructive">
                {errors.classId.message}
              </p>
            ) : null}
            {classes.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No classes are available.
              </p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="section-name">Section name</Label>
            <Input
              id="section-name"
              placeholder="A"
              aria-invalid={Boolean(errors.name)}
              {...register("name")}
            />
            {errors.name ? (
              <p className="text-sm text-destructive">{errors.name.message}</p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="section-teacher">Class teacher</Label>
            <Controller
              control={control}
              name="classTeacherId"
              render={({ field }) => (
                <Select
                  value={field.value}
                  onValueChange={field.onChange}
                >
                  <SelectTrigger id="section-teacher" className="w-full">
                    <SelectValue placeholder="Unassigned" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={UNASSIGNED}>Unassigned</SelectItem>
                    {teachers.map((teacher) => (
                      <SelectItem
                        key={teacher.id}
                        value={teacher.id}
                        disabled={!teacher.isActive}
                      >
                        {teacher.name}
                        {teacher.isActive ? "" : " (inactive)"}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            {errors.classTeacherId ? (
              <p className="text-sm text-destructive">
                {errors.classTeacherId.message}
              </p>
            ) : null}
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
              {section ? "Save changes" : "Create section"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
