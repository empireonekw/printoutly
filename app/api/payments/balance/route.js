import { route } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { payments } from "@/lib/payments";

export const GET = route(async () => payments.getBalance(String((await requireUser())._id)));
