import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const inventory = await prisma.bistroInventory.findMany({
      include: {
        product: {
          select: {
            name: true,
            sku: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    const formattedInventory = inventory.map((item) => ({
      id: item.id,
      productId: item.productId,
      productName: item.product.name,
      productSku: item.product.sku,
      quantity: item.quantity,
      location: item.location,
      batchNumber: item.batchNumber,
      expiryDate: item.expiryDate?.toISOString(),
      lastSyncedAt: item.lastSyncedAt?.toISOString(),
      squareSynced: item.squareSynced,
    }));

    return NextResponse.json(formattedInventory);
  } catch (error) {
    console.error("Error fetching bistro inventory:", error);
    return NextResponse.json({ error: "Failed to fetch inventory" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { productId, quantity, location, batchNumber, expiryDate } = body;

    const inventory = await prisma.bistroInventory.create({
      data: {
        productId,
        quantity: parseInt(quantity) || 0,
        location: location || "main",
        batchNumber,
        expiryDate: expiryDate ? new Date(expiryDate) : undefined,
      },
    });

    return NextResponse.json(inventory, { status: 201 });
  } catch (error) {
    console.error("Error creating bistro inventory:", error);
    return NextResponse.json({ error: "Failed to create inventory" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const { id, quantity, reason, userId, userName } = body;

    if (!id) {
      return NextResponse.json({ error: "Inventory ID is required" }, { status: 400 });
    }

    // Find current inventory
    const inventory = await prisma.bistroInventory.findUnique({
      where: { id },
      include: { product: true },
    });

    if (!inventory) {
      return NextResponse.json({ error: "Inventory item not found" }, { status: 404 });
    }

    const adjustment = parseInt(quantity) || 0;
    const newQuantity = inventory.quantity + adjustment;

    if (newQuantity < 0) {
      return NextResponse.json({ error: "Quantity cannot be negative" }, { status: 400 });
    }

    // Update inventory
    const updatedInventory = await prisma.bistroInventory.update({
      where: { id },
      data: { quantity: newQuantity },
    });

    // Update product stock
    await prisma.bistroProduct.update({
      where: { id: inventory.productId },
      data: { stock: newQuantity },
    });

    // Create stock transaction record using raw MongoDB query
    const transactionType = adjustment > 0 ? "STOCK_ADDED" : adjustment < 0 ? "STOCK_ADJUSTED" : "STOCK_ADJUSTED";
    await prisma.$runCommandRaw({
      insert: 'BistroStockTransaction',
      documents: [{
        productId: inventory.productId,
        productName: inventory.product.name,
        productSku: inventory.product.sku,
        stockLevel: newQuantity,
        date: new Date(),
        userId: userId || null,
        userName: userName || "System",
        reason: reason || `Stock adjustment: ${adjustment > 0 ? '+' : ''}${adjustment}`,
        transactionType,
        previousStock: inventory.quantity,
        newStock: newQuantity,
        createdAt: new Date(),
      }],
    });

    return NextResponse.json({
      inventory: updatedInventory,
      previousQuantity: inventory.quantity,
      newQuantity,
      adjustment,
    });
  } catch (error) {
    console.error("Error updating bistro inventory:", error);
    return NextResponse.json({ error: "Failed to update inventory" }, { status: 500 });
  }
}
