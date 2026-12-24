import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  console.log('Starting member seed...')

  // First, ensure we have the necessary supporting data
  console.log('Checking for supporting data...')

  // Create source promotions if they don't exist
  const existingPromotions = await prisma.sourcePromotion.findMany()
  if (existingPromotions.length === 0) {
    console.log('Creating source promotions...')
    await prisma.sourcePromotion.createMany({
      data: [
        { name: 'Facebook Ad', description: 'Facebook advertisement', isActive: true },
        { name: 'Instagram Ad', description: 'Instagram advertisement', isActive: true },
        { name: 'Google Ad', description: 'Google advertisement', isActive: true },
        { name: 'Referral', description: 'Referred by existing member', isActive: true },
        { name: 'Walk-in', description: 'Walked in to the gym', isActive: true },
        { name: 'Website', description: 'Found through website', isActive: true },
        { name: 'Event', description: 'Attended gym event', isActive: true },
        { name: 'Other', description: 'Other source', isActive: true }
      ]
    })
    console.log('Created source promotions')
  } else {
    console.log('Source promotions already exist')
  }

  // Create involvement types if they don't exist
  const existingInvolvementTypes = await prisma.involvementType.findMany()
  if (existingInvolvementTypes.length === 0) {
    console.log('Creating involvement types...')
    await prisma.involvementType.createMany({
      data: [
        { name: 'Regular', description: 'Regular gym goer', isActive: true },
        { name: 'Competitive', description: 'Competitive athlete', isActive: true },
        { name: 'Casual', description: 'Casual fitness enthusiast', isActive: true },
        { name: 'Professional', description: 'Professional athlete', isActive: true },
        { name: 'Student', description: 'Student member', isActive: true },
        { name: 'Senior', description: 'Senior citizen member', isActive: true }
      ]
    })
    console.log('Created involvement types')
  } else {
    console.log('Involvement types already exist')
  }

  // Create sales representatives if they don't exist
  const existingSalesReps = await prisma.salesRepresentative.findMany()
  if (existingSalesReps.length === 0) {
    console.log('Creating sales representatives...')
    await prisma.salesRepresentative.createMany({
      data: [
        { name: 'John Smith', email: 'john.smith@burnbox.com', phone: '555-1001', isActive: true },
        { name: 'Sarah Johnson', email: 'sarah.johnson@burnbox.com', phone: '555-1002', isActive: true },
        { name: 'Mike Williams', email: 'mike.williams@burnbox.com', phone: '555-1003', isActive: true }
      ]
    })
    console.log('Created sales representatives')
  } else {
    console.log('Sales representatives already exist')
  }

  // Get or create memberships
  console.log('Getting memberships...')
  let memberships = await prisma.membership.findMany()
  if (memberships.length === 0) {
    console.log('Creating sample memberships...')
    memberships = await Promise.all([
      prisma.membership.create({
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
          isActive: true
        }
      }),
      prisma.membership.create({
        data: {
          membershipType: 'VIP',
          membershipSubtype: 'VIP_MONTH',
          price: 250,
          registrationFee: 200,
          groupSize: 1,
          groupDiscount: 0,
          finalPrice: 450,
          durationDays: 30,
          isVIP: true,
          includesElectro: false,
          includesTrainerWaiver: false,
          isActive: true
        }
      }),
      prisma.membership.create({
        data: {
          membershipType: 'THREE_MONTHS',
          membershipSubtype: 'STANDARD',
          price: 360,
          registrationFee: 550,
          groupSize: 1,
          groupDiscount: 0,
          finalPrice: 910,
          durationDays: 90,
          isVIP: false,
          includesElectro: false,
          includesTrainerWaiver: false,
          isActive: true
        }
      })
    ])
    console.log('Created sample memberships')
  }

  // Get the data we need for members
  const sourcePromotions = await prisma.sourcePromotion.findMany()
  const involvementTypes = await prisma.involvementType.findMany()
  const oneMonthMembership = memberships.find(m => m.membershipType === 'ONE_MONTH') || memberships[0]
  const vipMembership = memberships.find(m => m.membershipType === 'VIP') || memberships[1]
  const threeMonthMembership = memberships.find(m => m.membershipType === 'THREE_MONTHS') || memberships[2]

  const today = new Date()
  const thirtyDaysFromNow = new Date(today)
  thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30)
  const ninetyDaysFromNow = new Date(today)
  ninetyDaysFromNow.setDate(ninetyDaysFromNow.getDate() + 90)

  // Create sample members
  console.log('Creating sample members...')

  const memberData = [
    {
      // Member 1
      firstName: 'James',
      lastName: 'Anderson',
      email: 'james.anderson@example.com',
      dateOfBirth: new Date('1990-05-15'),
      gender: 'male',
      keyFoBOrToken: 'F001',
      portraitPhoto: null,
      cellPhone: '555-0101',
      workPhone: '555-0102',
      club: 'Main Gym',
      tags: ['regular', 'morning'],
      street: '123 Main Street',
      city: 'Los Angeles',
      postalCode: '90001',
      suburb: 'Downtown',
      sourcePromotionId: sourcePromotions.find(p => p.name === 'Referral')?.id,
      referredByMemberId: null,
      trainerName: 'Mike Johnson',
      joiningDate: today,
      occupation: 'Software Engineer',
      organization: 'Tech Corp',
      involvementTypeId: involvementTypes.find(t => t.name === 'Regular')?.id,
      emergencyContactName: 'Mary Anderson',
      emergencyContactRelationship: 'Spouse',
      emergencyContactPhone: '555-0103',
      emergencyContactEmail: 'mary.anderson@example.com',
      medicalConditions: 'None',
      notes: 'Enthusiastic about morning workouts',
      membershipId: oneMonthMembership.id,
      startDate: today,
      endDate: thirtyDaysFromNow
    },
    {
      // Member 2
      firstName: 'Sarah',
      lastName: 'Williams',
      email: 'sarah.williams@example.com',
      dateOfBirth: new Date('1988-08-22'),
      gender: 'female',
      keyFoBOrToken: 'F002',
      portraitPhoto: null,
      cellPhone: '555-0201',
      workPhone: null,
      club: 'Main Gym',
      tags: ['vip', 'evening'],
      street: '456 Oak Avenue',
      city: 'Los Angeles',
      postalCode: '90002',
      suburb: 'Westside',
      sourcePromotionId: sourcePromotions.find(p => p.name === 'Instagram Ad')?.id,
      referredByMemberId: null,
      trainerName: 'Lisa Brown',
      joiningDate: today,
      occupation: 'Marketing Manager',
      organization: 'Brand Inc',
      involvementTypeId: involvementTypes.find(t => t.name === 'Regular')?.id,
      emergencyContactName: 'Tom Williams',
      emergencyContactRelationship: 'Husband',
      emergencyContactPhone: '555-0202',
      emergencyContactEmail: 'tom.williams@example.com',
      medicalConditions: 'Mild asthma - has inhaler',
      notes: 'Prefers evening classes',
      membershipId: vipMembership.id,
      startDate: today,
      endDate: thirtyDaysFromNow
    },
    {
      // Member 3
      firstName: 'Michael',
      lastName: 'Chen',
      email: 'michael.chen@example.com',
      dateOfBirth: new Date('1995-03-10'),
      gender: 'male',
      keyFoBOrToken: 'F003',
      portraitPhoto: null,
      cellPhone: '555-0301',
      workPhone: '555-0302',
      club: 'Fort George',
      tags: ['competitive', 'weights'],
      street: '789 Pine Road',
      city: 'Los Angeles',
      postalCode: '90003',
      suburb: 'Hollywood',
      sourcePromotionId: sourcePromotions.find(p => p.name === 'Walk-in')?.id,
      referredByMemberId: null,
      trainerName: 'David Lee',
      joiningDate: today,
      occupation: 'Personal Trainer',
      organization: 'FitLife Gym',
      involvementTypeId: involvementTypes.find(t => t.name === 'Competitive')?.id,
      emergencyContactName: 'Jennifer Chen',
      emergencyContactRelationship: 'Sister',
      emergencyContactPhone: '555-0303',
      emergencyContactEmail: 'jennifer.chen@example.com',
      medicalConditions: 'None',
      notes: 'Training for competition',
      membershipId: threeMonthMembership.id,
      startDate: today,
      endDate: ninetyDaysFromNow
    },
    {
      // Member 4
      firstName: 'Emily',
      lastName: 'Rodriguez',
      email: 'emily.rodriguez@example.com',
      dateOfBirth: new Date('1992-11-28'),
      gender: 'female',
      keyFoBOrToken: 'F004',
      portraitPhoto: null,
      cellPhone: '555-0401',
      workPhone: null,
      club: 'Main Gym',
      tags: ['casual', 'weekend'],
      street: '321 Elm Street',
      city: 'Los Angeles',
      postalCode: '90004',
      suburb: 'Silver Lake',
      sourcePromotionId: sourcePromotions.find(p => p.name === 'Facebook Ad')?.id,
      referredByMemberId: null,
      trainerName: null,
      joiningDate: today,
      occupation: 'Teacher',
      organization: 'LA Unified',
      involvementTypeId: involvementTypes.find(t => t.name === 'Casual')?.id,
      emergencyContactName: 'Carlos Rodriguez',
      emergencyContactRelationship: 'Brother',
      emergencyContactPhone: '555-0402',
      emergencyContactEmail: 'carlos.rodriguez@example.com',
      medicalConditions: 'None',
      notes: 'Weekend warrior',
      membershipId: oneMonthMembership.id,
      startDate: today,
      endDate: thirtyDaysFromNow
    },
    {
      // Member 5
      firstName: 'David',
      lastName: 'Kim',
      email: 'david.kim@example.com',
      dateOfBirth: new Date('1985-07-03'),
      gender: 'male',
      keyFoBOrToken: 'F005',
      portraitPhoto: null,
      cellPhone: '555-0501',
      workPhone: '555-0502',
      club: 'Fort George',
      tags: ['regular', 'early-bird'],
      street: '654 Maple Drive',
      city: 'Los Angeles',
      postalCode: '90005',
      suburb: 'Beverly Hills',
      sourcePromotionId: sourcePromotions.find(p => p.name === 'Website')?.id,
      referredByMemberId: null,
      trainerName: 'Sarah Miller',
      joiningDate: today,
      occupation: 'Doctor',
      organization: 'Cedars Sinai',
      involvementTypeId: involvementTypes.find(t => t.name === 'Professional')?.id,
      emergencyContactName: 'Lisa Kim',
      emergencyContactRelationship: 'Wife',
      emergencyContactPhone: '555-0503',
      emergencyContactEmail: 'lisa.kim@example.com',
      medicalConditions: 'None',
      notes: 'Early morning workouts before work',
      membershipId: vipMembership.id,
      startDate: today,
      endDate: thirtyDaysFromNow
    },
    {
      // Member 6
      firstName: 'Jessica',
      lastName: 'Martinez',
      email: 'jessica.martinez@example.com',
      dateOfBirth: new Date('1998-02-14'),
      gender: 'female',
      keyFoBOrToken: 'F006',
      portraitPhoto: null,
      cellPhone: '555-0601',
      workPhone: null,
      club: 'Main Gym',
      tags: ['student', 'flexible'],
      street: '987 Cedar Lane',
      city: 'Los Angeles',
      postalCode: '90006',
      suburb: 'Santa Monica',
      sourcePromotionId: sourcePromotions.find(p => p.name === 'Event')?.id,
      referredByMemberId: null,
      trainerName: null,
      joiningDate: today,
      occupation: 'Student',
      organization: 'UCLA',
      involvementTypeId: involvementTypes.find(t => t.name === 'Student')?.id,
      emergencyContactName: 'Robert Martinez',
      emergencyContactRelationship: 'Father',
      emergencyContactPhone: '555-0602',
      emergencyContactEmail: 'robert.martinez@example.com',
      medicalConditions: 'None',
      notes: 'Flexible schedule around classes',
      membershipId: oneMonthMembership.id,
      startDate: today,
      endDate: thirtyDaysFromNow
    },
    {
      // Member 7
      firstName: 'Robert',
      lastName: 'Thompson',
      email: 'robert.thompson@example.com',
      dateOfBirth: new Date('1965-09-18'),
      gender: 'male',
      keyFoBOrToken: 'F007',
      portraitPhoto: null,
      cellPhone: '555-0701',
      workPhone: null,
      club: 'Main Gym',
      tags: ['senior', 'cardio'],
      street: '246 Birch Court',
      city: 'Los Angeles',
      postalCode: '90007',
      suburb: 'Pasadena',
      sourcePromotionId: sourcePromotions.find(p => p.name === 'Walk-in')?.id,
      referredByMemberId: null,
      trainerName: 'Dr. Susan Green',
      joiningDate: today,
      occupation: 'Retired',
      organization: null,
      involvementTypeId: involvementTypes.find(t => t.name === 'Senior')?.id,
      emergencyContactName: 'Linda Thompson',
      emergencyContactRelationship: 'Wife',
      emergencyContactPhone: '555-0702',
      emergencyContactEmail: 'linda.thompson@example.com',
      medicalConditions: 'Mild hypertension - monitored',
      notes: 'Focus on cardio and light weights',
      membershipId: oneMonthMembership.id,
      startDate: today,
      endDate: thirtyDaysFromNow
    },
    {
      // Member 8
      firstName: 'Amanda',
      lastName: 'Wilson',
      email: 'amanda.wilson@example.com',
      dateOfBirth: new Date('1993-06-25'),
      gender: 'female',
      keyFoBOrToken: 'F008',
      portraitPhoto: null,
      cellPhone: '555-0801',
      workPhone: '555-0802',
      club: 'Fort George',
      tags: ['regular', 'yoga'],
      street: '135 Willow Way',
      city: 'Los Angeles',
      postalCode: '90008',
      suburb: 'Venice',
      sourcePromotionId: sourcePromotions.find(p => p.name === 'Instagram Ad')?.id,
      referredByMemberId: null,
      trainerName: 'Emma Davis',
      joiningDate: today,
      occupation: 'Graphic Designer',
      organization: 'Creative Studio',
      involvementTypeId: involvementTypes.find(t => t.name === 'Regular')?.id,
      emergencyContactName: 'Mark Wilson',
      emergencyContactRelationship: 'Husband',
      emergencyContactPhone: '555-0803',
      emergencyContactEmail: 'mark.wilson@example.com',
      medicalConditions: 'None',
      notes: 'Enjoys yoga and pilates classes',
      membershipId: threeMonthMembership.id,
      startDate: today,
      endDate: ninetyDaysFromNow
    }
  ]

  for (const data of memberData) {
    try {
      // Check if member with this email already exists
      const existingMember = await prisma.member.findFirst({
        where: { email: data.email }
      })

      if (existingMember) {
        console.log(`Member with email ${data.email} already exists, skipping...`)
        continue
      }

      // Determine if this member should have portal access
      // First 4 members with portal access, last 4 without for demonstration
      const index = memberData.indexOf(data)
      const hasPortalAccess = index < 4
      let userId: string | undefined = undefined

      if (hasPortalAccess) {
        // Create user account for portal access with a default password
        const hashedPassword = await bcrypt.hash('password123', 10)
        const user = await prisma.user.create({
          data: {
            email: data.email,
            name: `${data.firstName} ${data.lastName}`,
            phone: data.cellPhone,
            image: data.portraitPhoto,
            password: hashedPassword,
            role: 'MEMBER',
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
          hasPortalAccess,
          firstName: data.firstName,
          lastName: data.lastName,
          dateOfBirth: data.dateOfBirth,
          gender: data.gender,
          keyFoBOrToken: data.keyFoBOrToken,
          portraitPhoto: data.portraitPhoto,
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
          referredByMemberId: data.referredByMemberId,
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

      console.log(`Created member: ${data.firstName} ${data.lastName} (Portal Access: ${hasPortalAccess}${hasPortalAccess ? ', Password: password123' : ''})`)
    } catch (error) {
      console.error(`Error creating member ${data.firstName} ${data.lastName}:`, error)
    }
  }

  console.log('Member seed completed!')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
