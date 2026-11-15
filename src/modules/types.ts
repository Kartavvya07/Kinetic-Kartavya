export type TopicId = string;
export type TopicDefinition = {
  version: 1;
  title: string;
  description: string;
  domain: string;
  aliases: string[];
  prerequisites: TopicId[];
  criterion: string;
};
export type Topic = TopicDefinition & {
  id: TopicId;
  url: string | null;
  section: string | null;
};
export type Project = {
  id: string;
  name: string;
  root: string;
  purpose: string;
  created: string;
};
export type Module = {
  id: string;
  project_id: string;
  name: string;
  purpose: string;
  paths: string;
  snapshot_id: string | null;
  plan_id: string | null;
  archived: number;
  revision: number;
  created: string;
};
export type FileSnapshot = { path: string; hash: string; content: string };
export type Snapshot = {
  id: string;
  module_id: string;
  version: number;
  files: string;
  created: string;
};
export type PlanTopic = {
  id: TopicId;
  relevance: string;
  definition?: TopicDefinition;
};
export type Plan = {
  id: string;
  module_id: string;
  snapshot_id: string;
  version: number;
  topics: string;
  status: string;
  provenance: string;
  created: string;
};
export type Question = {
  id: string;
  version: 1;
  topic: TopicId;
  type: "choice" | "explanation";
  prompt: string;
  options?: string[];
  criterion: string;
  correct?: number;
  explanation?: string;
};
export type Session = {
  id: string;
  module_id: string;
  snapshot_id: string;
  plan_id: string;
  mode: "assessed" | "practice";
  questions: string;
  status: string;
  created: string;
};
export type CriterionResult = {
  questionId: string;
  topic: TopicId;
  criterion: string;
  outcome: "demonstrated" | "not_demonstrated" | "ungradable";
  feedback: string;
};
export type Attempt = {
  id: string;
  session_id: string;
  operation_key: string;
  digest: string;
  answers: string;
  assistance: string;
  results: string;
  created: string;
};
export type Requirement = {
  skill?: string | null;
  id: string;
  start: number;
  end: number;
  text: string;
  priority: "required" | "preferred";
  topic: TopicId | null;
  included: boolean;
};
export type Job = {
  id: string;
  title: string;
  description: string;
  requirements: string;
  revision: number;
  reviewed: number;
  preparation: string | null;
  created: string;
};
export type Interview = {
  id: string;
  job_id: string;
  job_revision: number;
  snapshot_id: string | null;
  module_id: string | null;
  mode: "practice" | "coached";
  questions: string;
  answers: string | null;
  feedback: string | null;
  created: string;
};
export type Run = {
  id: string;
  module_id: string;
  snapshot_id: string;
  revision: number;
  provider: string;
  kind: string;
  status: string;
  error: string | null;
  result: string | null;
  created: string;
  updated: string;
};
export type Grant = {
  id: string;
  module_id: string;
  permissions: string;
  revoked: number;
  expires: string;
  created: string;
};
export type Submission = {
  id: string;
  grant_id: string;
  operation_key: string;
  kind: string;
  digest: string;
  payload: string;
  status: string;
  created: string;
};
