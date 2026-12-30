import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log('Adding more Bistro sales data...')

  // Get existing products and users
  const bistroProductList = await prisma.bistroProduct.findMany()
  let bistroCustomerList = await prisma.bistroCustomer.findMany()
  const adminUsers = await prisma.user.findMany({ where: { role: 'ADMIN' } })

  if (bistroProductList.length === 0) {
    console.log('No Bistro products found. Please add products first.')
    return
  }

  if (bistroCustomerList.length === 0) {
    console.log('No Bistro customers found. Adding sample customers...')
    await prisma.bistroCustomer.createMany({
      data: [
        { firstName: 'John', lastName: 'Smith', email: `john.smith.${Date.now()}@example.com`, phone: '555-1001', address: '123 Main St', city: 'Los Angeles', state: 'CA', zipCode: '90001', squareCustomerId: `SQ-CUST-${Date.now()}-1`, isActive: true },
        { firstName: 'Jane', lastName: 'Doe', email: `jane.doe.${Date.now()}@example.com`, phone: '555-1002', address: '456 Oak Ave', city: 'Los Angeles', state: 'CA', zipCode: '90002', squareCustomerId: `SQ-CUST-${Date.now()}-2`, isActive: true },
        { firstName: 'Mike', lastName: 'Johnson', email: `mike.j.${Date.now()}@example.com`, phone: '555-1003', address: '789 Pine Rd', city: 'Los Angeles', state: 'CA', zipCode: '90003', squareCustomerId: `SQ-CUST-${Date.now()}-3`, isActive: true },
        { firstName: 'Sarah', lastName: 'Williams', email: `sarah.w.${Date.now()}@example.com`, phone: '555-1004', address: '321 Elm St', city: 'Los Angeles', state: 'CA', zipCode: '90004', squareCustomerId: `SQ-CUST-${Date.now()}-4`, isActive: true },
        { firstName: 'David', lastName: 'Brown', email: `david.b.${Date.now()}@example.com`, phone: '555-1005', address: '654 Maple Dr', city: 'Los Angeles', state: 'CA', zipCode: '90005', squareCustomerId: `SQ-CUST-${Date.now()}-5`, isActive: true },
      ]
    })
    console.log('Added 5 sample customers')
    // Refresh customer list
    bistroCustomerList = await prisma.bistroCustomer.findMany()
  }

  // Add more Bistro Sales (always add, regardless of existing data)
  console.log('Adding Bistro sales...')
  const salesData = []
  const now = new Date()
  const salesToAdd = 50 // Add 50 more sales

  for (let i = 0; i < salesToAdd; i++) {
    const product = bistroProductList[Math.floor(Math.random() * bistroProductList.length)]
    const customer = bistroCustomerList[Math.floor(Math.random() * bistroCustomerList.length)]
    const user = adminUsers[Math.floor(Math.random() * adminUsers.length)]
    const paymentMethods = ['CASH', 'CARD', 'SQUARE']
    const paymentMethod = paymentMethods[Math.floor(Math.random() * paymentMethods.length)]

    const quantity = Math.floor(Math.random() * 3) + 1
    const unitPrice = product.sellingPrice
    const totalAmount = unitPrice * quantity
    const saleDate = new Date(now.getTime() - Math.random() * 30 * 24 * 60 * 60 * 1000) // Random date within last 30 days
    const uniqueId = `${Date.now()}-${i}-${Math.random().toString(36).substring(2, 8).toUpperCase()}-${Math.random().toString(36).substring(2, 8).toUpperCase()}`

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
      orderId: `ORD-${uniqueId}`,
      squareOrderId: null, // Set to null to avoid unique constraint conflicts
      squareLocationId: null,
    })
  }

  // Create sales one by one to handle unique constraints
  let createdCount = 0
  for (const saleData of salesData) {
    try {
      await prisma.bistroSale.create({
        data: saleData
      })
      createdCount++
    } catch (error) {
      // Skip duplicates
      continue
    }
  }
  console.log(`Created ${createdCount} Bistro sales`)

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
