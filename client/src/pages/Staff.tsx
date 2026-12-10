import {
  CheckCircle2,
  KeyRound,
  Pencil,
  Plus,
  UserCheck,
  UserX,
} from "lucide-react";
import { useState } from "react";
import type {
  CreateStaffInput,
  StaffMember,
  UpdateStaffInput,
} from "@/api/staff";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { ResetPasswordDialog } from "@/components/admin/ResetPasswordDialog";
import { StaffDialog } from "@/components/admin/StaffDialog";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "@/components/common/QueryState";
import { SearchInput } from "@/components/common/SearchInput";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  useCreateStaff,
  useResetStaffPassword,
  useSetStaffStatus,
  useStaff,
  useUpdateStaff,
} from "@/hooks/use-staff";
import { getErrorMessage } from "@/lib/errors";

function roleLabel(role: StaffMember["role"]): string {
  return role === "TEACHER" ? "Teacher" : "Accountant";
}

export function Staff() {
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [formOpen, setFormOpen] = useState(false);
  const [editingStaff, setEditingStaff] = useState<StaffMember | null>(null);
  const [resetTarget, setResetTarget] = useState<StaffMember | null>(null);
  const [statusTarget, setStatusTarget] = useState<StaffMember | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const staffQuery = useStaff();
  const createStaff = useCreateStaff();
  const updateStaff = useUpdateStaff();
  const setStaffStatus = useSetStaffStatus();
  const resetStaffPassword = useResetStaffPassword();

  const staff = staffQuery.data ?? [];
  const term = search.trim().toLowerCase();
  const filtered = staff.filter((member) => {
    const matchesRole =
      roleFilter === "ALL" || member.role === roleFilter;
    const matchesTerm =
      member.name.toLowerCase().includes(term) ||
      member.email.toLowerCase().includes(term);
    return matchesRole && matchesTerm;
  });

  function openCreateDialog() {
    setEditingStaff(null);
    createStaff.reset();
    updateStaff.reset();
    setNotice(null);
    setFormOpen(true);
  }

  function openEditDialog(member: StaffMember) {
    setEditingStaff(member);
    createStaff.reset();
    updateStaff.reset();
    setNotice(null);
    setFormOpen(true);
  }

  function openResetDialog(member: StaffMember) {
    resetStaffPassword.reset();
    setNotice(null);
    setResetTarget(member);
  }

  function openStatusDialog(member: StaffMember) {
    setStaffStatus.reset();
    setNotice(null);
    setStatusTarget(member);
  }

  async function handleCreate(input: CreateStaffInput) {
    await createStaff.mutateAsync(input);
  }

  async function handleUpdate(id: string, input: UpdateStaffInput) {
    await updateStaff.mutateAsync({ id, input });
  }

  async function handleReset(password: string) {
    if (!resetTarget) return;

    const name = resetTarget.name;
    await resetStaffPassword.mutateAsync({
      id: resetTarget.id,
      password,
    });
    setNotice(`Password reset for ${name}.`);
    setResetTarget(null);
  }

  async function handleStatusChange() {
    if (!statusTarget) return;

    const target = statusTarget;

    try {
      await setStaffStatus.mutateAsync({
        id: target.id,
        isActive: !target.isActive,
      });
      setNotice(
        `${target.name} ${target.isActive ? "deactivated" : "reactivated"}.`,
      );
      setStatusTarget(null);
    } catch {
      // The dialog shows the mutation error.
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Staff</h1>
          <p className="text-sm text-muted-foreground">
            Manage teacher and accountant accounts.
          </p>
        </div>
        <Button onClick={openCreateDialog}>
          <Plus />
          Add staff
        </Button>
      </div>

      {notice ? (
        <Alert>
          <CheckCircle2 />
          <AlertDescription className="flex items-center justify-between gap-3">
            <span>{notice}</span>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setNotice(null)}
            >
              Dismiss
            </Button>
          </AlertDescription>
        </Alert>
      ) : null}

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <CardTitle>All staff</CardTitle>
              <CardDescription>
                Teachers and accountants in the school.
              </CardDescription>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <SearchInput
                value={search}
                onChange={setSearch}
                placeholder="Search name or email"
              />
              <Select value={roleFilter} onValueChange={setRoleFilter}>
                <SelectTrigger className="w-full sm:w-40">
                  <SelectValue placeholder="All roles" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All roles</SelectItem>
                  <SelectItem value="TEACHER">Teachers</SelectItem>
                  <SelectItem value="ACCOUNTANT">Accountants</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {staffQuery.isPending ? (
            <LoadingState label="Loading staff..." />
          ) : staffQuery.isError ? (
            <ErrorState
              message={getErrorMessage(
                staffQuery.error,
                "Unable to load staff",
              )}
              onRetry={() => void staffQuery.refetch()}
            />
          ) : staff.length === 0 ? (
            <EmptyState
              title="No staff yet"
              description="Add a teacher or accountant to get started."
            />
          ) : filtered.length === 0 ? (
            <EmptyState
              title="No matching staff"
              description="Try a different search or role filter."
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((member) => (
                  <TableRow key={member.id}>
                    <TableCell className="font-medium">
                      {member.name}
                    </TableCell>
                    <TableCell>{member.email}</TableCell>
                    <TableCell>{roleLabel(member.role)}</TableCell>
                    <TableCell>
                      {member.isActive ? (
                        <Badge variant="secondary">Active</Badge>
                      ) : (
                        <Badge variant="outline">Inactive</Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => openEditDialog(member)}
                        >
                          <Pencil />
                          Edit
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => openResetDialog(member)}
                        >
                          <KeyRound />
                          Reset
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => openStatusDialog(member)}
                        >
                          {member.isActive ? <UserX /> : <UserCheck />}
                          {member.isActive ? "Deactivate" : "Reactivate"}
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <StaffDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        staff={editingStaff}
        onCreate={handleCreate}
        onUpdate={handleUpdate}
        isSubmitting={createStaff.isPending || updateStaff.isPending}
      />

      <ResetPasswordDialog
        open={Boolean(resetTarget)}
        onOpenChange={(open) => {
          if (!open) {
            setResetTarget(null);
            resetStaffPassword.reset();
          }
        }}
        staff={resetTarget}
        onSubmit={handleReset}
        isSubmitting={resetStaffPassword.isPending}
      />

      <ConfirmDialog
        open={Boolean(statusTarget)}
        onOpenChange={(open) => {
          if (!open) {
            setStatusTarget(null);
            setStaffStatus.reset();
          }
        }}
        title={
          statusTarget?.isActive
            ? "Deactivate staff member"
            : "Reactivate staff member"
        }
        description={
          statusTarget?.isActive
            ? `${statusTarget.name} will no longer be able to sign in. Their section assignments are kept.`
            : `${statusTarget?.name ?? "This staff member"} will be able to sign in again.`
        }
        confirmLabel={
          statusTarget?.isActive ? "Deactivate" : "Reactivate"
        }
        confirmVariant={
          statusTarget?.isActive ? "destructive" : "default"
        }
        onConfirm={() => void handleStatusChange()}
        isPending={setStaffStatus.isPending}
        error={
          setStaffStatus.error
            ? getErrorMessage(setStaffStatus.error)
            : null
        }
      />
    </div>
  );
}
