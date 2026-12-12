import { PrismaClient } from '@prisma/client'

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

export const prisma = globalForPrisma.prisma ?? new PrismaClient({
  log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
})

// Log database connection status
if (process.env.NODE_ENV === 'development') {
  prisma.$connect()
    .then(() => {
      console.log('✅ Database connection successful')
    })
    .catch((error) => {
      console.error('❌ Database connection failed:', error)
    })
}

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma