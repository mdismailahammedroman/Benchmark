import z from "zod";

export const projectCreateValidation = z.object({
  projectName: z
    .string()
    .min(3, "Project name must be at least 3 characters long"),
  reference: z.string().min(3, "Reference must be at least 3 characters long"),
  frequency: z.string().min(3, "Frequency must be specified"),
  instrumentation: z.string().min(3, "Instrumentation type must be specified"),
  warning: z.object({
    easting: z.coerce.number(),
    northing: z.coerce.number(),
    level: z.coerce.number().min(0),
  }),
  alert: z.object({
    easting: z.coerce.number(),
    northing: z.coerce.number(),
    level: z.coerce.number().min(0),
  }),
  sections: z.array(
    z.object({
      sectionName: z.enum(["Front", "Rear", "Side"]),
      targets: z.array(
        z.object({
          targetName: z.string().min(1),
          readings: z.object({
            E: z.number(),
            N: z.number(),
            Z: z.number(),
          }),
          movementFromBase: z.object({
            E: z.number(),
            N: z.number(),
            Z: z.number(),
          }),
          movementFromPrevious: z.object({
            E: z.number(),
            N: z.number(),
            Z: z.number(),
          }),
        }),
      ),
    }),
  ),
});
