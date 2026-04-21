import { StatusCodes } from "http-status-codes";
import { AppError } from "./AppError";

interface CSVRow {
  name: string;
  easting: number;
  northing: number;
  level: number;
  surveyDate: string;  // Add this field for surveyDate
}

export const parseCSVRows = (csv: string): CSVRow[] => {
  const lines = csv.split(/\r?\n/).filter((l) => l.trim());
  if (lines.length < 2) {
    throw new AppError(
      StatusCodes.BAD_REQUEST,
      "CSV must have a header row and at least one data row",
    );
  }

  const header = lines[0]!
    .toLowerCase()
    .split(",")
    .map((h) => h.trim());
  const nameIdx = header.indexOf("name");
  const eastingIdx = header.indexOf("easting");
  const northingIdx = header.indexOf("northing");
  const levelIdx = header.indexOf("level");
  const surveyDateIdx = header.indexOf("surveydate");  // Check for surveyDate column
  
  if ([surveyDateIdx, nameIdx, eastingIdx, northingIdx, levelIdx].includes(-1)) {
    throw new AppError(
      StatusCodes.BAD_REQUEST,
      "CSV must have columns: name, easting, northing, level, surveyDate",
    );
  }

  const rows: CSVRow[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i]!.split(",").map((c) => c.trim());
    const name = cols[nameIdx] ?? "";
    if (!name) continue;

    const easting = parseFloat(cols[eastingIdx] ?? "");
    const northing = parseFloat(cols[northingIdx] ?? "");
    const level = parseFloat(cols[levelIdx] ?? "");
    const surveyDate = cols[surveyDateIdx] ?? "";  // Capture surveyDate value

    if (isNaN(easting) || isNaN(northing) || isNaN(level)) {
      throw new AppError(
        StatusCodes.BAD_REQUEST,
        `Row ${i + 1}: easting, northing, level must be valid numbers`,
      );
    }

    rows.push({ name, easting, northing, level, surveyDate });  // Store surveyDate
  }

  return rows;
};

export const escapeRegex = (text: string) =>
  text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");