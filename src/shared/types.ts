import type { z } from 'zod';
import type {
  CardSchema,
  ConditionSchema,
  DialogueChoiceSchema,
  DialogueLineSchema,
  DialogueNodeSchema,
  DialogueSchema,
  DistrictSchema,
  HawkerSchema,
  HawkerStallSchema,
  MrtSchema,
  PsychologyEntrySchema,
  ResidentSchema,
  ScheduleEntrySchema,
  SpotSchema,
  SpriteVariantSchema,
  StringTree,
  TiledMapSchema,
  TiledObjectLayerSchema,
  TiledObjectSchema,
  TiledTileLayerSchema,
} from './schemas';

export type Spot = z.infer<typeof SpotSchema>;
export type District = z.infer<typeof DistrictSchema>;
export type HawkerConfig = z.infer<typeof HawkerSchema>;
export type HawkerStallConfig = z.infer<typeof HawkerStallSchema>;
export type TiledMap = z.infer<typeof TiledMapSchema>;
export type TiledTileLayer = z.infer<typeof TiledTileLayerSchema>;
export type TiledObjectLayer = z.infer<typeof TiledObjectLayerSchema>;
export type TiledObject = z.infer<typeof TiledObjectSchema>;
export type ScheduleEntry = z.infer<typeof ScheduleEntrySchema>;
export type SpriteVariant = z.infer<typeof SpriteVariantSchema>;
export type Resident = z.infer<typeof ResidentSchema>;
export type Condition = z.infer<typeof ConditionSchema>;
export type DialogueLine = z.infer<typeof DialogueLineSchema>;
export type DialogueChoice = z.infer<typeof DialogueChoiceSchema>;
export type DialogueNode = z.infer<typeof DialogueNodeSchema>;
export type Dialogue = z.infer<typeof DialogueSchema>;
export type Card = z.infer<typeof CardSchema>;
export type MrtNetwork = z.infer<typeof MrtSchema>;
export type MrtLine = MrtNetwork['lines'][number];
export type MrtStation = MrtNetwork['stations'][number];
export type PsychologyEntry = z.infer<typeof PsychologyEntrySchema>;
export type { StringTree };

/** A district's always-loaded data. The tile map is loaded on demand. */
export interface DistrictBundle {
  meta: District;
  spots: Spot[];
}

/** Everything in content/ except the tile maps (which load per district). */
export interface ContentBundle {
  districts: Record<string, DistrictBundle>;
  residents: Resident[];
  dialogues: Record<string, Dialogue>;
  cards: Card[];
  mrt: MrtNetwork;
  psychology: PsychologyEntry[];
  strings: StringTree;
}

/** The subset of content the simulation needs. Text is deliberately absent. */
export interface SimContent {
  districts: Record<string, DistrictBundle>;
  residents: Resident[];
  mrt: MrtNetwork;
  psychology: PsychologyEntry[];
  /** Number of ambient chatter lines per resident (the sim picks an index; the game shows text). */
  chatterCounts: Record<string, number>;
}

export function toSimContent(content: ContentBundle): SimContent {
  const chatterCounts: Record<string, number> = {};
  for (const r of content.residents) {
    chatterCounts[r.id] = content.dialogues[r.dialogueId]?.chatter.length ?? 0;
  }
  return {
    districts: content.districts,
    residents: content.residents,
    mrt: content.mrt,
    psychology: content.psychology,
    chatterCounts,
  };
}
