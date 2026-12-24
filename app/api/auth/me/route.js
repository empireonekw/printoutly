import { route } from "@/lib/api";
import { publicUser, requireUser } from "@/lib/auth";

export const GET = route(async () => ({ user: publicUser(await requireUser()) }));
