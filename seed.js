require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const User = require('./models/User');
const Property = require('./models/Property');
const Investment = require('./models/Investment');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/fundbricks';

const users = [
  {
    name: 'Admin User',
    email: 'admin@fundbricks.com',
    password: 'Admin123!@#',
    role: 'admin',
    kycStatus: 'verified'
  },
  {
    name: 'Alice Johnson',
    email: 'alice@example.com',
    password: 'Alice123!@#',
    role: 'investor',
    kycStatus: 'verified'
  },
  {
    name: 'Bob Smith',
    email: 'bob@example.com',
    password: 'Bob12345!@#',
    role: 'investor',
    kycStatus: 'verified'
  },
  {
    name: 'Charlie Brown',
    email: 'charlie@example.com',
    password: 'Charlie123!',
    role: 'investor',
    kycStatus: 'pending'
  }
];

const properties = [
  {
    name: 'Sunrise Tower - Downtown Austin',
    location: {
      address: '456 Congress Ave',
      city: 'Austin',
      state: 'TX',
      zipCode: '78701'
    },
    description: 'A premium 24-story mixed-use development in the heart of downtown Austin. Features luxury residential units on upper floors and retail spaces at street level.',
    totalShares: 1000,
    availableShares: 1000,
    pricePerShare: 250.00,
    status: 'active',
    expectedReturn: 8.5,
    fundingDeadline: new Date('2026-12-31')
  },
  {
    name: 'Harbor View Residences',
    location: {
      address: '789 Waterfront Dr',
      city: 'Miami',
      state: 'FL',
      zipCode: '33101'
    },
    description: 'Waterfront luxury condominiums with panoramic views of Biscayne Bay. 200 units across two towers.',
    totalShares: 2000,
    availableShares: 2000,
    pricePerShare: 500.00,
    status: 'active',
    expectedReturn: 10.2,
    fundingDeadline: new Date('2027-06-30')
  },
  {
    name: 'Mountain Ridge Office Park',
    location: {
      address: '100 Innovation Blvd',
      city: 'Denver',
      state: 'CO',
      zipCode: '80202'
    },
    description: 'Class A office space in Denver\'s tech corridor. LEED Gold certified with modern amenities.',
    totalShares: 500,
    availableShares: 500,
    pricePerShare: 1000.00,
    status: 'active',
    expectedReturn: 7.8,
    fundingDeadline: new Date('2026-09-30')
  },
  {
    name: 'Greenfield Student Housing',
    location: {
      address: '200 University Ave',
      city: 'Boston',
      state: 'MA',
      zipCode: '02115'
    },
    description: 'Purpose-built student accommodation near major universities. 300 bed spaces.',
    totalShares: 750,
    availableShares: 750,
    pricePerShare: 200.00,
    status: 'active',
    expectedReturn: 6.5,
    fundingDeadline: new Date('2026-08-15')
  }
];

async function seed() {
  try {
    await mongoose.connect(MONGO_URI);
    console.log('Connected to MongoDB');

    // Clear existing data
    await User.deleteMany({});
    await Property.deleteMany({});
    await Investment.deleteMany({});
    console.log('Cleared existing data');

    // Create users (password hashing happens in pre-save hook)
    const createdUsers = await User.create(users);
    console.log(`Created ${createdUsers.length} users`);

    // Create properties
    const createdProperties = await Property.create(properties);
    console.log(`Created ${createdProperties.length} properties`);

    // Create some sample investments
    const alice = createdUsers.find(u => u.email === 'alice@example.com');
    const bob = createdUsers.find(u => u.email === 'bob@example.com');
    const sunriseTower = createdProperties.find(p => p.name.includes('Sunrise'));
    const harborView = createdProperties.find(p => p.name.includes('Harbor'));
    const mountainRidge = createdProperties.find(p => p.name.includes('Mountain'));

    const investments = [
      {
        userId: alice._id,
        propertyId: sunriseTower._id,
        shares: 50,
        investedAmount: 50 * sunriseTower.pricePerShare,
        status: 'active'
      },
      {
        userId: alice._id,
        propertyId: harborView._id,
        shares: 20,
        investedAmount: 20 * harborView.pricePerShare,
        status: 'active'
      },
      {
        userId: bob._id,
        propertyId: sunriseTower._id,
        shares: 100,
        investedAmount: 100 * sunriseTower.pricePerShare,
        status: 'active'
      },
      {
        userId: bob._id,
        propertyId: mountainRidge._id,
        shares: 30,
        investedAmount: 30 * mountainRidge.pricePerShare,
        status: 'active'
      }
    ];

    const createdInvestments = await Investment.create(investments);
    console.log(`Created ${createdInvestments.length} investments`);

    // Update available shares on properties
    sunriseTower.availableShares -= 150; // 50 + 100
    await sunriseTower.save();

    harborView.availableShares -= 20;
    await harborView.save();

    mountainRidge.availableShares -= 30;
    await mountainRidge.save();

    console.log('Updated property available shares');

    // Print summary
    console.log('\n--- Seed Summary ---');
    console.log('Users:');
    createdUsers.forEach(u => {
      console.log(`  ${u.name} (${u.email}) - ${u.role} - KYC: ${u.kycStatus}`);
    });
    console.log('\nProperties:');
    createdProperties.forEach(p => {
      console.log(`  ${p.name} - $${p.pricePerShare}/share - ${p.availableShares}/${p.totalShares} available`);
    });
    console.log('\nInvestments:');
    createdInvestments.forEach(i => {
      const user = createdUsers.find(u => u._id.equals(i.userId));
      const prop = createdProperties.find(p => p._id.equals(i.propertyId));
      console.log(`  ${user.name} -> ${prop.name}: ${i.shares} shares ($${i.investedAmount})`);
    });

    console.log('\nLogin credentials:');
    console.log('  Admin: admin@fundbricks.com / Admin123!@#');
    console.log('  Alice: alice@example.com / Alice123!@#');
    console.log('  Bob:   bob@example.com / Bob12345!@#');

    console.log('\nSeed completed successfully!');
    process.exit(0);
  } catch (err) {
    console.error('Seed error:', err);
    process.exit(1);
  }
}

seed();
