import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log('Seeding additional membership expiry data...')

  const today = new Date()
  today.setHours(0, 0, 0, 0)

  // Get existing membership types
  const memberships = await prisma.membership.findMany({
    where: { isActive: true }
  })

  if (memberships.length === 0) {
    console.log('No membership types found. Please run seed-membership-expiry.ts first.')
    return
  }

  const membership = memberships[0]

  // Calculate dates for different expiry periods
  const expiredDates = [
    new Date(today.getTime() - 1 * 24 * 60 * 60 * 1000), // 1 day ago
    new Date(today.getTime() - 3 * 24 * 60 * 60 * 1000), // 3 days ago
    new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000), // 7 days ago
    new Date(today.getTime() - 14 * 24 * 60 * 60 * 1000), // 14 days ago
  ]

  const expiring7Days = [
    new Date(today.getTime() + 1 * 24 * 60 * 60 * 1000), // 1 day
    new Date(today.getTime() + 3 * 24 * 60 * 60 * 1000), // 3 days
    new Date(today.getTime() + 5 * 24 * 60 * 60 * 1000), // 5 days
    new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000), // 7 days
  ]

  const expiring15Days = [
    new Date(today.getTime() + 8 * 24 * 60 * 60 * 1000), // 8 days
    new Date(today.getTime() + 10 * 24 * 60 * 60 * 1000), // 10 days
    new Date(today.getTime() + 12 * 24 * 60 * 60 * 1000), // 12 days
    new Date(today.getTime() + 15 * 24 * 60 * 60 * 1000), // 15 days
  ]

  const expiring30Days = [
    new Date(today.getTime() + 16 * 24 * 60 * 60 * 1000), // 16 days
    new Date(today.getTime() + 20 * 24 * 60 * 60 * 1000), // 20 days
    new Date(today.getTime() + 25 * 24 * 60 * 60 * 1000), // 25 days
    new Date(today.getTime() + 30 * 24 * 60 * 60 * 1000), // 30 days
  ]

  // Generate sample members
  const firstNames = ['James', 'Mary', 'Robert', 'Patricia', 'John', 'Jennifer', 'Michael', 'Linda', 'David', 'Elizabeth', 'William', 'Barbara', 'Richard', 'Susan', 'Joseph', 'Jessica', 'Thomas', 'Sarah', 'Charles', 'Karen']
  const lastNames = ['Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis', 'Rodriguez', 'Martinez', 'Hernandez', 'Lopez', 'Gonzalez', 'Wilson', 'Anderson', 'Thomas', 'Taylor', 'Moore', 'Jackson', 'Martin']

  let memberCount = 0

  // Create expired members
  for (let i = 0; i < expiredDates.length; i++) {
    const firstName = firstNames[Math.floor(Math.random() * firstNames.length)]
    const lastName = lastNames[Math.floor(Math.random() * lastNames.length)]
    const email = `${firstName.toLowerCase()}.${lastName.toLowerCase()}.expired${i}@example.com`

    const existing = await prisma.member.findFirst({ where: { email } })
    if (existing) continue

    const startDate = new Date(expiredDates[i])
    startDate.setDate(startDate.getDate() - 30)

    await prisma.member.create({
      data: {
        membershipId: membership.id,
        startDate,
        endDate: expiredDates[i],
        isActive: false,
        hasPortalAccess: false,
        firstName,
        lastName,
        email,
        cellPhone: `+1-555-${String(1000 + memberCount).slice(1)}`,
        joiningDate: startDate,
        gender: 'Prefer not to say'
      }
    })

    console.log(`Created expired member: ${firstName} ${lastName}`)
    memberCount++
  }

  // Create members expiring in 7 days
  for (let i = 0; i < expiring7Days.length; i++) {
    const firstName = firstNames[Math.floor(Math.random() * firstNames.length)]
    const lastName = lastNames[Math.floor(Math.random() * lastNames.length)]
    const email = `${firstName.toLowerCase()}.${lastName.toLowerCase()}.7days${i}@example.com`

    const existing = await prisma.member.findFirst({ where: { email } })
    if (existing) continue

    const startDate = new Date(expiring7Days[i])
    startDate.setDate(startDate.getDate() - 30)

    await prisma.member.create({
      data: {
        membershipId: membership.id,
        startDate,
        endDate: expiring7Days[i],
        isActive: true,
        hasPortalAccess: false,
        firstName,
        lastName,
        email,
        cellPhone: `+1-555-${String(2000 + memberCount).slice(1)}`,
        joiningDate: startDate,
        gender: 'Prefer not to say'
      }
    })

    console.log(`Created member expiring in 7 days: ${firstName} ${lastName}`)
    memberCount++
  }

  // Create members expiring in 15 days
  for (let i = 0; i < expiring15Days.length; i++) {
    const firstName = firstNames[Math.floor(Math.random() * firstNames.length)]
    const lastName = lastNames[Math.floor(Math.random() * lastNames.length)]
    const email = `${firstName.toLowerCase()}.${lastName.toLowerCase()}.15days${i}@example.com`

    const existing = await prisma.member.findFirst({ where: { email } })
    if (existing) continue

    const startDate = new Date(expiring15Days[i])
    startDate.setDate(startDate.getDate() - 30)

    await prisma.member.create({
      data: {
        membershipId: membership.id,
        startDate,
        endDate: expiring15Days[i],
        isActive: true,
        hasPortalAccess: false,
        firstName,
        lastName,
        email,
        cellPhone: `+1-555-${String(3000 + memberCount).slice(1)}`,
        joiningDate: startDate,
        gender: 'Prefer not to say'
      }
    })

    console.log(`Created member expiring in 15 days: ${firstName} ${lastName}`)
    memberCount++
  }

  // Create members expiring in 30 days
  for (let i = 0; i < expiring30Days.length; i++) {
    const firstName = firstNames[Math.floor(Math.random() * firstNames.length)]
    const lastName = lastNames[Math.floor(Math.random() * lastNames.length)]
    const email = `${firstName.toLowerCase()}.${lastName.toLowerCase()}.30days${i}@example.com`

    const existing = await prisma.member.findFirst({ where: { email } })
    if (existing) continue

    const startDate = new Date(expiring30Days[i])
    startDate.setDate(startDate.getDate() - 30)

    await prisma.member.create({
      data: {
        membershipId: membership.id,
        startDate,
        endDate: expiring30Days[i],
        isActive: true,
        hasPortalAccess: false,
        firstName,
        lastName,
        email,
        cellPhone: `+1-555-${String(4000 + memberCount).slice(1)}`,
        joiningDate: startDate,
        gender: 'Prefer not to say'
      }
    })

    console.log(`Created member expiring in 30 days: ${firstName} ${lastName}`)
    memberCount++
  }

  console.log(`Additional ${memberCount} sample members created successfully!`)
}

main()
  .catch((e) => {
    console.error('Error seeding data:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
