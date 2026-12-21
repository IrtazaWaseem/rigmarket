import 'dotenv/config';
import bcrypt from 'bcrypt';
import mongoose from 'mongoose';
import { connectDB, disconnectDB } from '../config/db.js';
import User from '../models/User.js';
import Listing from '../models/Listing.js';
import Offer from '../models/Offer.js';
import SavedBuild from '../models/SavedBuild.js';
import { evaluateBuildCompatibility } from '../services/compatibilityEngine.js';

const BCRYPT_SALT_ROUNDS = 10;

const requireEnv = (name, { minLength = 1 } = {}) => {
  const value = process.env[name]?.trim();
  if (!value || value.length < minLength) {
    throw new Error(
      `Missing or invalid environment variable ${name} (minimum length: ${minLength}). ` +
        'Configure it in server/.env before running the seed script.'
    );
  }
  return value;
};

const assertSafeDevelopmentTarget = () => {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Refusing to run development seed script in production mode.');
  }

  const uri = requireEnv('MONGO_URI');
  const dbNameMatch = uri.match(/\/([^/?]+)(?:\?|$)/);
  const dbName = (dbNameMatch?.[1] || '').toLowerCase();

  if (dbName.includes('test')) {
    throw new Error(
      `Refusing to seed test database '${dbName}'. Set MONGO_URI to your development database (e.g. rigmarket).`
    );
  }

  return uri;
};

const buildSeedUsers = ({ adminEmail, adminName, adminPhone, adminCity }) => [
  {
    key: 'admin',
    fullName: adminName,
    email: adminEmail.toLowerCase(),
    role: 'admin',
    phone: adminPhone,
    city: adminCity,
    isActive: true,
    isAdmin: true
  },
  {
    key: 'sellerAlpha',
    fullName: 'Seller Alpha Demo',
    email: 'seller.alpha@rigmarket.demo',
    role: 'seller',
    phone: '0300-0000101',
    city: 'Islamabad',
    isActive: true
  },
  {
    key: 'sellerBeta',
    fullName: 'Seller Beta Demo',
    email: 'seller.beta@rigmarket.demo',
    role: 'seller',
    phone: '0300-0000102',
    city: 'Lahore',
    isActive: true
  },
  {
    key: 'sellerGamma',
    fullName: 'Seller Gamma Demo',
    email: 'seller.gamma@rigmarket.demo',
    role: 'seller',
    phone: '0300-0000103',
    city: 'Karachi',
    isActive: true
  },
  {
    key: 'buyerOne',
    fullName: 'Buyer One Demo',
    email: 'buyer.one@rigmarket.demo',
    role: 'buyer',
    phone: '0300-0000201',
    city: 'Islamabad',
    isActive: true
  },
  {
    key: 'buyerTwo',
    fullName: 'Buyer Two Demo',
    email: 'buyer.two@rigmarket.demo',
    role: 'buyer',
    phone: '0300-0000202',
    city: 'Rawalpindi',
    isActive: true
  },
  {
    key: 'buyerThree',
    fullName: 'Buyer Three Demo',
    email: 'buyer.three@rigmarket.demo',
    role: 'buyer',
    phone: '0300-0000203',
    city: 'Lahore',
    isActive: true
  }
];

