const dns = require("node:dns");
dns.setServers(["8.8.8.8", "1.1.1.1"]);

const env = require("../config/env");
const { connectDB, disconnectDB } = require("../config/db");
const { User } = require("../models/User");
const { FarmerProfile } = require("../models/FarmerProfile");
const { Farm } = require("../models/Farm");
const { CropListing } = require("../models/CropListing");
const { Availability } = require("../models/Availability");

const SAMPLE_FARMS = [
  {
    farmer: {
      name: "Kaveri Chengappa",
      email: "kaveri.seed@ruralroots.in",
      phone: "+919845011223",
      state: "Karnataka",
      district: "Kodagu",
      village: "Madikeri",
      address: "Misty Ridge Estate, Madikeri",
      pincode: "571201",
    },
    farm: {
      farmName: "Misty Ridge Coffee & Spice Estate",
      description:
        "Shade-grown Arabica coffee, black pepper vines, and cardamom trails in the Western Ghats.",
      landArea: 12,
      landAreaUnit: "Acre",
      location: {
        state: "Karnataka",
        district: "Kodagu",
        village: "Madikeri",
        address: "Misty Ridge Road, Madikeri",
        coordinates: { type: "Point", coordinates: [75.7382, 12.4244] },
      },
      soilType: "Red Loamy",
      farmingType: "Organic",
      irrigationType: "Sprinkler",
      waterSources: ["Rainwater Harvesting", "Spring"],
      cultivatedCrops: ["Arabica Coffee", "Black Pepper", "Cardamom"],
      farmImages: ["/images/farm-coorg.jpg"],
      verificationStatus: "Approved",
    },
    crop: {
      cropName: "Single-Estate Organic Arabica Coffee",
      category: "Spices",
      quantity: 250,
      quantityUnit: "KG",
      expectedPrice: 680,
      priceUnit: "per KG",
      quality: "Grade A",
      description: "Sun-dried, shade-grown whole coffee beans.",
      images: ["/images/farm-coorg.jpg"],
    },
    visitPrice: 850,
  },
  {
    farmer: {
      name: "Raghavendra Tiwari",
      email: "raghav.seed@ruralroots.in",
      phone: "+919415223344",
      state: "Uttar Pradesh",
      district: "Varanasi",
      village: "Sarnath",
      address: "Ganga Basin Organic Farm, Sarnath",
      pincode: "221007",
      },
    farm: {
      farmName: "Kashi Ganga Organic Homestead",
      description:
        "Traditional Varanasi marigold fields, guava orchards, and farm-to-table rural cooking.",
      landArea: 6,
      landAreaUnit: "Acre",
      location: {
        state: "Uttar Pradesh",
        district: "Varanasi",
        village: "Sarnath",
        address: "Sarnath Heritage Lane",
        coordinates: { type: "Point", coordinates: [82.9739, 25.3176] },
      },
      soilType: "Alluvial",
      farmingType: "Organic",
      irrigationType: "Drip",
      waterSources: ["Tube Well", "Canal"],
      cultivatedCrops: ["Marigold", "Guava", "Seasonal Vegetables"],
      farmImages: ["/images/farm-banaras-marigold.jpg"],
      verificationStatus: "Approved",
    },
    crop: {
      cropName: "Fresh Allahabad Safeda Guava",
      category: "Fruits",
      quantity: 400,
      quantityUnit: "KG",
      expectedPrice: 90,
      priceUnit: "per KG",
      quality: "Grade A",
      description: "Hand-picked sweet organic guavas from Varanasi.",
      images: ["/images/farm-banaras-guava.jpg"],
    },
    visitPrice: 450,
  },
  {
    farmer: {
      name: "Mahendra Maurya",
      email: "mahendra.seed@ruralroots.in",
      phone: "+919450334455",
      state: "Uttar Pradesh",
      district: "Bhadohi",
      village: "Gopiganj",
      address: "Kaleen & Pulses Heritage Farm, Bhadohi",
      pincode: "221303",
    },
    farm: {
      farmName: "Bhadohi Kaleen & Organic Pulses Farm",
      description:
        "Experience heirloom pulses farming paired with traditional Bhadohi hand-knotted kaleen weaving.",
      landArea: 8,
      landAreaUnit: "Acre",
      location: {
        state: "Uttar Pradesh",
        district: "Bhadohi",
        village: "Gopiganj",
        address: "Gopiganj Artisan Belt",
        coordinates: { type: "Point", coordinates: [82.5705, 25.3921] },
      },
      soilType: "Alluvial",
      farmingType: "Organic",
      irrigationType: "Canal",
      waterSources: ["Canal", "Well"],
      cultivatedCrops: ["Toor Dal", "Mustard", "Wheat"],
      farmImages: ["/images/farm-bhadohi-kaleen.jpg"],
      verificationStatus: "Approved",
    },
    crop: {
      cropName: "Unpolished Organic Arhar (Toor) Dal",
      category: "Pulses",
      quantity: 500,
      quantityUnit: "KG",
      expectedPrice: 145,
      priceUnit: "per KG",
      quality: "Grade A",
      description: "Naturally sun-cured farm pulses from Bhadohi.",
      images: ["/images/farm-bhadohi-pulses.jpg"],
    },
    visitPrice: 500,
  },
  {
    farmer: {
      name: "Devika Nair",
      email: "devika.seed@ruralroots.in",
      phone: "+919847445566",
      state: "Kerala",
      district: "Wayanad",
      village: "Kalpetta",
      address: "Backwater & Spice Valley, Wayanad",
      pincode: "673121",
    },
    farm: {
      farmName: "Wayanad Emerald Spice & Paddy Farm",
      description:
        "Lush Kerala spice gardens, heirloom paddy terraces, and coconut grove trails.",
      landArea: 9,
      landAreaUnit: "Acre",
      location: {
        state: "Kerala",
        district: "Wayanad",
        village: "Kalpetta",
        address: "Kalpetta Forest Road",
        coordinates: { type: "Point", coordinates: [76.132, 11.6854] },
      },
      soilType: "Laterite",
      farmingType: "Organic",
      irrigationType: "Rainfed & Drip",
      waterSources: ["Pond", "Rainwater"],
      cultivatedCrops: ["Turmeric", "Black Pepper", "Coconut"],
      farmImages: ["/images/farm-kerala.jpg"],
      verificationStatus: "Approved",
    },
    crop: {
      cropName: "Wayanad High-Curcumin Turmeric",
      category: "Spices",
      quantity: 300,
      quantityUnit: "KG",
      expectedPrice: 240,
      priceUnit: "per KG",
      quality: "Grade A",
      description: "Aromatic organic turmeric grown in Wayanad.",
      images: ["/images/farm-kerala.jpg"],
    },
    visitPrice: 700,
  },
  {
    farmer: {
      name: "Thakur Balwant Singh",
      email: "balwant.seed@ruralroots.in",
      phone: "+919816556677",
      state: "Himachal Pradesh",
      district: "Kullu",
      village: "Naggar",
      address: "Deodar Orchard Homestead, Naggar",
      pincode: "175130",
    },
    farm: {
      farmName: "Deodar Orchard Stone Homestead",
      description:
        "Himalayan heritage apple & apricot orchards overlooking snow-dusted Kullu ridges.",
      landArea: 5,
      landAreaUnit: "Acre",
      location: {
        state: "Himachal Pradesh",
        district: "Kullu",
        village: "Naggar",
        address: "Naggar Castle Road",
        coordinates: { type: "Point", coordinates: [77.1095, 31.9579] },
      },
      soilType: "Mountain Loam",
      farmingType: "Organic",
      irrigationType: "Gravity Drip",
      waterSources: ["Glacial Stream"],
      cultivatedCrops: ["Royal Apples", "Apricot", "Walnuts"],
      farmImages: ["/images/farm-himachal.jpg"],
      verificationStatus: "Approved",
    },
    crop: {
      cropName: "Crisp Kinnaur-Style Kullu Apples",
      category: "Fruits",
      quantity: 600,
      quantityUnit: "KG",
      expectedPrice: 180,
      priceUnit: "per KG",
      quality: "Grade A",
      description: "Orchard-fresh mountain apples.",
      images: ["/images/farm-himachal.jpg"],
    },
    visitPrice: 950,
  },
  {
    farmer: {
      name: "Bhawani Shankar",
      email: "bhawani.seed@ruralroots.in",
      phone: "+919829667788",
      state: "Rajasthan",
      district: "Udaipur",
      village: "Badi",
      address: "Aravalli Mud-Haveli Farm, Udaipur",
      pincode: "313011",
    },
    farm: {
      farmName: "Aravalli Heritage Millet & Dairy Farm",
      description:
        "Sustainable millet farming, A2 Gir cow dairy, and pottery workshops in the Aravalli hills.",
      landArea: 14,
      landAreaUnit: "Acre",
      location: {
        state: "Rajasthan",
        district: "Udaipur",
        village: "Badi",
        address: "Badi Lake Road",
        coordinates: { type: "Point", coordinates: [73.7125, 24.5854] },
      },
      soilType: "Sandy Loam",
      farmingType: "Organic",
      irrigationType: "Drip",
      waterSources: ["Stepwell", "Tube Well"],
      cultivatedCrops: ["Pearl Millet", "Mustard", "Organic Vegetables"],
      farmImages: ["/images/farm-rajasthan.jpg"],
      verificationStatus: "Approved",
    },
    crop: {
      cropName: "Organic Bajra (Pearl Millet) Grain",
      category: "Grains",
      quantity: 800,
      quantityUnit: "KG",
      expectedPrice: 75,
      priceUnit: "per KG",
      quality: "Grade A",
      description: "Stone-ground ready organic pearl millet.",
      images: ["/images/farm-rajasthan.jpg"],
    },
    visitPrice: 600,
  },
];

