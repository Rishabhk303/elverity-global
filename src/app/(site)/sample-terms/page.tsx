import { Legal } from "@/components/legal";
import { sampleRules } from "@/config/site";
import { pageMeta } from "@/lib/seo";
export const metadata = pageMeta("Sample Programme Terms", "Eligibility, limits and conditions for the complimentary B2B packaging sample box.", "/sample-terms");
export default function SampleTerms() {
  return <Legal title="Sample Programme Terms" sections={[
    ["Who can apply", "The programme is for genuine businesses evaluating packaging for commercial use. It is not open to individual consumers."],
    ["What an approved box includes", `Up to ${sampleRules.maxProducts} different product types and up to ${sampleRules.maxPieces} sample pieces in total. Samples and standard shipping are free of charge for approved requests.`],
    ["One box per business", "Each approved business can receive one complimentary box. Requests from the same company, website, email domain or related contact details may be treated as one business."],
    ["Verification and approval", "Every request is reviewed by a person. Submitting a request does not guarantee approval. We may ask for further evidence of your business, and may decline or cancel a request that we cannot verify. If you use a free email service, you can still apply and your request will be reviewed manually."],
    ["Availability and changes", "Boxes depend on product availability, destination restrictions and shipping feasibility. We may offer a similar product or a smaller quantity, and will tell you if so."],
    ["Delivery", "Boxes are sent to a valid business address only. We do not guarantee delivery dates. Some countries may charge import duties or taxes; how these are handled will be confirmed with you before dispatch."],
    ["What samples are for", "Samples are for evaluation, not resale. Bulk goods are supplied to the specification agreed in writing, which may differ from the sample."],
    ["Changes to the programme", "We may change, pause or end the programme at any time. Boxes already approved will be honoured where reasonably possible."],
  ]} />;
}
