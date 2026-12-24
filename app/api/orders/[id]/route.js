import { ApiError, objectId, readJson, route, str } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { authorizeOrder, cancelOrder, captureOrder, deliverOrder, shipOrder } from "@/lib/orders";
import Order from "@/models/Order";

// Merchants pay, produce and cancel. Shipping updates come from the print floor (admin).
const MERCHANT = { pay: authorizeOrder, produce: captureOrder, cancel: cancelOrder };

export const PATCH = route(async (req, { id }) => {
  const user = await requireUser();
  const body = await readJson(req);
  const isAdmin = user.role === "admin";
  const order = await Order.findOne({ _id: objectId(id, "Order"), ...(isAdmin ? {} : { user: user._id }) });
  if (!order) throw new ApiError(404, "Order not found.");
  const action = String(body.action);
  if (Object.hasOwn(MERCHANT, action)) return { order: await MERCHANT[action](order) };
  if (action !== "ship" && action !== "deliver") throw new ApiError(400, "Unknown action.");
  if (!isAdmin) throw new ApiError(403, "Only the print floor can update shipping.");
  if (action === "ship") return { order: await shipOrder(order, str(body.tracking, "Tracking number", { max: 60 })) };
  return { order: await deliverOrder(order) };
});
