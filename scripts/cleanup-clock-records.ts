import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function cleanupClockRecords() {
  try {
    const userId = '6b194efa691356ac294d2e5d' // Your user ID

    // Get all clock records for this user (without the clockOut filter since it's not working)
    const allRecords = await prisma.clockRecord.findMany({
      where: { userId },
      orderBy: { clockIn: 'desc' }
    })

    console.log(`Found ${allRecords.length} total records`)

    // Manually filter for records with null clockOut
    const recordsWithNullClockOut = allRecords.filter(r => r.clockOut === null || r.clockOut === undefined)
    console.log(`Found ${recordsWithNullClockOut.length} records with clockOut: null`)

    if (recordsWithNullClockOut.length <= 1) {
      console.log('No cleanup needed')
      return
    }

    // Keep the most recent one, clock out all others
    const toClockOut = recordsWithNullClockOut.slice(1) // Skip the first (most recent)

    console.log(`Clocking out ${toClockOut.length} old records...`)

    for (const record of toClockOut) {
      await prisma.clockRecord.update({
        where: { id: record.id },
        data: {
          clockOut: record.clockIn, // Clock out immediately after clock in
          totalWorkedHours: 0,
          totalBreakHours: 0
        }
      })
      console.log(`Clocked out record ${record.id}`)
    }

    console.log('Cleanup complete')
  } catch (error) {
    console.error('Error:', error)
  } finally {
    await prisma.$disconnect()
  }
}

cleanupClockRecords()
