"use client";

import { useActionState } from "react";
import { updateTutorProfile, type TutorFormState } from "@/app/tutor/actions";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Alert } from "@/components/ui/alert";
import { Label } from "@/components/ui/label";
import { ActionDialog } from "@/components/ui/action-dialog";
import { ConfirmSubmit } from "@/components/ui/action-dialog";
import { buttonClasses } from "@/lib/ui/button-classes";
import { Save } from "lucide-react";
import { useKeepFormOnError } from "@/components/ui/use-keep-form";
import { ICON_INLINE } from "@/lib/ui/styles";

export function ProfileEditor({ headline, bio }: { headline: string | null; bio: string | null }) {
  const [state, action, pending] = useActionState(updateTutorProfile, null as TutorFormState);
  const { formRef, onSubmit } = useKeepFormOnError(action, state, { resetOnSuccess: false });
  return (
    <form ref={formRef} onSubmit={onSubmit} className="space-y-4">
      <div>
        <Label htmlFor="headline">Public headline</Label>
        <Input id="headline" name="headline" defaultValue={headline ?? ""} maxLength={150} placeholder="Math tutor for curious learners" />
      </div>
      <div>
        <Label htmlFor="bio">About your teaching</Label>
        <Textarea id="bio" name="bio" rows={4} maxLength={2000} defaultValue={bio ?? ""} />
      </div>
      {state?.error && <Alert>{state.error}</Alert>}
      <ConfirmSubmit
        message="Save your public tutor profile changes?"
        className={buttonClasses({ size: "sm" })}
        pending={pending}
      >
        {!pending && <Save className={ICON_INLINE} />}
        Save profile
      </ConfirmSubmit>
      <ActionDialog error={state?.error} success={state?.success} />
    </form>
  );
}
