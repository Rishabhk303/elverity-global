/**
 * Product catalogue. To add a product, copy an entry and add an image of the
 * same slug to public/images. To add a category, extend `categories`.
 *
 * Only record facts a supplier has confirmed. A null value is shown to buyers
 * as "Request specifications"; never fill one in with an estimate.
 */
export type Category = {
  slug: string;
  name: string;
  description: string;
  image: string;
  imageAlt: string;
  tint: "sage" | "blue" | "cream";
  status: "available" | "coming-soon";
  seo?: { title: string; description: string };
};

export type Product = {
  slug: string;
  name: string;
  category: string;
  imageAlt: string;
  summary: string;
  description: string;
  material: string | null;
  sizes: string | null;
  colours: string | null;
  customisation: string[];
  printing: string | null;
  moq: string | null;
  packaging: string | null;
  applications: string[];
  /** label -> confirmed value, or null when the supplier has not confirmed it */
  specifications: Record<string, string | null>;
  sampleAvailable: boolean;
};

export const categories: Category[] = [
  {
    slug: "paper-bags", name: "Paper Bags", status: "available", tint: "sage", image: "/images/category-paper-bags.webp",
    description: "Explore a range of paper packaging solutions designed for retail, food service, shopping and takeaway applications.",
    imageAlt: "Kraft twisted-handle, sage flat-handle and white SOS paper bags",
    seo: { title: "Paper Bags for Wholesale and Custom Print Sourcing", description: "Source kraft, twisted handle, flat handle, SOS and custom printed paper bags through manufacturing partners in India. Request specifications, samples or a bulk quote." },
  },
  {
    slug: "paper-cups", name: "Paper Cups", status: "available", tint: "cream", image: "/images/category-paper-cups.webp",
    description: "Discover paper cup solutions for cafés, restaurants, beverage businesses and food-service distributors.",
    imageAlt: "Ripple-wall, double-wall, single-wall and printed paper cups",
    seo: { title: "Paper Cup Sourcing: Single, Double and Ripple Wall", description: "Paper cup sourcing for cafés, food-service operators and distributors. Single-wall, double-wall, ripple-wall and custom printed cups from Indian supply partners." },
  },
  {
    slug: "food-packaging", name: "Food Packaging and Plates", status: "available", tint: "blue", image: "/images/category-food-packaging.webp",
    description: "Explore food-service packaging and plate solutions suitable for restaurants, catering businesses, distributors and food-service operators.",
    imageAlt: "Stacked plates, a compartment tray, a kraft bowl and an open kraft food box",
    seo: { title: "Food-Service Packaging and Disposable Plates", description: "Thermoformed plates, disposable plates and takeaway food packaging for restaurants, caterers and distributors, sourced through partners in India." },
  },
  {
    slug: "aluminium-foil", name: "Aluminium Foil Products", status: "available", tint: "sage", image: "/images/category-aluminium-foil.webp",
    description: "Packaging solutions for food preparation, storage, takeaway and commercial food-service applications.",
    imageAlt: "An aluminium foil roll beside stacked foil containers",
    seo: { title: "Aluminium Foil Packaging: Rolls, Sheets and Containers", description: "Aluminium foil rolls, sheets and containers for commercial food service and distribution, sourced through supply partners in India." },
  },
  {
    slug: "agricultural-products", name: "Agricultural Products", status: "coming-soon", tint: "cream", image: "/images/category-agricultural.webp",
    description: "We are exploring opportunities to connect global buyers with reliable agricultural product suppliers through a structured sourcing network.",
    imageAlt: "Wooden bowls of rice, red lentils and green pulses",
  },
  {
    slug: "industrial-tools", name: "Industrial Tools and Products", status: "coming-soon", tint: "blue", image: "/images/category-industrial.webp",
    description: "We aim to expand our procurement network into selected industrial tools, equipment and business supply products.",
    imageAlt: "A spanner, bolts, nuts and ball bearings",
  },
];

const subject = "subject to supplier availability";
const bagSpecs = { "Paper GSM": null, "Bag dimensions": null, "Handle type": null, "Paper colour": null, "Load capacity": null };
const cupSpecs = { "Cup capacity": null, "Paper GSM": null, "Inner coating": null, "Rim diameter": null, "Lid compatibility": null };
const plateSpecs = { Dimensions: null, "Material grade": null, "Compartments": null, "Heat and moisture suitability": null };
const foilSpecs = { "Foil thickness": null, Dimensions: null, Alloy: null, "Pack format": null };

type Input = Pick<Product, "slug" | "name" | "imageAlt" | "summary" | "description" | "applications"> & Partial<Product>;
const define = (category: string, specifications: Product["specifications"], defaults: Partial<Product>, items: Input[]): Product[] =>
  items.map((item) => ({
    category, material: null, sizes: null, colours: null, customisation: [], printing: null, moq: null, packaging: null, sampleAvailable: true,
    ...defaults, ...item, specifications: { ...specifications, ...item.specifications },
  }));

