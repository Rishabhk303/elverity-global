import { entity, jurisdiction, Legal } from "@/components/legal";
import { pageMeta } from "@/lib/seo";
export const metadata = pageMeta("Terms and Conditions", "Terms for using this website and making procurement enquiries.", "/terms");
export default function Terms() {
  return <Legal title="Terms and Conditions" sections={[
    ["About this website", `This website is operated by ${entity}. It provides information about sourcing and procurement and lets businesses send enquiries and sample requests. It is not an online shop.`],
    ["Our role", "We are a sourcing and procurement partner working with manufacturing and supply partners. Unless we say so in writing, we are not the manufacturer of the products shown. Our role in a transaction, such as merchant exporter or sourcing partner, is set out in the agreement for that transaction."],
    ["Product information", "Images are illustrative renders and descriptions are general. Specifications, availability, minimum quantities, lead times, certificates and prices are valid only when confirmed in writing for a specific product and order."],
    ["Enquiries and quotations", "Sending an enquiry or receiving a reply does not create a contract to buy or supply. A binding agreement exists only when both parties have accepted written commercial terms."],
    ["Using the website", "Provide accurate information, act on behalf of a genuine business, and do not attempt to disrupt the website or access data that is not yours."],
    ["Intellectual property", "Text, images and design on this website may not be reused without permission. If you send us artwork, you confirm that you have the right to use it."],
    ["Liability", "We aim to keep this website accurate and available but do not guarantee it. Limits of liability are to be confirmed following legal review."],
    ["Governing law", `These terms are governed by the laws of ${jurisdiction}.`],
  ]} />;
}
