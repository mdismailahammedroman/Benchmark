import { z } from "zod";

const dateLikeSchema = z.union([z.string().min(1), z.date()]);

const readingNumberSchema = z
  .number({ message: "Reading value must be a number" })
  .finite("Reading value must be finite");

export const createSurveyReadingValidation = z.object({
  target: z.string().min(1, "Target is required"),
  section: z.string().min(1, "Target is required"),
  project: z.string().min(1, "Target is required"),
  surveyDate: dateLikeSchema,
  easting: readingNumberSchema,
  northing: readingNumberSchema,
  level: readingNumberSchema,
});

export const updateSurveyReadingValidation = z
  .object({
    surveyDate: dateLikeSchema.optional(),
    easting: readingNumberSchema.optional(),
    northing: readingNumberSchema.optional(),
    level: readingNumberSchema.optional(),
  })
  .refine((payload) => Object.keys(payload).length > 0, {
    message: "At least one field is required",
  });

export const bulkSurveyReadingValidation = z.object({
  surveyDate: dateLikeSchema,
  readings: z
    .array(
      z.object({
        target: z.string().min(1, "Target is required"),
        easting: readingNumberSchema,
        northing: readingNumberSchema,
        level: readingNumberSchema,
      }),
    )
    .min(1, "At least one reading is required"),
});
