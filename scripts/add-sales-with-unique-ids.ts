import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log('Adding Bistro sales with unique IDs...')

  const bistroProductList = await prisma.bistroProduct.findMany()
  const bistroCustomerList = await prisma.bistroCustomer.findMany()
  const adminUsers = await prisma.user.findMany({ where: { role: 'ADMIN' } })

  if (bistroProductList.length === 0) {
    console.log('No Bistro products found.')
    return
  }

  // Add more Bistro Sales
  console.log('Adding Bistro sales...')
  const salesToAdd = 50
  let createdCount = 0
  const now = new Date()

  for (let i = 0; i < salesToAdd; i++) {
    const product = bistroProductList[Math.floor(Math.random() * bistroProductList.length)]
    const customer = bistroCustomerList[Math.floor(Math.random() * bistroCustomerList.length)]
    const user = adminUsers[Math.floor(Math.random() * adminUsers.length)]
    const paymentMethods = ['CASH', 'CARD', 'SQUARE']
    const paymentMethod = paymentMethods[Math.floor(Math.random() * paymentMethods.length)]

    const quantity = Math.floor(Math.random() * 3) + 1
    const unitPrice = product.sellingPrice
    const totalAmount = unitPrice * quantity
    const saleDate = new Date(now.getTime() - Math.random() * 30 * 24 * 60 * 60 * 1000)
    const uniqueSquareId = `SQ-${Date.now()}-${i}-${Math.random().toString(36).substring(2, 8).toUpperCase()}`

    try {
      await prisma.bistroSale.create({
        data: {
          productId: product.id,
          customerId: customer.id,
          userId: user.id,
          userName: user.name,
          quantity,
          unitPrice,
          lineTotal: totalAmount,
          totalAmount,
          paymentMethod,
          saleDate,
          orderId: `ORD-${Date.now()}-${i}`,
          squareOrderId: uniqueSquareId, // Always provide a unique ID
          squareLocationId: 'LOC-001',
        }
      })
      createdCount++
    } catch (error) {
      console.log(`Skipping duplicate or error for sale ${i}`)
    }
  }

  console.log(`Created ${createdCount} Bistro sales`)
  console.log('Done!')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
