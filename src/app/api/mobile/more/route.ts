import { PrismaClient } from '@prisma/client';
import { NextRequest, NextResponse } from 'next/server';

const prisma = new PrismaClient();

// Format number with commas
const formatNumber = (num: number): string => {
  return num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};

// Format as currency
const formatCurrency = (num: number): string => {
  return `$${formatNumber(num)}`;
};

export async function GET(request: NextRequest) {
  try {
    // Verify API key
    const apiKey = request.headers.get('x-api-key');
    const mobileApiKey = process.env.MOBILE_API_KEY;
    
    if (!apiKey || apiKey !== mobileApiKey) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get invoice stats
    const invoices = await prisma.invoice.findMany({
      orderBy: { invoiceDate: 'desc' },
      take: 100,
    });

    const totalInvoiceAmount = invoices.reduce((sum: number, inv: any) => sum + (inv.totalAmount || 0), 0);
    const receivedInvoices = invoices.filter((inv: any) => inv.status === 'APPROVED').length;

    // Get supplier stats
    const suppliers = await prisma.supplier.findMany();
    const activeSuppliers = suppliers.filter((s: any) => s.isActive).length;
    const inactiveSuppliers = suppliers.filter((s: any) => !s.isActive).length;

    return NextResponse.json({
      invoices: {
        value: formatCurrency(totalInvoiceAmount),
        caption: `${receivedInvoices} order${receivedInvoices !== 1 ? 's' : ''} · received`,
      },
      suppliers: {
        value: suppliers.length.toString(),
        caption: `${activeSuppliers} active · ${inactiveSuppliers} inactive`,
      },
    });
  } catch (error) {
    console.error('More page stats error:', error);
    return NextResponse.json(
      { message: 'Server error fetching more page data' },
      { status: 500 }
    );
  }
}
