import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log('Updating existing members with portal access settings...')

  // Get all members
  const members = await prisma.member.findMany()

  console.log(`Found ${members.length} members`)

  for (const member of members) {
    try {
      // If member has a user, set hasPortalAccess to true
      // If member has no user, set hasPortalAccess to false
      const hasPortalAccess = !!member.userId

      // Update member
      await prisma.member.update({
        where: { id: member.id },
        data: { hasPortalAccess }
      })

      console.log(`Updated ${member.firstName} ${member.lastName}: hasPortalAccess=${hasPortalAccess}`)
    } catch (error) {
      console.error(`Error updating member ${member.firstName} ${member.lastName}:`, error)
    }
  }

  console.log('Update completed!')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
