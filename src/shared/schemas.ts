// Zod schemas for every content file. The validator (tools/validate-content.ts), the game loader
// and the headless runner all parse content through these, so a bad file fails loudly and early.
import { z } from 'zod';
import {
  ACTIVITIES,
  BOTTOM_STYLES,
  BUILDS,
  COLOR_NAMES,
  FACINGS,
  HAIR_STYLES,
  ID_PATTERN,
  PROPS,
  REVIEW_STATUS,
  ROLES,
  SPOT_KINDS,
  TIMES_OF_DAY,
  WEATHER_KINDS,
} from './ids';

export const Id = z.string().regex(ID_PATTERN, 'ids are lower_snake_case');
export const TimeStr = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'time must be HH:MM (24h)');
export const Color = z.enum(COLOR_NAMES);
export const HexColor = z.string().regex(/^#[0-9A-Fa-f]{6}$/);

// ---------------------------------------------------------------- districts

export const SpotSchema = z.strictObject({
  id: Id,
  x: z.number().int().min(0),
  y: z.number().int().min(0),
  kind: z.enum(SPOT_KINDS),
  shelter: z.boolean().optional(),
  facing: z.enum(FACINGS).optional(),
});
export const SpotsFileSchema = z.array(SpotSchema).min(1);

export const HawkerStallSchema = z.strictObject({
  id: Id,
  name: z.string().min(1),
  operator: Id,
  cookSpot: Id,
  /** Front of the queue first; the first spot is where the customer orders. */
  queueSpots: z.array(Id).min(2),
});

export const HawkerSchema = z.strictObject({
  entry: Id,
  trayReturn: Id,
  waitSpot: Id,
  stalls: z.array(HawkerStallSchema).min(1),
  seats: z.array(Id).min(1),
  servingMinutes: z.tuple([z.number().positive(), z.number().positive()]),
  eatingMinutes: z.tuple([z.number().positive(), z.number().positive()]),
});

export const DistrictFeaturesSchema = z.strictObject({
  indoor: z.boolean().optional(),
  lanterns: z.boolean().optional(),
  festivalLights: z.boolean().optional(),
  lightUp: z.boolean().optional(),
  parallaxSky: z.boolean().optional(),
});

export const DistrictSchema = z.strictObject({
  id: Id,
  name: z.string().min(1),
  subtitle: z.string().min(1),
  station: Id,
  size: z.strictObject({ w: z.number().int().min(10), h: z.number().int().min(10) }),
  /** Where the player appears when arriving by train. */
  spawn: Id,
  /** The station entrance: residents enter/leave here and the player opens the MRT map here. */
  stationSpot: Id,
  explorable: z.boolean(),
  /**
   * A new game starts here: who greets the player and hands over the transport card, where the
   * player appears, which district they are sent to, and who looks out for them there.
   */
  intro: z.strictObject({ greeter: Id, start: Id, nextDistrict: Id, guide: Id }).optional(),
  features: DistrictFeaturesSchema,
  places: z.strictObject({ hawker: HawkerSchema.optional() }),
});

const TiledProperty = z.object({ name: z.string(), type: z.string(), value: z.unknown() });

export const TiledTileLayerSchema = z.object({
  type: z.literal('tilelayer'),
  name: z.string(),
  width: z.number().int(),
  height: z.number().int(),
  data: z.array(z.number().int().min(0)),
});
export const TiledObjectSchema = z.object({
  id: z.number().int(),
  name: z.string(),
  type: z.string(),
  x: z.number(),
  y: z.number(),
  width: z.number(),
  height: z.number(),
  point: z.boolean().optional(),
  properties: z.array(TiledProperty).optional(),
});
export const TiledObjectLayerSchema = z.object({
  type: z.literal('objectgroup'),
  name: z.string(),
  objects: z.array(TiledObjectSchema),
});
export const TiledMapSchema = z.object({
  type: z.literal('map'),
  orientation: z.literal('orthogonal'),
  width: z.number().int(),
  height: z.number().int(),
  tilewidth: z.literal(16),
  tileheight: z.literal(16),
  layers: z.array(z.union([TiledTileLayerSchema, TiledObjectLayerSchema])),
  tilesets: z.array(z.object({ firstgid: z.number().int(), name: z.string() }).loose()).min(1),
});

// ---------------------------------------------------------------- residents

export const ScheduleEntrySchema = z.strictObject({
  time: TimeStr,
  district: Id,
  spot: Id,
  activity: z.enum(ACTIVITIES),
  options: z
    .strictObject({
      /** meal: place a tissue packet on a seat before queueing. */
      chope: z.boolean().optional(),
      /** meal: preferred hawker stall id. */
      stall: Id.optional(),
      /** jog/stroll: spots to loop through. */
      route: z.array(Id).min(2).optional(),
    })
    .optional(),
});

export const SpriteVariantSchema = z.strictObject({
  skin: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  hair: z.enum(HAIR_STYLES),
  hairColor: Color,
  top: Color,
  accent: Color,
  bottom: Color,
  bottomStyle: z.enum(BOTTOM_STYLES),
  shoes: Color,
  prop: z.enum(PROPS),
  build: z.enum(BUILDS),
  glasses: z.boolean(),
});

export const ResidentSchema = z.strictObject({
  id: Id,
  name: z.string().min(1),
  pronouns: z.enum(['she/her', 'he/him', 'they/them']),
  age: z.number().int().min(6).max(100),
  role: z.enum(ROLES),
  /** Shown in the dialogue box under the name, e.g. "Kopi stall hawker". */
  title: z.string().min(1).max(28),
  /** A sentence or two of inner life. Shown nowhere yet; used by the optional AI chat provider. */
  bio: z.string().min(20),
  homeDistrict: Id,
  homeSpot: Id,
  spriteVariant: SpriteVariantSchema,
  portrait: z.strictObject({
    background: Color,
    expression: z.enum(['smile', 'calm', 'grin']),
  }),
  voice: z.strictObject({ pitch: z.number().min(0.5).max(2) }),
  dialogueId: Id,
  psychologyId: Id,
  schedule: z.strictObject({
    weekday: z.array(ScheduleEntrySchema).min(1),
    weekend: z.array(ScheduleEntrySchema).min(1),
  }),
});

// ---------------------------------------------------------------- dialogue

export const ConditionSchema = z.strictObject({
  time: z.array(z.enum(TIMES_OF_DAY)).min(1).optional(),
  weather: z.array(z.enum(WEATHER_KINDS)).min(1).optional(),
  district: z.array(Id).min(1).optional(),
  weekend: z.boolean().optional(),
  /** All of these cards collected. */
  hasCards: z.array(Id).min(1).optional(),
  /** None of these cards collected. */
  lacksCards: z.array(Id).min(1).optional(),
  /** Whether the player has talked to this resident before. */
  met: z.boolean().optional(),
});

export const DialogueLineSchema = z.union([
  z.string().min(1),
  z.strictObject({ text: z.string().min(1), if: ConditionSchema }),
]);

export const DialogueChoiceSchema = z.strictObject({
  text: z.string().min(1).max(34),
  next: z.string().min(1),
  if: ConditionSchema.optional(),
});

export const DialogueNodeSchema = z.strictObject({
  lines: z.array(DialogueLineSchema).min(1),
  choices: z.array(DialogueChoiceSchema).min(1).max(3).optional(),
  /** Node to continue to when there are no choices; omitted or "end" closes the dialogue. */
  next: z.string().min(1).optional(),
  /** Card unlocked when the last line of this node is shown. */
  unlock: Id.optional(),
});

export const DialogueSchema = z.strictObject({
  id: Id,
  /** First entry whose condition passes is the opening node. */
  start: z.array(z.strictObject({ node: Id, if: ConditionSchema.optional() })).min(1),
  nodes: z.record(Id, DialogueNodeSchema),
  /** Short ambient lines shown as speech bubbles when two residents chat. */
  chatter: z.array(z.string().min(1).max(48)).min(2),
});

// ---------------------------------------------------------------- culture cards

export const CardSchema = z.strictObject({
  id: Id,
  title: z.string().min(1).max(30),
  district: Id,
  icon: Id,
  taughtBy: Id,
  body: z.string().min(40),
  tryIt: z.string().min(10),
  /** Shown on the locked card, e.g. "Someone at the void deck might know". */
  hint: z.string().min(5),
  reviewStatus: z.literal(REVIEW_STATUS),
});
export const CardsFileSchema = z.strictObject({ cards: z.array(CardSchema) });

// ---------------------------------------------------------------- transit

export const MrtSchema = z.strictObject({
  lines: z
    .array(
      z.strictObject({
        id: Id,
        name: z.string().min(1),
        short: z.string().min(1).max(3),
        colour: HexColor,
        stops: z.array(Id).min(2),
      }),
    )
    .min(1),
  stations: z
    .array(
      z.strictObject({
        id: Id,
        name: z.string().min(1),
        district: Id.nullable(),
        /** Position on the schematic MRT map, in UI pixels. */
        map: z.strictObject({
          x: z.number(),
          y: z.number(),
          /** Where the name goes, relative to the station; `width` wraps long names. */
          label: z.strictObject({
            dx: z.number(),
            dy: z.number(),
            align: z.enum(['left', 'right']),
            width: z.number().positive().optional(),
          }),
        }),
      }),
    )
    .min(2),
  timing: z.strictObject({
    minutesPerStop: z.number().positive(),
    transferMinutes: z.number().min(0),
    waitMinutes: z.number().min(0),
  }),
});

// ---------------------------------------------------------------- psychology (placeholder)

export const PsychologyEntrySchema = z.strictObject({
  id: Id,
  traits: z.record(z.string(), z.unknown()),
  notes: z.string(),
});
export const PsychologyFileSchema = z.array(PsychologyEntrySchema);

// ---------------------------------------------------------------- strings

export type StringTree = { [key: string]: string | StringTree };
export const StringTreeSchema: z.ZodType<StringTree> = z.lazy(() =>
  z.record(z.string(), z.union([z.string(), StringTreeSchema])),
);
