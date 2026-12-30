import "server-only";
import nodemailer from "nodemailer";
import { site, siteUrl } from "@/config/site";
import { query } from "./db";
import type { RequestRow } from "./samples";

export const smtpConfigured = () => Boolean(process.env.SMTP_HOST && process.env.MAIL_FROM);

type Mail = { kind: string; to: string; subject: string; body: string; requestId?: string };
export type MailResult = "sent" | "recorded" | "failed";

/** Sends one plain-text email and always records the outcome. Never throws for delivery problems. */
export async function sendMail(m: Mail): Promise<MailResult> {
  let status: MailResult = "recorded";
  let error = "";
  if (smtpConfigured()) {
    try {
      const t = nodemailer.createTransport({
        host: process.env.SMTP_HOST, port: Number(process.env.SMTP_PORT || 587), secure: process.env.SMTP_SECURE === "true",
        auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD } : undefined,
        connectionTimeout: 10_000, greetingTimeout: 10_000, socketTimeout: 20_000,
      });
      await t.sendMail({ from: process.env.MAIL_FROM, replyTo: process.env.MAIL_REPLY_TO || undefined, to: m.to, subject: m.subject, text: m.body });
      status = "sent";
    } catch (e) {
      status = "failed";
      error = e instanceof Error ? e.message.slice(0, 500) : "Unknown error";
      console.error(`Email "${m.kind}" failed:`, error);
    }
  }
  await query("INSERT INTO email_log (request_id, kind, recipient, subject, body, status, error) VALUES ($1,$2,$3,$4,$5,$6,$7)", [m.requestId ?? null, m.kind, m.to, m.subject, m.body, status, error]);
  return status;
}

const sign = `Regards,\nThe ${site.name} team`;
const items = (r: RequestRow) => r.items.map((i) => `  - ${i.product_name}: ${i.quantity} pcs`).join("\n");
const internal = () => process.env.INTERNAL_NOTIFY_EMAIL || "(INTERNAL_NOTIFY_EMAIL not set)";

export const templates = {
  acknowledgement: (r: RequestRow): Mail => ({
    kind: "acknowledgement", to: r.email, requestId: r.id, subject: "We have received your packaging sample request.",
    body: `Dear ${r.contact_name},\n\nThank you for your interest. Our team will review your business details and sample requirements. Eligible requests will be contacted with confirmation and dispatch information.\n\nReference: ${r.reference}\nCompany: ${r.company_name}\nRequested samples:\n${items(r)}\nTotal: ${r.total_quantity} pcs\n\nThis message confirms receipt only. Requests are subject to business verification, product availability and shipping feasibility.\n\n${sign}`,
  }),
  internal: (r: RequestRow): Mail => ({
    kind: "internal_notification", to: internal(), requestId: r.id, subject: `New B2B Sample Request – ${r.company_name}`,
    body: `Company: ${r.company_name}\nBusiness email: ${r.email}\nCountry: ${r.country}\nSelected products:\n${items(r)}\nTotal: ${r.total_quantity} pcs\nSubmitted: ${r.created_at.toISOString()}\n${r.flags.length ? `Review hints: ${r.flags.join(", ")}\n` : ""}\nReview: ${siteUrl()}/admin/requests/${r.id}`,
  }),
  approval: (r: RequestRow): Mail => ({
    kind: "approval", to: r.email, requestId: r.id, subject: `Your packaging sample request is approved (${r.reference})`,
    body: `Dear ${r.contact_name},\n\nYour complimentary sample request for ${r.company_name} has been approved.\n\nSamples:\n${items(r)}\nTotal: ${r.total_quantity} pcs\n\nDelivery address:\n${r.address}\n${r.city}, ${r.region} ${r.postal_code}\n${r.delivery_country}\n\nIf anything in the address needs correcting, please reply before we dispatch. We will send tracking information once the box is on its way.\n\n${sign}`,
  }),
  dispatch: (r: RequestRow): Mail => ({
    kind: "dispatch", to: r.email, requestId: r.id, subject: `Your packaging sample box has been dispatched (${r.reference})`,
    body: `Dear ${r.contact_name},\n\nYour sample box is on its way.\n\nCourier: ${r.courier}\nTracking number: ${r.tracking_number}\n${r.tracking_url ? `Track it here: ${r.tracking_url}\n` : ""}\nContents:\n${items(r)}\n\nWhen you have reviewed the samples, reply to this email to discuss specifications and a bulk quotation.\n\n${sign}`,
  }),
  enquiry: (e: { name: string; company: string; email: string; country: string; subject: string; message: string; product: string }): Mail => ({
    kind: "enquiry", to: internal(), subject: `New enquiry – ${e.company} – ${e.subject}`,
    body: `Name: ${e.name}\nCompany: ${e.company}\nEmail: ${e.email}\nCountry: ${e.country}\n${e.product ? `Product: ${e.product}\n` : ""}\n${e.message}\n\nReview: ${siteUrl()}/admin/enquiries`,
  }),
};
