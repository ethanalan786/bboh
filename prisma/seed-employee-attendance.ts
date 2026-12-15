import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log('Starting employee attendance seed...')

  // Get existing employees (non-CUSTOMER roles)
  const employees = await prisma.user.findMany({
    where: {
      role: {
        in: ['ADMIN', 'FRONT_DESK', 'INVENTORY']
      }
    },
    select: {
      id: true,
      name: true,
      email: true,
      role: true
    }
  })

  console.log(`Found ${employees.length} employees`)

  if (employees.length === 0) {
    console.log('No employees found. Please seed users first.')
    return
  }

  // Clear existing clock records and breaks
  console.log('Clearing existing clock records...')
  await prisma.breakRecord.deleteMany()
  await prisma.clockRecord.deleteMany()

  // Generate sample clock records for the last 7 days
  const clockRecords: any[] = []
  const breakRecords: any[] = []
  const now = new Date()

  for (const employee of employees) {
    // Generate 3-5 shifts per employee over the last 7 days
    const numShifts = Math.floor(Math.random() * 3) + 3

    for (let i = 0; i < numShifts; i++) {
      // Random date within last 7 days
      const daysAgo = Math.floor(Math.random() * 7)
      const shiftDate = new Date(now)
      shiftDate.setDate(shiftDate.getDate() - daysAgo)

      // Random shift start time between 8 AM and 10 AM
      const startHour = Math.floor(Math.random() * 3) + 8
      const startMinute = Math.floor(Math.random() * 60)
      shiftDate.setHours(startHour, startMinute, 0, 0)

      // Random shift duration between 6 and 9 hours
      const durationHours = Math.floor(Math.random() * 4) + 6
      const shiftEndDate = new Date(shiftDate)
      shiftEndDate.setHours(shiftEndDate.getHours() + durationHours)

      // Check if late (after 9 AM)
      const isLate = startHour > 9 || (startHour === 9 && startMinute > 0)

      // Calculate worked hours
      const totalWorkedHours = durationHours

      // Generate 0-2 breaks per shift
      const numBreaks = Math.floor(Math.random() * 3)
      let totalBreakHours = 0

      for (let j = 0; j < numBreaks; j++) {
        // Break start 2-4 hours after shift start
        const breakStartOffset = 2 + Math.random() * 2
        const breakStart = new Date(shiftDate)
        breakStart.setHours(breakStart.getHours() + breakStartOffset)

        // Break duration 15-30 minutes
        const breakDurationMinutes = Math.floor(Math.random() * 16) + 15
        const breakEnd = new Date(breakStart)
        breakEnd.setMinutes(breakEnd.getMinutes() + breakDurationMinutes)

        const breakDurationHours = breakDurationMinutes / 60
        totalBreakHours += breakDurationHours

        breakRecords.push({
          clockRecordId: '', // Will be set after creating clock record
          breakStart: breakStart,
          breakEnd: breakEnd,
          duration: breakDurationHours,
          notes: j === 0 ? 'Lunch break' : 'Short break'
        })
      }

      // Adjust worked hours by subtracting break time
      const adjustedWorkedHours = totalWorkedHours - totalBreakHours

      clockRecords.push({
        userId: employee.id,
        clockIn: shiftDate,
        clockOut: shiftEndDate,
        isLate: isLate,
        totalWorkedHours: parseFloat(adjustedWorkedHours.toFixed(2)),
        totalBreakHours: parseFloat(totalBreakHours.toFixed(2)),
        manualAdjustment: false,
        notes: i % 2 === 0 ? 'Regular shift' : null
      })
    }
  }

  // Create clock records
  console.log(`Creating ${clockRecords.length} clock records...`)
  const createdRecords = await prisma.clockRecord.createMany({
    data: clockRecords
  })

  // Get the created clock records to link breaks
  const allClockRecords = await prisma.clockRecord.findMany({
    orderBy: { clockIn: 'desc' }
  })

  // Link breaks to clock records
  console.log(`Creating ${breakRecords.length} break records...`)
  let breakIndex = 0
  for (const clockRecord of allClockRecords) {
    // Determine how many breaks this record should have
    const numBreaksForRecord = Math.floor(Math.random() * 3)
    
    for (let i = 0; i < numBreaksForRecord && breakIndex < breakRecords.length; i++) {
      const breakData = breakRecords[breakIndex]
      breakData.clockRecordId = clockRecord.id
      await prisma.breakRecord.create({
        data: breakData
      })
      breakIndex++
    }
  }

  console.log(`Created ${createdRecords.count} clock records and ${breakIndex} break records successfully!`)

  // Summary
  const totalClockRecords = await prisma.clockRecord.count()
  const totalBreaks = await prisma.breakRecord.count()
  console.log(`Total clock records in database: ${totalClockRecords}`)
  console.log(`Total break records in database: ${totalBreaks}`)
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
