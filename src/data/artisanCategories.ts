export interface ArtisanCategoryConfig {
  id: string;
  label: string;
  suggestedProducts: string[];
  suggestedMaterials: string[];
}

export const ARTISAN_CATEGORY_CONFIGS: ArtisanCategoryConfig[] = [
  {
    id: "Textile & Handloom",
    label: "Textile & Handloom",
    suggestedProducts: [
      "Banarasi Sarees",
      "Silk Sarees",
      "Cotton Fabrics",
      "Dupattas",
      "Handloom Products",
    ],
    suggestedMaterials: [
      "Mulberry Silk",
      "Katan Silk",
      "Organic Cotton",
      "Zari Thread",
      "Natural Dyes",
    ],
  },
  {
    id: "Pottery & Terracotta",
    label: "Pottery & Terracotta",
    suggestedProducts: [
      "Clay Pots",
      "Diyas",
      "Earthen Cookware",
      "Decorative Pottery",
      "Terracotta Products",
    ],
    suggestedMaterials: ["River Clay", "Terracotta Clay", "Natural Mineral Glaze"],
  },
  {
    id: "Woodcraft",
    label: "Woodcraft",
    suggestedProducts: [
      "Wooden Toys",
      "Furniture",
      "Wooden Decorative Items",
      "Carved Wooden Products",
    ],
    suggestedMaterials: ["Sheesham Wood", "Teak Wood", "Mango Wood", "Natural Lacquer"],
  },
  {
    id: "Bamboo & Cane Craft",
    label: "Bamboo & Cane Craft",
    suggestedProducts: [
      "Bamboo Baskets",
      "Cane Furniture",
      "Bamboo Decorative Items",
      "Bamboo Handicrafts",
    ],
    suggestedMaterials: ["Seasoned Bamboo", "Rattan Cane", "Jute Twine"],
  },
  {
    id: "Metal Craft",
    label: "Metal Craft",
    suggestedProducts: [
      "Brass Items",
      "Copper Products",
      "Metal Sculptures",
      "Traditional Utensils",
    ],
    suggestedMaterials: ["Brass", "Copper", "Bronze", "Bell Metal"],
  },
  {
    id: "Jewellery & Accessories",
    label: "Jewellery & Accessories",
    suggestedProducts: [
      "Handmade Jewellery",
      "Beaded Accessories",
      "Traditional Ornaments",
    ],
    suggestedMaterials: ["Silver", "Terracotta Beads", "Brass", "Semi-Precious Stones"],
  },
  {
    id: "Embroidery & Needlework",
    label: "Embroidery & Needlework",
    suggestedProducts: [
      "Embroidered Clothing",
      "Decorative Textiles",
      "Handmade Bags",
    ],
    suggestedMaterials: ["Cotton Thread", "Silk Floss", "Mirror Work", "Muslin"],
  },
  {
    id: "Leather Craft",
    label: "Leather Craft",
    suggestedProducts: ["Leather Bags", "Footwear", "Handmade Accessories"],
    suggestedMaterials: ["Vegetable-Tanned Leather", "Waxed Thread", "Brass Buckles"],
  },
  {
    id: "Stone Craft",
    label: "Stone Craft",
    suggestedProducts: [
      "Stone Sculptures",
      "Decorative Stone Items",
      "Carved Products",
    ],
    suggestedMaterials: ["Sandstone", "Marble", "Soapstone", "Granite"],
  },
  {
    id: "Painting & Decorative Art",
    label: "Painting & Decorative Art",
    suggestedProducts: [
      "Traditional Paintings",
      "Wall Art",
      "Decorative Artwork",
    ],
    suggestedMaterials: ["Handmade Paper", "Canvas", "Natural Pigments", "Mineral Colors"],
  },
  {
    id: "Handmade Furniture",
    label: "Handmade Furniture",
    suggestedProducts: [
      "Wooden Chairs",
      "Tables",
      "Handmade Cabinets",
      "Decorative Furniture",
    ],
    suggestedMaterials: ["Solid Teak", "Sheesham", "Cane Webbing", "Beeswax Polish"],
  },
  {
    id: "Other Handicrafts",
    label: "Other Handicrafts",
    suggestedProducts: [],
    suggestedMaterials: [],
  },
];

export const PRODUCTION_UNIT_OPTIONS = [
  "Pieces",
  "Kilograms",
  "Dozens",
  "Sets",
  "Meters",
  "Pairs",
];
