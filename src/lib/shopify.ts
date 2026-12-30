/**
 * Shopify preparation (Option C, see docs/SHOPIFY.md). Nothing here contacts Shopify.
 * It maps an approved request to the input a zero-value draft order needs, so
 * the connection can be added later without touching the sample workflow.
 */
import type { RequestRow } from "./samples";
import { holdsBox } from "./status";

export function toDraftOrderInput(r: Pick<RequestRow, "status" | "reference" | "email" | "contact_name" | "company_name" | "address" | "city" | "region" | "postal_code" | "delivery_country" | "phone" | "items">) {
  if (!holdsBox.includes(r.status)) throw new Error("Only approved sample requests can become draft orders.");
  const [firstName, ...rest] = r.contact_name.split(/\s+/);
  return {
    email: r.email,
    note: `Complimentary sample box ${r.reference}. Do not charge.`,
    tags: ["b2b-sample", r.reference],
    lineItems: r.items.map((i) => ({ title: `Sample: ${i.product_name}`, quantity: i.quantity, originalUnitPrice: "0.00", requiresShipping: true })),
    shippingAddress: { firstName, lastName: rest.join(" ") || firstName, company: r.company_name, address1: r.address, city: r.city, province: r.region, zip: r.postal_code, country: r.delivery_country, phone: r.phone },
  };
}
