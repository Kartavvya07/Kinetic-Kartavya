import { z } from "zod";
import { topics as catalog } from "../../resources/catalog";
import { Store, json } from "../server/db";
import { DomainError } from "../server/files";
import type { PlanTopic, Topic, TopicDefinition } from "./types";

const text = (max: number) => z.string().trim().min(1).max(max);
export const topicId = z
  .string()
  .max(80)
  .regex(/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/);
export const topicDefinition = z
  .object({
    version: z.literal(1),
    title: text(150),
    description: text(2000),
    domain: text(80),
    aliases: z.array(text(150)).max(12),
    prerequisites: z.array(topicId).max(12),
    criterion: text(1000),
  })
  .strict();
export const topicList = z
  .array(
    z
      .object({
        id: topicId,
        relevance: text(1000),
        definition: topicDefinition.optional(),
      })
      .strict(),
  )
  .min(1)
  .max(24);

function canonical(input: TopicDefinition): TopicDefinition {
  const definition = topicDefinition.parse(input);
  const aliases = definition.aliases.map((s) =>
    s.toLowerCase().replace(/\s+/g, " "),
  );
  if (
    new Set(aliases).size !== aliases.length ||
    new Set(definition.prerequisites).size !== definition.prerequisites.length
  )
    throw new DomainError("Aliases and prerequisites must be unique.");
  return {
    ...definition,
    aliases: aliases.sort(),
    prerequisites: [...definition.prerequisites].sort(),
  };
}
const publicTopics: Topic[] = catalog.map((t) => ({
  ...t,
  version: 1,
  description: t.criterion,
  domain: "software",
  aliases: [],
}));
function definitionOf(topic: Topic): TopicDefinition {
  return canonical({
    version: topic.version,
    title: topic.title,
    description: topic.description,
    domain: topic.domain,
    aliases: topic.aliases,
    prerequisites: topic.prerequisites,
    criterion: topic.criterion,
  });
}

export class Topics {
  constructor(readonly store: Store) {}
  list(moduleId?: string): Topic[] {
    const records = new Map(publicTopics.map((t) => [t.id, t]));
    // Definitions live with their source-owned plans, so deleting a project also
    // erases its private topic text without leaving a global derived cache.
    for (const plan of this.store.all<{ topics: string }>(
      moduleId
        ? "SELECT topics FROM plans WHERE id=(SELECT plan_id FROM modules WHERE id=?)"
        : "SELECT topics FROM plans WHERE status IN ('adopted','superseded') ORDER BY created,id",
      ...(moduleId ? [moduleId] : []),
    ))
      for (const topic of json<PlanTopic[]>(plan.topics))
        if (topic.definition && !records.has(topic.id))
          records.set(topic.id, {
            id: topic.id,
            ...topic.definition,
            url: null,
            section: null,
          });
    return [...records.values()];
  }
  validate(input: PlanTopic[]): PlanTopic[] {
    const selected = topicList.parse(input);
    if (new Set(selected.map((t) => t.id)).size !== selected.length)
      throw new DomainError("Topics must be unique.");
    const known = new Map(this.list().map((t) => [t.id, t]));
    const definitions = new Map<string, TopicDefinition>();
    const normalized = selected.map((topic) => {
      const existing = known.get(topic.id);
      const definition = topic.definition
        ? canonical(topic.definition)
        : existing
          ? definitionOf(existing)
          : null;
      if (!definition)
        throw new DomainError(`Define the unfamiliar topic: ${topic.id}.`);
      if (
        existing &&
        JSON.stringify(definition) !== JSON.stringify(definitionOf(existing))
      )
        throw new DomainError(
          `Topic ${topic.id} already has a different definition. Reuse it or choose a new ID.`,
          409,
        );
      definitions.set(topic.id, definition);
      return {
        id: topic.id,
        relevance: topic.relevance,
        ...(catalog.some((t) => t.id === topic.id) ? {} : { definition }),
      };
    });
    if (new Set([...known.keys(), ...definitions.keys()]).size > 500)
      throw new DomainError(
        "Topic limit reached (500). Remove unused project records first.",
      );
    const visiting = new Set<string>(),
      visited = new Set<string>();
    const visit = (key: string) => {
      if (visiting.has(key))
        throw new DomainError("Topic prerequisites contain a cycle.");
      if (visited.has(key)) return;
      visiting.add(key);
      for (const prerequisite of definitions.get(key)!.prerequisites) {
        if (!definitions.has(prerequisite))
          throw new DomainError(`Include prerequisite: ${prerequisite}.`);
        visit(prerequisite);
      }
      visiting.delete(key);
      visited.add(key);
    };
    selected.forEach((t) => visit(t.id));
    return normalized;
  }
  get(id: string) {
    const topic = this.list().find((t) => t.id === id);
    if (!topic) throw new DomainError(`Unknown topic: ${id}.`);
    return topic;
  }
}
