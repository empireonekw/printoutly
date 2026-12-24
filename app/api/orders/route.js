import { ApiError, objectId, readJson, route, str } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { createOrder } from "@/lib/orders";
import { variantSku } from "@/lib/products";
import Order from "@/models/Order";
import Product from "@/models/Product";

export const GET = route(async () => {
  const user = await requireUser();
  const filter = user.role === "admin" ? {} : { user: user._id };
  return { orders: await Order.find(filter).sort({ createdAt: -1 }).limit(200) };
});

export const POST = route(async (req) => {
  const user = await requireUser();
  const body = await readJson(req);
  const product = await Product.findOne({ _id: objectId(body.product, "Product"), user: user._id, archived: false });
  if (!product) throw new ApiError(404, "Product not found.");
  const { order, duplicate } = await createOrder({
    user,
    externalOrderId: `manual-${str(body.idempotencyKey, "Idempotency key", { max: 100 })}`,
    customer: {
      name: str(body.name, "Customer name", { max: 100 }),
      email: str(body.email, "Email", { optional: true }),
      address: str(body.address, "Address"),
      city: str(body.city, "City", { max: 100 }),
      country: str(body.country, "Country", { max: 60 }),
    },
    lines: [{ sku: variantSku(product, str(body.color, "Color"), str(body.size, "Size")), quantity: body.quantity }],
  });
  return { order, duplicate };
});
