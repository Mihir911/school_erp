import { Pencil, Plus } from "lucide-react";
import { useState } from "react";
import type {
  CreateSectionInput,
  Section,
  UpdateSectionInput,
} from "@/api/classes";
import { SectionDialog } from "@/components/admin/SectionDialog";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "@/components/common/QueryState";
import { SearchInput } from "@/components/common/SearchInput";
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  useClasses,
  useCreateSection,
  useSections,
  useUpdateSection,
} from "@/hooks/use-classes";
import { useStaff } from "@/hooks/use-staff";
import { getErrorMessage } from "@/lib/errors";

export function Classes() {
  const [classesSearch, setClassesSearch] = useState("");
  const [sectionsSearch, setSectionsSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingSection, setEditingSection] = useState<Section | null>(null);

  const classesQuery = useClasses();
  const sectionsQuery = useSections();
  const staffQuery = useStaff();
  const createSection = useCreateSection();
  const updateSection = useUpdateSection();

  const classes = classesQuery.data ?? [];
  const sections = sectionsQuery.data ?? [];
  const teachers = (staffQuery.data ?? []).filter(
    (member) => member.role === "TEACHER",
  );

  const classTerm = classesSearch.trim().toLowerCase();
  const filteredClasses = classes.filter((schoolClass) =>
    schoolClass.name.toLowerCase().includes(classTerm),
  );

  const sectionTerm = sectionsSearch.trim().toLowerCase();
  const filteredSections = sections.filter((section) =>
    [section.class.name, section.name, section.classTeacher?.name ?? ""].some(
      (value) => value.toLowerCase().includes(sectionTerm),
    ),
  );

  function openCreateDialog() {
    setEditingSection(null);
    createSection.reset();
    updateSection.reset();
    setDialogOpen(true);
  }

  function openEditDialog(section: Section) {
    setEditingSection(section);
    createSection.reset();
    updateSection.reset();
    setDialogOpen(true);
  }

  async function handleCreate(input: CreateSectionInput) {
    await createSection.mutateAsync(input);
  }

  async function handleUpdate(id: string, input: UpdateSectionInput) {
    await updateSection.mutateAsync({ id, input });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Classes &amp; sections
          </h1>
          <p className="text-sm text-muted-foreground">
            Review classes and manage sections and their class teachers.
          </p>
        </div>
        <Button onClick={openCreateDialog}>
          <Plus />
          New section
        </Button>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle>Classes</CardTitle>
              <CardDescription>
                Classes available in the current school.
              </CardDescription>
            </div>
            <SearchInput
              value={classesSearch}
              onChange={setClassesSearch}
              placeholder="Search classes"
            />
          </div>
        </CardHeader>
        <CardContent>
          {classesQuery.isPending ? (
            <LoadingState label="Loading classes..." />
          ) : classesQuery.isError ? (
            <ErrorState
              message={getErrorMessage(
                classesQuery.error,
                "Unable to load classes",
              )}
              onRetry={() => void classesQuery.refetch()}
            />
          ) : classes.length === 0 ? (
            <EmptyState
              title="No classes yet"
              description="Classes will appear here once they are added."
            />
          ) : filteredClasses.length === 0 ? (
            <EmptyState
              title="No matching classes"
              description="Try a different search."
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Class</TableHead>
                  <TableHead className="text-right">Sections</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredClasses.map((schoolClass) => (
                  <TableRow key={schoolClass.id}>
                    <TableCell className="font-medium">
                      {schoolClass.name}
                    </TableCell>
                    <TableCell className="text-right">
                      {schoolClass.sectionCount}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle>Sections</CardTitle>
              <CardDescription>
                Assign a class teacher to each section.
              </CardDescription>
            </div>
            <SearchInput
              value={sectionsSearch}
              onChange={setSectionsSearch}
              placeholder="Search sections"
            />
          </div>
        </CardHeader>
        <CardContent>
          {sectionsQuery.isPending ? (
            <LoadingState label="Loading sections..." />
          ) : sectionsQuery.isError ? (
            <ErrorState
              message={getErrorMessage(
                sectionsQuery.error,
                "Unable to load sections",
              )}
              onRetry={() => void sectionsQuery.refetch()}
            />
          ) : sections.length === 0 ? (
            <EmptyState
              title="No sections yet"
              description="Create a section to get started."
            />
          ) : filteredSections.length === 0 ? (
            <EmptyState
              title="No matching sections"
              description="Try a different search."
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Class</TableHead>
                  <TableHead>Section</TableHead>
                  <TableHead>Class teacher</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredSections.map((section) => (
                  <TableRow key={section.id}>
                    <TableCell>{section.class.name}</TableCell>
                    <TableCell className="font-medium">
                      {section.name}
                    </TableCell>
                    <TableCell>
                      {section.classTeacher ? (
                        <span className="inline-flex items-center gap-2">
                          {section.classTeacher.name}
                          {section.classTeacher.isActive ? null : (
                            <Badge variant="outline">Inactive</Badge>
                          )}
                        </span>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => openEditDialog(section)}
                      >
                        <Pencil />
                        Edit
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <SectionDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        section={editingSection}
        classes={classes}
        teachers={teachers}
        onCreate={handleCreate}
        onUpdate={handleUpdate}
        isSubmitting={createSection.isPending || updateSection.isPending}
      />
    </div>
  );
}
