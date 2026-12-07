export type ActivityTone = "neutral" | "success" | "warning" | "danger" | "info";

const ACTION_META: Record<
  string,
  { label: string; description: string; tone: ActivityTone; category: string }
> = {
  "credits.added": {
    label: "Credits added",
    description: "Admin granted credits to a user wallet",
    tone: "success",
    category: "credits",
  },
  "credits.deducted": {
    label: "Credits deducted",
    description: "Admin removed credits from a user wallet",
    tone: "warning",
    category: "credits",
  },
  "profile.updated": {
    label: "Profile updated",
    description: "Admin profile details were changed",
    tone: "info",
    category: "profile",
  },
  "settings.changed": {
    label: "Settings changed",
    description: "Platform configuration was updated",
    tone: "info",
    category: "settings",
  },
  "notification.sent": {
    label: "Notification sent",
    description: "Broadcast notification was delivered",
    tone: "info",
    category: "notifications",
  },
  "content.removed": {
    label: "Content removed",
    description: "A generation was soft-deleted",
    tone: "danger",
    category: "content",
  },
  "content.brand_updated": {
    label: "Brand content updated",
    description: "Logo, favicon, or theme assets changed",
    tone: "info",
    category: "content",
  },
  "user.status_changed": {
    label: "User status changed",
    description: "Account enabled or disabled",
    tone: "warning",
    category: "users",
  },
  "user.role_changed": {
    label: "User role changed",
    description: "Role assignment was updated",
    tone: "warning",
    category: "users",
  },
  "user.plan_changed": {
    label: "User plan changed",
    description: "Subscription plan was updated for a user",
    tone: "info",
    category: "subscriptions",
  },
  "subscription.plan_changed": {
    label: "Subscription upgraded",
    description: "Active subscription plan was changed",
    tone: "success",
    category: "subscriptions",
  },
  "subscription.credits_adjusted": {
    label: "Subscription credits adjusted",
    description: "Credits adjusted from subscription manage",
    tone: "info",
    category: "credits",
  },
  "payment.approved": {
    label: "Payment approved",
    description: "Manual payment was verified and fulfilled",
    tone: "success",
    category: "payments",
  },
  "payment.rejected": {
    label: "Payment rejected",
    description: "Manual payment was rejected",
    tone: "danger",
    category: "payments",
  },
  "plan.created": {
    label: "Plan created",
    description: "A new billing plan was added",
    tone: "success",
    category: "plans",
  },
  "plan.updated": {
    label: "Plan updated",
    description: "Billing plan details were edited",
    tone: "info",
    category: "plans",
  },
  "contact.status_changed": {
    label: "Contact updated",
    description: "Website contact submission status changed",
    tone: "info",
    category: "contacts",
  },
};

export function describeAdminAction(action: string) {
  return (
    ACTION_META[action] || {
      label: action
        .replace(/\./g, " · ")
        .replace(/_/g, " ")
        .replace(/\b\w/g, (c) => c.toUpperCase()),
      description: "Admin console action",
      tone: "neutral" as ActivityTone,
      category: action.split(".")[0] || "other",
    }
  );
}

export const ACTIVITY_CATEGORIES = [
  { value: "", label: "All categories" },
  { value: "credits", label: "Credits" },
  { value: "payments", label: "Payments" },
  { value: "subscriptions", label: "Subscriptions" },
  { value: "users", label: "Users" },
  { value: "plans", label: "Plans" },
  { value: "content", label: "Content" },
  { value: "settings", label: "Settings" },
  { value: "profile", label: "Profile" },
  { value: "contacts", label: "Contacts" },
  { value: "notifications", label: "Notifications" },
] as const;
