import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id: saleId } = await params;
    const body = await request.json();
    const { quantity, reason } = body;

    if (!saleId) {
      return NextResponse.json({ error: "Sale ID is required" }, { status: 400 });
    }

    if (!quantity || quantity <= 0) {
      return NextResponse.json({ error: "Valid quantity is required" }, { status: 400 });
    }

    // Find the sale
    const sale = await prisma.bistroSale.findUnique({
      where: { id: saleId },
      include: {
        product: true,
      },
    });

    if (!sale) {
      return NextResponse.json({ error: "Sale not found" }, { status: 404 });
    }

    // Check if quantity to return doesn't exceed sold quantity
    const alreadyReturned = sale.returnedQuantity || 0;
    const soldQuantity = sale.quantity;
    const newReturnedQuantity = alreadyReturned + quantity;

    if (newReturnedQuantity > soldQuantity) {
      return NextResponse.json(
        { error: `Cannot return more than sold. Already returned: ${alreadyReturned}, Sold: ${soldQuantity}` },
        { status: 400 }
      );
    }

    // Update the sale with returned quantity
    const updatedSale = await prisma.bistroSale.update({
      where: { id: saleId },
      data: {
        returnedQuantity: newReturnedQuantity,
      },
    });

    // Add stock back to product
    const updatedProduct = await prisma.bistroProduct.update({
      where: { id: sale.productId },
      data: {
        stock: {
          increment: quantity,
        },
      },
    });

    // Update inventory
    const inventory = await prisma.bistroInventory.findFirst({
      where: { productId: sale.productId },
    });

    if (inventory) {
      await prisma.bistroInventory.update({
        where: { id: inventory.id },
        data: {
          quantity: {
            increment: quantity,
          },
        },
      });
    }

    return NextResponse.json({
      success: true,
      returnedQuantity: newReturnedQuantity,
      remainingQuantity: soldQuantity - newReturnedQuantity,
      productStock: updatedProduct.stock,
    });
  } catch (error) {
    console.error("Bistro sale return error:", error);
    return NextResponse.json(
      { message: "Server error processing return" },
      { status: 500 }
    );
  }
}
