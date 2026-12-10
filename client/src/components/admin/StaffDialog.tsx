import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import { ApiError } from "@/api/client";
import type {
  CreateStaffInput,
  StaffMember,
  UpdateStaffInput,
} from "@/api/staff";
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

const staffSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(120),
  email: z
    .string()
    .trim()
    .min(1, "Email is required")
    .email("Enter a valid email address")
    .max(200),
  role: z.enum(["TEACHER", "ACCOUNTANT"]),
  password: z.string().max(72).optional(),
});

type StaffFormValues = z.infer<typeof staffSchema>;

export function StaffDialog({
  open,
  onOpenChange,
  staff,
  onCreate,
  onUpdate,
  isSubmitting,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  staff: StaffMember | null;
  onCreate: (input: CreateStaffInput) => Promise<void>;
  onUpdate: (id: string, input: UpdateStaffInput) => Promise<void>;
  isSubmitting: boolean;
}) {
  const {
    control,
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<StaffFormValues>({
    resolver: zodResolver(staffSchema),
    defaultValues: {
      name: "",
      email: "",
      role: "TEACHER",
      password: "",
    },
  });

  useEffect(() => {
    if (!open) return;

    reset(
      staff
        ? {
            name: staff.name,
            email: staff.email,
            role: staff.role,
            password: "",
          }
        : {
            name: "",
            email: "",
            role: "TEACHER",
            password: "",
          },
    );
  }, [open, staff, reset]);

  const submit = handleSubmit(async (values) => {
    try {
      if (staff) {
        await onUpdate(staff.id, {
          name: values.name,
          email: values.email,
          role: values.role,
        });
      } else {
        const password = values.password ?? "";

        if (password.length < 8) {
          setError("password", {
            message: "Password must be at least 8 characters",
          });
          return;
        }

        await onCreate({
          name: values.name,
          email: values.email,
          role: values.role,
          password,
        });
      }

      onOpenChange(false);
    } catch (error) {
      setError("root", {
        message:
          error instanceof ApiError
            ? error.message
            : "Unable to save staff member",
      });
    }
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {staff ? "Edit staff member" : "Add staff member"}
          </DialogTitle>
          <DialogDescription>
            {staff
              ? "Update the staff member's details and role."
              : "Create a teacher or accountant account."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="space-y-4" noValidate>
          <div className="space-y-2">
            <Label htmlFor="staff-name">Full name</Label>
            <Input
              id="staff-name"
              placeholder="Priya Menon"
              aria-invalid={Boolean(errors.name)}
              {...register("name")}
            />
            {errors.name ? (
              <p className="text-sm text-destructive">{errors.name.message}</p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="staff-email">Email</Label>
            <Input
              id="staff-email"
              type="email"
              autoComplete="off"
              placeholder="name@school.edu"
              aria-invalid={Boolean(errors.email)}
              {...register("email")}
            />
            {errors.email ? (
              <p className="text-sm text-destructive">
                {errors.email.message}
              </p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="staff-role">Role</Label>
            <Controller
              control={control}
              name="role"
              render={({ field }) => (
                <Select
                  value={field.value}
                  onValueChange={field.onChange}
                >
                  <SelectTrigger id="staff-role" className="w-full">
                    <SelectValue placeholder="Select role" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="TEACHER">Teacher</SelectItem>
                    <SelectItem value="ACCOUNTANT">Accountant</SelectItem>
                  </SelectContent>
                </Select>
              )}
            />
            {errors.role ? (
              <p className="text-sm text-destructive">{errors.role.message}</p>
            ) : null}
          </div>

          {!staff ? (
            <div className="space-y-2">
              <Label htmlFor="staff-password">Temporary password</Label>
              <Input
                id="staff-password"
                type="password"
                autoComplete="new-password"
                aria-invalid={Boolean(errors.password)}
                {...register("password")}
              />
              {errors.password ? (
                <p className="text-sm text-destructive">
                  {errors.password.message}
                </p>
              ) : (
                <p className="text-xs text-muted-foreground">
                  At least 8 characters. Share it with the staff member.
                </p>
              )}
            </div>
          ) : null}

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
              {staff ? "Save changes" : "Create staff"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
