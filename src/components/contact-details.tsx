import { site } from "@/config/site";

const c = site.contact;
export const contactRows = [
  { label: "Company email", value: c.email, href: c.email && `mailto:${c.email}`, todo: "Company email to be added" },
  { label: "Business phone", value: c.phone, href: c.phone && `tel:${String(c.phone).replace(/[^\d+]/g, "")}`, todo: "Business phone to be added" },
  { label: "LinkedIn", value: c.linkedin && "Follow us on LinkedIn", href: c.linkedin, todo: "LinkedIn page to be added" },
  { label: "Business address", value: c.address, href: null, todo: "Business address to be added" },
];
export const ContactValue = ({ row }: { row: (typeof contactRows)[number] }) =>
  !row.value ? <span className="text-muted italic">{row.todo}</span> : row.href ? <a href={row.href} className="underline decoration-brown underline-offset-4 hover:decoration-ink">{row.value}</a> : <span>{row.value}</span>;
