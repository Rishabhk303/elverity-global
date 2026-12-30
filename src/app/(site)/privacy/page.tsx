import { contactEmail, entity, Legal } from "@/components/legal";
import { pageMeta } from "@/lib/seo";
export const metadata = pageMeta("Privacy Policy", "How we collect, use and protect the business information you share with us.", "/privacy");
export default function Privacy() {
  return <Legal title="Privacy Policy" sections={[
    ["Who we are", `This website is operated by ${entity}, based in India. For privacy questions, contact ${contactEmail}.`],
    ["What we collect", "Sample requests: company name, business email, website, country, business type, contact name, designation, delivery address, phone number, selected products and anything you write about your requirements.", "Enquiries: name, company, email, country, subject and message.", "To limit abuse we keep a one-way hash of your email address and, where available, your network address for a short period."],
    ["How we use it", "To verify that a request comes from a genuine business, detect duplicate requests, arrange and ship samples, answer enquiries and discuss procurement. We do not sell your information."],
    ["Who can see it", "Authorised members of our team, and service providers who need it to do their work, such as hosting and email providers and the courier delivering your box. Where a supply partner needs information to answer your enquiry, we share only what is necessary."],
    ["International transfers", "We are based in India and our service providers may operate in other countries, so your information may be processed outside your own country."],
    ["How long we keep it", "Records are kept for as long as needed to run the sample programme, enforce the limit of one box per business and maintain our business relationship. Specific retention periods are to be confirmed before launch."],
    ["Cookies and browser storage", "We do not use advertising or analytics cookies. Your sample box selection is stored in your own browser so that it is still there when you move between pages. A sign-in cookie is used only for our team's private dashboard."],
    ["Your choices", `You can ask to see, correct or delete your information by writing to ${contactEmail}. Depending on where you live, you may have further rights under local law.`],
  ]} />;
}
