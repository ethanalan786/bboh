import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

// GET /api/recipes/public - Get public list of recipes for smoothie ordering
export async function GET(req: NextRequest) {
  try {
    const recipes = await prisma.recipe.findMany({
      where: { isActive: true },
      select: {
        id: true,
        name: true,
        sku: true,
        category: true,
        description: true,
        sellingPrice: true,
        imageUrl: true
      },
      orderBy: { name: 'asc' }
    })

    return NextResponse.json(recipes)
  } catch (error) {
    console.error('Error fetching recipes:', error)
    return NextResponse.json({ error: 'Failed to fetch recipes' }, { status: 500 })
  }
}
