import PDFDocument from "pdfkit";

export interface InvoiceData {
  orderNumber: string;
  createdAt: Date;
  customerName: string;
  email: string;
  phone: string;
  shippingAddress: {
    line1: string;
    line2?: string;
    city: string;
    state: string;
    pincode: string;
  };
  paymentMethod: string;
  paymentStatus: string;
  items: Array<{
    sku: string;
    productName: string;
    variantName: string;
    sizeLabel: string | null;
    quantity: number;
    unitPriceInr: number;
  }>;
  subtotalInr: number;
  discountInr: number;
  shippingInr: number;
  gstInr: number;
  totalInr: number;
}

export async function generateInvoicePdfBuffer(data: InvoiceData): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: "A4", margin: 48 });
    const chunks: Buffer[] = [];
    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    // Header
    doc.fillColor("#DF500D").fontSize(20).text("CRAFYOR", 48, 48);
    doc.fillColor("#696969").fontSize(9).text("Craft Your Space. · Rajkot, Gujarat, India", 48, 72);
    doc.fillColor("#181818").fontSize(14).text("TAX INVOICE", 400, 48, { align: "right" });
    doc
      .fontSize(9)
      .fillColor("#696969")
      .text(`Invoice / Order: ${data.orderNumber}`, 360, 68, { align: "right" })
      .text(`Date: ${data.createdAt.toISOString().slice(0, 10)}`, 360, 82, { align: "right" });

    doc.moveTo(48, 106).lineTo(547, 106).strokeColor("#181818").lineWidth(0.5).stroke();

    // Billing & Shipping
    doc.fillColor("#696969").fontSize(8).text("BILLED & SHIPPED TO", 48, 122);
    doc.fillColor("#181818").fontSize(10).text(data.customerName, 48, 136);
    doc
      .fontSize(9)
      .fillColor("#333333")
      .text(data.shippingAddress.line1, 48, 152)
      .text(
        `${data.shippingAddress.city}, ${data.shippingAddress.state} - ${data.shippingAddress.pincode}`,
        48,
        166
      )
      .text(`Phone: ${data.phone} · Email: ${data.email}`, 48, 180);

    doc.fillColor("#696969").fontSize(8).text("PAYMENT SUMMARY", 360, 122, { align: "right" });
    doc
      .fillColor("#181818")
      .fontSize(9)
      .text(`Mode: ${data.paymentMethod}`, 360, 136, { align: "right" })
      .text(`Status: ${data.paymentStatus.toUpperCase()}`, 360, 150, { align: "right" });

    // Table Header
    let y = 218;
    doc.rect(48, y, 499, 24).fill("#181818");
    doc.fillColor("#F8F6F2").fontSize(8);
    doc.text("SKU", 56, y + 8);
    doc.text("ITEM", 140, y + 8);
    doc.text("QTY", 365, y + 8, { width: 40, align: "right" });
    doc.text("UNIT (INR)", 415, y + 8, { width: 60, align: "right" });
    doc.text("AMOUNT (INR)", 480, y + 8, { width: 60, align: "right" });

    y += 32;
    doc.fillColor("#181818").fontSize(9);

    for (const item of data.items) {
      const desc = `${item.productName} — ${item.variantName}${item.sizeLabel ? ` (${item.sizeLabel})` : ""}`;
      doc.text(item.sku, 56, y, { width: 80 });
      doc.text(desc, 140, y, { width: 220 });
      doc.text(String(item.quantity), 365, y, { width: 40, align: "right" });
      doc.text(`₹${item.unitPriceInr.toLocaleString("en-IN")}`, 415, y, {
        width: 60,
        align: "right",
      });
      doc.text(`₹${(item.unitPriceInr * item.quantity).toLocaleString("en-IN")}`, 480, y, {
        width: 60,
        align: "right",
      });
      y += 26;
      doc.moveTo(48, y - 6).lineTo(547, y - 6).strokeColor("#E5E0D8").lineWidth(0.5).stroke();
    }

    // Totals
    y += 16;
    const addTotalRow = (label: string, val: string, bold = false) => {
      doc.fontSize(bold ? 11 : 9).fillColor(bold ? "#181818" : "#696969");
      doc.text(label, 340, y, { width: 130, align: "right" });
      doc.fillColor("#181818").text(val, 475, y, { width: 65, align: "right" });
      y += bold ? 22 : 18;
    };

    addTotalRow("Subtotal", `₹${data.subtotalInr.toLocaleString("en-IN")}`);
    if (data.discountInr > 0) {
      addTotalRow("Discount", `-₹${data.discountInr.toLocaleString("en-IN")}`);
    }
    addTotalRow(
      "Shipping",
      data.shippingInr === 0 ? "Complimentary" : `₹${data.shippingInr.toLocaleString("en-IN")}`
    );
    addTotalRow("Included GST (18%)", `₹${data.gstInr.toLocaleString("en-IN")}`);
    doc.moveTo(340, y - 4).lineTo(547, y - 4).strokeColor("#181818").lineWidth(0.8).stroke();
    y += 6;
    addTotalRow("Total Payable", `₹${data.totalInr.toLocaleString("en-IN")}`, true);

    doc
      .fontSize(8)
      .fillColor("#696969")
      .text(
        "CRAFYOR Studio · 150 Feet Ring Road, Rajkot 360005, Gujarat, India · hello@crafyor.in",
        48,
        760,
        { align: "center", width: 499 }
      );

    doc.end();
  });
}
