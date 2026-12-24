import { ApiError, objectId, readJson, route } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { authorizeOrder, captureOrder } from "@/lib/orders";
import Order from "@/models/Order";

// step "authorize" reserves the production cost, step "capture" charges it.
// Idempotency keys are derived from the order, so repeating a step never charges twice.
export const POST = route(async (req) => {
  const user = await requireUser();
  const { orderId, step } = await readJson(req);
  const order = await Order.findOne({ _id: objectId(orderId, "Order"), user: user._id });
  if (!order) throw new ApiError(404, "Order not found.");
  if (step === "authorize") return { order: await authorizeOrder(order) };
  if (step === "capture") return { order: await captureOrder(order) };
  throw new ApiError(400, 'Step must be "authorize" or "capture".');
});
