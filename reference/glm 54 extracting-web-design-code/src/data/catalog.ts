import imgCnc from "../assets/img/cnc.jpg";
import imgElectronics from "../assets/img/electronics.jpg";
import imgLinen from "../assets/img/linen.jpg";
import imgChemicals from "../assets/img/chemicals.jpg";
import imgCotton from "../assets/img/cotton.jpg";
import imgCarpets from "../assets/img/carpets.jpg";
import imgGarden from "../assets/img/garden.jpg";
import imgWine from "../assets/img/wine.jpg";
import imgSolar from "../assets/img/solar.jpg";
import imgPackaging from "../assets/img/packaging.jpg";
import imgFertilizer from "../assets/img/fertilizer.jpg";
import imgPos from "../assets/img/pos.jpg";
import imgCeramics from "../assets/img/ceramics.jpg";
import imgTea from "../assets/img/tea.jpg";
import imgDates from "../assets/img/dates.jpg";
import imgPetrochem from "../assets/img/petrochem.jpg";

/* ---------- Types ---------- */
export type CategoryId = "machinery" | "electronics" | "textiles" | "chemicals" | "home" | "food";
export type RegionId = "europe" | "central-asia" | "middle-east" | "asia";
export type FlagId = "ru" | "sg" | "at" | "de" | "uz" | "tr" | "pl" | "it" | "cn" | "in" | "kz" | "kr" | "pt" | "lk" | "ae" | "sa";
export type DrawerTab = "inquiry" | "saved" | "messages";

export interface Category { id: CategoryId; label: string }
export interface Region { id: RegionId; label: string; blurb: string }

export interface Supplier {
  id: string;
  title: string;
  company: string;
  country: string;
  flag: FlagId;
  region: RegionId;
  category: CategoryId;
  rating: number;
  reviews: number;
  founded: number;
  employees: string;
  moq: string;
  responseTime: string;
  verified: boolean;
  featured?: boolean;
  image: string;
  tagline: string;
  description: string;
  products: string[];
  certifications: string[];
}

export interface Product {
  id: string;
  name: string;
  price: number;
  unit: string;
  moq: string;
  supplierId: string;
  category: CategoryId;
  image: string;
}

export interface TradeShow {
  id: string;
  name: string;
  city: string;
  country: string;
  flag: FlagId;
  start: string;
  end: string;
  industry: CategoryId;
  venue: string;
}

/* ---------- Lookup tables ---------- */
export const categories: Category[] = [
  { id: "machinery", label: "Machinery" },
  { id: "electronics", label: "Electronics" },
  { id: "textiles", label: "Textiles" },
  { id: "chemicals", label: "Chemicals" },
  { id: "home", label: "Home & Garden" },
  { id: "food", label: "Food & Beverage" },
];

export const regions: Region[] = [
  { id: "europe", label: "Europe", blurb: "Industrial machinery, chemicals and premium textiles" },
  { id: "central-asia", label: "Central Asia", blurb: "Cotton, fertilizers and raw materials" },
  { id: "middle-east", label: "Middle East", blurb: "Carpets, dates and petrochemicals" },
  { id: "asia", label: "Asia", blurb: "Electronics, packaging and solar" },
];

export const categoryLabel = (id: CategoryId) => categories.find((c) => c.id === id)?.label ?? id;
export const regionLabel = (id: RegionId | "all") =>
  id === "all" ? "All regions" : regions.find((r) => r.id === id)?.label ?? id;

