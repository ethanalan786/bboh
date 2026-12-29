import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log('Seeding sample membership expiry data...')

  const today = new Date()
  today.setHours(0, 0, 0, 0)

  // Get or create a membership type
  let membership = await prisma.membership.findFirst({
    where: { membershipType: 'ONE_MONTH' }
  })

  if (!membership) {
    membership = await prisma.membership.create({
      data: {
        membershipType: 'ONE_MONTH',
        membershipSubtype: 'STANDARD',
        price: 120,
        registrationFee: 200,
        groupSize: 1,
        groupDiscount: 0,
        finalPrice: 320,
        durationDays: 30,
        isVIP: false,
        includesElectro: false,
        includesTrainerWaiver: false,
        notes: 'Sample membership for testing'
      }
    })
    console.log('Created sample membership type')
  }

  // Calculate dates
  const expiredDate = new Date(today)
  expiredDate.setDate(today.getDate() - 5)

  const expiringIn7Days = new Date(today)
  expiringIn7Days.setDate(today.getDate() + 7)

  const expiringIn15Days = new Date(today)
  expiringIn15Days.setDate(today.getDate() + 15)

  const expiringIn30Days = new Date(today)
  expiringIn30Days.setDate(today.getDate() + 30)

  const activeFuture = new Date(today)
  activeFuture.setDate(today.getDate() + 60)

  // Sample members with different expiry dates
  const sampleMembers = [
    {
      firstName: 'John',
      lastName: 'Smith',
      email: 'john.smith@example.com',
      cellPhone: '+1-555-0101',
      endDate: expiredDate,
      status: 'Expired',
      membershipId: membership.id
    },
    {
      firstName: 'Sarah',
      lastName: 'Johnson',
      email: 'sarah.johnson@example.com',
      cellPhone: '+1-555-0102',
      endDate: new Date(today),
      status: 'Expiring Today',
      membershipId: membership.id
    },
    {
      firstName: 'Mike',
      lastName: 'Williams',
      email: 'mike.williams@example.com',
      cellPhone: '+1-555-0103',
      endDate: expiringIn7Days,
      status: 'Expiring in 7 Days',
      membershipId: membership.id
    },
    {
      firstName: 'Emily',
      lastName: 'Brown',
      email: 'emily.brown@example.com',
      cellPhone: '+1-555-0104',
      endDate: expiringIn7Days,
      status: 'Expiring in 7 Days',
      membershipId: membership.id
    },
    {
      firstName: 'David',
      lastName: 'Davis',
      email: 'david.davis@example.com',
      cellPhone: '+1-555-0105',
      endDate: expiringIn15Days,
      status: 'Expiring in 15 Days',
      membershipId: membership.id
    },
    {
      firstName: 'Jessica',
      lastName: 'Miller',
      email: 'jessica.miller@example.com',
      cellPhone: '+1-555-0106',
      endDate: expiringIn15Days,
      status: 'Expiring in 15 Days',
      membershipId: membership.id
    },
    {
      firstName: 'Robert',
      lastName: 'Wilson',
      email: 'robert.wilson@example.com',
      cellPhone: '+1-555-0107',
      endDate: expiringIn30Days,
      status: 'Expiring in 30 Days',
      membershipId: membership.id
    },
    {
      firstName: 'Amanda',
      lastName: 'Moore',
      email: 'amanda.moore@example.com',
      cellPhone: '+1-555-0108',
      endDate: expiringIn30Days,
      status: 'Expiring in 30 Days',
      membershipId: membership.id
    },
    {
      firstName: 'Christopher',
      lastName: 'Taylor',
      email: 'christopher.taylor@example.com',
      cellPhone: '+1-555-0109',
      endDate: expiringIn30Days,
      status: 'Expiring in 30 Days',
      membershipId: membership.id
    },
    {
      firstName: 'Ashley',
      lastName: 'Anderson',
      email: 'ashley.anderson@example.com',
      cellPhone: '+1-555-0110',
      endDate: activeFuture,
      status: 'Active (Future)',
      membershipId: membership.id
    }
  ]

  for (const memberData of sampleMembers) {
    // Check if member already exists
    const existing = await prisma.member.findFirst({
      where: { email: memberData.email }
    })

    if (existing) {
      console.log(`Member ${memberData.email} already exists, skipping...`)
      continue
    }

    const startDate = new Date(memberData.endDate)
    startDate.setDate(startDate.getDate() - 30)

    await prisma.member.create({
      data: {
        membershipId: memberData.membershipId,
        startDate,
        endDate: memberData.endDate,
        isActive: memberData.status !== 'Expired',
        hasPortalAccess: false,
        firstName: memberData.firstName,
        lastName: memberData.lastName,
        email: memberData.email,
        cellPhone: memberData.cellPhone,
        joiningDate: startDate,
        gender: 'Prefer not to say'
      }
    })

    console.log(`Created sample member: ${memberData.firstName} ${memberData.lastName} (${memberData.status})`)
  }

  console.log('Sample membership expiry data seeded successfully!')
}

main()
  .catch((e) => {
    console.error('Error seeding data:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
