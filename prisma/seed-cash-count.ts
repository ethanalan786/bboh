import { PrismaClient } from '@prisma/client'
import { format, subDays } from 'date-fns'

const prisma = new PrismaClient()

async function main() {
  console.log('Seeding cash count data...')

  // Get a user to associate with the cash counts
  const user = await prisma.user.findFirst({
    where: { role: 'ADMIN' }
  })

  if (!user) {
    console.error('No admin user found. Please create a user first.')
    return
  }

  // Sample cash count data for the last 7 days
  const sampleData = [
    {
      date: new Date(),
      counts: {
        '100': 3,
        '50': 2,
        '20': 1,
        '10': 2,
        '5': 1,
        '1': 3,
        '0.25': 1
      },
      total: 448.40,
      isCashCounted: true
    },
    {
      date: subDays(new Date(), 1),
      counts: {
        '100': 2,
        '50': 3,
        '20': 2,
        '10': 1,
        '5': 2,
        '1': 5,
        '0.25': 2
      },
      total: 512.75,
      isCashCounted: true
    },
    {
      date: subDays(new Date(), 2),
      counts: {
        '100': 4,
        '50': 1,
        '20': 3,
        '10': 3,
        '5': 1,
        '1': 2,
        '0.25': 1
      },
      total: 623.50,
      isCashCounted: true
    },
    {
      date: subDays(new Date(), 3),
      counts: {
        '100': 1,
        '50': 2,
        '20': 2,
        '10': 1,
        '5': 3,
        '1': 4,
        '0.25': 3
      },
      total: 285.25,
      isCashCounted: true
    },
    {
      date: subDays(new Date(), 4),
      counts: {
        '100': 3,
        '50': 2,
        '20': 1,
        '10': 2,
        '5': 2,
        '1': 3,
        '0.25': 2
      },
      total: 453.50,
      isCashCounted: true
    },
    {
      date: subDays(new Date(), 5),
      counts: {
        '100': 2,
        '50': 3,
        '20': 2,
        '10': 2,
        '5': 1,
        '1': 4,
        '0.25': 1
      },
      total: 485.25,
      isCashCounted: true
    },
    {
      date: subDays(new Date(), 6),
      counts: {
        '100': 3,
        '50': 1,
        '20': 3,
        '10': 1,
        '5': 2,
        '1': 2,
        '0.25': 2
      },
      total: 423.50,
      isCashCounted: true
    }
  ]

  for (const data of sampleData) {
    // Set time to start of day to avoid timezone issues
    const dateStart = new Date(data.date)
    dateStart.setHours(0, 0, 0, 0)
    const dateEnd = new Date(data.date)
    dateEnd.setHours(23, 59, 59, 999)

    // Check if cash count already exists for this date
    const existing = await prisma.cashCount.findFirst({
      where: {
        date: {
          gte: dateStart,
          lte: dateEnd
        }
      }
    })

    if (existing) {
      console.log(`Cash count already exists for ${format(dateStart, 'yyyy-MM-dd')}, skipping...`)
      continue
    }

    await prisma.cashCount.create({
      data: {
        date: dateStart,
        counts: data.counts,
        total: data.total,
        isCashCounted: data.isCashCounted,
        userId: user.id
      }
    })

    console.log(`Created cash count for ${format(dateStart, 'yyyy-MM-dd')}: ${data.total}`)
  }

  console.log('Cash count seeding completed!')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
