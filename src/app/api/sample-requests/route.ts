import { after } from "next/server";
import { handleForm } from "@/lib/public-api";
import { createRequest, notifySubmission } from "@/lib/samples";
import { sampleRequestSchema } from "@/lib/schemas";

export const POST = (req: Request) =>
  handleForm(req, "sample", sampleRequestSchema, async (d) => {
    const id = await createRequest(d);
    if (id) after(() => notifySubmission(id).catch((e) => console.error("Notification failed:", e.message)));
  });
