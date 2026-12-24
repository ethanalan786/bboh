import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  console.log('Starting new member seed...')

  // Get supporting data
  const sourcePromotions = await prisma.sourcePromotion.findMany()
  const involvementTypes = await prisma.involvementType.findMany()
  const memberships = await prisma.membership.findMany()

  if (memberships.length === 0) {
    console.log('No memberships found. Please create memberships first.')
    return
  }

  const oneMonthMembership = memberships.find(m => m.membershipType === 'ONE_MONTH') || memberships[0]
  const vipMembership = memberships.find(m => m.membershipType === 'VIP') || memberships[1]

  const today = new Date()
  const thirtyDaysFromNow = new Date(today)
  thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30)

  // New sample members - mix of with and without portal access
  const newMemberData = [
    {
      // Member WITH portal access
      firstName: 'Alex',
      lastName: 'Turner',
      email: 'alex.turner@example.com',
      dateOfBirth: new Date('1991-04-12'),
      gender: 'male',
      keyFoBOrToken: 'F009',
      cellPhone: '555-0901',
      workPhone: null,
      club: 'Main Gym',
      tags: ['new', 'evening'],
      street: '111 New Street',
      city: 'Los Angeles',
      postalCode: '90009',
      suburb: 'Downtown',
      sourcePromotionId: sourcePromotions.find(p => p.name === 'Website')?.id,
      trainerName: 'Coach Mike',
      joiningDate: today,
      occupation: 'Architect',
      organization: 'Design Firm',
      involvementTypeId: involvementTypes.find(t => t.name === 'Regular')?.id,
      emergencyContactName: 'Susan Turner',
      emergencyContactRelationship: 'Sister',
      emergencyContactPhone: '555-0902',
      emergencyContactEmail: 'susan.turner@example.com',
      medicalConditions: 'None',
      notes: 'New member interested in strength training',
      membershipId: oneMonthMembership.id,
      startDate: today,
      endDate: thirtyDaysFromNow,
      hasPortalAccess: true
    },
    {
      // Member WITHOUT portal access
      firstName: 'Maria',
      lastName: 'Garcia',
      email: 'maria.garcia@example.com',
      dateOfBirth: new Date('1987-09-30'),
      gender: 'female',
      keyFoBOrToken: 'F010',
      cellPhone: '555-1001',
      workPhone: '555-1002',
      club: 'Fort George',
      tags: ['new', 'morning'],
      street: '222 Oak Lane',
      city: 'Los Angeles',
      postalCode: '90010',
      suburb: 'Westside',
      sourcePromotionId: sourcePromotions.find(p => p.name === 'Walk-in')?.id,
      trainerName: null,
      joiningDate: today,
      occupation: 'Nurse',
      organization: 'City Hospital',
      involvementTypeId: involvementTypes.find(t => t.name === 'Casual')?.id,
      emergencyContactName: 'Carlos Garcia',
      emergencyContactRelationship: 'Husband',
      emergencyContactPhone: '555-1003',
      emergencyContactEmail: 'carlos.garcia@example.com',
      medicalConditions: 'None',
      notes: 'Prefers morning workouts before shift',
      membershipId: oneMonthMembership.id,
      startDate: today,
      endDate: thirtyDaysFromNow,
      hasPortalAccess: false
    },
    {
      // Member WITH portal access (VIP)
      firstName: 'Chris',
      lastName: 'Johnson',
      email: 'chris.johnson@example.com',
      dateOfBirth: new Date('1994-01-20'),
      gender: 'male',
      keyFoBOrToken: 'F011',
      cellPhone: '555-1101',
      workPhone: null,
      club: 'Main Gym',
      tags: ['vip', 'competitive'],
      street: '333 Pine Avenue',
      city: 'Los Angeles',
      postalCode: '90011',
      suburb: 'Hollywood',
      sourcePromotionId: sourcePromotions.find(p => p.name === 'Referral')?.id,
      trainerName: 'David Lee',
      joiningDate: today,
      occupation: 'Software Developer',
      organization: 'Tech Startup',
      involvementTypeId: involvementTypes.find(t => t.name === 'Competitive')?.id,
      emergencyContactName: 'Lisa Johnson',
      emergencyContactRelationship: 'Wife',
      emergencyContactPhone: '555-1102',
      emergencyContactEmail: 'lisa.johnson@example.com',
      medicalConditions: 'None',
      notes: 'Training for triathlon',
      membershipId: vipMembership.id,
      startDate: today,
      endDate: thirtyDaysFromNow,
      hasPortalAccess: true
    },
    {
      // Member WITHOUT portal access
      firstName: 'Sophie',
      lastName: 'Lee',
      email: 'sophie.lee@example.com',
      dateOfBirth: new Date('1996-06-15'),
      gender: 'female',
      keyFoBOrToken: 'F012',
      cellPhone: '555-1201',
      workPhone: null,
      club: 'Fort George',
      tags: ['new', 'yoga'],
      street: '444 Maple Drive',
      city: 'Los Angeles',
      postalCode: '90012',
      suburb: 'Venice',
      sourcePromotionId: sourcePromotions.find(p => p.name === 'Instagram Ad')?.id,
      trainerName: 'Emma Davis',
      joiningDate: today,
      occupation: 'Student',
      organization: 'USC',
      involvementTypeId: involvementTypes.find(t => t.name === 'Student')?.id,
      emergencyContactName: 'Kevin Lee',
      emergencyContactRelationship: 'Brother',
      emergencyContactPhone: '555-1202',
      emergencyContactEmail: 'kevin.lee@example.com',
      medicalConditions: 'None',
      notes: 'Interested in yoga and fitness classes',
      membershipId: oneMonthMembership.id,
      startDate: today,
      endDate: thirtyDaysFromNow,
      hasPortalAccess: false
    }
  ]

  for (const data of newMemberData) {
    try {
      // Check if member with this email already exists
      const existingMember = await prisma.member.findFirst({
        where: { email: data.email }
      })

      if (existingMember) {
        console.log(`Member with email ${data.email} already exists, skipping...`)
        continue
      }

      let userId: string | undefined = undefined

      if (data.hasPortalAccess) {
        // Create user account for portal access with a default password
        const hashedPassword = await bcrypt.hash('password123', 10)
        const user = await prisma.user.create({
          data: {
            email: data.email,
            name: `${data.firstName} ${data.lastName}`,
            phone: data.cellPhone,
            role: 'MEMBER',
            password: hashedPassword,
            isActive: true
          }
        })
        userId = user.id
      }

      // Create member
      await prisma.member.create({
        data: {
          userId,
          membershipId: data.membershipId,
          startDate: data.startDate,
          endDate: data.endDate,
          isActive: true,
          hasPortalAccess: data.hasPortalAccess,
          firstName: data.firstName,
          lastName: data.lastName,
          dateOfBirth: data.dateOfBirth,
          gender: data.gender,
          keyFoBOrToken: data.keyFoBOrToken,
          email: data.email,
          cellPhone: data.cellPhone,
          workPhone: data.workPhone,
          club: data.club,
          tags: data.tags,
          street: data.street,
          city: data.city,
          postalCode: data.postalCode,
          suburb: data.suburb,
          sourcePromotionId: data.sourcePromotionId,
          trainerName: data.trainerName,
          joiningDate: data.joiningDate,
          occupation: data.occupation,
          organization: data.organization,
          involvementTypeId: data.involvementTypeId,
          emergencyContactName: data.emergencyContactName,
          emergencyContactRelationship: data.emergencyContactRelationship,
          emergencyContactPhone: data.emergencyContactPhone,
          emergencyContactEmail: data.emergencyContactEmail,
          medicalConditions: data.medicalConditions,
          notes: data.notes
        }
      })

      console.log(`Created member: ${data.firstName} ${data.lastName} (Portal Access: ${data.hasPortalAccess}${data.hasPortalAccess ? ', Password: password123' : ''})`)
    } catch (error) {
      console.error(`Error creating member ${data.firstName} ${data.lastName}:`, error)
    }
  }

  console.log('New member seed completed!')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