/* ---------- Suppliers ---------- */
export const suppliers: Supplier[] = [
  {
    id: "volga", title: "Precision Machinery", company: "Volga Machine Works", country: "Russia", flag: "ru",
    region: "europe", category: "machinery", rating: 4.8, reviews: 1284, founded: 1994, employees: "480–520",
    moq: "1 set", responseTime: "≤ 4h", verified: true, featured: true, image: imgCnc,
    tagline: "5-axis CNC machining centers and lathes for automotive and aerospace tooling.",
    description: "Volga Machine Works has built industrial machining centres in Nizhny Novgorod since 1994. Every machine is assembled, calibrated and test-cut on site before shipping to 32 countries across Eurasia.",
    products: ["5-Axis CNC Machining Center VM-850", "CNC Lathe VL-300", "Vertical Milling Machine VM-1100", "Robotic Loading Cell RL-2"],
    certifications: ["ISO 9001", "CE", "EAC"],
  },
  {
    id: "alpentex", title: "Textile Products", company: "AlpenTextil GmbH", country: "Austria", flag: "at",
    region: "europe", category: "textiles", rating: 4.9, reviews: 864, founded: 1987, employees: "210–250",
    moq: "500 m", responseTime: "≤ 6h", verified: true, featured: true, image: imgLinen,
    tagline: "Austrian linen, bedding and upholstery fabrics for hotels and retail.",
    description: "AlpenTextil weaves linen and linen-cotton blends on Austrian looms and supplies hotel groups, furniture makers and fashion houses in 40 countries.",
    products: ["Austrian Linen Fabric 180 GSM", "Hotel Bedding Set Stonewashed", "Upholstery Linen-Cotton Blend", "Linen Napkin Set 40×40"],
    certifications: ["OEKO-TEX", "ISO 9001", "EU Ecolabel"],
  },
  {
    id: "rheinchem", title: "Industrial Chemicals", company: "RheinChem Industrie", country: "Germany", flag: "de",
    region: "europe", category: "chemicals", rating: 4.8, reviews: 1102, founded: 1976, employees: "900–1,000",
    moq: "20 t", responseTime: "≤ 8h", verified: true, featured: true, image: imgChemicals,
    tagline: "Bulk caustic soda, solvents and specialty polymers for industry.",
    description: "RheinChem produces industrial alkalis and solvents at three German sites, with REACH registration and bonded warehouse stock in Rotterdam and Istanbul.",
    products: ["Caustic Soda Flakes 99%", "Isopropyl Alcohol 99.9%", "Epoxy Resin RX-220", "Sodium Hypochlorite 12%"],
    certifications: ["REACH", "ISO 9001", "ISO 14001"],
  },
  {
    id: "nordgarden", title: "Garden Furniture", company: "NordGarden Manufacturing", country: "Poland", flag: "pl",
    region: "europe", category: "home", rating: 4.5, reviews: 537, founded: 2010, employees: "260–300",
    moq: "20 sets", responseTime: "≤ 10h", verified: true, image: imgGarden,
    tagline: "Teak and powder-coated aluminium outdoor furniture for retailers.",
    description: "NordGarden manufactures outdoor dining and lounge sets in Poznań, with FSC-certified teak and flat-pack logistics for European retail chains.",
    products: ["Teak Lounge Set 5-piece", "Aluminium Dining Table 200×100", "Outdoor Sofa Module", "Garden Parasol 3 m crank"],
    certifications: ["FSC", "ISO 9001", "BSCI"],
  },
  {
    id: "veneto", title: "Wine & Spirits", company: "Veneto Vini Export", country: "Italy", flag: "it",
    region: "europe", category: "food", rating: 4.8, reviews: 1509, founded: 1962, employees: "120–140",
    moq: "1 pallet", responseTime: "≤ 4h", verified: true, image: imgWine,
    tagline: "Prosecco, Veneto wines and grappa from family estates.",
    description: "Veneto Vini Export ships DOCG Prosecco and still wines from 14 family estates, with temperature-controlled logistics to 55 markets.",
    products: ["Prosecco DOC Brut 750 ml", "Valpolicella Ripasso 2019", "Pinot Grigio delle Venezie", "Grappa di Amarone Riserva"],
    certifications: ["ISO 22000", "Organic EU", "BRC"],
  },
  {
    id: "azulejo", title: "Ceramic Tableware", company: "Azulejo Cerâmica", country: "Portugal", flag: "pt",
    region: "europe", category: "home", rating: 4.8, reviews: 702, founded: 1984, employees: "150–170",
    moq: "200 pcs", responseTime: "≤ 8h", verified: true, image: imgCeramics,
    tagline: "Hand-painted stoneware and decorative tiles from Portugal.",
    description: "Azulejo Cerâmica makes glazed stoneware and decorative tiles in Caldas da Rainha, combining hand-painting with modern kilns for consistent quality.",
    products: ["Stoneware Dinner Set 16-piece", "Hand-painted Salad Bowl 28 cm", "Decorative Wall Tile Set 10×10", "Espresso Cups Set of 6"],
    certifications: ["ISO 9001", "Food-safe CA", "ISO 14001"],
  },
  {
    id: "bukhara", title: "Cotton Yarn & Fabric", company: "Bukhara Cotton Mills", country: "Uzbekistan", flag: "uz",
    region: "central-asia", category: "textiles", rating: 4.6, reviews: 642, founded: 2003, employees: "1,500+",
    moq: "1,000 kg", responseTime: "≤ 12h", verified: true, image: imgCotton,
    tagline: "Combed cotton yarn and greige fabric direct from spinning mills.",
    description: "Bukhara Cotton Mills spins Uzbek and Turkmen cotton into Ne 20–40 yarn for knitting and weaving mills in Turkey, Bangladesh and Russia.",
    products: ["Uzbek Cotton Yarn Ne 30", "Combed Cotton Yarn Ne 40", "Greige Fabric 100% Cotton", "Cotton Sliver for Open-end"],
    certifications: ["ISO 9001", "UzStandard", "Better Cotton"],
  },
  {
    id: "aralchem", title: "Chemical Fertilizers", company: "AralChem", country: "Kazakhstan", flag: "kz",
    region: "central-asia", category: "chemicals", rating: 4.5, reviews: 421, founded: 1999, employees: "700–750",
    moq: "50 t", responseTime: "≤ 24h", verified: true, image: imgFertilizer,
    tagline: "Urea, ammonium nitrate and NPK blends from Aktobe.",
    description: "AralChem produces nitrogen fertilizers from its Aktobe complex, supplying distributors in Central Asia, Russia and Eastern Europe by rail and truck.",
    products: ["Urea N46 Granular", "Ammonium Nitrate N34", "NPK 16-16-16", "Sulfate of Potash SOP 50"],
    certifications: ["ISO 9001", "FAMI-QS", "EAC"],
  },
  {
    id: "anatolia", title: "Handmade Carpets", company: "Anatolia Carpet House", country: "Turkey", flag: "tr",
    region: "middle-east", category: "home", rating: 4.7, reviews: 918, founded: 1991, employees: "300–350",
    moq: "10 pcs", responseTime: "≤ 6h", verified: true, image: imgCarpets,
    tagline: "Hand-knotted wool and silk carpets from Anatolian workshops.",
    description: "Anatolia Carpet House works with 60 weaving workshops in Hereke and Kayseri, exporting hand-knotted carpets to hotels, galleries and retailers.",
    products: ["Hand-Knotted Wool Carpet 2×3 m", "Hereke Silk Carpet 1×1.5 m", "Kilim Runner 80×300 cm", "Wool Area Carpet 2.5×3.5 m"],
    certifications: ["ISO 9001", "Care & Fair", "TSE"],
  },
  {
    id: "alnoor", title: "Dates & Dried Fruits", company: "Al Noor Oasis Foods", country: "United Arab Emirates", flag: "ae",
    region: "middle-east", category: "food", rating: 4.6, reviews: 588, founded: 2006, employees: "200–230",
    moq: "1 pallet", responseTime: "≤ 6h", verified: true, image: imgDates,
    tagline: "Khalas and Medjool dates, nuts and dried fruits.",
    description: "Al Noor Oasis Foods packs Emirati-grown Khalas dates and imported Medjool in Dubai, with retail-ready and foodservice formats.",
    products: ["Khalas Dates 5 kg carton", "Medjool Dates Jumbo 1 kg", "Mixed Nuts Roasted 500 g", "Dried Apricots 10 kg"],
    certifications: ["HACCP", "ISO 22000", "Halal"],
  },
  {
    id: "gulfpetro", title: "Petrochemical Polymers", company: "GulfPetro Polymers", country: "Saudi Arabia", flag: "sa",
    region: "middle-east", category: "chemicals", rating: 4.5, reviews: 356, founded: 2001, employees: "800–850",
    moq: "100 t", responseTime: "≤ 24h", verified: true, image: imgPetrochem,
    tagline: "HDPE, LLDPE and PP resins for film and moulding.",
    description: "GulfPetro Polymers produces polyolefin resins in Jubail, offering film, injection and blow-moulding grades with global shipping.",
    products: ["HDPE Injection Grade B5429", "LLDPE Film Grade LL118", "PP Homopolymer Grade HP500", "PET Resin Bottle Grade"],
    certifications: ["ISO 9001", "REACH", "ISO 14001"],
  },
  {
    id: "merlion", title: "Electronic Components", company: "Merlion Semiconductors", country: "Singapore", flag: "sg",
    region: "asia", category: "electronics", rating: 4.7, reviews: 2156, founded: 2008, employees: "1,200+",
    moq: "10,000 pcs", responseTime: "≤ 2h", verified: true, featured: true, image: imgElectronics,
    tagline: "SMD passives, sensors and microcontrollers with full traceability.",
    description: "Merlion Semiconductors distributes 40,000+ active and passive part numbers from its Singapore and Penang hubs, with same-day quoting and RoHS-compliant reels.",
    products: ["SMD Capacitor & Resistor Kit 0402", "32-bit MCU Module M32-F4", "MEMS Pressure Sensor MP-200", "Round LED Indicator 5 mm"],
    certifications: ["ISO 9001", "ISO 14001", "RoHS"],
  },
  {
    id: "helios", title: "Solar Modules", company: "Helios New Energy", country: "China", flag: "cn",
    region: "asia", category: "electronics", rating: 4.7, reviews: 1843, founded: 2012, employees: "2,000+",
    moq: "1 pallet", responseTime: "≤ 3h", verified: true, image: imgSolar,
    tagline: "Tier-1 mono PERC and TOPCon modules for utility and C&I projects.",
    description: "Helios New Energy operates 4 GW of module capacity in Jiangsu, offering bifacial glass-glass modules with a 30-year linear warranty.",
    products: ["Mono PERC Module 550W", "TOPCon Bifacial Module 580W", "Hybrid Inverter 5 kW", "Wall-mount Home Battery 10 kWh"],
    certifications: ["IEC 61215", "IEC 61730", "ISO 9001"],
  },
  {
    id: "packtech", title: "Packaging Machinery", company: "PackTech Engineers", country: "India", flag: "in",
    region: "asia", category: "machinery", rating: 4.6, reviews: 776, founded: 2005, employees: "320–360",
    moq: "1 unit", responseTime: "≤ 8h", verified: true, image: imgPackaging,
    tagline: "Filling, labelling and cartoning lines for food and pharma.",
    description: "PackTech Engineers builds turnkey packaging lines in Ahmedabad, with CE-marked machines and service engineers across South Asia and Africa.",
    products: ["Automatic Filling Line AFL-200", "Screw Capping Machine SC-4", "Cartoning Machine CM-150", "Shrink Wrap Tunnel SW-2"],
    certifications: ["CE", "ISO 9001", "GMP"],
  },
  {
    id: "danal", title: "Payment Terminals", company: "DanaL Systems", country: "South Korea", flag: "kr",
    region: "asia", category: "electronics", rating: 4.7, reviews: 963, founded: 2014, employees: "180–220",
    moq: "100 units", responseTime: "≤ 3h", verified: true, image: imgPos,
    tagline: "Android POS terminals, pin pads and kiosk hardware.",
    description: "DanaL Systems designs Android smart POS terminals and payment peripherals in Seoul, with EMV and PCI certification for global acquirers.",
    products: ["Android POS Terminal P3", "Bluetooth Pin Pad PP-10", "Self-service Kiosk 21.5\"", "Thermal Receipt Printer RP-80"],
    certifications: ["EMV L1/L2", "PCI PTS", "ISO 9001"],
  },
  {
    id: "ceylon", title: "Tea & Spices", company: "Ceylon Highland Exports", country: "Sri Lanka", flag: "lk",
    region: "asia", category: "food", rating: 4.9, reviews: 1211, founded: 1978, employees: "400–450",
    moq: "500 kg", responseTime: "≤ 6h", verified: true, image: imgTea,
    tagline: "Single-estate Ceylon tea, cinnamon and pepper.",
    description: "Ceylon Highland Exports packs single-estate black and green teas and premium spices from its Nuwara Eliya facility for buyers in 45 countries.",
    products: ["Ceylon Black Tea OP Grade", "Ceylon Green Tea Sencha", "Cinnamon Quills 8 cm", "Black Pepper MG-1"],
    certifications: ["ISO 22000", "HACCP", "Rainforest Alliance"],
  },
];

export const supplierById = (id: string) => suppliers.find((s) => s.id === id);
export const productById = (id: string) => products.find((p) => p.id === id);

/* ---------- Products ---------- */
export const products: Product[] = [
  { id: "p1", name: "5-Axis CNC Machining Center VM-850", price: 48500, unit: "set", moq: "1 set", supplierId: "volga", category: "machinery", image: imgCnc },
  { id: "p2", name: "SMD Capacitor & Resistor Kit 0402", price: 0.012, unit: "pc", moq: "10,000 pcs", supplierId: "merlion", category: "electronics", image: imgElectronics },
  { id: "p3", name: "Austrian Linen Fabric 180 GSM", price: 6.4, unit: "m", moq: "500 m", supplierId: "alpentex", category: "textiles", image: imgLinen },
  { id: "p4", name: "Caustic Soda Flakes 99%", price: 420, unit: "t", moq: "20 t", supplierId: "rheinchem", category: "chemicals", image: imgChemicals },
  { id: "p5", name: "Mono PERC Solar Module 550W", price: 118, unit: "pc", moq: "1 pallet", supplierId: "helios", category: "electronics", image: imgSolar },
  { id: "p6", name: "Automatic Filling Line AFL-200", price: 32000, unit: "unit", moq: "1 unit", supplierId: "packtech", category: "machinery", image: imgPackaging },
  { id: "p7", name: "Hand-Knotted Wool Carpet 2×3 m", price: 890, unit: "pc", moq: "10 pcs", supplierId: "anatolia", category: "home", image: imgCarpets },
  { id: "p8", name: "Uzbek Cotton Yarn Ne 30", price: 2.85, unit: "kg", moq: "1,000 kg", supplierId: "bukhara", category: "textiles", image: imgCotton },
  { id: "p9", name: "Teak Lounge Set 5-piece", price: 1240, unit: "set", moq: "20 sets", supplierId: "nordgarden", category: "home", image: imgGarden },
  { id: "p10", name: "Prosecco DOC Brut 750 ml", price: 9.8, unit: "bottle", moq: "600 bottles", supplierId: "veneto", category: "food", image: imgWine },
  { id: "p11", name: "Android POS Terminal P3", price: 165, unit: "unit", moq: "100 units", supplierId: "danal", category: "electronics", image: imgPos },
  { id: "p12", name: "Ceylon Black Tea OP Grade", price: 5.6, unit: "kg", moq: "500 kg", supplierId: "ceylon", category: "food", image: imgTea },
  { id: "p13", name: "Stoneware Dinner Set 16-piece", price: 48, unit: "set", moq: "200 sets", supplierId: "azulejo", category: "home", image: imgCeramics },
  { id: "p14", name: "Urea N46 Granular", price: 310, unit: "t", moq: "50 t", supplierId: "aralchem", category: "chemicals", image: imgFertilizer },
  { id: "p15", name: "Khalas Dates 5 kg carton", price: 42, unit: "carton", moq: "1 pallet", supplierId: "alnoor", category: "food", image: imgDates },
];

