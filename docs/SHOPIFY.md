# Shopify plan

**Recommendation: Option C.** Run the custom sample system first and connect Shopify once the programme is proven.

| Option | Fit now | Why |
|---|---|---|
| A. Shopify draft orders for fulfilment | Later | Useful once box volume makes manual shipping slow. Needs a subscription. |
| B. Shopify as product and order backend | Not yet | Adds cost and complexity before there are confirmed products or prices. |
| **C. Custom first, Shopify later** | **Yes** | Verification, one box per business and approval are your rules, and Shopify does not verify business identity. |

## What exists today

`src/lib/shopify.ts` converts an **approved** request to a zero-value draft order input, and refuses any other status. It is unit tested. **Nothing connects to Shopify yet**, and it has not been tried against a real store.

## Connecting it later (Option A)

1. In Shopify, create an app with only the draft order permissions, and put its credentials in `.env` (`SHOPIFY_STORE_DOMAIN`, `SHOPIFY_ADMIN_TOKEN`). They are read on the server only; never prefix them with `NEXT_PUBLIC_`.
2. Check the current Admin API documentation for the draft order mutation, field names and sign-in method, and adjust the mapper.
3. Add an admin-only "Create Shopify draft order" button for approved requests. Store the returned order ID on the request so it can't be created twice.
4. Test on a development store.

Rules to keep: create orders only after approval, never send a payment link or checkout for samples, and keep this system as the record of eligibility.
