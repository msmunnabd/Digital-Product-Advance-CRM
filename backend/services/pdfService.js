const PDFDocument = require('pdfkit');

/**
 * PDF Service for generating official A4 Invoices for MS Digital Store
 */
class PDFService {
  /**
   * Generates a branded vector A4 Invoice PDF buffer
   * @param {Object} invoice - Invoice details (id, number, customer, items, total, paid, due, date, etc.)
   * @param {Object} settings - Company branding settings
   * @returns {Promise<Buffer>}
   */
  async generateInvoicePdf(invoice, settings = {}) {
    return new Promise((resolve, reject) => {
      try {
        const doc = new PDFDocument({
          size: 'A4',
          margin: 40,
          info: {
            Title: `Invoice #${invoice.invoiceNumber || invoice.id}`,
            Author: settings.company_name || 'MS Digital Store',
            Subject: 'Official Invoice Receipt',
          }
        });

        const buffers = [];
        doc.on('data', (chunk) => buffers.push(chunk));
        doc.on('end', () => resolve(Buffer.concat(buffers)));
        doc.on('error', (err) => reject(err));

        const primaryColor = '#1e3a8a'; // Deep Navy
        const accentColor = '#2563eb';  // Royal Blue
        const darkTextColor = '#0f172a'; // Slate 900
        const mutedTextColor = '#64748b'; // Slate 500
        const lightBgColor = '#f8fafc';  // Slate 50
        const isPaid = (invoice.status || '').toUpperCase() === 'PAID' || (invoice.dueAmount || 0) <= 0;

        // 1. TOP HEADER BRANDING
        doc
          .fillColor(primaryColor)
          .fontSize(22)
          .font('Helvetica-Bold')
          .text(settings.company_name || 'MS DIGITAL STORE', 40, 40);

        doc
          .fillColor(mutedTextColor)
          .fontSize(9)
          .font('Helvetica')
          .text(settings.company_tagline || 'Premium Digital Subscriptions & Software Licenses', 40, 68);

        if (settings.website_url) {
          doc.text(`Website: ${settings.website_url}`, 40, 82);
        }
        if (settings.company_phone) {
          doc.text(`Hotline / WhatsApp: ${settings.company_phone}`, 40, 95);
        }

        // 2. INVOICE TITLE & STATUS BADGE (Top Right)
        const badgeText = isPaid ? 'PAID' : (invoice.dueAmount > 0 && invoice.paidAmount > 0 ? 'PARTIAL' : 'DUE / UNPAID');
        const badgeColor = isPaid ? '#16a34a' : (badgeText === 'PARTIAL' ? '#ea580c' : '#dc2626');

        doc
          .fillColor(primaryColor)
          .fontSize(20)
          .font('Helvetica-Bold')
          .text('INVOICE', 400, 40, { align: 'right' });

        // Status Badge Box
        doc
          .roundedRect(440, 68, 115, 20, 4)
          .fill(badgeColor);

        doc
          .fillColor('#ffffff')
          .fontSize(9)
          .font('Helvetica-Bold')
          .text(badgeText, 440, 73, { width: 115, align: 'center' });

        doc
          .fillColor(darkTextColor)
          .fontSize(9)
          .font('Helvetica-Bold')
          .text(`Invoice No:`, 360, 95, { width: 90, align: 'right' })
          .font('Helvetica')
          .text(`${invoice.invoiceNumber || 'INV-' + invoice.id}`, 455, 95, { width: 100, align: 'right' });

        const dateStr = invoice.createdAt ? new Date(invoice.createdAt).toLocaleDateString('en-GB') : new Date().toLocaleDateString('en-GB');
        doc
          .font('Helvetica-Bold')
          .text(`Date:`, 360, 110, { width: 90, align: 'right' })
          .font('Helvetica')
          .text(`${dateStr}`, 455, 110, { width: 100, align: 'right' });

        if (invoice.dueDate) {
          const dueDateStr = new Date(invoice.dueDate).toLocaleDateString('en-GB');
          doc
            .font('Helvetica-Bold')
            .text(`Due Date:`, 360, 125, { width: 90, align: 'right' })
            .font('Helvetica')
            .text(`${dueDateStr}`, 455, 125, { width: 100, align: 'right' });
        }

        // Horizontal Divider
        doc
          .strokeColor('#e2e8f0')
          .lineWidth(1)
          .moveTo(40, 145)
          .lineTo(555, 145)
          .stroke();

        // 3. BILL TO (CUSTOMER DETAILS)
        const customerName = invoice.customerName || invoice.customer?.name || 'Valued Customer';
        const customerPhone = invoice.customerPhone || invoice.customer?.phones?.[0] || 'N/A';
        const customerEmail = invoice.customerEmail || invoice.customer?.emails?.[0] || 'N/A';
        const customerAddress = invoice.customerAddress || invoice.customer?.address || '';

        doc
          .fillColor(primaryColor)
          .fontSize(10)
          .font('Helvetica-Bold')
          .text('BILLED TO:', 40, 160);

        doc
          .fillColor(darkTextColor)
          .fontSize(12)
          .font('Helvetica-Bold')
          .text(customerName, 40, 175);

        doc
          .fillColor(mutedTextColor)
          .fontSize(9)
          .font('Helvetica')
          .text(`Phone: ${customerPhone}`, 40, 192)
          .text(`Email: ${customerEmail}`, 40, 206);

        if (customerAddress) {
          doc.text(`Address: ${customerAddress}`, 40, 220);
        }

        // 4. ITEMS TABLE
        let startY = 245;

        // Table Header
        doc
          .roundedRect(40, startY, 515, 24, 4)
          .fill(lightBgColor);

        doc
          .fillColor(primaryColor)
          .fontSize(9)
          .font('Helvetica-Bold')
          .text('ITEM / SERVICE DESCRIPTION', 50, startY + 7, { width: 280 })
          .text('DURATION', 330, startY + 7, { width: 70, align: 'center' })
          .text('QTY', 400, startY + 7, { width: 40, align: 'center' })
          .text('TOTAL', 450, startY + 7, { width: 95, align: 'right' });

        startY += 30;

        const items = Array.isArray(invoice.items) && invoice.items.length > 0
          ? invoice.items
          : [{ name: invoice.service || invoice.name || 'Digital Subscription', details: invoice.details || '', price: invoice.total || invoice.amount || 0, qty: 1, duration: '1 Year' }];

        items.forEach((item, idx) => {
          const itemHeight = item.details ? 34 : 24;
          const bg = idx % 2 === 0 ? '#ffffff' : '#fcfcfd';

          doc
            .rect(40, startY, 515, itemHeight)
            .fill(bg);

          doc
            .fillColor(darkTextColor)
            .fontSize(9)
            .font('Helvetica-Bold')
            .text(item.name || 'Item', 50, startY + 6, { width: 275 });

          if (item.details) {
            doc
              .fillColor(mutedTextColor)
              .fontSize(8)
              .font('Helvetica')
              .text(item.details, 50, startY + 18, { width: 275 });
          }

          doc
            .fillColor(mutedTextColor)
            .fontSize(9)
            .font('Helvetica')
            .text(item.duration || 'N/A', 330, startY + 6, { width: 70, align: 'center' })
            .text(String(item.qty || 1), 400, startY + 6, { width: 40, align: 'center' });

          const price = Number(item.price || 0);
          doc
            .fillColor(darkTextColor)
            .fontSize(9)
            .font('Helvetica-Bold')
            .text(`BDT ${price.toLocaleString()}`, 450, startY + 6, { width: 95, align: 'right' });

          // Bottom border for item row
          doc
            .strokeColor('#f1f5f9')
            .lineWidth(1)
            .moveTo(40, startY + itemHeight)
            .lineTo(555, startY + itemHeight)
            .stroke();

          startY += itemHeight;
        });

        startY += 15;

        // 5. FINANCIAL TOTALS BREAKDOWN
        const total = Number(invoice.total || invoice.totalAmount || invoice.amount || 0);
        const discount = Number(invoice.discount || 0);
        const paidAmount = Number(invoice.paidAmount !== undefined ? invoice.paidAmount : (isPaid ? total : 0));
        const dueAmount = Number(invoice.dueAmount !== undefined ? invoice.dueAmount : (isPaid ? 0 : Math.max(0, total - paidAmount)));

        const summaryBoxX = 330;
        const summaryBoxWidth = 225;

        // Subtotal
        doc
          .fillColor(mutedTextColor)
          .fontSize(9)
          .font('Helvetica')
          .text('Subtotal:', summaryBoxX, startY)
          .text(`BDT ${total.toLocaleString()}`, summaryBoxX, startY, { width: summaryBoxWidth, align: 'right' });

        startY += 18;

        if (discount > 0) {
          doc
            .fillColor('#16a34a')
            .fontSize(9)
            .text('Discount:', summaryBoxX, startY)
            .text(`- BDT ${discount.toLocaleString()}`, summaryBoxX, startY, { width: summaryBoxWidth, align: 'right' });
          startY += 18;
        }

        // Paid Amount
        doc
          .fillColor(mutedTextColor)
          .fontSize(9)
          .text('Paid Amount:', summaryBoxX, startY)
          .text(`BDT ${paidAmount.toLocaleString()}`, summaryBoxX, startY, { width: summaryBoxWidth, align: 'right' });

        startY += 20;

        // Total Due Highlight Banner
        const dueBoxBg = dueAmount > 0 ? '#fee2e2' : '#f0fdf4';
        const dueTextColor = dueAmount > 0 ? '#b91c1c' : '#15803d';

        doc
          .roundedRect(summaryBoxX, startY, summaryBoxWidth, 26, 4)
          .fill(dueBoxBg);

        doc
          .fillColor(dueTextColor)
          .fontSize(10)
          .font('Helvetica-Bold')
          .text('Balance Due:', summaryBoxX + 10, startY + 8)
          .text(`BDT ${dueAmount.toLocaleString()}`, summaryBoxX, startY + 8, { width: summaryBoxWidth - 10, align: 'right' });

        startY += 40;

        // 6. DUE PAYMENT NOTICE (If due > 0)
        if (dueAmount > 0 && settings.due_payment_notice) {
          doc
            .roundedRect(40, startY, 515, 45, 6)
            .fill('#fff1f2')
            .strokeColor('#fecdd3')
            .stroke();

          doc
            .fillColor('#9f1239')
            .fontSize(9)
            .font('Helvetica-Bold')
            .text('PAYMENT INSTRUCTIONS (বকেয়া পেমেন্ট নির্দেশনা):', 50, startY + 8);

          doc
            .fillColor('#881337')
            .fontSize(8)
            .font('Helvetica')
            .text(settings.due_payment_notice, 50, startY + 22, { width: 495 });

          startY += 55;
        }

        // 7. TERMS & CONDITIONS
        if (settings.invoice_notes) {
          doc
            .fillColor(primaryColor)
            .fontSize(8.5)
            .font('Helvetica-Bold')
            .text('TERMS & CONDITIONS:', 40, startY);

          doc
            .fillColor(mutedTextColor)
            .fontSize(7.5)
            .font('Helvetica')
            .text(settings.invoice_notes, 40, startY + 12, { width: 515, lineGap: 2 });

          startY += 45;
        }

        // 8. FOOTER
        doc
          .strokeColor('#e2e8f0')
          .lineWidth(1)
          .moveTo(40, 770)
          .lineTo(555, 770)
          .stroke();

        doc
          .fillColor(mutedTextColor)
          .fontSize(8)
          .font('Helvetica')
          .text(settings.footer_text || 'Thank you for choosing MS Digital Store! For 24/7 support, contact our hotline.', 40, 780, { width: 515, align: 'center' })
          .text(`Generated on ${new Date().toLocaleString()} | Official Digitally Verified Invoice`, 40, 792, { width: 515, align: 'center' });

        doc.end();
      } catch (err) {
        reject(err);
      }
    });
  }
}

const pdfService = new PDFService();
module.exports = pdfService;
