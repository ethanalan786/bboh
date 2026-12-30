import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log('Adding Bistro sample data...')

  // Check if Bistro products already exist
  const existingProducts = await prisma.bistroProduct.count()
  const existingSales = await prisma.bistroSale.count()

  if (existingProducts > 0 && existingSales > 0) {
    console.log('Bistro data already exists. Skipping...')
    return
  }

  // Seed Bistro Products
  console.log('Seeding Bistro products...')
  const bistroProducts = await prisma.bistroProduct.createMany({
    data: [
      { name: 'Classic Burger', sku: 'BIS-BUR-001', category: 'Burgers', description: 'Classic beef burger with lettuce, tomato, and special sauce', costPrice: 4.50, sellingPrice: 12.00, stock: 45, minStockLevel: 10, isActive: true },
      { name: 'Cheese Burger', sku: 'BIS-BUR-002', category: 'Burgers', description: 'Beef burger with cheddar cheese and caramelized onions', costPrice: 5.00, sellingPrice: 13.50, stock: 38, minStockLevel: 10, isActive: true },
      { name: 'Bacon Burger', sku: 'BIS-BUR-003', category: 'Burgers', description: 'Beef burger with crispy bacon and BBQ sauce', costPrice: 5.50, sellingPrice: 14.00, stock: 32, minStockLevel: 10, isActive: true },
      { name: 'Veggie Burger', sku: 'BIS-BUR-004', category: 'Burgers', description: 'Plant-based burger with avocado and sprouts', costPrice: 4.00, sellingPrice: 12.50, stock: 25, minStockLevel: 8, isActive: true },
      { name: 'Chicken Club', sku: 'BIS-SND-001', category: 'Sandwiches', description: 'Grilled chicken with bacon, lettuce, and mayo', costPrice: 4.75, sellingPrice: 11.50, stock: 40, minStockLevel: 10, isActive: true },
      { name: 'Turkey Club', sku: 'BIS-SND-002', category: 'Sandwiches', description: 'Roasted turkey with bacon, tomato, and Swiss cheese', costPrice: 4.50, sellingPrice: 11.00, stock: 35, minStockLevel: 10, isActive: true },
      { name: 'Grilled Cheese', sku: 'BIS-SND-003', category: 'Sandwiches', description: 'Three-cheese grilled sandwich with tomato soup', costPrice: 3.00, sellingPrice: 8.50, stock: 50, minStockLevel: 15, isActive: true },
      { name: 'BLT Sandwich', sku: 'BIS-SND-004', category: 'Sandwiches', description: 'Classic BLT with avocado option', costPrice: 3.50, sellingPrice: 9.50, stock: 42, minStockLevel: 12, isActive: true },
      { name: 'Caesar Salad', sku: 'BIS-SAL-001', category: 'Salads', description: 'Crisp romaine with parmesan and house dressing', costPrice: 2.50, sellingPrice: 9.00, stock: 55, minStockLevel: 15, isActive: true },
      { name: 'Greek Salad', sku: 'BIS-SAL-002', category: 'Salads', description: 'Mixed greens with feta, olives, and vinaigrette', costPrice: 3.00, sellingPrice: 10.00, stock: 48, minStockLevel: 12, isActive: true },
      { name: 'Chef Salad', sku: 'BIS-SAL-003', category: 'Salads', description: 'Garden salad with ham, turkey, and hard-boiled eggs', costPrice: 3.50, sellingPrice: 11.00, stock: 40, minStockLevel: 10, isActive: true },
      { name: 'Cobb Salad', sku: 'BIS-SAL-004', category: 'Salads', description: 'Classic Cobb with bacon, avocado, and blue cheese', costPrice: 4.00, sellingPrice: 12.00, stock: 35, minStockLevel: 10, isActive: true },
      { name: 'French Fries', sku: 'BIS-SID-001', category: 'Sides', description: 'Crispy golden fries with sea salt', costPrice: 1.00, sellingPrice: 4.00, stock: 100, minStockLevel: 20, isActive: true },
      { name: 'Onion Rings', sku: 'BIS-SID-002', category: 'Sides', description: 'Beer-battered onion rings with dipping sauce', costPrice: 1.50, sellingPrice: 5.50, stock: 60, minStockLevel: 15, isActive: true },
      { name: 'Coleslaw', sku: 'BIS-SID-003', category: 'Sides', description: 'Creamy coleslaw with fresh cabbage', costPrice: 0.75, sellingPrice: 3.50, stock: 70, minStockLevel: 20, isActive: true },
      { name: 'Loaded Nachos', sku: 'BIS-SID-004', category: 'Sides', description: 'Nachos with cheese, jalapeños, and sour cream', costPrice: 2.50, sellingPrice: 8.00, stock: 45, minStockLevel: 12, isActive: true },
      { name: 'Chocolate Shake', sku: 'BIS-DRK-001', category: 'Drinks', description: 'Rich chocolate milkshake', costPrice: 1.50, sellingPrice: 6.00, stock: 80, minStockLevel: 20, isActive: true },
      { name: 'Vanilla Shake', sku: 'BIS-DRK-002', category: 'Drinks', description: 'Classic vanilla milkshake', costPrice: 1.25, sellingPrice: 5.50, stock: 85, minStockLevel: 20, isActive: true },
      { name: 'Strawberry Shake', sku: 'BIS-DRK-003', category: 'Drinks', description: 'Fresh strawberry milkshake', costPrice: 1.75, sellingPrice: 6.50, stock: 75, minStockLevel: 18, isActive: true },
      { name: 'Iced Coffee', sku: 'BIS-DRK-004', category: 'Drinks', description: 'Cold brew coffee with cream', costPrice: 0.75, sellingPrice: 4.00, stock: 100, minStockLevel: 25, isActive: true },
      { name: 'Lemonade', sku: 'BIS-DRK-005', category: 'Drinks', description: 'Fresh-squeezed lemonade', costPrice: 0.50, sellingPrice: 3.50, stock: 120, minStockLevel: 30, isActive: true },
      { name: 'Chocolate Brownie', sku: 'BIS-DES-001', category: 'Desserts', description: 'Warm chocolate brownie with ice cream', costPrice: 2.00, sellingPrice: 7.00, stock: 40, minStockLevel: 10, isActive: true },
      { name: 'Apple Pie', sku: 'BIS-DES-002', category: 'Desserts', description: 'Homestyle apple pie with whipped cream', costPrice: 2.25, sellingPrice: 7.50, stock: 35, minStockLevel: 10, isActive: true },
      { name: 'Cheesecake', sku: 'BIS-DES-003', category: 'Desserts', description: 'New York style cheesecake', costPrice: 2.50, sellingPrice: 8.00, stock: 30, minStockLevel: 8, isActive: true },
      { name: 'Ice Cream Sundae', sku: 'BIS-DES-004', category: 'Desserts', description: 'Three-scoop sundae with toppings', costPrice: 1.75, sellingPrice: 6.50, stock: 50, minStockLevel: 15, isActive: true },
    ]
  })
  console.log(`Created ${bistroProducts.count} Bistro products`)

  // Get user IDs for sales
  const adminUsers = await prisma.user.findMany({ where: { role: 'ADMIN' } })
  const frontDeskUsers = await prisma.user.findMany({ where: { role: 'FRONT_DESK' } })

  // Seed Bistro Customers
  console.log('Seeding Bistro customers...')
  const bistroCustomers = await prisma.bistroCustomer.createMany({
    data: [
      { firstName: 'John', lastName: 'Smith', email: 'john.smith@example.com', phone: '555-1001', address: '123 Main St', city: 'Los Angeles', state: 'CA', zipCode: '90001', isActive: true },
      { firstName: 'Jane', lastName: 'Doe', email: 'jane.doe@example.com', phone: '555-1002', address: '456 Oak Ave', city: 'Los Angeles', state: 'CA', zipCode: '90002', isActive: true },
      { firstName: 'Mike', lastName: 'Johnson', email: 'mike.j@example.com', phone: '555-1003', address: '789 Pine Rd', city: 'Los Angeles', state: 'CA', zipCode: '90003', isActive: true },
      { firstName: 'Sarah', lastName: 'Williams', email: 'sarah.w@example.com', phone: '555-1004', address: '321 Elm St', city: 'Los Angeles', state: 'CA', zipCode: '90004', isActive: true },
      { firstName: 'David', lastName: 'Brown', email: 'david.b@example.com', phone: '555-1005', address: '654 Maple Dr', city: 'Los Angeles', state: 'CA', zipCode: '90005', isActive: true },
      { firstName: 'Emily', lastName: 'Chen', email: 'emily.chen@example.com', phone: '555-1006', address: '987 Cedar Ln', city: 'Los Angeles', state: 'CA', zipCode: '90006', isActive: true },
      { firstName: 'Robert', lastName: 'Garcia', email: 'robert.garcia@example.com', phone: '555-1007', address: '246 Birch Blvd', city: 'Los Angeles', state: 'CA', zipCode: '90007', isActive: true },
      { firstName: 'Lisa', lastName: 'Martinez', email: 'lisa.martinez@example.com', phone: '555-1008', address: '135 Spruce Way', city: 'Los Angeles', state: 'CA', zipCode: '90008', isActive: true },
      { firstName: 'James', lastName: 'Wilson', email: 'james.wilson@example.com', phone: '555-1009', address: '864 Oak St', city: 'Los Angeles', state: 'CA', zipCode: '90009', isActive: true },
      { firstName: 'Amanda', lastName: 'Taylor', email: 'amanda.taylor@example.com', phone: '555-1010', address: '753 Pine Ave', city: 'Los Angeles', state: 'CA', zipCode: '90010', isActive: true },
      { firstName: 'Christopher', lastName: 'Anderson', email: 'chris.anderson@example.com', phone: '555-1011', address: '951 Elm Dr', city: 'Los Angeles', state: 'CA', zipCode: '90011', isActive: true },
      { firstName: 'Jessica', lastName: 'Thomas', email: 'jessica.thomas@example.com', phone: '555-1012', address: '357 Maple Ct', city: 'Los Angeles', state: 'CA', zipCode: '90012', isActive: true },
      { firstName: 'Daniel', lastName: 'Jackson', email: 'daniel.jackson@example.com', phone: '555-1013', address: '852 Cedar St', city: 'Los Angeles', state: 'CA', zipCode: '90013', isActive: true },
      { firstName: 'Michelle', lastName: 'White', email: 'michelle.white@example.com', phone: '555-1014', address: '456 Birch Ln', city: 'Los Angeles', state: 'CA', zipCode: '90014', isActive: true },
      { firstName: 'Matthew', lastName: 'Harris', email: 'matthew.harris@example.com', phone: '555-1015', address: '789 Spruce Ave', city: 'Los Angeles', state: 'CA', zipCode: '90015', isActive: true },
      { firstName: 'Ashley', lastName: 'Martin', email: 'ashley.martin@example.com', phone: '555-1016', address: '123 Oak Circle', city: 'Los Angeles', state: 'CA', zipCode: '90016', isActive: true },
      { firstName: 'Andrew', lastName: 'Thompson', email: 'andrew.thompson@example.com', phone: '555-1017', address: '654 Pine Rd', city: 'Los Angeles', state: 'CA', zipCode: '90017', isActive: true },
      { firstName: 'Stephanie', lastName: 'Robinson', email: 'stephanie.robinson@example.com', phone: '555-1018', address: '987 Elm St', city: 'Los Angeles', state: 'CA', zipCode: '90018', isActive: true },
      { firstName: 'Joshua', lastName: 'Clark', email: 'joshua.clark@example.com', phone: '555-1019', address: '246 Maple Ave', city: 'Los Angeles', state: 'CA', zipCode: '90019', isActive: true },
      { firstName: 'Nicole', lastName: 'Rodriguez', email: 'nicole.rodriguez@example.com', phone: '555-1020', address: '135 Cedar Blvd', city: 'Los Angeles', state: 'CA', zipCode: '90020', isActive: true },
    ]
  })
  console.log(`Created ${bistroCustomers.count} Bistro customers`)

  // Get product and customer IDs
  const bistroProductList = await prisma.bistroProduct.findMany()
  const bistroCustomerList = await prisma.bistroCustomer.findMany()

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

  // Seed Bistro Inventory
  console.log('Seeding Bistro inventory...')
  const inventoryData = bistroProductList.map(product => ({
    productId: product.id,
    quantity: product.stock,
    location: 'main',
    squareSynced: Math.random() > 0.4,
  }))

  const bistroInventory = await prisma.bistroInventory.createMany({
    data: inventoryData
  })
  console.log(`Created ${bistroInventory.count} Bistro inventory records`)

  console.log('Bistro sample data added successfully!')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
