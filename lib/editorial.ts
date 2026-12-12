export interface EditorialArticle {
  slug: string;
  category: string;
  readTime: string;
  publishedAt: string;
  title: string;
  excerpt: string;
  heroImage: string;
  relatedCollectionHref: string;
  relatedCollectionLabel: string;
  relatedBrands?: { label: string; href: string }[];
  sections: {
    heading: string;
    paragraphs: string[];
  }[];
  featuredHandles: string[];
}

export const EDITORIAL_ARTICLES: EditorialArticle[] = [
  {
    slug: "middle-eastern-extrait-and-edp-guide",
    category: "Collector Guide",
    readTime: "5 min read",
    publishedAt: "November 2026",
    title: "Best Middle Eastern Perfumes in India: Why UAE Houses Lead Long-Wearing Value",
    excerpt:
      "Inside the oil concentration, resin fixatives, and spice-amber architecture behind Lattafa, Rasasi, Afnan, Armaf, and French Avenue favourites.",
    heroImage: "/harsh-beniwal/octopus/perfumes/images/overlord_hero.png",
    relatedCollectionHref: "/collections/middle-eastern-perfumes",
    relatedCollectionLabel: "Explore Middle Eastern Perfumes",
    relatedBrands: [
      { label: "Lattafa Perfumes", href: "/brands/lattafa" },
      { label: "Rasasi", href: "/brands/rasasi" },
      { label: "Afnan", href: "/brands/afnan" },
      { label: "Armaf", href: "/brands/armaf" },
      { label: "French Avenue", href: "/brands/french-avenue" },
    ],
    featuredHandles: [
      "rasasi-hawas-ice-eau-de-parfum-for-men",
      "afnan-supremacy-incense-eau-de-parfum-for-men",
      "lattafa-khamrah-eau-de-parfum-for-unisex",
      "french-avenue-liquid-brun-limited-edition",
    ],
    sections: [
      {
        heading: "Higher Oil Density Built for Warm Climates",
        paragraphs: [
          "Traditional Gulf perfumery prioritizes enduring skin sillage in desert heat and coastal humidity. Houses such as Rasasi, Lattafa, Afnan, Armaf, Paris Corner, and French Avenue formulate Eau de Parfums and Extraits around dense fixatives—ambroxan, labdanum, saffron, iso e super, and aged sandalwood—that remain structured well past typical daytime sprays.",
          "While light colognes flash off quickly in 35°C commutes, Middle Eastern releases typically bridge bright top fruits (plum, bergamot, pineapple, pistachio) directly into warm cinnamon, amberwood, or smoky woods.",
        ],
      },
      {
        heading: "Top Styles to Consider by Occasion",
        paragraphs: [
          "For crisp all-day versatility in Indian humidity, aquatics and woody citrus blends such as Rasasi Hawas Ice and Armaf Club de Nuit Intense Man shine reliably. For cooler evenings, receptions, and monsoon nights, spiced gourmands like Lattafa Khamrah and French Avenue Liquid Brun deliver cozy praline and cinnamon warmth.",
        ],
      },
      {
        heading: "Letting Newly Shipped Bottles Rest After Transit",
        paragraphs: [
          "Warm courier transit can temporarily dull delicate top citruses in high-oil bottles. After unboxing your sealed bottle, mist twice into open air to introduce a tiny headspace of oxygen and allow the flacon to settle upright in a cool dark cupboard for one to two weeks.",
        ],
      },
    ],
  },
  {
    slug: "edp-vs-edt-vs-extrait-concentration-explained",
    category: "Fragrance Education",
    readTime: "4 min read",
    publishedAt: "November 2026",
    title: "EDP vs EDT vs Extrait: Choosing the Right Perfume Concentration & Size",
    excerpt:
      "How aromatic oil percentages, bottle volumes (50ml vs 100ml vs travel vials), and carrier alcohol change projection across Indian weather.",
    heroImage: "/harsh-beniwal/octopus/perfumes/images/paradox_hero.png",
    relatedCollectionHref: "/collections/eau-de-parfum",
    relatedCollectionLabel: "Browse Eau De Parfums",
    relatedBrands: [
      { label: "Octopus × Harsh Beniwal", href: "/harsh-beniwal/octopus/perfumes" },
      { label: "Christian Dior", href: "/brands/christian-dior" },
      { label: "Nishane", href: "/brands/nishane" },
    ],
    featuredHandles: [
      "overlord",
      "paradox",
      "somersault",
      "d-g-light-blue-eau-de-parfum-for-men",
    ],
    sections: [
      {
        heading: "Eau de Toilette (EDT): Crisp Airy Radiance",
        paragraphs: [
          "Typically blended in the 5%–15% aromatic concentration band with brisk top-note evaporation, EDTs lift off skin immediately. They excel during morning commutes, daytime errands, gyms, and humid lunches where an airy trail feels refreshing rather than heavy.",
        ],
      },
      {
        heading: "Eau de Parfum (EDP) & Extrait de Parfum: Sustained Depth",
        paragraphs: [
          "Eau de Parfums (generally 15%–25% oil) and Extraits (often 20%–35% oil—including the Octopus × Harsh Beniwal 25%+ French oil 50ML EDP series) anchor richer base resins such as vanilla bean, ambergris, cedar, leather, and oud. Expect slower evaporation, a smoother heart transition, and longer fabric hold.",
        ],
      },
      {
        heading: "Matching Bottle Volume to Usage",
        paragraphs: [
          "A 100ml bottle yields roughly 1,000 sprays (almost a year of daily four-spray wear), making it economical for signature daily workhorses. Meanwhile, 50ml bottles hit the sweet spot for evening rotations, and 1.5ml–10ml vials or miniatures let you live with a complex niche scent on real skin before committing to a full flacon.",
        ],
      },
    ],
  },
  {
    slug: "best-perfumes-for-indian-summers",
    category: "Seasonal Guide",
    readTime: "5 min read",
    publishedAt: "November 2026",
    title: "Best Perfumes for Indian Summers & Humid Monsoons",
    excerpt:
      "Citrus, neroli, marine minerals, ginger, and sheer white musks that cut cleanly through 40°C heat without turning cloying.",
    heroImage: "/harsh-beniwal/octopus/perfumes/images/somersault_hero.png",
    relatedCollectionHref: "/collections/summer",
    relatedCollectionLabel: "Shop Summer Fragrances",
    relatedBrands: [
      { label: "Giorgio Armani", href: "/brands/giorgio-armani" },
      { label: "Davidoff", href: "/brands/davidoff" },
      { label: "Rasasi", href: "/brands/rasasi" },
    ],
    featuredHandles: [
      "somersault",
      "armani-acqua-di-gio-pour-homme-eau-de-parfum-for-men",
      "coolwater-eau-de-toilette",
      "rasasi-hawas-ice-eau-de-parfum-for-men",
    ],
    sections: [
      {
        heading: "Why Heavy Sweets Overwhelm in Peak Heat",
        paragraphs: [
          "High heat accelerates volatile evaporation and amplifies syrupy sugar, dense lactonic vanilla, and sticky ethyl maltol notes. In warm Indian cities like Delhi, Mumbai, Chennai, and Ahmedabad, sharp citrus, neroli tea, green ginger, and salty marine accords stay composed and uplifting.",
        ],
      },
      {
        heading: "Key Notes That Shine Above 35°C",
        paragraphs: [
          "Look for Sicilian citron, Calabrian bergamot, Tunisian neroli, Nigerian ginger, tea leaf, ambroxan, and white cedar—all prominently featured in bright profiles like Octopus Somersault (Summer Salt), Acqua di Giò EDP, and Davidoff Cool Water. One spray behind each ear and one on cool shirt collar gives reliable freshness.",
        ],
      },
    ],
  },
  {
    slug: "office-to-evening-signature-wardrobe",
    category: "Styling & Curation",
    readTime: "4 min read",
    publishedAt: "November 2026",
    title: "Best Office & Daily Wear Perfumes: Polished Scents for Closed Workspaces",
    excerpt:
      "Balanced iris, citrus-wood, vetiver, and clean musk compositions that project confidence in boardrooms without overwhelming colleagues.",
    heroImage: "/harsh-beniwal/octopus/perfumes/images/your_move_hero.png",
    relatedCollectionHref: "/collections/office",
    relatedCollectionLabel: "Shop Office & Daily Signatures",
    relatedBrands: [
      { label: "Prada", href: "/brands/prada" },
      { label: "Hugo Boss", href: "/brands/hugo-boss" },
      { label: "Mont Blanc", href: "/brands/mont-blanc" },
    ],
    featuredHandles: [
      "your-move",
      "prada-lhomme-eau-de-toilette-for-men",
      "hugo-boss-boss-bottled-eau-de-parfum-for-men",
      "overlord",
    ],
    sections: [
      {
        heading: "1. The Clean Soap & Iris Executive",
        paragraphs: [
          "Air-conditioned offices and shared lifts favour powdery iris, neroli, and clean amber lines such as Prada L'Homme or clean aromatic apples like Hugo Boss Bottled. These radiate a pressed-linen aura that reads intentional without heavy smoke.",
        ],
      },
      {
        heading: "2. Refined Spice & Dry Woods for Client Meetings",
        paragraphs: [
          "Cardamom, rosewood, and vetiver create mature gravitas in a structured wardrobe—illustrated cleanly by Octopus Your Move or Terre-style mineral vetivers. Keep dosage disciplined at two to three sprays on pulse points or collar.",
        ],
      },
    ],
  },
  {
    slug: "best-evening-date-night-perfumes-india",
    category: "Occasion Edit",
    readTime: "4 min read",
    publishedAt: "November 2026",
    title: "Best Evening & Date-Night Perfumes in India",
    excerpt:
      "Warm leather, cardamom, smoky tobacco-vanilla, rose-saffron, and glowing ambergris signatures crafted for sunset hours and close rooms.",
    heroImage: "/harsh-beniwal/octopus/perfumes/images/rhapsody_hero.png",
    relatedCollectionHref: "/collections/date-night",
    relatedCollectionLabel: "Explore Date-Night Scents",
    relatedBrands: [
      { label: "Tom Ford", href: "/brands/tom-ford" },
      { label: "Carolina Herrera", href: "/brands/carolina-herrera" },
      { label: "Octopus × Harsh Beniwal", href: "/harsh-beniwal/octopus/perfumes" },
    ],
    featuredHandles: [
      "rhapsody",
      "outlaw",
      "promised",
      "tom-ford-ombre-leather-eau-de-parfum",
    ],
    sections: [
      {
        heading: "Transitioning From Sunset to Late Dinner",
        paragraphs: [
          "As evening temperatures cool, close skin heat develops deeper base ingredients cleanly. Think black cardamom blended into supple leather (Octopus Outlaw, Tom Ford Ombré Leather), spiced rum and vanilla tobacco (Octopus Rhapsody), or saffron-caramel amber (Octopus Promised).",
        ],
      },
      {
        heading: "Application for Intimate Projection",
        paragraphs: [
          "Evening signatures shine best within arm's reach rather than filling an entire banquet hall. Focus two sprays along the collarbone and one on the back of the neck 20 minutes before stepping out.",
        ],
      },
    ],
  },
  {
    slug: "oud-amber-woody-notes-guide",
    category: "Ingredients & Notes",
    readTime: "5 min read",
    publishedAt: "November 2026",
    title: "Oud, Amber & Woody Notes Explained: Building Depth in Fine Perfumery",
    excerpt:
      "What separates smoky agarwood, golden labdanum-benzoin amber, and creamy sandalwood across Arabic and Western compositions.",
    heroImage: "/harsh-beniwal/octopus/perfumes/images/mirage_hero.png",
    relatedCollectionHref: "/collections/amber-oud",
    relatedCollectionLabel: "Shop Amber & Oud Perfumes",
    relatedBrands: [
      { label: "Swiss Arabian", href: "/brands/swiss-arabian" },
      { label: "Ajmal", href: "/brands/ajmal" },
      { label: "Al Haramain", href: "/brands/al-haramain" },
    ],
    featuredHandles: [
      "mirage",
      "swiss-arabian-shaghaf-oud-eau-de-parfum",
      "tom-ford-oud-wood",
      "lattafa-asad-eau-de-parfum-for-men",
    ],
    sections: [
      {
        heading: "Agarwood (Oud): Resin, Rose & Smoked Bark",
        paragraphs: [
          "True agarwood resin formed inside Aquilaria heartwood carries extraordinary complexity—ranging from dry meditative woods to rich leather and dried fruit. Modern perfumes frequently pair oud with saffron and Damask rose (as seen in Octopus Mirage and Swiss Arabian Shaghaf Oud) so the opening stays welcoming while the dry-down commands attention.",
        ],
      },
      {
        heading: "Amber & Woody Anchors: Benzoin, Ambroxan & Cedar",
        paragraphs: [
          "Perfumery 'amber' is traditionally an accord uniting warm vanilla, balsamic benzoin, and resinous labdanum, distinct from cooler coastal ambergris/ambroxan. Combined with Atlas cedar and creamy Mysore-style sandalwood, amber cords round off sharp spices into a luxurious skin veil.",
        ],
      },
    ],
  },
  {
    slug: "designer-vs-niche-perfumes-guide",
    category: "Collector Guide",
    readTime: "4 min read",
    publishedAt: "November 2026",
    title: "Designer vs Niche Perfumes: How to Choose Your Next Bottle",
    excerpt:
      "Comparing versatile crowd-pleasers from Dior, Armani, Prada & YSL against small-house artistic compositions from Creed, Nishane, Amouage & Xerjoff.",
    heroImage: "/harsh-beniwal/octopus/perfumes/images/paradox_box.png",
    relatedCollectionHref: "/collections/niche-perfumes",
    relatedCollectionLabel: "Explore Niche Perfumery",
    relatedBrands: [
      { label: "Creed", href: "/brands/creed" },
      { label: "Amouage", href: "/brands/amouage" },
      { label: "Xerjoff", href: "/brands/xerjoff" },
      { label: "Prada", href: "/brands/prada" },
    ],
    featuredHandles: [
      "creed-aventus-cologne-eau-de-parfum",
      "nishane-hacivat-extrait-de-parfum",
      "dior-sauvage-elixir",
      "maison-francis-kurkdjian-baccarat-rouge-540-eau-de-parfum-70ml",
    ],
    sections: [
      {
        heading: "The Case for Designer Classics",
        paragraphs: [
          "Houses like Christian Dior, Giorgio Armani, Chanel, Prada, and Hugo Boss test formulations across wide audiences for effortless daily appeal, foolproof office appropriateness, and balanced projection. You can gift or wear a designer signature almost anywhere with zero friction.",
        ],
      },
      {
        heading: "The Appeal of Haute Niche",
        paragraphs: [
          "Dedicated fragrance houses such as Creed, Amouage, Nishane, Xerjoff, Byredo, and Maison Francis Kurkdjian focus exclusively on olfactory storytelling—pushing unusual contrasts like frankincense with iris, oakmoss with bitter pineapple, or burnt saffron sugar.",
        ],
      },
    ],
  },
  {
    slug: "fragrance-sampling-vials-miniatures-guide",
    category: "Sampling Strategy",
    readTime: "4 min read",
    publishedAt: "November 2026",
    title: "Smart Fragrance Sampling in India: Using Vials, Discovery Kits & Miniatures",
    excerpt:
      "How to test expensive niche and designer releases over multiple days on your own skin chemistry before buying a 100ml bottle.",
    heroImage: "/harsh-beniwal/octopus/perfumes/images/paradox_bottle.png",
    relatedCollectionHref: "/collections/miniatures",
    relatedCollectionLabel: "Shop Miniatures & Discovery Kits",
    relatedBrands: [
      { label: "Amouage", href: "/brands/amouage" },
      { label: "Afnan", href: "/brands/afnan" },
      { label: "Lattafa", href: "/brands/lattafa" },
    ],
    featuredHandles: [
      "amouage-dia-man-edp-7-5ml-dab-miniature",
      "christian-dior-sauvage-edp-vial-for-men-1ml",
      "best-of-middle-east-sampling-set-hawas-liquid-brun-marwa-khamrah-qahwa-collector-edition-5-x-1ml",
    ],
    sections: [
      {
        heading: "Never Judge Solely on a Paper Blotter",
        paragraphs: [
          "Paper test strips show bright top notes accurately but rarely reflect how warmth, moisture, and natural skin oils transform heart and base accords across four hours. Official carded vials (1ml–2ml) and travel miniatures (5ml–15ml) let you test three full wearings—morning commute, afternoon air-conditioning, and evening warmth.",
        ],
      },
      {
        heading: "Collecting Brand Miniatures & Discovery Sets",
        paragraphs: [
          "Multi-scent discovery kits from houses like Afnan, Lattafa, and curated Middle Eastern samplers cost a fraction of one full bottle while helping pinpoint which DNA matches your personal taste.",
        ],
      },
    ],
  },
  {
    slug: "how-to-verify-sealed-authentic-bottles",
    category: "Authenticity & Care",
    readTime: "4 min read",
    publishedAt: "November 2026",
    title: "Batch Codes, Sealed Packaging & Correct Perfume Storage in India",
    excerpt:
      "How Octopus verifies factory-sealed original bottles and simple storage habits to preserve delicate top citruses and florals for years.",
    heroImage: "/harsh-beniwal/octopus/perfumes/images/mirage_hero.png",
    relatedCollectionHref: "/collections/designer-perfumes",
    relatedCollectionLabel: "Shop Authentic Designer Houses",
    featuredHandles: [
      "mirage",
      "darling-women",
      "promised",
      "club-de-nuit-intense-man-eau-de-toilette",
    ],
    sections: [
      {
        heading: "Original Packaging & Matching Batch Codes",
        paragraphs: [
          "Every designer, niche, and Middle Eastern bottle shipped from Octopus arrives factory-sealed in crisp cellophane wrapping where applicable, with laser-etched or ink-stamped batch numbers matching between the outer box and glass base.",
        ],
      },
      {
        heading: "How to Store Perfumes Properly in Indian Homes",
        paragraphs: [
          "Heat, UV sunlight, and steamy bathroom humidity degrade citrus esters and oxidize delicate florals fastest. Keep your bottles inside an air-conditioned bedroom drawer, wardrobe shelf, or shaded vanity tray away from window glare—and keep their original cap seated to minimize evaporation.",
        ],
      },
    ],
  },
  {
    slug: "mens-fragrance-buying-guide-india",
    category: "Buying Guide",
    readTime: "5 min read",
    publishedAt: "November 2026",
    title: "Men's Fragrance Buying Guide India: Building an All-Occasion Rotation",
    excerpt:
      "Practical picks across fresh aquatics, crisp woods, spicy chypres, and intense evening leather for Indian men.",
    heroImage: "/harsh-beniwal/octopus/perfumes/images/overlord_hero.png",
    relatedCollectionHref: "/collections/men",
    relatedCollectionLabel: "Shop Men's Perfumes",
    relatedBrands: [
      { label: "Christian Dior", href: "/brands/christian-dior" },
      { label: "Rasasi", href: "/brands/rasasi" },
      { label: "Armaf", href: "/brands/armaf" },
      { label: "Hugo Boss", href: "/brands/hugo-boss" },
    ],
    featuredHandles: [
      "overlord",
      "dior-sauvage-elixir",
      "club-de-nuit-intense-man-eau-de-toilette",
      "rasasi-hawas-ice-eau-de-parfum-for-men",
    ],
    sections: [
      {
        heading: "Four Pillars Every Man Needs",
        paragraphs: [
          "An uncomplicated men's wardrobe covers four lanes: (1) a fresh aquatic/citrus daily driver for hot afternoons, (2) a polite aromatic wood or iris scent for work, (3) an energetic sweet-spicy evening option for dinners and club nights, and (4) one bold oud or leather reserve for winter weddings.",
        ],
      },
      {
        heading: "Layering & Fabric Tips",
        paragraphs: [
          "Applying fragrance onto lightly moisturized skin extends longevity cleanly—or give one light mist across a dark jacket lapel when higher evening projection is welcome (avoiding pale silk or linen stains with dark-juiced extraits).",
        ],
      },
    ],
  },
  {
    slug: "womens-fragrance-buying-guide-india",
    category: "Buying Guide",
    readTime: "5 min read",
    publishedAt: "November 2026",
    title: "Women's Fragrance Buying Guide India: Florals, Vanillas & Radiant Extraits",
    excerpt:
      "Exploring white floral bouquets, sparkling fruits, powdery iris, and warm amber vanilla signatures for every season and occasion.",
    heroImage: "/harsh-beniwal/octopus/perfumes/images/darling_hero.png",
    relatedCollectionHref: "/collections/women",
    relatedCollectionLabel: "Shop Women's Perfumes",
    relatedBrands: [
      { label: "Lancôme", href: "/brands/lancome" },
      { label: "Burberry", href: "/brands/burberry" },
      { label: "Carolina Herrera", href: "/brands/carolina-herrera" },
      { label: "Gucci", href: "/brands/gucci" },
    ],
    featuredHandles: [
      "darling-women",
      "carolina-herrera-good-girl",
      "burberry-goddess-eau-de-parfum-for-women",
      "lancome-idole-le-grand-eau-de-parfum",
    ],
    sections: [
      {
        heading: "Fresh Daywear Florals vs Opulent Evening Sweets",
        paragraphs: [
          "Sparkling pear, Damascus rose, jasmine, and soft peony—heard in Lancôme Idôle, Gucci Flora Gorgeous Gardenia, and Octopus Darling—stay bright and feminine through sunny daytime wear. When evening cools down, roasted coffee-tonka tuberose (Carolina Herrera Good Girl) and triple-vanilla lavender (Burberry Goddess) wrap effortlessly.",
        ],
      },
    ],
  },
  {
    slug: "unisex-perfumes-and-gifting-guide-india",
    category: "Gifting & Unisex",
    readTime: "4 min read",
    publishedAt: "November 2026",
    title: "Unisex Perfumes & Luxury Fragrance Gifting Guide in India",
    excerpt:
      "Gender-neutral citrus teas, sandalwoods, saffron resins, and presentation gift sets ideal for anniversaries, weddings, and festive hampers.",
    heroImage: "/harsh-beniwal/octopus/perfumes/images/promised_box.png",
    relatedCollectionHref: "/collections/gift-sets",
    relatedCollectionLabel: "Shop Perfume Gift Sets",
    relatedBrands: [
      { label: "Octopus × Harsh Beniwal", href: "/harsh-beniwal/octopus/perfumes" },
      { label: "Lattafa", href: "/brands/lattafa" },
      { label: "Byredo", href: "/brands/byredo" },
    ],
    featuredHandles: [
      "promised",
      "somersault",
      "lattafa-khamrah-eau-de-parfum-for-unisex",
      "byredo-gypsy-water-eau-de-parfum-100ml-for-men-women",
    ],
    sections: [
      {
        heading: "Why Modern Fine Perfumery Is Largely Unisex",
        paragraphs: [
          "In artisan and Gulf perfumery, notes carry no strict gender boundaries: crisp ginger-tea citruses, saffron-jasmine amber (Octopus Promised), creamy sandalwood incense (Byredo Gypsy Water), and boozy spiced dates (Lattafa Khamrah) adapt seamlessly to both his and her skin chemistry.",
        ],
      },
      {
        heading: "Thoughtful Gift Sizing & Presentation",
        paragraphs: [
          "Boxed coffrets (pairing EDP bottles with miniature travel sprays or matching body care) and sleek 50ml presentation boxes make refined wedding, birthday, and corporate gifts across any budget.",
        ],
      },
    ],
  },
  {
    slug: "rasasi-hawas-collection-complete-guide",
    category: "Collection Guide",
    readTime: "6 min read",
    publishedAt: "December 2026",
    title: "Rasasi Hawas Collection: Complete Guide to the 5 Core EDP Expressions",
    excerpt:
      "Trace Rasasi Perfumes from its 1979 Dubai roots through the evolution of Hawas For Him, Hawas Ice, Hawas Black, Hawas Fire, and Hawas Elixir.",
    heroImage: "/images/rasasi-hawas-discovery-set/rasasi-hawas-discovery-set-bottle-lineup.webp",
    relatedCollectionHref: "/rasasi-hawas-discovery-set",
    relatedCollectionLabel: "Shop Rasasi Hawas Discovery Set (5 × 5ml)",
    relatedBrands: [
      { label: "All Rasasi Perfumes", href: "/brands/rasasi" },
      { label: "Rasasi Hawas Lineup", href: "/collections/rasasi-hawas-collection" },
      { label: "Discovery Sets", href: "/collections/discovery-sets" },
    ],
    featuredHandles: [
      "rasasi-hawas-discovery-set",
      "buy-rasasi-hawas-pour-homme-online",
      "rasasi-hawas-ice-eau-de-parfum-for-men",
    ],
    sections: [
      {
        heading: "How Rasasi Built One of India's Most Requested Modern Series",
        paragraphs: [
          "Founded in Deira, Dubai in 1979 by Abdul Razzak Kalsekar and scaled through Jebel Ali Free Zone production in 1986, Rasasi Perfumes originally gained fame across the Gulf for oriental oils and floral classics. When the house introduced Rasasi Hawas For Him as an Eau de Parfum in 2015, its blend of apple, bergamot, cinnamon, plum, and warm ambergris gave Indian buyers serious performance in a bright, wearable aquatic format.",
          "Rather than stopping at one hit release, Rasasi branched Hawas into distinct olfactory directions—cooling citrus frost (Hawas Ice), chypre pineapple and oakmoss (Hawas Black), aromatic clary sage mineral amber (Hawas Fire), spearmint dark chocolate vanilla (Hawas Elixir), and green coconut fig leaf (Hawas Tropical).",
        ],
      },
      {
        heading: "Official Full Bottles vs Curated Discovery Testing",
        paragraphs: [
          "While Rasasi releases each Hawas edition primarily in 100ml Eau de Parfum bottles, testing five fragrances simultaneously via the Octopus Perfumes curated Rasasi Hawas Series Discovery Set (5 × 5ml or 5 × 10ml decanted from sealed 100ml flacons) lets collectors compare all five profiles on skin across Indian office heat and evening air before buying a full 100ml bottle.",
        ],
      },
    ],
  },
  {
    slug: "rasasi-hawas-vs-hawas-ice-vs-black-comparison",
    category: "Fragrance Comparison",
    readTime: "6 min read",
    publishedAt: "December 2026",
    title: "Rasasi Hawas Variants Compared: For Him vs Ice vs Black vs Fire vs Elixir",
    excerpt:
      "Break down the exact note pyramids, seasonal fit in India, and occasion roles distinguishing all five fragrances inside the Rasasi Hawas Discovery Set.",
    heroImage: "/images/rasasi-hawas-discovery-set/rasasi-hawas-series-variants-collection.webp",
    relatedCollectionHref: "/rasasi-hawas-discovery-set",
    relatedCollectionLabel: "Compare Inside the 5 × 5ml Discovery Set",
    relatedBrands: [
      { label: "Rasasi Brand Vault", href: "/brands/rasasi" },
      { label: "Men's Perfumes India", href: "/collections/men" },
    ],
    featuredHandles: [
      "rasasi-hawas-discovery-set",
      "rasasi-hawas-black-eau-de-parfum-for-men-2024-new-release",
      "rasasi-hawas-elixir-eau-de-parfum-100ml-for-men-women-new-release-2025",
    ],
    sections: [
      {
        heading: "Fresh Aquatics: Hawas For Him vs Hawas Ice",
        paragraphs: [
          "Classic Hawas For Him opens warmer and spicier thanks to cinnamon over juicy apple, bergamot, watery plum, and driftwood-ambergris. Hawas Ice sharpens the top into frozen apple, Italian lemon, and star anise, trading some cinnamon warmth for brisk minty airiness suited to 38°C+ Indian daytime commutes.",
        ],
      },
      {
        heading: "Depth & After-Hours Shift: Black, Fire & Elixir",
        paragraphs: [
          "Where For Him and Ice lean aquatic, Hawas Black moves into dry fruity chypre territory (pineapple, grapefruit, patchouli, cedarwood, oakmoss) ideal for suits and formal receptions. Hawas Fire pivots around French clary sage, jasmine, and mineral ambergris for relaxed date nights, while Hawas Elixir brings aromatic spearmint and artemisia over dark chocolate, lavender, benzoin, and tonka bean for cooler winter evenings.",
        ],
      },
    ],
  },
  {
    slug: "why-perfume-discovery-sets-are-worth-buying",
    category: "Smart Buying",
    readTime: "4 min read",
    publishedAt: "December 2026",
    title: "Perfume Discovery Sets in India: Why Testing Five Scents Beats Blind-Buying",
    excerpt:
      "Calculate real per-ml economics in INR, learn how Indian humidity transforms middle and base notes, and decide when a 5ml atomizer earns a full 100ml upgrade.",
    heroImage: "/images/rasasi-hawas-discovery-set/rasasi-hawas-discovery-set-five-fragrances.webp",
    relatedCollectionHref: "/collections/discovery-sets",
    relatedCollectionLabel: "Explore All Discovery Sets & Samplers",
    relatedBrands: [
      { label: "Rasasi Hawas 5 × 5ml Set", href: "/rasasi-hawas-discovery-set" },
      { label: "Perfumes Under ₹1,500", href: "/collections/under-1500" },
    ],
    featuredHandles: [
      "rasasi-hawas-discovery-set",
      "rasasi-hawas-fire-eau-de-parfum-100ml-for-man",
      "rasasi-hawas-tropical-eau-de-parfum-100ml-for-man",
    ],
    sections: [
      {
        heading: "The Economics of Trying Before Full-Bottle Commits",
        paragraphs: [
          "Five full-size 100ml Eau de Parfum bottles from a house like Rasasi regularly cost more than ₹15,000 together in India. Sampling five fragrances in 5ml spray vials (~60–75 sprays per vial) lets you run at least ten full wear tests per scent across workdays, gym runs, and evening plans before buying your top pick at full size.",
        ],
      },
      {
        heading: "Spotting Manufacturer Sets vs Curated Decants Honestly",
        paragraphs: [
          "Houses such as Creed, Xerjoff, and Afnan sometimes release factory-boxed vial kits, whereas popular multi-flanker lineups like Rasasi Hawas are assembled by specialist retailers like Octopus Perfumes into labelled glass spray decants drawn straight from authentic sealed 100ml bottles. Always buy from sellers who clearly distinguish curated decants from factory-sealed gift coffrets.",
        ],
      },
    ],
  },
];

export function getArticleBySlug(slug: string): EditorialArticle | undefined {
  return EDITORIAL_ARTICLES.find((a) => a.slug === slug);
}