export const products: Product[] = [
  ...define("paper-bags", bagSpecs, { material: "Paper; grade confirmed per order", customisation: ["Size", "Paper specification", "Handle option", "Print"], printing: "Custom printing can be requested" }, [
    { slug: "kraft-paper-bags", name: "Kraft Paper Bags", summary: "Everyday natural kraft bags for shops and food counters.", imageAlt: "A large kraft paper bag with twisted handles beside a small kraft bag", material: "Kraft paper; grade confirmed per order",
      description: `Kraft paper shopping bags designed for retail stores, shopping brands, boutiques and business packaging requirements. Available in different sizes, paper specifications, handle options and printing configurations, ${subject}.`, applications: ["Retail stores", "Boutiques", "Grocery and bakery", "Takeaway"] },
    { slug: "twisted-handle-paper-bags", name: "Twisted Handle Paper Bags", summary: "Carrier bags with twisted paper-cord handles.", imageAlt: "A white paper bag with twisted paper-cord handles", specifications: { "Handle type": "Twisted paper cord" },
      description: `Paper carrier bags fitted with twisted paper-cord handles, suited to shops that want a comfortable, presentable carry bag. Paper colour, weight and dimensions are agreed for each order, ${subject}.`, applications: ["Fashion and lifestyle retail", "Gift shops", "Events"] },
    { slug: "flat-handle-paper-bags", name: "Flat Handle Paper Bags", summary: "Practical carriers with folded flat paper handles.", imageAlt: "A square kraft paper bag with flat paper handles", specifications: { "Handle type": "Flat folded paper" },
      description: `Paper bags with flat folded-paper handles, a common format for busy food-service and grocery counters. Bag proportions and paper specification can be matched to what you need to carry, ${subject}.`, applications: ["Takeaway and delivery", "Grocery", "Food-service chains"] },
    { slug: "sos-paper-bags", name: "SOS Paper Bags", summary: "Self-opening, flat-bottomed bags without handles.", imageAlt: "Two self-opening paper bags without handles, one kraft and one white", specifications: { "Handle type": "None" },
      description: `Self-opening satchel (SOS) bags open quickly and stand on a flat base, which makes them useful for fast packing. Sizes and paper specifications are confirmed per enquiry, ${subject}.`, applications: ["Bakery", "Grocery", "Lunch and snack packing", "Pharmacy"] },
    { slug: "takeaway-paper-bags", name: "Takeaway Paper Bags", summary: "Wide-base bags for meal boxes and drinks.", imageAlt: "A wide-base kraft takeaway bag next to a paper cup",
      description: `Wide-gusset paper bags intended for carrying food containers and drinks upright. Share your container sizes and typical order weight so that a suitable specification can be identified, ${subject}.`, applications: ["Restaurants", "Cafés", "Cloud kitchens", "Delivery"] },
    { slug: "custom-printed-paper-bags", name: "Custom Printed Paper Bags", summary: "Paper bags printed with your brand artwork.", imageAlt: "A white paper bag printed with a simple green geometric design", printing: "Custom artwork; colours and method confirmed per order",
      description: `Paper bags printed to your brand artwork. Print method, number of colours, coverage and proofing steps depend on the bag, the quantity and the supply partner, and are agreed before an order is placed.`, applications: ["Retail chains", "Restaurant brands", "Promotions and events"] },
    { slug: "retail-shopping-bags", name: "Retail Shopping Bags", summary: "Presentation-led bags for shop counters.", imageAlt: "Two coloured retail shopping bags with white twisted handles",
      description: `Paper shopping bags chosen for appearance as well as function. Paper shade, handle and print can be specified together to suit a store's identity, ${subject}.`, applications: ["Fashion retail", "Beauty and gifts", "Department stores"] },
  ]),
  ...define("paper-cups", cupSpecs, { material: "Paperboard; coating confirmed per order", sizes: "Several capacities; confirmed on enquiry", customisation: ["Capacity", "Wall type", "Print"], printing: "Custom printing can be requested" }, [
    { slug: "single-wall-paper-cups", name: "Single-Wall Paper Cups", summary: "Light, economical cups for everyday drinks.", imageAlt: "Two plain white single-wall paper cups in different sizes", specifications: { "Wall construction": "Single wall" },
      description: `Single-wall paper cups for everyday drink service. Available in different capacities, ${subject}. Tell us whether they are for hot or cold drinks so the right coating can be specified.`, applications: ["Cafés", "Offices and vending", "Catering"] },
    { slug: "double-wall-paper-cups", name: "Double-Wall Paper Cups", summary: "A second paper layer for hot drink service.", imageAlt: "Two double-wall paper cups, one kraft and one white", specifications: { "Wall construction": "Double wall" },
      description: `Paper cups with a second outer wall, generally chosen for hot drinks where a more comfortable grip is wanted. Capacities and outer finishes are confirmed per enquiry, ${subject}.`, applications: ["Coffee shops", "Hotels", "Quick-service restaurants"] },
    { slug: "ripple-wall-paper-cups", name: "Ripple-Wall Paper Cups", summary: "Fluted outer wall for grip and insulation.", imageAlt: "Two ripple-wall paper cups with kraft and dark green fluted sleeves", specifications: { "Wall construction": "Ripple wall" },
      description: `Cups with a fluted outer layer that adds grip and separates the hand from the drink. Outer colours and capacities vary by supply partner and are confirmed per enquiry.`, applications: ["Coffee shops", "Takeaway drinks", "Food-service distribution"] },
    { slug: "custom-printed-paper-cups", name: "Custom Printed Paper Cups", summary: "Cups carrying your own brand artwork.", imageAlt: "Two paper cups printed with green stripes and a brown band", printing: "Custom artwork; colours and method confirmed per order",
      description: `Paper cups printed with your artwork, in the wall type and capacity you choose. Artwork requirements, colours and minimum quantities depend on the supply partner and are agreed before an order is placed.`, applications: ["Café and restaurant brands", "Beverage companies", "Events"] },
  ]),
  ...define("food-packaging", plateSpecs, { customisation: ["Size", "Format"] }, [
    { slug: "thermoformed-plates", name: "Thermoformed Plates", summary: "Moulded plates and compartment trays.", imageAlt: "A stack of white moulded compartment plates",
      description: `Plates and compartment trays shaped by thermoforming. Material, dimensions and compartment layout vary by supply partner. Ask us for the documented material specification of the exact item you are considering.`, applications: ["Catering", "Canteens", "Events", "Distribution"] },
    { slug: "disposable-food-plates", name: "Disposable Food Plates", summary: "Single-use plates for catering and events.", imageAlt: "A stack of white round disposable plates with fluted rims",
      description: `Single-use plates for catering, events and food service. Diameters, materials and pack formats are confirmed per enquiry, ${subject}.`, applications: ["Events", "Street food", "Catering"] },
    { slug: "food-service-packaging", name: "Food-Service Packaging", summary: "Boxes and bowls for prepared food.", imageAlt: "An open kraft food box with kraft and white bowls",
      description: `Boxes, bowls and related packaging for serving prepared food. Tell us the menu item, portion size and holding time and we will look for suitable formats with our supply partners.`, applications: ["Restaurants", "Cafés", "Meal preparation"] },
    { slug: "takeaway-food-packaging", name: "Takeaway Food Packaging", summary: "Hinged-lid boxes for food on the move.", imageAlt: "An open hinged-lid kraft takeaway box",
      description: `Selected takeaway formats including hinged-lid boxes. Board specification, barrier and closure are confirmed for each item, ${subject}.`, applications: ["Takeaway", "Delivery", "Food trucks"] },
  ]),
  ...define("aluminium-foil", foilSpecs, { material: "Aluminium foil; specification confirmed per order", customisation: ["Dimensions", "Pack format"] }, [
    { slug: "aluminium-foil-rolls", name: "Aluminium Foil Rolls", summary: "Rolls for kitchens and food preparation.", imageAlt: "An aluminium foil roll partly unrolled",
      description: `Aluminium foil on rolls for food preparation, wrapping and storage. Width, length, thickness and pack format are confirmed per enquiry, ${subject}.`, applications: ["Commercial kitchens", "Catering", "Wholesale"] },
    { slug: "aluminium-foil-sheets", name: "Aluminium Foil Sheets", summary: "Pre-cut sheets for quick wrapping.", imageAlt: "A stack of pre-cut aluminium foil sheets with one corner lifted",
      description: `Pre-cut foil sheets that save time at busy counters. Sheet dimensions, thickness and count per pack are confirmed per enquiry, ${subject}.`, applications: ["Quick-service counters", "Bakeries", "Catering"] },
    { slug: "foil-containers", name: "Foil Containers", summary: "Trays for cooking, holding and takeaway.", imageAlt: "Stacked aluminium foil containers with ribbed sides",
      description: `Formed aluminium containers for food preparation, storage and takeaway. Shapes, capacities and lid options are confirmed per enquiry, ${subject}.`, applications: ["Takeaway", "Catering", "Ready meals"] },
    { slug: "food-service-foil-products", name: "Food-Service Foil Products", summary: "A mixed foil range for food-service supply.", imageAlt: "A foil roll with two sizes of foil container",
      description: `A combined enquiry for businesses that need several foil formats together, such as rolls and containers. Send us your list and we will review what can be sourced.`, applications: ["Food-service distributors", "Restaurant suppliers"] },
  ]),
];

export const availableCategories = categories.filter((c) => c.status === "available");
export const comingSoon = categories.filter((c) => c.status === "coming-soon");
export const getCategory = (slug: string) => categories.find((c) => c.slug === slug);
export const getProduct = (slug: string) => products.find((p) => p.slug === slug);
export const productsIn = (category: string) => products.filter((p) => p.category === category);
export const productImage = (slug: string) => `/images/${slug}.webp`;
export const productHref = (p: Pick<Product, "slug" | "category">) => `/products/${p.category}/${p.slug}`;
