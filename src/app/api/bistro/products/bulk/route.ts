import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { action, productIds } = body;

    if (!action || !productIds || !Array.isArray(productIds)) {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }

    if (action === "duplicate") {
      const duplicatedProducts = [];

      for (const productId of productIds) {
        const originalProduct = await prisma.bistroProduct.findUnique({
          where: { id: productId },
        });

        if (!originalProduct) continue;

        const duplicatedProduct = await prisma.bistroProduct.create({
          data: {
            name: `${originalProduct.name} (Copy)`,
            sku: `${originalProduct.sku}-COPY`,
            description: originalProduct.description,
            category: originalProduct.category,
            costPrice: originalProduct.costPrice,
            sellingPrice: originalProduct.sellingPrice,
            stock: 0,
            minStockLevel: originalProduct.minStockLevel,
            isActive: true,
          },
        });

        // Create inventory record for duplicated product
        await prisma.bistroInventory.create({
          data: {
            productId: duplicatedProduct.id,
            quantity: 0,
          },
        });

        duplicatedProducts.push(duplicatedProduct);
      }

      return NextResponse.json({ count: duplicatedProducts.length, products: duplicatedProducts });
    }

    if (action === "delete") {
      // Delete associated inventory records first
      await prisma.bistroInventory.deleteMany({
        where: { productId: { in: productIds } },
      });

      // Delete the products
      const result = await prisma.bistroProduct.deleteMany({
        where: { id: { in: productIds } },
      });

      return NextResponse.json({ count: result.count });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (error) {
    console.error("Error in bulk bistro products operation:", error);
    return NextResponse.json({ error: "Failed to perform bulk operation" }, { status: 500 });
  }
}
