import { z } from "zod";
import { sampleRules } from "@/config/site";
import { countries } from "@/data/countries";
import { getProduct } from "@/data/catalogue";
import { normaliseWebsite } from "./business";

z.config({ jitless: true }); // no eval, so it runs under the site's content security policy

export const businessTypes = ["Importer", "Wholesaler", "Distributor", "Retail chain", "Restaurant or food-service business", "Packaging distributor", "Other business"] as const;
export const purposes = ["Product evaluation", "Bulk procurement", "Custom printed packaging", "Long-term supply partnership", "Distributor or wholesale sourcing"] as const;
export const enquirySubjects = ["General enquiry", "Bulk quote", "Product details and specifications", "Custom printing", "Become a supply partner", "Other"] as const;

const line = (label: string, max = 160, min = 1) =>
  z.string({ error: `${label} is required.` }).trim().min(min, min > 1 ? `${label} looks too short.` : `${label} is required.`).max(max, `${label} is too long.`).regex(/^[^\p{Cc}]*$/u, `${label} contains characters that aren't allowed.`);
const text = (label: string, max: number) => z.string().trim().max(max, `${label} must be ${max} characters or fewer.`);
const email = z.string({ error: "Business email is required." }).trim().toLowerCase().min(1, "Business email is required.").max(200).pipe(z.email("Enter a valid email address, such as name@company.com."));
const country = z.string().refine((c) => countries.includes(c), "Select a country.");

export const businessStep = z.object({
  companyName: line("Company name", 160, 2),
  email,
  website: line("Company website", 300).refine((v) => normaliseWebsite(v) !== null, "Enter a valid website, such as company.com."),
  country,
  businessType: z.enum(businessTypes, "Select a business type."),
});

export const productStep = z.object({
  items: z
    .array(z.object({
      slug: z.string().refine((s) => getProduct(s)?.sampleAvailable === true, "This product isn't available as a sample."),
      quantity: z.number("Enter a quantity.").int("Use whole numbers.").min(1, "Each product needs at least 1 piece.").max(sampleRules.maxPieces, `The limit is ${sampleRules.maxPieces} pieces.`),
    }))
    .min(1, "Select at least one product.")
    .max(sampleRules.maxProducts, `Select up to ${sampleRules.maxProducts} products.`)
    .refine((i) => new Set(i.map((x) => x.slug)).size === i.length, "Each product can be selected once.")
    .refine((i) => i.reduce((n, x) => n + x.quantity, 0) <= sampleRules.maxPieces, `The total can't exceed ${sampleRules.maxPieces} pieces. Reduce one of the quantities.`),
});

export const deliveryStep = z.object({
  contactName: line("Full name", 120, 2),
  designation: line("Designation", 120, 2),
  address: line("Business delivery address", 300, 5),
  city: line("City", 120),
  region: line("State or region", 120),
  postalCode: line("Postal code", 20),
  deliveryCountry: country,
  phone: z.string().trim().regex(/^\+[\d\s().-]{7,24}$/, "Include the country code, such as +44 20 7946 0000.").refine((v) => { const n = v.replace(/\D/g, "").length; return n >= 8 && n <= 15; }, "Enter a valid phone number with country code."),
});

export const requirementStep = z.object({
  purposes: z.array(z.enum(purposes)).min(1, "Select at least one option.").max(purposes.length),
  requirements: text("Requirements", 2000),
});

export const confirmStep = z.object({
  confirmBusiness: z.literal(true, "Confirm that this is a genuine business request."),
  confirmTerms: z.literal(true, "Agree to the Sample Programme Terms and Privacy Policy to continue."),
});

const guard = { submissionKey: z.uuid(), nickname: z.string().max(200).optional() };
export const sampleRequestSchema = z.object({ ...businessStep.shape, ...productStep.shape, ...deliveryStep.shape, ...requirementStep.shape, ...confirmStep.shape, ...guard });
export type SampleRequestInput = z.infer<typeof sampleRequestSchema>;

export const enquiryFields = z.object({
  name: line("Name", 120, 2),
  company: line("Company", 160, 2),
  email,
  country,
  subject: z.enum(enquirySubjects, "Select a subject."),
  message: z.string().trim().min(10, "Tell us a little more, in at least 10 characters.").max(4000, "Message must be 4000 characters or fewer."),
  productSlug: z.string().max(100).refine((s) => s === "" || !!getProduct(s), "Unknown product."),
});
export const enquirySchema = enquiryFields.extend(guard);

export type FieldErrors = Record<string, string>;
export function fieldErrors(error: z.ZodError): FieldErrors {
  const out: FieldErrors = {};
  for (const i of error.issues) out[String(i.path[0] ?? "form")] ??= i.message;
  return out;
}
