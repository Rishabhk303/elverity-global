import { after } from "next/server";
import { getProduct } from "@/data/catalogue";
import { query } from "@/lib/db";
import { sendMail, templates } from "@/lib/email";
import { handleForm } from "@/lib/public-api";
import { enquirySchema } from "@/lib/schemas";

export const POST = (req: Request) =>
  handleForm(req, "enquiry", enquirySchema, async (d) => {
    const rows = await query(
      `INSERT INTO enquiries (submission_key, name, company, email, country, subject, message, product_slug) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
       ON CONFLICT (submission_key) DO NOTHING RETURNING id`,
      [d.submissionKey, d.name, d.company, d.email, d.country, d.subject, d.message, d.productSlug],
    );
    if (rows.length) after(() => sendMail(templates.enquiry({ ...d, product: getProduct(d.productSlug)?.name ?? "" })).catch((e) => console.error("Notification failed:", e.message)));
  });
