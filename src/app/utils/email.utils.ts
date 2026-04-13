import sgMail from "@sendgrid/mail";
import handlebars from "handlebars";
import fs from "fs";
import path from "path";
import { envVar } from "../config/envVar.ts";

// Set Send Grid API Key
sgMail.setApiKey(envVar.SENDGRID.SENDGRID_API_KEY);
console.log("API Key: ", process.env.SENDGRID_API_KEY);
console.log("From Email: ", process.env.SENDGRID_FROM_EMAIL);
type TemplateData = Record<string, unknown>;

// Compile the Handlebars template with provided data
export const compileTemplate = (templateName: string, data: TemplateData) => {
  const filePath = path.join(
    process.cwd(),
    "src/app/utils/templates",
    `${templateName}.hbs`,
  );
  const source = fs.readFileSync(filePath, "utf-8");
  const template = handlebars.compile(source);

  return template(data);
};

// Send email with dynamic content
export const sendEmail = async (
  to: string,
  subject: string,
  templateName: string,
  templateData: TemplateData,
) => {
  const html = compileTemplate(templateName, templateData);

  const msg = {
    to,
    from: envVar.SENDGRID.SENDGRID_FROM_EMAIL,
    subject,
    html,
  };

  await sgMail.send(msg);
};
