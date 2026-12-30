import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log('Adding Bistro sales data only...')

  // Check if sales already exist
  const existingSales = await prisma.bistroSale.count()
  if (existingSales > 0) {
    console.log(`Bistro sales already exist (${existingSales} records). Skipping...`)
    return
  }

  // Get existing products and users
  const bistroProductList = await prisma.bistroProduct.findMany()
  const bistroCustomerList = await prisma.bistroCustomer.findMany()
  const adminUsers = await prisma.user.findMany({ where: { role: 'ADMIN' } })

  if (bistroProductList.length === 0) {
    console.log('No Bistro products found. Please add products first.')
    return
  }

  if (bistroCustomerList.length === 0) {
    console.log('No Bistro customers found. Adding sample customers...')
    await prisma.bistroCustomer.createMany({
      data: [
        { firstName: 'John', lastName: 'Smith', email: 'john.smith@example.com', phone: '555-1001', address: '123 Main St', city: 'Los Angeles', state: 'CA', zipCode: '90001', isActive: true },
        { firstName: 'Jane', lastName: 'Doe', email: 'jane.doe@example.com', phone: '555-1002', address: '456 Oak Ave', city: 'Los Angeles', state: 'CA', zipCode: '90002', isActive: true },
        { firstName: 'Mike', lastName: 'Johnson', email: 'mike.j@example.com', phone: '555-1003', address: '789 Pine Rd', city: 'Los Angeles', state: 'CA', zipCode: '90003', isActive: true },
        { firstName: 'Sarah', lastName: 'Williams', email: 'sarah.w@example.com', phone: '555-1004', address: '321 Elm St', city: 'Los Angeles', state: 'CA', zipCode: '90004', isActive: true },
        { firstName: 'David', lastName: 'Brown', email: 'david.b@example.com', phone: '555-1005', address: '654 Maple Dr', city: 'Los Angeles', state: 'CA', zipCode: '90005', isActive: true },
      ]
    })
    console.log('Added 5 sample customers')
    // Refresh customer list
    bistroCustomerList.push(...await prisma.bistroCustomer.findMany())
  }

  // Seed Bistro Sales
  console.log('Seeding Bistro sales...')
  const salesData = []
  const now = new Date()

  for (let i = 0; i < 50; i++) {
    const product = bistroProductList[Math.floor(Math.random() * bistroProductList.length)]
    const customer = bistroCustomerList[Math.floor(Math.random() * bistroCustomerList.length)]
    const user = adminUsers[Math.floor(Math.random() * adminUsers.length)]
    const paymentMethods = ['CASH', 'CARD', 'SQUARE']
    const paymentMethod = paymentMethods[Math.floor(Math.random() * paymentMethods.length)]

    const quantity = Math.floor(Math.random() * 3) + 1
    const unitPrice = product.sellingPrice
    const totalAmount = unitPrice * quantity
    const saleDate = new Date(now.getTime() - Math.random() * 30 * 24 * 60 * 60 * 1000) // Random date within last 30 days

    salesData.push({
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
      squareOrderId: Math.random() > 0.3 ? `SQ-${Date.now()}-${i}` : null,
      squareLocationId: Math.random() > 0.3 ? 'LOC-001' : null,
    })
  }

  const bistroSales = await prisma.bistroSale.createMany({
    data: salesData
  })
  console.log(`Created ${bistroSales.count} Bistro sales`)

  // Ensure inventory records exist for all products
  console.log('Ensuring inventory records exist...')
  for (const product of bistroProductList) {
    const existingInventory = await prisma.bistroInventory.findFirst({
      where: { productId: product.id }
    })

    if (!existingInventory) {
      await prisma.bistroInventory.create({
        data: {
          productId: product.id,
          quantity: product.stock,
          location: 'main',
          squareSynced: Math.random() > 0.4,
        }
      })
    }
  }
  console.log('Inventory records ensured')

  console.log('Bistro sales data added successfully!')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
