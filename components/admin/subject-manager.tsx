"use client";

import { useActionState, useEffect, useState } from "react";
import { createSubject, deleteSubject, setSubjectActive, type SubjectFormState } from "@/app/admin/actions";
import { Alert } from "@/components/ui/alert";
import { ActionDialog, ConfirmSubmit } from "@/components/ui/action-dialog";
import { buttonClasses } from "@/lib/ui/button-classes";
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useKeepFormOnError } from "@/components/ui/use-keep-form";
import { BORDER_COLOR, DIVIDE, EMPTY_STATE, SUBTEXT } from "@/lib/ui/styles";
import { cn } from "@/lib/utils/cn";

type Subject = { id: string; name: string; slug: string; is_active: boolean };

export function SubjectManager({ subjects }: { subjects: Subject[] }) {
  const [createState, createAction, creating] = useActionState(createSubject, null as SubjectFormState);
  const [deletedSubjectIds, setDeletedSubjectIds] = useState<Set<string>>(new Set());
  const [deleteSuccess, setDeleteSuccess] = useState<string | null>(null);
  const { formRef, onSubmit } = useKeepFormOnError(createAction, createState);
  const visibleSubjects = subjects.filter((subject) => !deletedSubjectIds.has(subject.id));
  const activeCount = visibleSubjects.filter((subject) => subject.is_active).length;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Subject catalog</CardTitle>
        <CardDescription>
          {activeCount} of {visibleSubjects.length} subjects are active. Active subjects appear on the homepage and in tutor dashboards.
        </CardDescription>
      </CardHeader>
      <form
        ref={formRef}
        onSubmit={onSubmit}
        aria-label="Add subject"
        className={cn("flex flex-col gap-3 border-b pb-6 sm:flex-row", BORDER_COLOR)}
      >
        <Input name="name" required minLength={2} maxLength={80} placeholder="e.g. Filipino" aria-label="New subject name" className="min-w-0" />
        <ConfirmSubmit
          message="Add this subject to the catalog?"
          className={buttonClasses({ className: "sm:shrink-0" })}
          pending={creating}
        >
          Add subject
        </ConfirmSubmit>
      </form>
      <div className="space-y-3 pt-4 empty:hidden">
        {createState?.error && <Alert>{createState.error}</Alert>}
        {createState?.success && <Alert role="status">{createState.success}</Alert>}
      </div>
      <ActionDialog error={createState?.error} success={createState?.success} />
      {visibleSubjects.length === 0 ? (
        <p className={cn(EMPTY_STATE, "mt-4")}>No subjects yet. Add the first one above.</p>
      ) : (
        <ul className={cn("mt-2", DIVIDE)}>
          {visibleSubjects.map((subject) => (
            <SubjectRow
              key={subject.id}
              subject={subject}
              onDeleted={(message) => {
                setDeletedSubjectIds((current) => new Set(current).add(subject.id));
                setDeleteSuccess(message);
              }}
            />
          ))}
        </ul>
      )}
      <ActionDialog success={deleteSuccess ?? undefined} onClose={() => setDeleteSuccess(null)} />
    </Card>
  );
}

function SubjectRow({ subject, onDeleted }: { subject: Subject; onDeleted: (message: string) => void }) {
  const [state, action, pending] = useActionState(setSubjectActive, null as SubjectFormState);
  const [deleteState, deleteAction, deleting] = useActionState(deleteSubject, null as SubjectFormState);

  useEffect(() => {
    if (deleteState?.success) onDeleted(deleteState.success);
  }, [deleteState?.success, onDeleted]);

  return (
    <li className="flex flex-col gap-2 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
      <div className="min-w-0">
        <p className="break-words font-medium">{subject.name}</p>
        <p className={cn(SUBTEXT, "text-xs")}>{subject.slug}</p>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Badge tone={subject.is_active ? "success" : "neutral"}>{subject.is_active ? "Active" : "Hidden"}</Badge>
        <form action={action}>
          <input type="hidden" name="subjectId" value={subject.id} />
          <input type="hidden" name="isActive" value={String(!subject.is_active)} />
          <ConfirmSubmit
            message={subject.is_active ? "Hide this subject from students and tutors?" : "Activate this subject in the catalog?"}
            className={buttonClasses({ variant: "secondary", size: "sm" })}
            pending={pending}
          >
            {subject.is_active ? "Hide" : "Activate"}
          </ConfirmSubmit>
        </form>
        <form action={deleteAction}>
          <input type="hidden" name="subjectId" value={subject.id} />
          <ConfirmSubmit
            message={`Permanently delete ${subject.name}? Existing tutor assignments and historical session links will be removed, but session records will be preserved.`}
            className={buttonClasses({ variant: "danger", size: "sm" })}
            pending={deleting}
          >
            Delete permanently
          </ConfirmSubmit>
        </form>
      </div>
      {state?.error && <Alert className="sm:basis-full">{state.error}</Alert>}
      {deleteState?.error && <Alert className="sm:basis-full">{deleteState.error}</Alert>}
      <ActionDialog error={state?.error} success={state?.success} />
      <ActionDialog error={deleteState?.error} />
    </li>
  );
}