export function formatPrice(price: number) {
  if (price >= 100) return `$${price.toLocaleString("en-US", { maximumFractionDigits: 0 })}`;
  if (price >= 1) return `$${price.toFixed(2)}`;
  return `$${price.toFixed(3)}`;
}

/* ---------- Trade shows ---------- */
export const tradeShows: TradeShow[] = [
  { id: "t1", name: "Eurasia Industrial Week", city: "Istanbul", country: "Turkey", flag: "tr", start: "2026-03-14", end: "2026-03-17", industry: "machinery", venue: "Istanbul Expo Centre" },
  { id: "t2", name: "Central Asia Textile Expo", city: "Tashkent", country: "Uzbekistan", flag: "uz", start: "2026-04-02", end: "2026-04-05", industry: "textiles", venue: "Uzexpocentre" },
  { id: "t3", name: "Hanover Electronics & Components Fair", city: "Hanover", country: "Germany", flag: "de", start: "2026-04-20", end: "2026-04-24", industry: "electronics", venue: "Deutsche Messe" },
  { id: "t4", name: "Eurasia Food & Beverage Summit", city: "Almaty", country: "Kazakhstan", flag: "kz", start: "2026-09-08", end: "2026-09-10", industry: "food", venue: "Atakent Expo" },
];

/* ---------- Misc ---------- */
export const stats = [
  { value: "12,480", label: "Verified suppliers" },
  { value: "48", label: "Countries covered" },
  { value: "214k+", label: "Product listings" },
  { value: "96%", label: "On-time delivery" },
];

export const trending = [
  { label: "Payment Terminals", category: "electronics" as CategoryId, image: imgPos },
  { label: "Home Textiles", category: "textiles" as CategoryId, image: imgCotton },
  { label: "Solar Modules", category: "electronics" as CategoryId, image: imgSolar },
  { label: "Garden & Outdoor", category: "home" as CategoryId, image: imgGarden },
];

export const messages = [
  { id: "m1", from: "Volga Machine Works", initials: "VM", snippet: "Quote for VM-850 sent — FOB Nizhny Novgorod, lead time 10 weeks.", time: "2h ago", unread: true },
  { id: "m2", from: "Merlion Semiconductors", initials: "MS", snippet: "Reel-level RoHS certificates attached for the 0402 kit.", time: "Yesterday", unread: true },
  { id: "m3", from: "AlpenTextil GmbH", initials: "AT", snippet: "Hotel bedding samples ship Monday via DHL Express.", time: "2d ago", unread: false },
];

export const NAV_LINKS = [
  { label: "Products", href: "#products" },
  { label: "Suppliers", href: "#suppliers" },
  { label: "Industries", href: "#industries" },
  { label: "Trade Shows", href: "#trade-shows" },
  { label: "Eurasia", href: "#eurasia" },
];
