import { getCurrentUser, getConsents } from "@/lib/auth";
import { route, ok } from "@/lib/api";

export const GET = route(async () => {
  const user = await getCurrentUser();
  if (!user) return ok({ user: null, consents: null });
  return ok({ user, consents: await getConsents(user.id) });
});
