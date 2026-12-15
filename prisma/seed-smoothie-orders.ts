import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log('Starting smoothie orders seed...')

  // Get existing members and recipes
  const members = await prisma.member.findMany({
    include: {
      user: true
    }
  })

  const recipes = await prisma.recipe.findMany()

  console.log(`Found ${members.length} members and ${recipes.length} recipes`)

  if (members.length === 0 || recipes.length === 0) {
    console.log('No members or recipes found. Please seed them first.')
    return
  }

  // Clear existing smoothie orders
  console.log('Clearing existing smoothie orders...')
  await prisma.smoothieOrder.deleteMany()

  // Generate sample smoothie orders for the last 30 days
  const orders: any[] = []
  const statuses = ['PENDING', 'PREPARING', 'READY', 'COMPLETED']
  const now = new Date()

  for (const member of members) {
    // Generate 2-5 orders per member over the last 30 days
    const numOrders = Math.floor(Math.random() * 4) + 2

    for (let i = 0; i < numOrders; i++) {
      // Random date within last 30 days
      const daysAgo = Math.floor(Math.random() * 30)
      const orderDate = new Date(now)
      orderDate.setDate(orderDate.getDate() - daysAgo)

      // Random time between 8 AM and 8 PM
      const hours = Math.floor(Math.random() * 12) + 8
      const minutes = Math.floor(Math.random() * 60)
      orderDate.setHours(hours, minutes, 0, 0)

      // Random recipe
      const recipe = recipes[Math.floor(Math.random() * recipes.length)]

      // Random quantity (1-3)
      const quantity = Math.floor(Math.random() * 3) + 1

      // Random status (mostly completed)
      const status = Math.random() > 0.2 ? 'COMPLETED' : statuses[Math.floor(Math.random() * statuses.length)]

      orders.push({
        memberId: member.id,
        recipeId: recipe.id,
        recipeName: recipe.name,
        quantity: quantity,
        price: recipe.sellingPrice * quantity,
        orderDate: orderDate,
        status: status,
        notes: i % 4 === 0 ? 'Extra ice please' : null
      })
    }
  }

  // Create orders
  console.log(`Creating ${orders.length} smoothie orders...`)
  await prisma.smoothieOrder.createMany({
    data: orders
  })

  console.log(`Created ${orders.length} smoothie orders successfully!`)

  // Summary
  const totalOrders = await prisma.smoothieOrder.count()
  console.log(`Total smoothie orders in database: ${totalOrders}`)
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