const SEED_LISTINGS = [
  // --- CPUs (AM5 + AM4 across performance tiers) ---
  {
    key: 'cpuRyzen7700',
    sellerKey: 'sellerAlpha',
    title: 'AMD Ryzen 7 7700 8-Core AM5 Processor',
    category: 'CPU',
    brand: 'AMD',
    condition: 'Like New',
    price: 68000,
    description:
      'Used for 4 months under a 240mm AIO cooler. Never overclocked, includes original Wraith Prism box.',
    specs: { socket: 'AM5', memoryType: 'N/A', tdpWatts: 65, performanceScore: 84 },
    status: 'available'
  },
  {
    key: 'cpuRyzen7900X',
    sellerKey: 'sellerBeta',
    title: 'AMD Ryzen 9 7900X 12-Core AM5 Processor',
    category: 'CPU',
    brand: 'AMD',
    condition: 'Used - Good',
    price: 105000,
    description:
      'High-TDP workstation and gaming chip. Stress-tested on Cinebench with stable thermals.',
    specs: { socket: 'AM5', memoryType: 'N/A', tdpWatts: 170, performanceScore: 92 },
    status: 'available'
  },
  {
    key: 'cpuRyzen5600',
    sellerKey: 'sellerAlpha',
    title: 'AMD Ryzen 5 5600 6-Core AM4 Processor',
    category: 'CPU',
    brand: 'AMD',
    condition: 'Used - Good',
    price: 29500,
    description:
      'Reliable AM4 gaming processor with all pins straight and stock stealth cooler included.',
    specs: { socket: 'AM4', memoryType: 'N/A', tdpWatts: 65, performanceScore: 66 },
    status: 'available'
  },
  {
    key: 'cpuRyzen3100',
    sellerKey: 'sellerGamma',
    title: 'AMD Ryzen 3 3100 Quad-Core AM4 Processor',
    category: 'CPU',
    brand: 'AMD',
    condition: 'Used - Fair',
    price: 14500,
    description:
      'Entry-level AM4 quad-core pulled from a working office build. Great for budget upgrades.',
    specs: { socket: 'AM4', memoryType: 'N/A', tdpWatts: 65, performanceScore: 44 },
    status: 'available'
  },

  // --- GPUs (varying TDP & performance scores) ---
  {
    key: 'gpuRtx4070Super',
    sellerKey: 'sellerAlpha',
    title: 'ASUS Dual GeForce RTX 4070 SUPER 12GB',
    category: 'GPU',
    brand: 'ASUS',
    condition: 'Like New',
    price: 178000,
    description:
      'Efficient 1440p GPU with quiet dual-fan cooling and original packaging. Seal intact.',
    specs: {
      memoryType: 'GDDR6X',
      capacityGB: 12,
      tdpWatts: 220,
      performanceScore: 88
    },
    status: 'available'
  },
  {
    key: 'gpuRtx3080',
    sellerKey: 'sellerAlpha',
    title: 'Zotac GeForce RTX 3080 10GB Trinity OC',
    category: 'GPU',
    brand: 'Zotac',
    condition: 'Used - Good',
    price: 122000,
    description:
      'High-wattage flagship card freshly repasted. FurMark 73C max under load. Ideal for 1440p/4K.',
    specs: {
      memoryType: 'GDDR6X',
      capacityGB: 10,
      tdpWatts: 320,
      performanceScore: 86
    },
    status: 'available'
  },
  {
    key: 'gpuRx6600',
    sellerKey: 'sellerBeta',
    title: 'Sapphire Pulse Radeon RX 6600 8GB',
    category: 'GPU',
    brand: 'Sapphire',
    condition: 'Used - Good',
    price: 56000,
    description:
      'Cool and quiet 1080p card with low 132W power draw. Tested on modern AAA benchmarks.',
    specs: {
      memoryType: 'GDDR6',
      capacityGB: 8,
      tdpWatts: 132,
      performanceScore: 64
    },
    status: 'available'
  },
  {
    key: 'gpuGtx1650',
    sellerKey: 'sellerGamma',
    title: 'MSI Ventus XS GeForce GTX 1650 4GB',
    category: 'GPU',
    brand: 'MSI',
    condition: 'Used - Fair',
    price: 34000,
    description:
      'Compact 75W budget graphics card suitable for esports titles and light editing.',
    specs: {
      memoryType: 'GDDR6',
      capacityGB: 4,
      tdpWatts: 75,
      performanceScore: 42
    },
    status: 'available'
  },

  // --- Motherboards (AM5 DDR5 + AM4 DDR4) ---
  {
    key: 'moboB650Am5',
    sellerKey: 'sellerAlpha',
    title: 'MSI PRO B650-S WIFI AM5 ATX Motherboard',
    category: 'Motherboard',
    brand: 'MSI',
    condition: 'Like New',
    price: 46500,
    description:
      'Clean AM5 board with DDR5 EXPO support, Wi-Fi 6E antennas, I/O shield, and BIOS updated.',
    specs: { socket: 'AM5', memoryType: 'DDR5' },
    status: 'available'
  },
  {
    key: 'moboB550Am4',
    sellerKey: 'sellerBeta',
    title: 'MSI B550M PRO-VDH WIFI AM4 Micro-ATX Motherboard',
    category: 'Motherboard',
    brand: 'MSI',
    condition: 'Used - Good',
    price: 31000,
    description:
      'Solid AM4 DDR4 board with PCIe 4.0 M.2 slot and onboard Wi-Fi. All 4 DIMM slots verified.',
    specs: { socket: 'AM4', memoryType: 'DDR4' },
    status: 'available'
  },
  {
    key: 'moboX670Am5',
    sellerKey: 'sellerGamma',
    title: 'Gigabyte X670 AORUS Elite AX AM5 Motherboard',
    category: 'Motherboard',
    brand: 'Gigabyte',
    condition: 'Used - Good',
    price: 72000,
    description:
      'Enthusiast AM5 DDR5 motherboard with quad M.2 slots and heavy VRM heatsinks.',
    specs: { socket: 'AM5', memoryType: 'DDR5' },
    status: 'available'
  },

  // --- RAM (DDR5 + DDR4) ---
  {
    key: 'ramDdr5_32',
    sellerKey: 'sellerAlpha',
    title: 'Lexar Thor 32GB (2x16GB) DDR5 6000MHz CL36 Kit',
    category: 'RAM',
    brand: 'Lexar',
    condition: 'Like New',
    price: 29500,
    description:
      'Matched dual-channel DDR5 kit tested stable on AM5 EXPO profile with zero MemTest errors.',
    specs: { memoryType: 'DDR5', capacityGB: 32 },
    status: 'available'
  },
  {
    key: 'ramDdr4_16',
    sellerKey: 'sellerBeta',
    title: 'Corsair Vengeance LPX 16GB (2x8GB) DDR4 3200MHz',
    category: 'RAM',
    brand: 'Corsair',
    condition: 'Used - Good',
    price: 12500,
    description:
      'Low-profile black DDR4 dual-channel memory kit, XMP 3200MHz verified.',
    specs: { memoryType: 'DDR4', capacityGB: 16 },
    status: 'available'
  },
  {
    key: 'ramDdr4_32',
    sellerKey: 'sellerGamma',
    title: 'G.Skill Ripjaws V 32GB (2x16GB) DDR4 3600MHz',
    category: 'RAM',
    brand: 'G.Skill',
    condition: 'Like New',
    price: 21500,
    description:
      '32GB DDR4 kit suited for AM4 gaming and multitasking builds.',
    specs: { memoryType: 'DDR4', capacityGB: 32 },
    status: 'available'
  },

  // --- PSUs (350W, 500W, 750W, 850W for shortage/headroom/adequate cases) ---
  {
    key: 'psu350',
    sellerKey: 'sellerGamma',
    title: 'Cooler Master Elite 350W Non-Modular PSU',
    category: 'PSU',
    brand: 'Cooler Master',
    condition: 'Used - Fair',
    price: 6500,
    description:
      'Basic 350W power supply suitable only for low-power office systems without heavy GPUs.',
    specs: { wattage: 350 },
    status: 'available'
  },
  {
    key: 'psu500',
    sellerKey: 'sellerBeta',
    title: 'DeepCool PK500D 500W 80+ Bronze PSU',
    category: 'PSU',
    brand: 'DeepCool',
    condition: 'Used - Good',
    price: 13500,
    description:
      '500W Bronze-rated power supply. Good for mid-range builds; tight headroom on high-TDP GPUs.',
    specs: { wattage: 500 },
    status: 'available'
  },
  {
    key: 'psu750',
    sellerKey: 'sellerAlpha',
    title: 'Corsair RM750e 750W 80+ Gold Fully Modular PSU',
    category: 'PSU',
    brand: 'Corsair',
    condition: 'Like New',
    price: 24500,
    description:
      'ATX 3.0 compliant 750W Gold PSU with full set of modular cables and silent zero-RPM fan mode.',
    specs: { wattage: 750 },
    status: 'available'
  },
  {
    key: 'psu850',
    sellerKey: 'sellerBeta',
    title: 'XPG Core Reactor 850W 80+ Gold Modular PSU',
    category: 'PSU',
    brand: 'XPG',
    condition: 'Like New',
    price: 31000,
    description:
      'Tier-A 850W Gold unit with ample headroom for high-end Ryzen 9 and RTX 3080/4070 rigs.',
    specs: { wattage: 850 },
    status: 'available'
  },

  // --- Storage ---
  {
    key: 'storageNvme1TB',
    sellerKey: 'sellerAlpha',
    title: 'Kingston NV2 1TB PCIe 4.0 NVMe M.2 SSD',
    category: 'Storage',
    brand: 'Kingston',
    condition: 'Like New',
    price: 16500,
    description:
      '98% CrystalDiskInfo health, freshly formatted and ready for OS installation.',
    specs: { capacityGB: 1000 },
    status: 'available'
  },
  {
    key: 'storageSsd500',
    sellerKey: 'sellerGamma',
    title: 'WD Blue SN580 500GB NVMe M.2 SSD',
    category: 'Storage',
    brand: 'Western Digital',
    condition: 'Used - Good',
    price: 10500,
    description:
      '96% health NVMe boot drive with reliable Gen4 sequential read/write speeds.',
    specs: { capacityGB: 500 },
    status: 'available'
  }
];

