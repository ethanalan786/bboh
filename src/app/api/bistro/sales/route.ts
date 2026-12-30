import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const dateFrom = searchParams.get('dateFrom');
    const dateTo = searchParams.get('dateTo');
    const limit = searchParams.get('limit');

    const where: any = {};
    if (dateFrom || dateTo) {
      where.saleDate = {};
      if (dateFrom) where.saleDate.gte = new Date(dateFrom);
      if (dateTo) where.saleDate.lte = new Date(dateTo);
    }

    const sales = await prisma.bistroSale.findMany({
      where,
      take: limit ? parseInt(limit) : undefined,
      include: {
        product: {
          select: {
            name: true,
            sku: true,
            category: true,
            costPrice: true,
          },
        },
        customer: {
          select: {
            firstName: true,
            lastName: true,
          },
        },
      },
      orderBy: { saleDate: "desc" },
    });

    const formattedSales = sales.map((sale) => ({
      id: sale.id,
      orderId: sale.orderId,
      productId: sale.productId,
      productName: sale.product.name,
      productSku: sale.product.sku || '',
      category: sale.product.category || '',
      customerId: sale.customerId,
      customerName: sale.customer ? `${sale.customer.firstName} ${sale.customer.lastName}` : undefined,
      quantity: sale.quantity,
      unitPrice: sale.unitPrice,
      lineTotal: sale.lineTotal,
      discountAmount: sale.discountAmount,
      taxAmount: sale.taxAmount,
      totalAmount: sale.totalAmount,
      paymentMethod: sale.paymentMethod,
      squareOrderId: sale.squareOrderId,
      squareLocationId: sale.squareLocationId,
      saleDate: sale.saleDate.toISOString(),
      userName: sale.userName,
      returnedQuantity: sale.returnedQuantity || 0,
    }));

    // Calculate stats
    const totalRevenue = sales.reduce((sum, sale) => sum + sale.totalAmount, 0);
    const totalDiscount = sales.reduce((sum, sale) => sum + sale.discountAmount, 0);

    const totalGrossProfit = sales.reduce((sum, sale) => {
      const costPrice = sale.product.costPrice || 0;
      const totalCost = costPrice * sale.quantity;
      return sum + (sale.totalAmount - totalCost);
    }, 0);

    const totalTransactions = sales.length;
    const uniqueProducts = new Set(sales.map(s => s.productId)).size;
    const averageOrderValue = totalTransactions > 0 ? totalRevenue / totalTransactions : 0;

    const stats = {
      totalSales: totalTransactions,
      totalRevenue,
      totalDiscount,
      totalGrossProfit,
      averageOrderValue,
      uniqueProducts,
      totalTransactions,
    };

    return NextResponse.json({ sales: formattedSales, stats });
  } catch (error) {
    console.error("Error fetching bistro sales:", error);
    return NextResponse.json({ error: "Failed to fetch sales" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const {
      items,
      customerId,
      paymentMethodId,
      discountPercentage,
      subtotal,
      discountAmount,
      taxAmount,
      totalAmount,
    } = body;

    if (!items || items.length === 0) {
      return NextResponse.json({ error: "No items provided" }, { status: 400 });
    }

    // Generate order ID with more randomness to avoid collisions
    const orderId = `BISTRO-${Date.now()}-${Math.random().toString(36).substring(2, 9).toUpperCase()}-${Math.random().toString(36).substring(2, 5).toUpperCase()}`;

    // Generate unique Square order ID placeholder for manual sales (to satisfy unique constraint)
    const manualSquareOrderId = `MANUAL-${orderId}`;

    // Get payment method name
    let paymentMethodName = null;
    if (paymentMethodId) {
      const paymentMethod = await prisma.paymentMethod.findUnique({
        where: { id: paymentMethodId },
      });
      paymentMethodName = paymentMethod?.name || null;
    }

    // Create sales for each item
    const sales = [];
    for (const item of items) {
      const product = await prisma.bistroProduct.findUnique({
        where: { id: item.productId },
      });

      if (!product) {
        return NextResponse.json({ error: `Product not found: ${item.productId}` }, { status: 404 });
      }

      if (product.stock < item.quantity) {
        return NextResponse.json({ error: `Insufficient stock for ${product.name}` }, { status: 400 });
      }

      const sale = await prisma.bistroSale.create({
        data: {
          orderId,
          productId: item.productId,
          customerId,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          lineTotal: item.lineTotal,
          discountAmount: discountAmount * (item.lineTotal / subtotal),
          taxAmount: taxAmount * (item.lineTotal / subtotal),
          totalAmount: item.lineTotal - (discountAmount * (item.lineTotal / subtotal)) + (taxAmount * (item.lineTotal / subtotal)),
          paymentMethod: paymentMethodName,
          userId: session.user.id,
          userName: session.user.name || "Unknown",
          notes: `Discount: ${discountPercentage}%`,
          squareOrderId: manualSquareOrderId, // Unique placeholder for manual sales
        },
      });

      // Update product stock
      await prisma.bistroProduct.update({
        where: { id: item.productId },
        data: {
          stock: {
            decrement: item.quantity,
          },
        },
      });

      // Update inventory
      const inventory = await prisma.bistroInventory.findFirst({
        where: { productId: item.productId },
      });

      if (inventory) {
        await prisma.bistroInventory.update({
          where: { id: inventory.id },
          data: {
            quantity: {
              decrement: item.quantity,
            },
          },
        });
      }

      sales.push(sale);
    }

    return NextResponse.json({ sales, orderId }, { status: 201 });
  } catch (error) {
    console.error("Error creating bistro sale:", error);
    return NextResponse.json({ error: "Failed to create sale" }, { status: 500 });
  }
}
