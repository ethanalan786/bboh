import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log('Starting attendance seed...')

  // Get existing members
  const members = await prisma.member.findMany({
    include: {
      user: true
    }
  })

  console.log(`Found ${members.length} members`)

  if (members.length === 0) {
    console.log('No members found. Please seed members first.')
    return
  }

  // Clear existing check-ins
  console.log('Clearing existing check-ins...')
  await prisma.checkIn.deleteMany()

  // Generate sample check-ins for the last 30 days
  const checkIns: any[] = []
  const now = new Date()
  const locations = ['main', 'fort_george']

  for (const member of members) {
    // Generate 3-7 check-ins per member over the last 30 days
    const numCheckIns = Math.floor(Math.random() * 5) + 3

    for (let i = 0; i < numCheckIns; i++) {
      // Random date within last 30 days
      const daysAgo = Math.floor(Math.random() * 30)
      const checkInDate = new Date(now)
      checkInDate.setDate(checkInDate.getDate() - daysAgo)

      // Random time between 6 AM and 10 PM
      const hours = Math.floor(Math.random() * 16) + 6
      const minutes = Math.floor(Math.random() * 60)
      checkInDate.setHours(hours, minutes, 0, 0)

      // Random duration between 30 minutes and 3 hours
      const durationMinutes = Math.floor(Math.random() * 150) + 30
      const checkOutDate = new Date(checkInDate)
      checkOutDate.setMinutes(checkOutDate.getMinutes() + durationMinutes)

      // Random location
      const location = locations[Math.floor(Math.random() * locations.length)]

      checkIns.push({
        memberId: member.id,
        checkInTime: checkInDate,
        checkOutTime: checkOutDate,
        location: location,
        notes: i % 3 === 0 ? 'Regular workout session' : null
      })
    }
  }

  // Create check-ins
  console.log(`Creating ${checkIns.length} check-ins...`)
  await prisma.checkIn.createMany({
    data: checkIns
  })

  console.log(`Created ${checkIns.length} check-ins successfully!`)

  // Summary
  const totalCheckIns = await prisma.checkIn.count()
  console.log(`Total check-ins in database: ${totalCheckIns}`)
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
