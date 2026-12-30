import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await req.json();
    const { name, sku, description, category, costPrice, sellingPrice, stock, minStockLevel, isActive } = body;

    const product = await prisma.bistroProduct.update({
      where: { id },
      data: {
        name,
        sku,
        description,
        category,
        costPrice: parseFloat(costPrice) || 0,
        sellingPrice: parseFloat(sellingPrice) || 0,
        stock: parseInt(stock) || 0,
        minStockLevel: parseInt(minStockLevel) || 10,
        isActive: isActive !== undefined ? isActive : true,
      },
    });

    // Update inventory record
    const inventory = await prisma.bistroInventory.findFirst({
      where: { productId: id },
    });

    if (inventory) {
      await prisma.bistroInventory.update({
        where: { id: inventory.id },
        data: { quantity: product.stock },
      });
    } else {
      await prisma.bistroInventory.create({
        data: {
          productId: product.id,
          quantity: product.stock,
        },
      });
    }

    return NextResponse.json(product);
  } catch (error) {
    console.error("Error updating bistro product:", error);
    return NextResponse.json({ error: "Failed to update product" }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    // Delete associated inventory records first
    await prisma.bistroInventory.deleteMany({
      where: { productId: id },
    });

    // Delete the product
    await prisma.bistroProduct.delete({
      where: { id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting bistro product:", error);
    return NextResponse.json({ error: "Failed to delete product" }, { status: 500 });
  }
}
