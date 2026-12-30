import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log('Checking Bistro data...')

  const products = await prisma.bistroProduct.count()
  const customers = await prisma.bistroCustomer.count()
  const sales = await prisma.bistroSale.count()
  const inventory = await prisma.bistroInventory.count()

  console.log(`Products: ${products}`)
  console.log(`Customers: ${customers}`)
  console.log(`Sales: ${sales}`)
  console.log(`Inventory: ${inventory}`)

  if (sales > 0) {
    console.log('\nSample sales:')
    const sampleSales = await prisma.bistroSale.findMany({ take: 5, orderBy: { saleDate: 'desc' } })
    console.log(JSON.stringify(sampleSales, null, 2))
  }
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
