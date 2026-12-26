import { logAdmin } from "@/lib/admin";
import { ApiError, objectId, readJson, route, str } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { authorizeOrder, cancelOrder, captureOrder, deliverOrder, shipOrder } from "@/lib/orders";
import Order from "@/models/Order";

// Merchants pay, produce and cancel. Shipping updates come from the print floor (admin).
const MERCHANT = { pay: authorizeOrder, produce: captureOrder, cancel: cancelOrder };

const DID = { pay: "Reserved funds for", produce: "Sent to production", cancel: "Cancelled", ship: "Shipped", deliver: "Marked delivered" };

export const PATCH = route(async (req, { id }) => {
  const user = await requireUser();
  const body = await readJson(req);
  const isAdmin = user.role === "admin";
  const order = await Order.findOne({ _id: objectId(id, "Order"), ...(isAdmin ? {} : { user: user._id }) });
  if (!order) throw new ApiError(404, "Order not found.");
  const action = String(body.action);
  if (!Object.hasOwn(DID, action)) throw new ApiError(400, "Unknown action.");
  if (!isAdmin && !Object.hasOwn(MERCHANT, action)) throw new ApiError(403, "Only the print floor can update shipping.");
  let next;
  if (action === "ship") next = await shipOrder(order, str(body.tracking, "Tracking number", { max: 60 }));
  else if (action === "deliver") next = await deliverOrder(order);
  else next = await MERCHANT[action](order);
  if (isAdmin) await logAdmin(user, `${DID[action]} order ${order.number}`, order.user);
  return { order: next };
});
