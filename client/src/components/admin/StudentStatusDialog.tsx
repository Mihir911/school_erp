import { Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import type { StudentStatus } from "@/api/students";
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
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { STUDENT_STATUS_LABELS } from "@/lib/student-status";

export function StudentStatusDialog({
  open,
  onOpenChange,
  studentName,
  currentStatus,
  onConfirm,
  isPending,
  error,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  studentName: string;
  currentStatus: StudentStatus;
  onConfirm: (status: StudentStatus) => void;
  isPending: boolean;
  error?: string | null;
}) {
  const [status, setStatus] = useState<StudentStatus>(currentStatus);

  useEffect(() => {
    if (open) setStatus(currentStatus);
  }, [open, currentStatus]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Change student status</DialogTitle>
          <DialogDescription>
            Update the status for {studentName}. Student records are never
            deleted.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2">
          <Label htmlFor="student-status">Status</Label>
          <Select
            value={status}
            onValueChange={(value) => setStatus(value as StudentStatus)}
          >
            <SelectTrigger id="student-status" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ACTIVE">Active</SelectItem>
              <SelectItem value="LEFT">Left</SelectItem>
              <SelectItem value="TRANSFERRED">Transferred</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <p className="text-sm text-muted-foreground">
          New status: {STUDENT_STATUS_LABELS[status]}
        </p>

        <FormError message={error ?? undefined} />

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isPending}
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={() => onConfirm(status)}
            disabled={isPending || status === currentStatus}
          >
            {isPending ? <Loader2 className="animate-spin" /> : null}
            Save status
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
