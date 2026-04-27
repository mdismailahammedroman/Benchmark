/* eslint-disable @typescript-eslint/no-explicit-any */
import puppeteer, { Browser } from "puppeteer";
import handlebars from "handlebars";
import fs from "fs";
import path from "path";
import { registerHandlebarsHelpers } from "../../utils/handlebars.helpers";

registerHandlebarsHelpers();

export class PDFGeneratorService {
  private browser: Browser | null = null;

  private async getBrowser() {
    if (!this.browser) {
      this.browser = await puppeteer.launch({
        headless: true,
        protocolTimeout: 120000,
        args: [
          "--no-sandbox",
          "--disable-setuid-sandbox",
          "--disable-dev-shm-usage",
          "--disable-gpu",
        ],
      });
    }

    return this.browser;
  }

  async generateFromData(data: any): Promise<Buffer> {
    const templatePath = path.join(
      process.cwd(),
      "src/app/utils/templates/report-template.hbs",
    );

    if (!fs.existsSync(templatePath)) {
      throw new Error(`Template not found at: ${templatePath}`);
    }

    const templateContent = fs.readFileSync(templatePath, "utf-8");
    const template = handlebars.compile(templateContent);

    console.log("Generating PDF with:", {
      sections: data.sections?.length,
      totalTargets: data.projectSummary?.totalTargets,
      projectStatus: data.projectSummary?.projectStatus,
    });

    const html = template(data);

    if (process.env.NODE_ENV === "development") {
      fs.writeFileSync(path.join(process.cwd(), "debug.html"), html);
    }

    const browser = await this.getBrowser();
    const page = await browser.newPage();
    page.setDefaultNavigationTimeout(0);
    page.setDefaultTimeout(0);

    try {
      await page.setViewport({
        width: 1240,
        height: 1754,
        deviceScaleFactor: 1,
      });
      await page.emulateMediaType("screen");
      await page.setContent(html, {
        waitUntil: "domcontentloaded",
        timeout: 0,
      });

      const pdf = await page.pdf({
        format: "A4",
        landscape: false,
        preferCSSPageSize: true,
        printBackground: true,
        margin: { top: "0", bottom: "0", left: "0", right: "0" },
        timeout: 0,
      });

      return Buffer.from(pdf);
    } catch (err) {
      // Reset cached browser so next call gets a fresh instance
      await this.browser?.close().catch(() => null);
      this.browser = null;
      throw err;
    } finally {
      await page.close().catch(() => null);
    }
  }

  async closeBrowser() {
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
    }
  }
}

export const pdfGenerator = new PDFGeneratorService();
