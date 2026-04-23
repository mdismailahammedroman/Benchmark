// helpers/csvUploadHelpers.ts
import { StatusCodes } from "http-status-codes";
import { AppError } from "./AppError";

export interface CSVRow {
  name: string;
  easting: number;
  northing: number;
  level: number;
  surveyDate?: string;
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
  
  // Flexible column mapping
  const nameIdx = header.findIndex(h => h === 'name' || h === 'target' || h === 'targetname');
  const eastingIdx = header.findIndex(h => h === 'easting' || h === 'e' || h === 'x');
  const northingIdx = header.findIndex(h => h === 'northing' || h === 'n' || h === 'y');
  const levelIdx = header.findIndex(h => h === 'level' || h === 'z' || h === 'elevation');
  const surveyDateIdx = header.findIndex(h => h === 'surveydate' || h === 'date');
  
  if (nameIdx === -1 || eastingIdx === -1 || northingIdx === -1 || levelIdx === -1) {
    throw new AppError(
      StatusCodes.BAD_REQUEST,
      "CSV must have columns: name, easting, northing, level (surveyDate optional)",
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

    if (isNaN(easting) || isNaN(northing) || isNaN(level)) {
      throw new AppError(
        StatusCodes.BAD_REQUEST,
        `Row ${i + 1}: easting, northing, level must be valid numbers`,
      );
    }

    const row: CSVRow = { name, easting, northing, level };
    if (surveyDateIdx !== -1 && cols[surveyDateIdx]) {
      row.surveyDate = cols[surveyDateIdx];
    }
    
    rows.push(row);
  }

  return rows;
};

export const escapeRegex = (text: string) =>
  text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");