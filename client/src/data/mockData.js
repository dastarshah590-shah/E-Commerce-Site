const img = (id) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1200&q=80`;

const daysAgo = (days) => new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();

const clothingImage = "photo-1489987707025-afc232f7ea0f";

export const categoryGroups = [
  {
    name: "Clothing",
    slug: "clothing",
    categories: [
      ["T-Shirts", "t-shirts", "Premium crew neck, oversized, and graphic tees.", "photo-1521572163474-6864f9cf17ab"],
      ["Polo Shirts", "polo-shirts", "Smart polo shirts for casual, office, and weekend styling.", "photo-1596755094514-f87e34085b2c"],
      ["Casual Shirts", "casual-shirts", "Relaxed casual shirts, flannels, checks, and overshirts.", "photo-1602810318383-e386cc2a3ccf"],
      ["Formal Shirts", "formal-shirts", "Crisp formal shirts for office, events, and sharp layering.", "photo-1598033129183-c4f50c736f10"],
      ["Hoodies", "hoodies", "Pullover and zip hoodies with soft fleece structure.", "photo-1523398002811-999ca8dec234"],
      ["Sweatshirts", "sweatshirts", "Crewneck sweatshirts and relaxed brushed layers.", "photo-1620799140408-edc6dcb6d633"],
      ["Jackets", "jackets", "Bombers, denim jackets, field jackets, and outerwear.", "photo-1543076447-215ad9ba6923"],
      ["Blazers", "blazers", "Structured blazers for business, dinners, and layered outfits.", "photo-1594938298603-c8148c4dae35"],
      ["Suits", "suits", "Two-piece suits, formal sets, and sharp occasion tailoring.", "photo-1507679799987-c73779587ccf"],
      ["Jeans", "jeans", "Straight, slim, and relaxed denim built for daily wear.", "photo-1542272604-787c3835535d"],
      ["Chinos", "chinos", "Stretch chinos with clean taper and smart-casual polish.", "photo-1473966968600-fa801b869a1a"],
      ["Trousers", "trousers", "Tailored trousers with clean drape and smart casual finish.", "photo-1593032465175-481ac7f401a0"],
      ["Shorts", "shorts", "Cotton, linen, and utility shorts for warm-weather dressing.", "photo-1591195853828-11db59a44f6b"],
      ["Track Pants", "track-pants", "Athletic track pants for training, travel, and recovery.", "photo-1515886657613-9f3515b0c78f"],
      ["Joggers", "joggers", "Tapered joggers with easy stretch and everyday comfort.", "photo-1552374196-1ab2a1c593e8"],
      ["Kurta Shalwar", "kurta-shalwar", "Traditional kurta shalwar sets with refined fabric and fit.", "photo-1614252235316-8c857d38b5f4"],
      ["Sherwani", "sherwani", "Formal sherwani pieces for weddings and premium occasions.", "photo-1602810316693-3667c854239a"],
      ["Sweaters", "sweaters", "Knit sweaters, merino layers, and cold-weather staples.", "photo-1576871337622-98d48d1cf531"],
      ["Waistcoats", "waistcoats", "Tailored waistcoats for suits, formalwear, and smart outfits.", "photo-1632226390535-2f02c1a93541"],
      ["Innerwear (Vests & Briefs)", "innerwear-vests-briefs", "Everyday vests, briefs, and breathable innerwear packs.", "photo-1716951735110-09cdbeb17051"],
      ["Socks", "socks", "Crew socks, dress socks, and sport socks for daily rotation.", "photo-1586350977771-b3b0abd50c82"],
      ["Sleepwear / Nightwear", "sleepwear-nightwear", "Soft sleepwear sets, lounge pants, and nightwear essentials.", "photo-1544441893-675973e31985"],
      ["Sportswear", "sportswear", "Training tops, performance sets, and active wardrobe pieces.", "photo-1517836357463-d25dfeac3438"],
      ["Raincoats", "raincoats", "Lightweight raincoats and weather-ready protective shells.", "photo-1721745740020-ed1e8e0d4db8"]
    ]
  },
  {
    name: "Footwear",
    slug: "footwear",
    categories: [
      ["Sneakers", "sneakers", "Everyday sneakers for streetwear, travel, and casual outfits.", "photo-1542291026-7eec264c27ff"],
      ["Running Shoes", "running-shoes", "Lightweight running shoes with cushioned support.", "photo-1549298916-b41d501d3772"],
      ["Formal Shoes", "formal-shoes", "Leather oxfords, derbies, and occasion dress shoes.", "photo-1668069226492-508742b03147"],
      ["Loafers", "loafers", "Slip-on loafers for office, dinner, and smart casual looks.", "photo-1533867617858-e7b97e060509"],
      ["Sandals", "sandals", "Comfortable sandals for warm weather and relaxed dressing.", "photo-1585120824848-8a5cd41493d2"],
      ["Slippers", "slippers", "Soft slippers and easy indoor-outdoor daily footwear.", "photo-1650307535558-fa2b39ed16eb"],
      ["Boots", "boots", "Leather and utility boots with durable soles and structure.", "photo-1605812860427-4024433a70fd"]
    ]
  },
  {
    name: "Accessories",
    slug: "accessories",
    categories: [
      ["Watches", "watches", "Minimal, field, and dress watches for daily finishing.", "photo-1524592094714-0f0654e20314"],
      ["Sunglasses", "sunglasses", "Aviators, wayfarers, and sharp sun-ready frames.", "photo-1511499767150-a48a237f0083"],
      ["Belts", "belts", "Leather and woven belts with refined buckles and finishes.", "photo-1624222247344-550fb60583dc"],
      ["Wallets", "wallets", "Slim wallets, bifolds, cardholders, and leather essentials.", "photo-1627123424574-724758594e93"],
      ["Caps", "caps", "Cotton caps, baseball caps, and everyday headwear.", "photo-1521369909029-2afed882baee"],
      ["Hats", "hats", "Bucket hats, beanies, and seasonal headwear pieces.", "photo-1675348359268-84ca9e73c1f1"],
      ["Ties", "ties", "Silk, textured, and formal ties for office and events.", "photo-1589756823695-278bc923f962"],
      ["Bow Ties", "bow-ties", "Formal bow ties for black-tie and occasion looks.", "photo-1610599905000-a8093ff22a55"],
      ["Cufflinks", "cufflinks", "Polished cufflinks and shirt accessories for formal outfits.", "photo-1685392024138-36e7aade79f7"],
      ["Bracelets", "bracelets", "Metal, leather, and beaded bracelets for subtle detail.", "photo-1611591437281-460bfbe1220a"],
      ["Rings", "rings", "Minimal rings and statement bands for daily styling.", "photo-1605100804763-247f67b3557e"],
      ["Chains", "chains", "Clean chains and metal neckwear with everyday polish.", "photo-1599643478518-a784e5dc4c8f"],
      ["Necklaces", "necklaces", "Pendant necklaces and refined men's jewelry pieces.", "photo-1515562141207-7a88fb7ce338"],
      ["Scarves", "scarves", "Warm scarves, woven wraps, and winter finishing layers.", "photo-1520903920243-00d872a2d1c9"],
      ["Gloves", "gloves", "Leather, knit, and cold-weather gloves for daily use.", "photo-1483118714900-540cf339fd46"],
      ["Handkerchiefs", "handkerchiefs", "Pocket squares and handkerchiefs for classic finishing.", "photo-1593029976568-fe9c5d6e4317"],
      ["Backpacks", "backpacks", "Everyday backpacks with organizer pockets and clean profiles.", "photo-1553062407-98eeb64c6a62"],
      ["Laptop Bags", "laptop-bags", "Laptop bags and sleeves for office, travel, and commuting.", "photo-1547949003-9792a18a2601"],
      ["Travel Bags", "travel-bags", "Travel bags and weekend carry options for short trips.", "photo-1565026057447-bc90a3dceb87"],
      ["Duffel Bags", "duffel-bags", "Duffel bags for gym, travel, and overnight packing.", "photo-1636098196667-2f5a16d35fa7"],
      ["Keychains", "keychains", "Leather, metal, and everyday keychain accessories.", "photo-1643804926339-e94f0a655185"],
      ["Phone Covers", "phone-covers", "Protective phone covers with clean colors and grip.", "photo-1601593346740-925612772716"],
      ["Earbuds / Headphones", "earbuds-headphones", "Wireless earbuds and headphones for commute, gym, and calls.", "photo-1505740420928-5e560c06d30e"]
    ]
  }
];

const featuredCategorySlugs = [
  "t-shirts",
  "polo-shirts",
  "formal-shirts",
  "hoodies",
  "jackets",
  "blazers",
  "suits",
  "jeans",
  "chinos",
  "trousers",
  "sneakers",
  "formal-shoes",
  "watches",
  "sunglasses",
  "belts",
  "backpacks"
];

export const categories = categoryGroups.flatMap((group) =>
  group.categories.map(([name, slug, description, imageId]) => ({
    _id: `cat-${slug}`,
    name,
    slug,
    description,
    department: group.name,
    departmentSlug: group.slug,
    image: img(imageId),
    isFeatured: featuredCategorySlugs.includes(slug)
  }))
);

const categoryBySlug = Object.fromEntries(categories.map((category) => [category.slug, category]));

const productDefinitions = [
  ["essential-heavyweight-t-shirt", "t-shirts", "Essential Heavyweight T-Shirt", "A structured 240 GSM cotton tee with a clean crew neck and premium everyday fit.", 32, 42, "photo-1521572163474-6864f9cf17ab", ["Black", "White", "Navy", "Olive"], ["S", "M", "L", "XL", "XXL"], true],
  ["textured-knit-polo-shirt", "polo-shirts", "Textured Knit Polo Shirt", "A refined knit polo with a soft textured hand, open collar, and smart weekend profile.", 64, 78, "photo-1596755094514-f87e34085b2c", ["Navy", "Cream", "Moss"], ["S", "M", "L", "XL"], true],
  ["brushed-flannel-casual-shirt", "casual-shirts", "Brushed Flannel Casual Shirt", "A soft brushed casual shirt with chest pockets, warm hand-feel, and relaxed styling.", 58, 72, "photo-1602810318383-e386cc2a3ccf", ["Green Check", "Navy Check"], ["S", "M", "L", "XL"], false],
  ["classic-formal-oxford-shirt", "formal-shirts", "Classic Formal Oxford Shirt", "A crisp button-down formal shirt with a reinforced collar and polished office finish.", 54, 69, "photo-1598033129183-c4f50c736f10", ["White", "Sky", "Navy"], ["S", "M", "L", "XL"], true],
  ["core-fleece-hoodie", "hoodies", "Core Fleece Hoodie", "A midweight fleece hoodie with kangaroo pocket, ribbed cuffs, and a clean athletic drape.", 68, 88, "photo-1523398002811-999ca8dec234", ["Black", "Grey", "Forest"], ["S", "M", "L", "XL", "XXL"], true],
  ["relaxed-crew-sweatshirt", "sweatshirts", "Relaxed Crew Sweatshirt", "A brushed crew sweatshirt designed for layering with denim, chinos, or track pants.", 62, 76, "photo-1620799140408-edc6dcb6d633", ["Heather Grey", "Navy", "Stone"], ["S", "M", "L", "XL"], false],
  ["everyday-denim-jacket", "jackets", "Everyday Denim Jacket", "A sturdy denim jacket with modern proportions, metal trims, and easy year-round layering.", 96, 124, "photo-1543076447-215ad9ba6923", ["Indigo", "Washed Black"], ["S", "M", "L", "XL"], true],
  ["tailored-navy-blazer", "blazers", "Tailored Navy Blazer", "A structured navy blazer with notch lapels, soft shoulder, and versatile smart styling.", 168, 210, "photo-1594938298603-c8148c4dae35", ["Navy", "Charcoal"], ["38", "40", "42", "44", "46"], true],
  ["classic-two-piece-suit", "suits", "Classic Two-Piece Suit", "A timeless two-piece suit with a tailored jacket, flat-front trousers, and year-round fabric.", 286, 340, "photo-1507679799987-c73779587ccf", ["Navy", "Charcoal", "Black"], ["38", "40", "42", "44", "46"], true],
  ["straight-fit-indigo-jeans", "jeans", "Straight Fit Indigo Jeans", "Durable straight-fit jeans with a clean dark wash, structured waistband, and everyday comfort.", 82, 104, "photo-1542272604-787c3835535d", ["Indigo", "Washed Black"], ["30", "32", "34", "36", "38"], true],
  ["stretch-chino-pants", "chinos", "Stretch Chino Pants", "Clean tapered chinos with stretch cotton twill, angled pockets, and an easy daily fit.", 72, 88, "photo-1473966968600-fa801b869a1a", ["Khaki", "Navy", "Olive", "Black"], ["30", "32", "34", "36", "38"], true],
  ["pleated-tailored-trousers", "trousers", "Pleated Tailored Trousers", "Single-pleat trousers with a relaxed upper block, tapered leg, and clean front crease.", 98, 124, "photo-1593032465175-481ac7f401a0", ["Charcoal", "Navy", "Taupe"], ["30", "32", "34", "36", "38"], true],
  ["drawstring-cotton-shorts", "shorts", "Drawstring Cotton Shorts", "Warm-weather cotton shorts with an elastic waist, utility pockets, and a clean casual cut.", 46, 58, "photo-1591195853828-11db59a44f6b", ["Stone", "Olive", "Navy"], ["S", "M", "L", "XL"], false],
  ["performance-track-pants", "track-pants", "Performance Track Pants", "Lightweight track pants with tapered cuffs, zip pockets, and training-ready stretch.", 58, 72, "photo-1515886657613-9f3515b0c78f", ["Black", "Navy", "Grey"], ["S", "M", "L", "XL"], false],
  ["tapered-jersey-joggers", "joggers", "Tapered Jersey Joggers", "Soft jersey joggers with an adjustable waist, cuffed hem, and everyday comfort.", 54, 68, "photo-1552374196-1ab2a1c593e8", ["Black", "Heather Grey", "Olive"], ["S", "M", "L", "XL"], false],
  ["cotton-kurta-shalwar-set", "kurta-shalwar", "Cotton Kurta Shalwar Set", "A refined kurta shalwar set with breathable cotton, clean placket, and traditional ease.", 92, 118, "photo-1614252235316-8c857d38b5f4", ["White", "Black", "Cream"], ["S", "M", "L", "XL"], true],
  ["embroidered-wedding-sherwani", "sherwani", "Embroidered Wedding Sherwani", "A formal sherwani with embroidery detail, structured collar, and occasion-ready finish.", 248, 310, "photo-1602810316693-3667c854239a", ["Ivory", "Black", "Maroon"], ["38", "40", "42", "44"], true],
  ["merino-crew-sweater", "sweaters", "Merino Crew Sweater", "A soft merino-blend crew sweater with rib trims and a clean cold-weather profile.", 78, 96, "photo-1576871337622-98d48d1cf531", ["Charcoal", "Navy", "Forest"], ["S", "M", "L", "XL"], false],
  ["tailored-formal-waistcoat", "waistcoats", "Tailored Formal Waistcoat", "A sharp waistcoat with smooth lining, button front, and formal layering finish.", 88, 112, "photo-1632226390535-2f02c1a93541", ["Black", "Navy", "Grey"], ["38", "40", "42", "44"], false],
  ["cotton-innerwear-pack", "innerwear-vests-briefs", "Cotton Innerwear Pack", "A breathable pack of cotton vests and briefs with soft waistbands and daily comfort.", 34, 44, "photo-1716951735110-09cdbeb17051", ["White", "Black", "Grey"], ["S", "M", "L", "XL"], false],
  ["ribbed-crew-socks-pack", "socks", "Ribbed Crew Socks Pack", "A pack of ribbed crew socks with soft cotton blend and reinforced heel and toe.", 18, 24, "photo-1586350977771-b3b0abd50c82", ["Black", "White", "Grey"], ["One Size"], false],
  ["cotton-sleepwear-set", "sleepwear-nightwear", "Cotton Sleepwear Set", "A soft sleepwear set with relaxed shirt, drawstring pant, and breathable fabric.", 64, 82, "photo-1544441893-675973e31985", ["Navy", "Grey", "Check"], ["S", "M", "L", "XL"], false],
  ["training-sportswear-set", "sportswear", "Training Sportswear Set", "A performance sportswear set with moisture-wicking top and stretch training shorts.", 76, 94, "photo-1517836357463-d25dfeac3438", ["Black", "Navy", "Graphite"], ["S", "M", "L", "XL"], true],
  ["lightweight-raincoat", "raincoats", "Lightweight Raincoat", "A packable raincoat with hood, sealed zip, and weather-ready protective shell.", 118, 148, "photo-1721745740020-ed1e8e0d4db8", ["Black", "Olive", "Navy"], ["S", "M", "L", "XL"], false],
  ["court-low-sneakers", "sneakers", "Court Low Sneakers", "Clean low-top sneakers with cushioned footbed and versatile leather-look finish.", 84, 108, "photo-1542291026-7eec264c27ff", ["White", "Black", "Navy"], ["8", "9", "10", "11", "12"], true],
  ["cushioned-running-shoes", "running-shoes", "Cushioned Running Shoes", "Lightweight running shoes with breathable mesh, padded collar, and responsive sole.", 96, 128, "photo-1549298916-b41d501d3772", ["Black", "Blue", "Grey"], ["8", "9", "10", "11", "12"], true],
  ["polished-derby-formal-shoes", "formal-shoes", "Polished Derby Formal Shoes", "Leather derby formal shoes with clean toe shape, stitched sole, and office-ready shine.", 126, 158, "photo-1668069226492-508742b03147", ["Black", "Brown"], ["8", "9", "10", "11", "12"], true],
  ["suede-penny-loafers", "loafers", "Suede Penny Loafers", "Slip-on suede loafers with cushioned lining and a smart casual silhouette.", 112, 142, "photo-1533867617858-e7b97e060509", ["Tan", "Brown", "Navy"], ["8", "9", "10", "11", "12"], false],
  ["leather-strap-sandals", "sandals", "Leather Strap Sandals", "Warm-weather sandals with padded straps, molded footbed, and durable outsole.", 52, 68, "photo-1585120824848-8a5cd41493d2", ["Black", "Brown"], ["8", "9", "10", "11"], false],
  ["comfort-house-slippers", "slippers", "Comfort House Slippers", "Soft slippers with cushioned sole, textured lining, and easy indoor-outdoor use.", 38, 48, "photo-1650307535558-fa2b39ed16eb", ["Grey", "Navy", "Black"], ["8", "9", "10", "11", "12"], false],
  ["leather-chelsea-boots", "boots", "Leather Chelsea Boots", "Structured Chelsea boots with elastic side panels, pull tab, and rugged sole.", 148, 186, "photo-1605812860427-4024433a70fd", ["Black", "Brown"], ["8", "9", "10", "11", "12"], true],
  ["minimal-field-watch", "watches", "Minimal Field Watch", "A clean field watch with stainless case, easy-read dial, and comfortable woven strap.", 126, 158, "photo-1524592094714-0f0654e20314", ["Black", "Navy"], ["One Size"], true],
  ["polarized-aviator-sunglasses", "sunglasses", "Polarized Aviator Sunglasses", "Lightweight sunglasses with polarized lenses, metal frame, and UV protection.", 58, 74, "photo-1511499767150-a48a237f0083", ["Gold", "Black", "Silver"], ["One Size"], true],
  ["full-grain-leather-belt", "belts", "Full-Grain Leather Belt", "A refined full-grain leather belt with a brushed buckle and clean stitched edges.", 44, 56, "photo-1624222247344-550fb60583dc", ["Black", "Brown"], ["32", "34", "36", "38", "40"], false],
  ["slim-leather-wallet", "wallets", "Slim Leather Wallet", "A slim leather wallet with card slots, stitched edges, and a pocket-friendly profile.", 52, 64, "photo-1627123424574-724758594e93", ["Black", "Brown"], ["One Size"], false],
  ["weekend-cotton-cap", "caps", "Weekend Cotton Cap", "A six-panel cotton cap with adjustable strap, curved brim, and embroidered mark.", 28, 36, "photo-1521369909029-2afed882baee", ["Black", "Khaki", "Navy"], ["Adjustable"], false],
  ["wool-blend-bucket-hat", "hats", "Wool-Blend Bucket Hat", "A textured bucket hat with soft structure and seasonal streetwear finish.", 36, 48, "photo-1675348359268-84ca9e73c1f1", ["Black", "Charcoal", "Olive"], ["S/M", "L/XL"], false],
  ["silk-formal-tie", "ties", "Silk Formal Tie", "A smooth silk tie with classic blade width and polished formal drape.", 32, 42, "photo-1589756823695-278bc923f962", ["Navy", "Black", "Burgundy"], ["One Size"], false],
  ["black-satin-bow-tie", "bow-ties", "Black Satin Bow Tie", "A formal satin bow tie with adjustable neck band and clean evening finish.", 26, 34, "photo-1610599905000-a8093ff22a55", ["Black", "Midnight"], ["One Size"], false],
  ["brushed-metal-cufflinks", "cufflinks", "Brushed Metal Cufflinks", "Minimal cufflinks with brushed metal face and secure fastening.", 38, 50, "photo-1685392024138-36e7aade79f7", ["Silver", "Gunmetal"], ["One Size"], false],
  ["woven-leather-bracelet", "bracelets", "Woven Leather Bracelet", "A subtle woven leather bracelet with metal clasp and daily-wear finish.", 30, 40, "photo-1611591437281-460bfbe1220a", ["Black", "Brown"], ["One Size"], false],
  ["minimal-steel-ring", "rings", "Minimal Steel Ring", "A clean stainless steel ring with polished edges and modern profile.", 34, 44, "photo-1605100804763-247f67b3557e", ["Silver", "Black"], ["8", "9", "10", "11"], false],
  ["classic-box-chain", "chains", "Classic Box Chain", "A clean box chain necklace with polished metal finish and everyday length.", 48, 62, "photo-1599643478518-a784e5dc4c8f", ["Silver", "Gold"], ["20in", "22in"], false],
  ["pendant-necklace", "necklaces", "Minimal Pendant Necklace", "A refined pendant necklace with clean chain, subtle charm, and daily versatility.", 54, 70, "photo-1515562141207-7a88fb7ce338", ["Silver", "Black"], ["One Size"], false],
  ["soft-woven-scarf", "scarves", "Soft Woven Scarf", "A warm woven scarf with soft touch, textured weave, and winter-ready length.", 42, 54, "photo-1520903920243-00d872a2d1c9", ["Charcoal", "Camel", "Navy"], ["One Size"], false],
  ["leather-winter-gloves", "gloves", "Leather Winter Gloves", "Insulated leather gloves with warm lining and touchscreen-ready fingertips.", 58, 74, "photo-1483118714900-540cf339fd46", ["Black", "Brown"], ["S", "M", "L"], false],
  ["cotton-pocket-handkerchiefs", "handkerchiefs", "Cotton Pocket Handkerchiefs", "A set of soft cotton handkerchiefs and pocket squares for daily use.", 22, 30, "photo-1593029976568-fe9c5d6e4317", ["White", "Navy", "Pattern"], ["One Size"], false],
  ["commuter-backpack", "backpacks", "Commuter Backpack", "A durable backpack with laptop sleeve, organizer pockets, and clean commuter shape.", 92, 118, "photo-1553062407-98eeb64c6a62", ["Black", "Olive", "Navy"], ["One Size"], true],
  ["structured-laptop-bag", "laptop-bags", "Structured Laptop Bag", "A clean laptop bag with padded sleeve, carry handles, and detachable strap.", 108, 138, "photo-1547949003-9792a18a2601", ["Black", "Tan"], ["One Size"], true],
  ["weekender-travel-bag", "travel-bags", "Weekender Travel Bag", "A roomy travel bag with shoe pocket, reinforced handles, and weekend capacity.", 128, 160, "photo-1565026057447-bc90a3dceb87", ["Black", "Olive", "Brown"], ["One Size"], true],
  ["gym-duffel-bag", "duffel-bags", "Gym Duffel Bag", "A durable duffel bag with wet pocket, shoulder strap, and gym-to-travel storage.", 82, 104, "photo-1636098196667-2f5a16d35fa7", ["Black", "Navy"], ["One Size"], false],
  ["leather-loop-keychain", "keychains", "Leather Loop Keychain", "A compact leather loop keychain with polished ring and everyday utility.", 18, 24, "photo-1643804926339-e94f0a655185", ["Black", "Brown"], ["One Size"], false],
  ["matte-phone-cover", "phone-covers", "Matte Phone Cover", "A slim matte phone cover with grip texture, raised edges, and clean colors.", 24, 34, "photo-1601593346740-925612772716", ["Black", "Navy", "Clear"], ["iPhone", "Samsung"], false],
  ["wireless-earbuds", "earbuds-headphones", "Wireless Earbuds", "Compact wireless earbuds with charging case, clear calls, and gym-friendly fit.", 76, 98, "photo-1505740420928-5e560c06d30e", ["Black", "White"], ["One Size"], true]
];

const productBrands = ["Northline Menswear", "Carter Row", "Atlas Supply", "Urban Thread", "Blue Yard"];

const categoryProductVariants = [
  { label: "Premium", slug: "premium", priceMultiplier: 1.14, originalMultiplier: 1.28 },
  { label: "Signature", slug: "signature", priceMultiplier: 1.28, originalMultiplier: 1.42 }
];

const generatedProductDefinitions = productDefinitions.flatMap(
  ([baseSlug, categorySlug, name, , price, originalPrice, imageId, colors, sizes], index) => {
    const category = categoryBySlug[categorySlug];
    const categoryName = category?.name || name;
    const departmentName = category?.department?.toLowerCase() || "menswear";

    return categoryProductVariants.map((variant) => {
      const variantPrice = Math.round(price * variant.priceMultiplier);
      const variantOriginalPrice = Math.max(
        Math.round(variantPrice * variant.originalMultiplier),
        Math.round(originalPrice * variant.priceMultiplier)
      );

      return [
        `${baseSlug}-${variant.slug}`,
        categorySlug,
        `${variant.label} ${categoryName}`,
        `${variant.label} ${categoryName.toLowerCase()} made for the ${departmentName} collection with a polished look, dependable comfort, and everyday styling range.`,
        variantPrice,
        variantOriginalPrice,
        imageId,
        colors,
        sizes,
        index % 9 === 0 && variant.slug === "premium"
      ];
    });
  }
);

const allProductDefinitions = [...productDefinitions, ...generatedProductDefinitions];

export const products = allProductDefinitions.map(
  ([slug, categorySlug, name, description, price, originalPrice, imageId, colors, sizes, featured], index) => ({
    _id: `prod-${slug}`,
    name,
    slug,
    description,
    brand: productBrands[index % productBrands.length],
    category: categoryBySlug[categorySlug],
    costPrice: Math.max(1, Math.round(price * (0.52 + (index % 5) * 0.025))),
    price,
    originalPrice,
    images: [{ url: img(imageId || categoryBySlug[categorySlug]?.image || clothingImage), alt: `Men ${name.toLowerCase()}` }],
    countInStock: 8 + ((index * 7) % 42),
    rating: Number((4.4 + ((index % 6) * 0.1)).toFixed(1)),
    numReviews: 12 + ((index * 5) % 28),
    tags: ["men", categorySlug, categoryBySlug[categorySlug]?.departmentSlug, name.toLowerCase()],
    colors,
    sizes,
    featured
  })
);

export const reviews = [
  {
    _id: "rev-1",
    user: { name: "Hamza Ali" },
    rating: 5,
    comment: "The fit is clean, the fabric feels premium, and the product matched the photos."
  },
  {
    _id: "rev-2",
    user: { name: "Daniel Ross" },
    rating: 4,
    comment: "Good stitching, true sizing, and the delivery experience was smooth."
  }
];

export const demoOrders = [
  {
    _id: "order-1001",
    orderNumber: "MS-1001",
    createdAt: daysAgo(2),
    status: "processing",
    totalPrice: 138,
    user: { name: "Alex Morgan", email: "user@modernstore.dev" },
    shippingAddress: { fullName: "Alex Morgan" },
    statusHistory: [
      { status: "pending", note: "Order received", changedAt: daysAgo(2) },
      { status: "processing", note: "Packed by admin", changedAt: daysAgo(1) }
    ],
    items: [
      { name: "Core Fleece Hoodie", quantity: 1, costPrice: 40, price: 68 },
      { name: "Essential Heavyweight T-Shirt", quantity: 2, costPrice: 17, price: 32 }
    ]
  },
  {
    _id: "order-1002",
    orderNumber: "MS-1002",
    createdAt: daysAgo(8),
    status: "shipped",
    totalPrice: 260,
    user: { name: "Ali Raza", email: "ali@example.com" },
    shippingAddress: { fullName: "Ali Raza" },
    statusHistory: [
      { status: "pending", note: "Order received", changedAt: daysAgo(8) },
      { status: "processing", note: "Inventory confirmed", changedAt: daysAgo(7) },
      { status: "shipped", note: "Courier pickup completed", changedAt: daysAgo(6) }
    ],
    items: [
      { name: "Tailored Navy Blazer", quantity: 1, costPrice: 94, price: 168 },
      { name: "Slim Leather Wallet", quantity: 1, costPrice: 28, price: 52 }
    ]
  },
  {
    _id: "order-1003",
    orderNumber: "MS-1003",
    createdAt: daysAgo(18),
    status: "delivered",
    totalPrice: 398,
    user: { name: "Omar Khan", email: "omar@example.com" },
    shippingAddress: { fullName: "Omar Khan" },
    statusHistory: [
      { status: "pending", note: "Order received", changedAt: daysAgo(18) },
      { status: "shipped", note: "Left fulfillment center", changedAt: daysAgo(16) },
      { status: "delivered", note: "Delivered to customer", changedAt: daysAgo(14) }
    ],
    items: [
      { name: "Classic Two-Piece Suit", quantity: 1, costPrice: 160, price: 286 },
      { name: "Polished Derby Formal Shoes", quantity: 1, costPrice: 74, price: 126 }
    ]
  },
  {
    _id: "order-1004",
    orderNumber: "MS-1004",
    createdAt: daysAgo(27),
    status: "delivered",
    totalPrice: 176,
    user: { name: "Usman Shah", email: "usman@example.com" },
    shippingAddress: { fullName: "Usman Shah" },
    statusHistory: [
      { status: "pending", note: "Order received", changedAt: daysAgo(27) },
      { status: "processing", note: "Packed by admin", changedAt: daysAgo(26) },
      { status: "delivered", note: "Delivered to customer", changedAt: daysAgo(23) }
    ],
    items: [
      { name: "Court Low Sneakers", quantity: 1, costPrice: 46, price: 84 },
      { name: "Training Sportswear Set", quantity: 1, costPrice: 42, price: 76 }
    ]
  }
];
