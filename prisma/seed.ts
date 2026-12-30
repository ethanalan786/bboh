import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  console.log('Starting seed...')

  // Clear existing data
  console.log('Clearing existing data...')
  await prisma.ingredientAdjustment.deleteMany()
  await prisma.burnBoxSale.deleteMany()
  await prisma.gymMasterSale.deleteMany()
  await prisma.recipe.deleteMany()
  await prisma.ingredient.deleteMany()
  await prisma.ingredientCategory.deleteMany()
  await prisma.stockHistory.deleteMany()
  await prisma.sale.deleteMany()
  await prisma.auditLog.deleteMany()
  await prisma.product.deleteMany()
  await prisma.paymentMethod.deleteMany()
  await prisma.productCategory.deleteMany()
  await prisma.supplier.deleteMany()
  await prisma.user.deleteMany()
  await prisma.bistroSale.deleteMany()
  await prisma.bistroCustomer.deleteMany()
  await prisma.bistroInventory.deleteMany()
  await prisma.bistroProduct.deleteMany()

  console.log('Existing data cleared')

  // Seed users
  console.log('Seeding users...')

  // Hash passwords before creating users
  const salt = await bcrypt.genSalt(10)
  const hashedPassword = await bcrypt.hash('password123', salt)
  const hashedPassword123 = await bcrypt.hash('123', salt)
  const hashedPassword123456 = await bcrypt.hash('123456', salt)

  const users = await prisma.user.createMany({
    data: [
      // Admin users
      {
        email: 'aimahusnain@gmail.com',
        password: hashedPassword123,
        name: 'Muhammad Husnain',
        role: 'ADMIN',
        phone: '307-4241-757',
        address: '123 Admin St',
        city: 'Burn Box City',
        state: 'CA',
        zipCode: '90210'
      },
      {
        email: 'admin2@burnbox.com',
        password: hashedPassword,
        name: 'Admin User 2',
        role: 'ADMIN',
        phone: '555-0102',
        address: '124 Admin St',
        city: 'Burn Box City',
        state: 'CA',
        zipCode: '90210'
      },
      {
        email: 'admin3@burnbox.com',
        password: hashedPassword,
        name: 'Admin User 3',
        role: 'ADMIN',
        phone: '555-0103',
        address: '125 Admin St',
        city: 'Burn Box City',
        state: 'CA',
        zipCode: '90210'
      },
      {
        email: 'admin4@burnbox.com',
        password: hashedPassword,
        name: 'Admin User 4',
        role: 'ADMIN',
        phone: '555-0104',
        address: '126 Admin St',
        city: 'Burn Box City',
        state: 'CA',
        zipCode: '90210'
      },
      {
        email: 'admin5@burnbox.com',
        password: hashedPassword,
        name: 'Admin User 5',
        role: 'ADMIN',
        phone: '555-0105',
        address: '127 Admin St',
        city: 'Burn Box City',
        state: 'CA',
        zipCode: '90210'
      },
      // Front Desk users
      {
        email: 'aima@gmail.com',
        password: hashedPassword123456,
        name: 'Front Desk User 1',
        role: 'FRONT_DESK',
        phone: '555-0201',
        address: '234 Front Desk Ave',
        city: 'Burn Box City',
        state: 'CA',
        zipCode: '90211'
      },
      {
        email: 'frontdesk2@burnbox.com',
        password: hashedPassword,
        name: 'Front Desk User 2',
        role: 'FRONT_DESK',
        phone: '555-0202',
        address: '235 Front Desk Ave',
        city: 'Burn Box City',
        state: 'CA',
        zipCode: '90211'
      },
      {
        email: 'frontdesk3@burnbox.com',
        password: hashedPassword,
        name: 'Front Desk User 3',
        role: 'FRONT_DESK',
        phone: '555-0203',
        address: '236 Front Desk Ave',
        city: 'Burn Box City',
        state: 'CA',
        zipCode: '90211'
      },
      {
        email: 'frontdesk4@burnbox.com',
        password: hashedPassword,
        name: 'Front Desk User 4',
        role: 'FRONT_DESK',
        phone: '555-0204',
        address: '237 Front Desk Ave',
        city: 'Burn Box City',
        state: 'CA',
        zipCode: '90211'
      },
      {
        email: 'frontdesk5@burnbox.com',
        password: hashedPassword,
        name: 'Front Desk User 5',
        role: 'FRONT_DESK',
        phone: '555-0205',
        address: '238 Front Desk Ave',
        city: 'Burn Box City',
        state: 'CA',
        zipCode: '90211'
      },
      // Customer users
      {
        email: 'customer1@burnbox.com',
        password: hashedPassword,
        name: 'Customer User 1',
        role: 'MEMBER',
        phone: '555-0301',
        address: '345 Customer Blvd',
        city: 'Burn Box City',
        state: 'CA',
        zipCode: '90212'
      },
      {
        email: 'customer2@burnbox.com',
        password: hashedPassword,
        name: 'Customer User 2',
        role: 'MEMBER',
        phone: '555-0302',
        address: '346 Customer Blvd',
        city: 'Burn Box City',
        state: 'CA',
        zipCode: '90212'
      },
      {
        email: 'customer3@burnbox.com',
        password: hashedPassword,
        name: 'Customer User 3',
        role: 'MEMBER',
        phone: '555-0303',
        address: '347 Customer Blvd',
        city: 'Burn Box City',
        state: 'CA',
        zipCode: '90212'
      },
      {
        email: 'customer4@burnbox.com',
        password: hashedPassword,
        name: 'Customer User 4',
        role: 'MEMBER',
        phone: '555-0304',
        address: '348 Customer Blvd',
        city: 'Burn Box City',
        state: 'CA',
        zipCode: '90212'
      },
      {
        email: 'customer5@burnbox.com',
        password: hashedPassword,
        name: 'Customer User 5',
        role: 'MEMBER',
        phone: '555-0305',
        address: '349 Customer Blvd',
        city: 'Burn Box City',
        state: 'CA',
        zipCode: '90212'
      }
    ]
  })

  console.log(`Created ${users.count} users`)

  // Seed payment methods
  console.log('Seeding payment methods...')
  const paymentMethods = await prisma.paymentMethod.createMany({
    data: [
      { name: 'Cash', description: 'Cash payments', isActive: true },
      { name: 'Credit Card', description: 'Credit card payments', isActive: true },
      { name: 'Debit Card', description: 'Debit card payments', isActive: true },
      { name: 'GymMaster', description: 'GymMaster system payments', isActive: true },
      { name: 'Gift Card', description: 'Gift card payments', isActive: true },
      { name: 'Store Credit', description: 'Store credit payments', isActive: true },
      { name: 'Check', description: 'Check payments', isActive: false },
      { name: 'Other', description: 'Other payment methods', isActive: true }
    ]
  })
  console.log(`Created ${paymentMethods.count} payment methods`)

  // Seed product categories
  console.log('Seeding product categories...')
  const productCategories = await prisma.productCategory.createMany({
    data: [
      { name: 'BURN_BOX', description: 'Burn Box products including smoothies and spritzers', isActive: true },
      { name: 'APPAREL', description: 'General apparel items', isActive: true },
      { name: 'DRINKS', description: 'Beverages and drinks', isActive: true },
      { name: 'ACCESSORIES', description: 'Accessories and add-ons', isActive: true },
      { name: 'WOMENS_APPAREL', description: 'Women\'s clothing and apparel', isActive: true },
      { name: 'MENS_APPAREL', description: 'Men\'s clothing and apparel', isActive: true }
    ]
  })
  console.log(`Created ${productCategories.count} product categories`)

  // Seed ingredient categories
  console.log('Seeding ingredient categories...')
  const categories = await prisma.ingredientCategory.createMany({
    data: [
      { name: 'Fruits', description: 'Fresh fruits and produce' },
      { name: 'Vegetables', description: 'Fresh vegetables' },
      { name: 'Dairy', description: 'Dairy products' },
      { name: 'Beverages', description: 'Drinks and liquids' },
      { name: 'Supplements', description: 'Protein powders and supplements' },
      { name: 'Spreads', description: 'Nut butters and spreads' },
      { name: 'Oils', description: 'Cooking oils' },
      { name: 'Sweeteners', description: 'Sugar and sweeteners' },
      { name: 'Flavorings', description: 'Extracts and flavorings' },
      { name: 'Baking', description: 'Baking ingredients' },
      { name: 'Grains', description: 'Grains and cereals' },
      { name: 'Seeds', description: 'Seeds and nuts' },
      { name: 'Garnishes', description: 'Decorative garnishes' },
      { name: 'Electrolytes', description: 'Electrolyte supplements' },
      { name: 'Syrups', description: 'Syrups and liquid sweeteners' },
      { name: 'Other', description: 'Other ingredients' }
    ]
  })
  console.log(`Created ${categories.count} ingredient categories`)

  // Seed ingredients
  console.log('Seeding ingredients...')
  const ingredients = await prisma.ingredient.createMany({
    data: [
      // Fruits and produce
      { name: 'Dragon Fruit', sku: 'ING-DF-001', category: 'Fruits', unit: 'CUP', quantity: 50, costPerUnit: 3.50, minStockLevel: 10, currentStock: 50 },
      { name: 'Banana', sku: 'ING-BN-001', category: 'Fruits', unit: 'CUP', quantity: 100, costPerUnit: 0.50, minStockLevel: 20, currentStock: 100 },
      { name: 'Dehydrated Lemon', sku: 'ING-DL-001', category: 'Garnishes', unit: 'OUNCE', quantity: 200, costPerUnit: 0.15, minStockLevel: 50, currentStock: 200 },
      { name: 'Dehydrated Dragon Fruit', sku: 'ING-DDF-001', category: 'Garnishes', unit: 'OUNCE', quantity: 20, costPerUnit: 2.00, minStockLevel: 5, currentStock: 20 },
      
      // LMNT electrolytes
      { name: 'Citrus LMNT', sku: 'ING-CLMNT-001', category: 'Electrolytes', unit: 'LITER', quantity: 48, costPerUnit: 1.50, minStockLevel: 12, currentStock: 48 },
      { name: 'Watermelon LMNT', sku: 'ING-WLMNT-001', category: 'Electrolytes', unit: 'LITER', quantity: 48, costPerUnit: 1.50, minStockLevel: 12, currentStock: 48 },
      { name: 'Black Cherry LMNT', sku: 'ING-BCLMNT-001', category: 'Electrolytes', unit: 'LITER', quantity: 48, costPerUnit: 1.50, minStockLevel: 12, currentStock: 48 },
      { name: 'Grapefruit LMNT', sku: 'ING-GLMNT-001', category: 'Electrolytes', unit: 'LITER', quantity: 48, costPerUnit: 1.50, minStockLevel: 12, currentStock: 48 },
      { name: 'Electrolyte Mix', sku: 'ING-ELEC-001', category: 'Electrolytes', unit: 'SCOOP', quantity: 100, costPerUnit: 0.75, minStockLevel: 25, currentStock: 100 },
      
      // Beverages
      { name: 'Schweppes Soda Water', sku: 'ING-SSW-001', category: 'Beverages', unit: 'LITER', quantity: 20, costPerUnit: 1.25, minStockLevel: 5, currentStock: 20 },
      { name: 'Almond Coconut Milk', sku: 'ING-ACM-001', category: 'Beverages', unit: 'OUNCE', quantity: 128, costPerUnit: 0.15, minStockLevel: 32, currentStock: 128 },
      { name: 'Chocolate Almond Milk', sku: 'ING-CHM-001', category: 'Beverages', unit: 'OUNCE', quantity: 128, costPerUnit: 0.18, minStockLevel: 32, currentStock: 128 },
      { name: 'Vanilla Almond Milk', sku: 'ING-VAM-001', category: 'Beverages', unit: 'OUNCE', quantity: 128, costPerUnit: 0.16, minStockLevel: 32, currentStock: 128 },
      { name: 'Oat Milk', sku: 'ING-OM-001', category: 'Beverages', unit: 'CUP', quantity: 50, costPerUnit: 0.50, minStockLevel: 10, currentStock: 50 },
      { name: 'Heavy Milk', sku: 'ING-HM-001', category: 'Beverages', unit: 'CUP', quantity: 30, costPerUnit: 0.75, minStockLevel: 8, currentStock: 30 },
      
      // Proteins and supplements
      { name: 'Protein Powder', sku: 'ING-PP-001', category: 'Supplements', unit: 'SCOOP', quantity: 200, costPerUnit: 1.25, minStockLevel: 50, currentStock: 200 },
      { name: 'Spirulina', sku: 'ING-SPR-001', category: 'Supplements', unit: 'SCOOP', quantity: 100, costPerUnit: 0.50, minStockLevel: 25, currentStock: 100 },
      { name: 'Blue Berry Powder', sku: 'ING-BBP-001', category: 'Supplements', unit: 'SCOOP', quantity: 80, costPerUnit: 0.75, minStockLevel: 20, currentStock: 80 },
      { name: 'Strawberry Powder', sku: 'ING-STP-001', category: 'Supplements', unit: 'SCOOP', quantity: 80, costPerUnit: 0.75, minStockLevel: 20, currentStock: 80 },
      { name: 'Matcha Powder', sku: 'ING-MP-001', category: 'Supplements', unit: 'TEASPOON', quantity: 50, costPerUnit: 0.40, minStockLevel: 15, currentStock: 50 },
      { name: 'MCT Oil', sku: 'ING-MCT-001', category: 'Supplements', unit: 'SCOOP', quantity: 60, costPerUnit: 0.35, minStockLevel: 15, currentStock: 60 },
      
      // Nut butters and spreads
      { name: 'Peanut Butter', sku: 'ING-PB-001', category: 'Spreads', unit: 'SCOOP', quantity: 100, costPerUnit: 0.30, minStockLevel: 25, currentStock: 100 },
      
      // Oils and sweeteners
      { name: 'Coconut Oil', sku: 'ING-CO-001', category: 'Oils', unit: 'TABLESPOON', quantity: 80, costPerUnit: 0.25, minStockLevel: 20, currentStock: 80 },
      { name: 'Brown Sugar', sku: 'ING-BS-001', category: 'Sweeteners', unit: 'TABLESPOON', quantity: 100, costPerUnit: 0.10, minStockLevel: 25, currentStock: 100 },
      { name: 'Honey', sku: 'ING-HON-001', category: 'Sweeteners', unit: 'TABLESPOON', quantity: 60, costPerUnit: 0.20, minStockLevel: 15, currentStock: 60 },
      { name: 'Vanilla Extract', sku: 'ING-VE-001', category: 'Flavorings', unit: 'TEASPOON', quantity: 40, costPerUnit: 0.15, minStockLevel: 10, currentStock: 40 },
      
      // Other ingredients
      { name: 'Sugar-Free Strawberry Jelly', sku: 'ING-SFSJ-001', category: 'Spreads', unit: 'CUP', quantity: 30, costPerUnit: 1.00, minStockLevel: 8, currentStock: 30 },
      { name: 'Sugar-Free Strawberry Syrup', sku: 'INF-SFSS-001', category: 'Syrups', unit: 'TABLESPOON', quantity: 50, costPerUnit: 0.20, minStockLevel: 12, currentStock: 50 },
      { name: 'Espresso', sku: 'ING-ESP-001', category: 'Beverages', unit: 'OUNCE', quantity: 64, costPerUnit: 0.25, minStockLevel: 16, currentStock: 64 },
      { name: 'Hot Water', sku: 'ING-HW-001', category: 'Beverages', unit: 'CUP', quantity: 100, costPerUnit: 0.01, minStockLevel: 20, currentStock: 100 },
      
      // Protein bites ingredients
      { name: 'Chocolate', sku: 'ING-CHOC-001', category: 'Baking', unit: 'CUP', quantity: 20, costPerUnit: 2.50, minStockLevel: 5, currentStock: 20 },
      { name: 'Oats', sku: 'ING-OATS-001', category: 'Grains', unit: 'CUP', quantity: 30, costPerUnit: 0.75, minStockLevel: 8, currentStock: 30 },
      { name: 'Coconut Flakes', sku: 'ING-CF-001', category: 'Baking', unit: 'CUP', quantity: 25, costPerUnit: 1.00, minStockLevel: 6, currentStock: 25 },
      { name: 'Chia Seeds', sku: 'ING-CS-001', category: 'Seeds', unit: 'CUP', quantity: 15, costPerUnit: 2.00, minStockLevel: 4, currentStock: 15 },
    ]
  })
  console.log(`Created ${ingredients.count} ingredients`)

  // Seed recipes
  console.log('Seeding recipes...')
  
  // Get ingredient IDs for mapping
  const ingredientList = await prisma.ingredient.findMany()
  const ingredientMap = new Map(ingredientList.map(i => [i.name, i.id]))
  
  const recipes = await prisma.recipe.createMany({
    data: [
      // Spritzers
      {
        name: 'Citron',
        sku: 'REC-CITRON-001',
        category: 'Spritzers',
        description: 'Refreshing citrus spritzer with electrolytes',
        ingredients: [
          { ingredientId: ingredientMap.get('Citrus LMNT'), ingredientName: 'Citrus LMNT', quantity: 0.25, unit: 'LITER', costPerUnit: 1.50 },
          { ingredientId: ingredientMap.get('Dehydrated Lemon'), ingredientName: 'Dehydrated Lemon', quantity: 2, unit: 'OUNCE', costPerUnit: 0.15 },
          { ingredientId: ingredientMap.get('Schweppes Soda Water'), ingredientName: 'Schweppes Soda Water', quantity: 0.5, unit: 'LITER', costPerUnit: 1.25 }
        ],
        totalCost: 1.05,
        sellingPrice: 8.00,
        profitMargin: 86.88,
        profitPerUnit: 6.95,
        preparationTime: 3,
        servings: 1,
        instructions: ['Mix electrolytes with soda water', 'Add dehydrated lemon garnish', 'Serve over ice'],
        isActive: true
      },
      {
        name: 'Watermelon Wave',
        sku: 'REC-WW-001',
        category: 'Spritzers',
        description: 'Refreshing watermelon electrolyte spritzer',
        ingredients: [
          { ingredientId: ingredientMap.get('Watermelon LMNT'), ingredientName: 'Watermelon LMNT', quantity: 0.25, unit: 'LITER', costPerUnit: 1.50 },
          { ingredientId: ingredientMap.get('Dehydrated Lemon'), ingredientName: 'Dehydrated Lemon', quantity: 2, unit: 'OUNCE', costPerUnit: 0.15 },
          { ingredientId: ingredientMap.get('Schweppes Soda Water'), ingredientName: 'Schweppes Soda Water', quantity: 0.5, unit: 'LITER', costPerUnit: 1.25 }
        ],
        totalCost: 1.05,
        sellingPrice: 8.00,
        profitMargin: 86.88,
        profitPerUnit: 6.95,
        preparationTime: 3,
        servings: 1,
        instructions: ['Mix electrolytes with soda water', 'Add dehydrated lemon garnish', 'Serve over ice'],
        isActive: true
      },
      {
        name: 'Black Cherry Bliss',
        sku: 'REC-BCB-001',
        category: 'Spritzers',
        description: 'Rich black cherry electrolyte spritzer',
        ingredients: [
          { ingredientId: ingredientMap.get('Black Cherry LMNT'), ingredientName: 'Black Cherry LMNT', quantity: 0.25, unit: 'LITER', costPerUnit: 1.50 },
          { ingredientId: ingredientMap.get('Dehydrated Lemon'), ingredientName: 'Dehydrated Lemon', quantity: 2, unit: 'OUNCE', costPerUnit: 0.15 },
          { ingredientId: ingredientMap.get('Schweppes Soda Water'), ingredientName: 'Schweppes Soda Water', quantity: 0.5, unit: 'LITER', costPerUnit: 1.25 }
        ],
        totalCost: 1.05,
        sellingPrice: 8.00,
        profitMargin: 86.88,
        profitPerUnit: 6.95,
        preparationTime: 3,
        servings: 1,
        instructions: ['Mix electrolytes with soda water', 'Add dehydrated lemon garnish', 'Serve over ice'],
        isActive: true
      },
      {
        name: 'Grapefruit Glow',
        sku: 'REC-GG-001',
        category: 'Spritzers',
        description: 'Tangy grapefruit electrolyte spritzer',
        ingredients: [
          { ingredientId: ingredientMap.get('Grapefruit LMNT'), ingredientName: 'Grapefruit LMNT', quantity: 0.25, unit: 'LITER', costPerUnit: 1.50 },
          { ingredientId: ingredientMap.get('Dehydrated Lemon'), ingredientName: 'Dehydrated Lemon', quantity: 2, unit: 'OUNCE', costPerUnit: 0.15 },
          { ingredientId: ingredientMap.get('Schweppes Soda Water'), ingredientName: 'Schweppes Soda Water', quantity: 0.5, unit: 'LITER', costPerUnit: 1.25 }
        ],
        totalCost: 1.05,
        sellingPrice: 8.00,
        profitMargin: 86.88,
        profitPerUnit: 6.95,
        preparationTime: 3,
        servings: 1,
        instructions: ['Mix electrolytes with soda water', 'Add dehydrated lemon garnish', 'Serve over ice'],
        isActive: true
      },
      // Smoothies
      {
        name: 'Tropical Paradise',
        sku: 'REC-TP-001',
        category: 'Smoothies',
        description: 'Tropical fruit smoothie with protein',
        ingredients: [
          { ingredientId: ingredientMap.get('Dragon Fruit'), ingredientName: 'Dragon Fruit', quantity: 1, unit: 'CUP', costPerUnit: 3.50 },
          { ingredientId: ingredientMap.get('Banana'), ingredientName: 'Banana', quantity: 1, unit: 'CUP', costPerUnit: 0.50 },
          { ingredientId: ingredientMap.get('Almond Coconut Milk'), ingredientName: 'Almond Coconut Milk', quantity: 1, unit: 'CUP', costPerUnit: 0.15 },
          { ingredientId: ingredientMap.get('Protein Powder'), ingredientName: 'Protein Powder', quantity: 1, unit: 'SCOOP', costPerUnit: 1.25 }
        ],
        totalCost: 5.40,
        sellingPrice: 12.00,
        profitMargin: 55.00,
        profitPerUnit: 6.60,
        preparationTime: 5,
        servings: 1,
        instructions: ['Blend dragon fruit and banana', 'Add almond milk and protein powder', 'Blend until smooth', 'Serve cold'],
        isActive: true
      },
      {
        name: 'Berry Blast',
        sku: 'REC-BB-001',
        category: 'Smoothies',
        description: 'Berry protein smoothie',
        ingredients: [
          { ingredientId: ingredientMap.get('Blue Berry Powder'), ingredientName: 'Blue Berry Powder', quantity: 1, unit: 'SCOOP', costPerUnit: 0.75 },
          { ingredientId: ingredientMap.get('Strawberry Powder'), ingredientName: 'Strawberry Powder', quantity: 1, unit: 'SCOOP', costPerUnit: 0.75 },
          { ingredientId: ingredientMap.get('Oat Milk'), ingredientName: 'Oat Milk', quantity: 1, unit: 'CUP', costPerUnit: 0.50 },
          { ingredientId: ingredientMap.get('Protein Powder'), ingredientName: 'Protein Powder', quantity: 1, unit: 'SCOOP', costPerUnit: 1.25 }
        ],
        totalCost: 3.25,
        sellingPrice: 10.00,
        profitMargin: 67.50,
        profitPerUnit: 6.75,
        preparationTime: 4,
        servings: 1,
        instructions: ['Mix berry powders with oat milk', 'Add protein powder', 'Blend until smooth', 'Serve cold'],
        isActive: true
      },
      {
        name: 'Green Energy',
        sku: 'REC-GE-001',
        category: 'Smoothies',
        description: 'Energizing green smoothie',
        ingredients: [
          { ingredientId: ingredientMap.get('Spirulina'), ingredientName: 'Spirulina', quantity: 1, unit: 'SCOOP', costPerUnit: 0.50 },
          { ingredientId: ingredientMap.get('Matcha Powder'), ingredientName: 'Matcha Powder', quantity: 1, unit: 'TEASPOON', costPerUnit: 0.40 },
          { ingredientId: ingredientMap.get('Almond Coconut Milk'), ingredientName: 'Almond Coconut Milk', quantity: 1, unit: 'CUP', costPerUnit: 0.15 },
          { ingredientId: ingredientMap.get('MCT Oil'), ingredientName: 'MCT Oil', quantity: 1, unit: 'SCOOP', costPerUnit: 0.35 }
        ],
        totalCost: 1.40,
        sellingPrice: 9.00,
        profitMargin: 84.44,
        profitPerUnit: 7.60,
        preparationTime: 4,
        servings: 1,
        instructions: ['Mix spirulina and matcha', 'Add almond milk and MCT oil', 'Blend until smooth', 'Serve cold'],
        isActive: true
      },
      // Shakes
      {
        name: 'Chocolate Peanut Butter',
        sku: 'REC-CPB-001',
        category: 'Shakes',
        description: 'Rich chocolate peanut butter shake',
        ingredients: [
          { ingredientId: ingredientMap.get('Chocolate'), ingredientName: 'Chocolate', quantity: 0.5, unit: 'CUP', costPerUnit: 2.50 },
          { ingredientId: ingredientMap.get('Peanut Butter'), ingredientName: 'Peanut Butter', quantity: 2, unit: 'SCOOP', costPerUnit: 0.30 },
          { ingredientId: ingredientMap.get('Chocolate Almond Milk'), ingredientName: 'Chocolate Almond Milk', quantity: 1, unit: 'CUP', costPerUnit: 0.18 },
          { ingredientId: ingredientMap.get('Protein Powder'), ingredientName: 'Protein Powder', quantity: 1, unit: 'SCOOP', costPerUnit: 1.25 }
        ],
        totalCost: 2.53,
        sellingPrice: 11.00,
        profitMargin: 77.00,
        profitPerUnit: 8.47,
        preparationTime: 4,
        servings: 1,
        instructions: ['Blend chocolate and peanut butter', 'Add almond milk and protein powder', 'Blend until smooth', 'Serve cold'],
        isActive: true
      },
      {
        name: 'Vanilla Chai',
        sku: 'REC-VC-001',
        category: 'Shakes',
        description: 'Spiced vanilla chai shake',
        ingredients: [
          { ingredientId: ingredientMap.get('Vanilla Extract'), ingredientName: 'Vanilla Extract', quantity: 1, unit: 'TEASPOON', costPerUnit: 0.15 },
          { ingredientId: ingredientMap.get('Vanilla Almond Milk'), ingredientName: 'Vanilla Almond Milk', quantity: 1, unit: 'CUP', costPerUnit: 0.16 },
          { ingredientId: ingredientMap.get('Protein Powder'), ingredientName: 'Protein Powder', quantity: 1, unit: 'SCOOP', costPerUnit: 1.25 },
          { ingredientId: ingredientMap.get('Brown Sugar'), ingredientName: 'Brown Sugar', quantity: 1, unit: 'TABLESPOON', costPerUnit: 0.10 }
        ],
        totalCost: 1.66,
        sellingPrice: 9.00,
        profitMargin: 81.56,
        profitPerUnit: 7.34,
        preparationTime: 4,
        servings: 1,
        instructions: ['Mix vanilla extract with almond milk', 'Add protein powder and brown sugar', 'Blend until smooth', 'Serve cold'],
        isActive: true
      },
      {
        name: 'Oatmeal Cookie',
        sku: 'REC-OC-001',
        category: 'Shakes',
        description: 'Oatmeal cookie flavored shake',
        ingredients: [
          { ingredientId: ingredientMap.get('Oats'), ingredientName: 'Oats', quantity: 0.5, unit: 'CUP', costPerUnit: 0.75 },
          { ingredientId: ingredientMap.get('Coconut Flakes'), ingredientName: 'Coconut Flakes', quantity: 1, unit: 'SCOOP', costPerUnit: 1.00 },
          { ingredientId: ingredientMap.get('Heavy Milk'), ingredientName: 'Heavy Milk', quantity: 1, unit: 'CUP', costPerUnit: 0.75 },
          { ingredientId: ingredientMap.get('Protein Powder'), ingredientName: 'Protein Powder', quantity: 1, unit: 'SCOOP', costPerUnit: 1.25 }
        ],
        totalCost: 3.75,
        sellingPrice: 10.00,
        profitMargin: 62.50,
        profitPerUnit: 6.25,
        preparationTime: 5,
        servings: 1,
        instructions: ['Blend oats with heavy milk', 'Add coconut flakes and protein powder', 'Blend until smooth', 'Serve cold'],
        isActive: true
      },
      {
        name: 'Chia Berry',
        sku: 'REC-CB-001',
        category: 'Shakes',
        description: 'Berry chia seed shake',
        ingredients: [
          { ingredientId: ingredientMap.get('Chia Seeds'), ingredientName: 'Chia Seeds', quantity: 1, unit: 'SCOOP', costPerUnit: 2.00 },
          { ingredientId: ingredientMap.get('Strawberry Powder'), ingredientName: 'Strawberry Powder', quantity: 1, unit: 'SCOOP', costPerUnit: 0.75 },
          { ingredientId: ingredientMap.get('Oat Milk'), ingredientName: 'Oat Milk', quantity: 1, unit: 'CUP', costPerUnit: 0.50 },
          { ingredientId: ingredientMap.get('Honey'), ingredientName: 'Honey', quantity: 1, unit: 'TABLESPOON', costPerUnit: 0.20 }
        ],
        totalCost: 3.45,
        sellingPrice: 10.00,
        profitMargin: 65.50,
        profitPerUnit: 6.55,
        preparationTime: 5,
        servings: 1,
        instructions: ['Soak chia seeds in oat milk', 'Add strawberry powder and honey', 'Blend until smooth', 'Serve cold'],
        isActive: true
      }
    ]
  })
  console.log(`Created ${recipes.count} recipes`)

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

  console.log('Seed completed successfully!')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
