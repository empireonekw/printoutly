import { ApiError, objectId, readJson, route } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { cancelOrder } from "@/lib/orders";
import Order from "@/models/Order";

// Cancels the order and returns the full amount to the wallet.
export const POST = route(async (req) => {
  const user = await requireUser();
  const { orderId } = await readJson(req);
  const order = await Order.findOne({ _id: objectId(orderId, "Order"), user: user._id });
  if (!order) throw new ApiError(404, "Order not found.");
  return { order: await cancelOrder(order) };
});
