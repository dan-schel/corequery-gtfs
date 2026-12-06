import z from "zod";
import { intStringSchema } from "../zod.js";
import type { GtfsConfig } from "../../../../src/config/index.js";
import { generateServiceTagSuccessionFunction } from "./generate-apply-service-tag-succession-function.js";

const lineGtfsIdsSchema = z.record(
  intStringSchema,
  z.object({
    general: z.string().array(),
    ignored: z.string().array().optional(),
  }),
);

const stopGtfsIdsSchema = z.record(
  intStringSchema,
  z.object({
    general: z.string().array(),
    positional: z.record(intStringSchema, z.string().array()).optional(),
  }),
);

const colorSchema = z.enum([
  "red",
  "yellow",
  "green",
  "cyan",
  "blue",
  "pink",
  "purple",
  "gray",
]);

const lineRoutesMappingSchema = z.record(
  intStringSchema,
  z
    .object({
      color: colorSchema.nullable(),
      stops: z
        .object({
          stopId: z.number(),
          hideUnlessServed: z.boolean(),
        })
        .array(),
      serviceTags: z.number().array(),
    })
    .array(),
);

const bonusLinesMappingSchema = z.record(
  intStringSchema,
  z.object({
    mode: z.enum(["add", "replace"]),
    lines: z.number().array(),
  }),
);

const timezoneConfigSchema = z.object({
  timezone: z.string(),
  minimumViableOffsetSeconds: z.number(),
  maximumViableOffsetSeconds: z.number(),
});

const interpolationModeSchema = z.enum(["follow-spec", "lerp"]);

const tagSuccessionMappingSchema = z.record(z.number(), z.number().array());

export const configJsonSchema: z.ZodType<GtfsConfig> = z
  .object({
    lineGtfsIds: lineGtfsIdsSchema,
    stopGtfsIds: stopGtfsIdsSchema,
    lineRoutesMapping: lineRoutesMappingSchema,
    bonusLinesMapping: bonusLinesMappingSchema.optional(),
    timezoneConfig: timezoneConfigSchema,
    interpolationMode: interpolationModeSchema.optional(),
    tagSuccessionMapping: tagSuccessionMappingSchema,
  })
  .transform((x) => ({
    ...x,
    applyServiceTagSuccession: generateServiceTagSuccessionFunction(
      x.tagSuccessionMapping,
    ),
  }));
