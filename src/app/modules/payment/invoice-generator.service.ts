// modules/payment/invoice-generator.service.ts
import puppeteer from "puppeteer";
import handlebars from "handlebars";
import fs from "fs";
import path from "path";

interface InvoiceData {
  invoiceNumber: string;
  date: Date;
  company: { name: string; email: string; address?: string; phone?: string } | null;
  user: { fullName: string; email: string; address?: string } | null;
  report: { reportNumber: string; title: string; project: { name: string } } | null;
  amount: number;
  currency: string;
}

export const generateInvoicePDF = async (data: InvoiceData): Promise<Buffer> => {
  const templateDir = path.join(process.cwd(), "src/app/utils/templates");
  const templatePath = path.join(templateDir, "invoice-template.hbs");
  
  // Create template if not exists
  if (!fs.existsSync(templatePath)) {
    if (!fs.existsSync(templateDir)) {
      await fs.promises.mkdir(templateDir, { recursive: true });
    }
    
    const defaultTemplate = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Invoice {{invoiceNumber}}</title>
  <style>
    body { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; margin: 40px; color: #333; }
    .header { text-align: center; margin-bottom: 40px; padding-bottom: 20px; border-bottom: 2px solid #eee; }
    .company-info { margin-bottom: 30px; }
    .invoice-details { margin-bottom: 30px; padding: 15px; background: #f9f9f9; border-radius: 5px; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 30px; }
    th, td { padding: 12px; text-align: left; border-bottom: 1px solid #ddd; }
    th { background-color: #f5f5f5; }
    .total { text-align: right; font-size: 18px; font-weight: bold; margin-top: 20px; }
    .footer { margin-top: 50px; text-align: center; font-size: 12px; color: #999; border-top: 1px solid #eee; padding-top: 20px; }
  </style>
</head>
<body>
  <div class="header">
    <h1>INVOICE</h1>
    <p>{{invoiceNumber}}</p>
  </div>
  
  <div class="company-info">
    <strong>{{#if company}}{{company.name}}{{else}}N/A{{/if}}</strong><br>
    {{#if company}}{{company.email}}{{/if}}<br>
    {{#if company.phone}}{{company.phone}}{{/if}}
  </div>
  
  <div class="invoice-details">
    <strong>Bill To:</strong><br>
    {{#if user}}{{user.fullName}}<br>{{user.email}}{{else}}N/A{{/if}}
  </div>
  
  <div class="invoice-details">
    <strong>Invoice Date:</strong> {{dateFormatted}}<br>
    <strong>Report:</strong> {{#if report}}{{report.title}} ({{report.reportNumber}}){{else}}N/A{{/if}}
  </div>
  
  <table>
    <thead><tr><th>Description</th><th>Quantity</th><th>Unit Price</th><th>Total</th></tr</thead>
    <tbody>
      <tr><td>Movement Monitoring Report</td><td>1</td><td>{{amountFormatted}}</td><td>{{amountFormatted}}</td></tr>
    </tbody>
  </table>
  
  <div class="total">Total Due: {{amountFormatted}}</div>
  
  <div class="footer">
    <p>Thank you for your business!</p>
    <p>Payment terms: Due upon receipt</p>
  </div>
</body>
</html>`;
    
    await fs.promises.writeFile(templatePath, defaultTemplate);
  }
  
  const templateContent = await fs.promises.readFile(templatePath, "utf-8");
  const template = handlebars.compile(templateContent);
  
  const html = template({
    ...data,
    dateFormatted: data.date.toLocaleDateString("en-GB"),
    amountFormatted: new Intl.NumberFormat("en-GB", {
      style: "currency",
      currency: data.currency.toUpperCase(),
    }).format(data.amount),
  });
  
  const browser = await puppeteer.launch({ 
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox"]
  });
  
  try {
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: "networkidle0" });
    
    const pdf = await page.pdf({
      format: "A4",
      printBackground: true,
      margin: { top: "20mm", bottom: "20mm", left: "15mm", right: "15mm" },
    });
    
    return Buffer.from(pdf);
  } finally {
    await browser.close();
  }
};