async function ensureSeededFarms() {
  const existingCount = await Farm.countDocuments({
    verificationStatus: "Approved",
  });
  if (existingCount > 0) {
    return 0;
  }

  let created = 0;
  const upcomingDates = [3, 5, 8, 10, 14].map((offset) =>
    new Date(Date.now() + offset * 86400000).toISOString().slice(0, 10)
  );

  for (const entry of SAMPLE_FARMS) {
    let user = await User.findOne({ email: entry.farmer.email });
    if (!user) {
      user = await User.create({
        name: entry.farmer.name,
        email: entry.farmer.email,
        phone: entry.farmer.phone,
        password: "FarmerSeed@2026",
        role: "farmer",
        isVerified: true,
        accountStatus: "active",
      });
    }

    let profile = await FarmerProfile.findOne({ userId: user._id });
    if (!profile) {
      profile = await FarmerProfile.create({
        userId: user._id,
        fullName: entry.farmer.name,
        mobileNumber: entry.farmer.phone,
        email: entry.farmer.email,
        state: entry.farmer.state,
        district: entry.farmer.district,
        village: entry.farmer.village,
        address: entry.farmer.address,
        pincode: entry.farmer.pincode,
        verificationStatus: "Verified",
        profileCompleted: true,
      });
    }

    const farm = await Farm.create({
      farmerId: profile._id,
      ...entry.farm,
    });

    await CropListing.create({
      farmerId: profile._id,
      farmId: farm._id,
      ...entry.crop,
      harvestDate: new Date(),
      availabilityDate: new Date(Date.now() - 86400000),
      listingStatus: "Approved",
    });

    for (const dateStr of upcomingDates) {
      await Availability.create({
        farm: farm._id,
        farmer: profile._id,
        date: dateStr,
        maximumCapacity: 15,
        bookedVisitors: 0,
        pricePerVisitor: entry.visitPrice,
        isAvailable: true,
        timeSlots: [
          {
            slotLabel: "Morning (8:30 AM - 12:30 PM)",
            startTime: "08:30",
            endTime: "12:30",
            maxCapacity: 15,
            bookedVisitors: 0,
            isSlotAvailable: true,
          },
          {
            slotLabel: "Afternoon (2:30 PM - 6:00 PM)",
            startTime: "14:30",
            endTime: "18:00",
            maxCapacity: 15,
            bookedVisitors: 0,
            isSlotAvailable: true,
          },
        ],
      });
    }

    created += 1;
  }

  if (env.nodeEnv !== "test") {
    console.log(`Seeded ${created} verified sample farms with produce & availability.`);
  }
  return created;
}

if (require.main === module) {
  connectDB()
    .then(() => ensureSeededFarms())
    .then(() => disconnectDB())
    .then(() => process.exit(0))
    .catch((err) => {
      console.error("Sample farms seed failed:", err);
      process.exit(1);
    });
}

module.exports = { ensureSeededFarms };
