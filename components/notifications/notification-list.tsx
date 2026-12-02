"use client";

import { useActionState } from "react";
import { Check, ListChecks, Trash2 } from "lucide-react";
import {
  clearAllNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "@/lib/actions/notifications";
import { buttonClasses } from "@/lib/ui/button-classes";
import { ActionDialog, ConfirmSubmit } from "@/components/ui/action-dialog";
import { DIVIDE, ICON, SUBTEXT } from "@/lib/ui/styles";
import { cn } from "@/lib/utils/cn";

type Notification = { id: string; title: string; body: string | null; is_read: boolean; created_at: string };

export function NotificationList({ notifications }: { notifications: Notification[] }) {
  if (notifications.length === 0) return <p className={SUBTEXT}>You are all caught up.</p>;
  const unreadCount = notifications.filter((notification) => !notification.is_read).length;

  return (
    <>
      <NotificationToolbar unreadCount={unreadCount} />
      <ul className={DIVIDE}>
        {notifications.map((notification) => (
          <li key={notification.id} className="flex items-start justify-between gap-4 py-3">
            <div className="min-w-0">
              <p className={notification.is_read ? SUBTEXT : "text-sm font-medium"}>{notification.title}</p>
              {notification.body && <p className={cn(SUBTEXT, "mt-1")}>{notification.body}</p>}
              <p className={cn(SUBTEXT, "mt-1")}>{new Date(notification.created_at).toLocaleString()}</p>
            </div>
            {!notification.is_read && <NotificationReadAction notificationId={notification.id} />}
          </li>
        ))}
      </ul>
    </>
  );
}

function NotificationToolbar({ unreadCount }: { unreadCount: number }) {
  const [readState, readAction, readPending] = useActionState(markAllNotificationsRead, null);
  const [clearState, clearAction, clearPending] = useActionState(clearAllNotifications, null);

  return (
    <div className="mb-4 flex flex-col gap-3 rounded-lg border border-brand-600/15 bg-brand-50/50 p-3 dark:border-brand-400/15 dark:bg-brand-500/5 sm:flex-row sm:items-center sm:justify-between">
      <p className={cn(SUBTEXT, "text-xs")}>{unreadCount > 0 ? `${unreadCount} unread notification${unreadCount === 1 ? "" : "s"}` : "All notifications read"}</p>
      <div className="flex flex-wrap gap-2">
        <form action={readAction}>
          <ConfirmSubmit
            message="Mark every notification as read?"
            className={buttonClasses({ variant: "secondary", size: "sm" })}
            pending={readPending}
            disabled={unreadCount === 0}
          >
            <ListChecks className={ICON} />
            Mark all as read
          </ConfirmSubmit>
        </form>
        <form action={clearAction}>
          <ConfirmSubmit
            message="Clear all notifications? This cannot be undone."
            className={buttonClasses({ variant: "secondary", size: "sm" })}
            pending={clearPending}
          >
            <Trash2 className={ICON} />
            Clear all
          </ConfirmSubmit>
        </form>
      </div>
      <ActionDialog error={readState?.error} success={readState?.success} />
      <ActionDialog error={clearState?.error} success={clearState?.success} />
    </div>
  );
}

function NotificationReadAction({ notificationId }: { notificationId: string }) {
  const [state, action, pending] = useActionState(markNotificationRead, null);

  return (
    <form action={action}>
      <input type="hidden" name="notificationId" value={notificationId} />
      <ConfirmSubmit
        message="Mark this notification as read?"
        className={buttonClasses({ variant: "ghost", size: "sm" })}
        pending={pending}
      >
        <Check className={ICON} />
        Mark read
      </ConfirmSubmit>
      <ActionDialog error={state?.error} success={state?.success} />
    </form>
  );
}