const SEED_OFFERS = [
  // Three competing pending offers on Zotac RTX 3080 (Seller Alpha)
  {
    listingKey: 'gpuRtx3080',
    buyerKey: 'buyerOne',
    offeredPrice: 112000,
    message: 'Can pick up in Islamabad today after quick benchmark check.'
  },
  {
    listingKey: 'gpuRtx3080',
    buyerKey: 'buyerTwo',
    offeredPrice: 116000,
    message: 'Cash ready in Rawalpindi/Islamabad, flexible on meetup time.'
  },
  {
    listingKey: 'gpuRtx3080',
    buyerKey: 'buyerThree',
    offeredPrice: 118500,
    message: 'Serious buyer from Lahore, willing to cover courier charges.'
  },
  // Extra pending offer on Ryzen 5 5600 for withdrawal / rejection demos
  {
    listingKey: 'cpuRyzen5600',
    buyerKey: 'buyerOne',
    offeredPrice: 27000,
    message: 'Would you accept 27,000 PKR without the stock cooler?'
  }
];

const runSeed = async () => {
  const mongoUri = assertSafeDevelopmentTarget();

  const adminEmail = requireEnv('SEED_ADMIN_EMAIL');
  const adminPassword = requireEnv('SEED_ADMIN_PASSWORD', { minLength: 8 });
  const demoPassword = requireEnv('SEED_DEMO_PASSWORD', { minLength: 8 });
  const adminName = process.env.SEED_ADMIN_NAME?.trim() || 'RigMarket Admin';
  const adminPhone = process.env.SEED_ADMIN_PHONE?.trim() || '0300-0000001';
  const adminCity = process.env.SEED_ADMIN_CITY?.trim() || 'Islamabad';

  await connectDB(mongoUri);

  // Ensure indexes are synced before upserts
  await Promise.all([
    User.syncIndexes(),
    Listing.syncIndexes(),
    Offer.syncIndexes(),
    SavedBuild.syncIndexes()
  ]);

  const [adminHash, demoHash] = await Promise.all([
    bcrypt.hash(adminPassword, BCRYPT_SALT_ROUNDS),
    bcrypt.hash(demoPassword, BCRYPT_SALT_ROUNDS)
  ]);

  // 1. Upsert Users (idempotent by unique email)
  const userDefinitions = buildSeedUsers({
    adminEmail,
    adminName,
    adminPhone,
    adminCity
  });

  const userMap = new Map();
  let usersCreated = 0;
  let usersUpdated = 0;

  for (const def of userDefinitions) {
    const existing = await User.findOne({ email: def.email });
    const passwordHash = def.isAdmin ? adminHash : demoHash;

    const doc = await User.findOneAndUpdate(
      { email: def.email },
      {
        $set: {
          fullName: def.fullName,
          role: def.role,
          phone: def.phone,
          city: def.city,
          isActive: def.isActive,
          passwordHash
        }
      },
      { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
    );

    if (existing) usersUpdated += 1;
    else usersCreated += 1;

    userMap.set(def.key, doc);
  }

  // 2. Upsert Hardware Listings (idempotent by sellerId + title + category)
  const listingMap = new Map();
  let listingsCreated = 0;
  let listingsUpdated = 0;

  for (const item of SEED_LISTINGS) {
    const seller = userMap.get(item.sellerKey);
    const filter = {
      sellerId: seller._id,
      title: item.title,
      category: item.category
    };

    const existing = await Listing.findOne(filter);
    const doc = await Listing.findOneAndUpdate(
      filter,
      {
        $set: {
          brand: item.brand,
          condition: item.condition,
          price: item.price,
          description: item.description,
          specs: item.specs,
          status: item.status
        }
      },
      { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
    );

    if (existing) listingsUpdated += 1;
    else listingsCreated += 1;

    listingMap.set(item.key, doc);
  }

  // 3. Idempotent Offers (never duplicate buyer+listing offer on repeated runs)
  let offersCreated = 0;
  let offersSkipped = 0;

  for (const item of SEED_OFFERS) {
    const listing = listingMap.get(item.listingKey);
    const buyer = userMap.get(item.buyerKey);

    const existing = await Offer.findOne({
      listingId: listing._id,
      buyerId: buyer._id
    });

    if (existing) {
      offersSkipped += 1;
      continue;
    }

    await Offer.create({
      listingId: listing._id,
      buyerId: buyer._id,
      sellerId: listing.sellerId,
      offeredPrice: item.offeredPrice,
      message: item.message,
      status: 'pending'
    });
    offersCreated += 1;
  }

  // 4. Upsert Sample Saved Build (computed via actual compatibilityEngine)
  const buyerOne = userMap.get('buyerOne');
  const balancedAm5Parts = [
    listingMap.get('cpuRyzen7700'),
    listingMap.get('gpuRtx4070Super'),
    listingMap.get('moboB650Am5'),
    listingMap.get('ramDdr5_32'),
    listingMap.get('psu750'),
    listingMap.get('storageNvme1TB')
  ];
  const compatibilityReport = evaluateBuildCompatibility(balancedAm5Parts);
  const totalPrice = balancedAm5Parts.reduce((sum, part) => sum + part.price, 0);

  await SavedBuild.findOneAndUpdate(
    { userId: buyerOne._id, buildName: 'Balanced 1440p AM5 Rig (Demo)' },
    {
      $set: {
        listingIds: balancedAm5Parts.map((part) => part._id),
        totalPrice,
        compatibilityReport
      }
    },
    { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
  );

  // Print verification summary (never log raw passwords)
  const [totalUsers, totalListings, totalOffers, totalBuilds] = await Promise.all([
    User.countDocuments(),
    Listing.countDocuments(),
    Offer.countDocuments(),
    SavedBuild.countDocuments()
  ]);

  const categoryBreakdown = await Listing.aggregate([
    { $match: { status: 'available' } },
    { $group: { _id: '$category', count: { $sum: 1 } } },
    { $sort: { _id: 1 } }
  ]);

  console.log('\n=== RigMarket Development Seed Complete ===');
  console.log(`Database: ${mongoose.connection.name}`);
  console.log(
    `Users: ${totalUsers} total (${usersCreated} created, ${usersUpdated} updated)`
  );
  console.log(
    `Listings: ${totalListings} total (${listingsCreated} created, ${listingsUpdated} updated)`
  );
  console.log(
    `Available by category: ${categoryBreakdown
      .map((c) => `${c._id}=${c.count}`)
      .join(', ')}`
  );
  console.log(
    `Offers: ${totalOffers} total (${offersCreated} created, ${offersSkipped} existing skipped)`
  );
  console.log(`Saved Builds: ${totalBuilds} total`);
  console.log('===========================================\n');
};

runSeed()
  .then(async () => {
    await disconnectDB();
    process.exit(0);
  })
  .catch(async (error) => {
    console.error('[Seed Error]', error.message);
    await disconnectDB().catch(() => {});
    process.exit(1);
  });
