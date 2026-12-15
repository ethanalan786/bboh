import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  console.log('Starting membership seed...')

  // Hash password for member users
  const salt = await bcrypt.genSalt(10)
  const hashedPassword = await bcrypt.hash('member123', salt)

  // Create member users
  console.log('Creating member users...')
  const memberUsers = await prisma.user.createMany({
    data: [
      {
        email: 'member1@burnbox.com',
        password: hashedPassword,
        name: 'John Smith',
        role: 'CUSTOMER',
        phone: '555-1001',
        address: '123 Member St',
        city: 'Burn Box City',
        state: 'CA',
        zipCode: '90210'
      },
      {
        email: 'member2@burnbox.com',
        password: hashedPassword,
        name: 'Jane Doe',
        role: 'CUSTOMER',
        phone: '555-1002',
        address: '124 Member St',
        city: 'Burn Box City',
        state: 'CA',
        zipCode: '90210'
      },
      {
        email: 'member3@burnbox.com',
        password: hashedPassword,
        name: 'Mike Johnson',
        role: 'CUSTOMER',
        phone: '555-1003',
        address: '125 Member St',
        city: 'Burn Box City',
        state: 'CA',
        zipCode: '90210'
      },
      {
        email: 'member4@burnbox.com',
        password: hashedPassword,
        name: 'Sarah Williams',
        role: 'CUSTOMER',
        phone: '555-1004',
        address: '126 Member St',
        city: 'Burn Box City',
        state: 'CA',
        zipCode: '90210'
      },
      {
        email: 'member5@burnbox.com',
        password: hashedPassword,
        name: 'David Brown',
        role: 'CUSTOMER',
        phone: '555-1005',
        address: '127 Member St',
        city: 'Burn Box City',
        state: 'CA',
        zipCode: '90210'
      }
    ]
  })

  console.log(`Created ${memberUsers.count} member users`)

  // Get the created users
  const users = await prisma.user.findMany({
    where: {
      email: {
        in: [
          'member1@burnbox.com',
          'member2@burnbox.com',
          'member3@burnbox.com',
          'member4@burnbox.com',
          'member5@burnbox.com'
        ]
      }
    }
  })

  // Clear existing memberships and members
  console.log('Clearing existing memberships and members...')
  await prisma.member.deleteMany()
  await prisma.membership.deleteMany()

  // Create memberships
  console.log('Creating memberships...')
  const now = new Date()

  const memberships = await prisma.membership.createMany({
    data: [
      {
        membershipType: 'ONE_MONTH',
        membershipSubtype: 'STANDARD',
        price: 99.00,
        registrationFee: 25.00,
        groupSize: 1,
        groupDiscount: 0,
        finalPrice: 124.00,
        durationDays: 30,
        isVIP: false,
        includesElectro: false,
        includesTrainerWaiver: false,
        notes: 'Standard monthly membership',
        isActive: true
      },
      {
        membershipType: 'THREE_MONTHS',
        membershipSubtype: 'STANDARD',
        price: 249.00,
        registrationFee: 25.00,
        groupSize: 1,
        groupDiscount: 0,
        finalPrice: 274.00,
        durationDays: 90,
        isVIP: false,
        includesElectro: false,
        includesTrainerWaiver: false,
        notes: '3-month membership',
        isActive: true
      },
      {
        membershipType: 'VIP',
        membershipSubtype: 'VIP_MONTH',
        price: 199.00,
        registrationFee: 50.00,
        groupSize: 1,
        groupDiscount: 0,
        finalPrice: 249.00,
        durationDays: 30,
        isVIP: true,
        includesElectro: true,
        includesTrainerWaiver: true,
        notes: 'VIP monthly membership with all perks',
        isActive: true
      },
      {
        membershipType: 'WEEK_PASS',
        membershipSubtype: 'STANDARD',
        price: 49.00,
        registrationFee: 10.00,
        groupSize: 1,
        groupDiscount: 0,
        finalPrice: 59.00,
        durationDays: 7,
        isVIP: false,
        includesElectro: false,
        includesTrainerWaiver: false,
        notes: 'Weekly pass',
        isActive: true
      },
      {
        membershipType: 'DAY_PASS',
        membershipSubtype: 'STANDARD',
        price: 15.00,
        registrationFee: 0,
        groupSize: 1,
        groupDiscount: 0,
        finalPrice: 15.00,
        durationDays: 1,
        isVIP: false,
        includesElectro: false,
        includesTrainerWaiver: false,
        notes: 'Day pass',
        isActive: true
      }
    ]
  })

  console.log(`Created ${memberships.count} memberships`)

  // Get the created memberships
  const allMemberships = await prisma.membership.findMany()

  // Create members linking users to memberships
  console.log('Creating members...')
  const members = await prisma.member.createMany({
    data: users.map((user, index) => {
      const membership = allMemberships[index]
      const startDate = new Date(now)
      startDate.setDate(startDate.getDate() - (index * 5)) // Stagger start dates

      const endDate = new Date(startDate)
      endDate.setDate(endDate.getDate() + membership.durationDays)

      return {
        userId: user.id,
        membershipId: membership.id,
        startDate: startDate,
        endDate: endDate,
        isActive: true,
        emergencyContact: index % 2 === 0 ? 'Jane Smith' : 'John Doe',
        emergencyPhone: '555-9999',
        medicalConditions: index === 0 ? 'None' : 'Peanut allergy',
        trainerName: index < 2 ? 'Trainer Mike' : null,
        notes: `Member since ${startDate.toLocaleDateString()}`
      }
    })
  })

  console.log(`Created ${members.count} members`)

  console.log('Membership seed completed successfully!')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
