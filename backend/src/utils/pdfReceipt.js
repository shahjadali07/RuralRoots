function escapePdfText(str) {
  return String(str || "")
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)")
    .replace(/[^\x20-\x7E]/g, " ");
}

/**
 * Generates a valid PDF 1.4 Buffer for a simulated RuralRoots payment receipt.
 */
function generatePaymentReceiptPdf({
  receiptNumber,
  touristName,
  farmName,
  bookingReference,
  bookingDates,
  amount,
  currency = "INR",
  paymentMethod,
  paymentReference,
  paymentDate,
}) {
  const lines = [
    { text: "RURALROOTS AGRI-TOURISM", size: 18, y: 740, bold: true },
    {
      text: "DEMO TRANSACTION RECEIPT (NO REAL MONEY CHARGED)",
      size: 11,
      y: 716,
      bold: true,
    },
    { text: "------------------------------------------------------------", size: 10, y: 696 },
    { text: `Receipt Number    : ${receiptNumber}`, size: 11, y: 672 },
    { text: `Payment Reference : ${paymentReference}`, size: 11, y: 652 },
    { text: `Payment Date      : ${paymentDate}`, size: 11, y: 632 },
    { text: `Payment Status    : SUCCESS (DEMO MODE)`, size: 11, y: 612 },
    { text: "------------------------------------------------------------", size: 10, y: 592 },
    { text: `Tourist Name      : ${touristName}`, size: 11, y: 568 },
    { text: `Farm Name         : ${farmName}`, size: 11, y: 548 },
    { text: `Booking Reference : ${bookingReference}`, size: 11, y: 528 },
    { text: `Booking Dates     : ${bookingDates}`, size: 11, y: 508 },
    { text: `Payment Method    : ${paymentMethod} (Simulated)`, size: 11, y: 488 },
    { text: `Total Amount Paid : ${currency} ${Number(amount).toFixed(2)}`, size: 12, y: 462, bold: true },
    { text: "------------------------------------------------------------", size: 10, y: 438 },
    {
      text: "SIMULATED PAYMENT - NO REAL MONEY TRANSFERRED",
      size: 10,
      y: 410,
      bold: true,
    },
    {
      text: "Thank you for supporting local farming families on RuralRoots.",
      size: 10,
      y: 386,
    },
  ];

  const streamCommands = [
    "BT",
    ...lines.map((l) => {
      const font = l.bold ? "/F2" : "/F1";
      return `${font} ${l.size} Tf 1 0 0 1 56 ${l.y} Tm (${escapePdfText(l.text)}) Tj`;
    }),
    "ET",
  ].join("\n");

  const objects = [];
  objects.push("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");
  objects.push("2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n");
  objects.push(
    "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> >>\nendobj\n"
  );
  objects.push(
    `4 0 obj\n<< /Length ${Buffer.byteLength(streamCommands, "utf8")} >>\nstream\n${streamCommands}\nendstream\nendobj\n`
  );
  objects.push(
    "5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Courier >>\nendobj\n"
  );
  objects.push(
    "6 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Courier-Bold >>\nendobj\n"
  );

  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, "utf8"));
    pdf += obj;
  }

  const xrefOffset = Buffer.byteLength(pdf, "utf8");
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += "0000000000 65535 f \n";
  for (let i = 1; i < offsets.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  return Buffer.from(pdf, "utf8");
}

module.exports = { generatePaymentReceiptPdf };
