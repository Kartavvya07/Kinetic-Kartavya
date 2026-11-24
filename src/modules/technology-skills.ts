import devicon from "../../resources/devicon-technologies.json";

const local = new Set([
  "cplusplus",
  "css3",
  "docker",
  "git",
  "go",
  "html5",
  "java",
  "javascript",
  "nextjs",
  "nodejs",
  "postgresql",
  "python",
  "react",
  "rust",
  "typescript",
  "vuejs",
]);

// Keep established skill keys and the official spelling of frequently used names.
const names = new Map([
  ["aarch64", "AArch64"],
  ["amazonwebservices", "AWS"],
  ["c", "C"],
  ["cplusplus", "C++"],
  ["csharp", "C#"],
  ["css", "CSS"],
  ["css3", "CSS3"],
  ["denojs", "Deno"],
  ["docker", "Docker"],
  ["dot-net", ".NET"],
  ["express", "Express"],
  ["fastapi", "FastAPI"],
  ["fsharp", "F#"],
  ["git", "Git"],
  ["github", "GitHub"],
  ["gitlab", "GitLab"],
  ["go", "Go"],
  ["graphql", "GraphQL"],
  ["html5", "HTML"],
  ["java", "Java"],
  ["javascript", "JavaScript"],
  ["javafx", "JavaFX"],
  ["jquery", "jQuery"],
  ["kubernetes", "Kubernetes"],
  ["linux", "Linux"],
  ["mongodb", "MongoDB"],
  ["mysql", "MySQL"],
  ["nextjs", "Next.js"],
  ["nodejs", "Node.js"],
  ["objectivec", "Objective-C"],
  ["php", "PHP"],
  ["postgresql", "PostgreSQL"],
  ["postman", "Postman"],
  ["python", "Python"],
  ["react", "React"],
  ["reactnative", "React Native"],
  ["rust", "Rust"],
  ["sdl", "SDL"],
  ["sdl2", "SDL2"],
  ["sdl3", "SDL3"],
  ["sqlite", "SQLite"],
  ["tailwindcss", "Tailwind CSS"],
  ["typescript", "TypeScript"],
  ["vim", "Vim"],
  ["vite", "Vite blockchain"],
  ["vitejs", "Vite"],
  ["vuejs", "Vue.js"],
]);
const extraAliases = new Map([
  ["denojs", ["deno"]],
  ["mongodb", ["mongo db"]],
  ["nodejs", ["node"]],
  ["postgresql", ["postgres"]],
  ["python", ["python3", "python 3"]],
  ["sdl2", ["sdl 2"]],
  ["sdl3", ["sdl 3"]],
  ["tailwindcss", ["tailwind"]],
  ["vuejs", ["vue"]],
]);

const lookupKey = (name: string) => name.toLowerCase().replace(/[\s._-]+/g, "");
const normalize = (name: string) =>
  name.trim().toLowerCase().replace(/\s+/g, " ");
const title = (id: string) => id[0].toUpperCase() + id.slice(1);

type Technology = {
  name: string;
  key: string;
  logo: string;
  color: string;
  lightLogo: boolean;
};
const technologies = new Map<string, Technology>();
const catalog = [
  ...devicon,
  ["javafx", "#e76f00", "local"],
  ["sdl2", "#173354", "sdl"],
  ["sdl3", "#173354", "sdl"],
];
for (const [id, color, asset] of catalog) {
  const name = names.get(id) ?? title(id);
  const logo =
    id === "javafx"
      ? "/technology/javafx.png"
      : asset === "local" || local.has(id)
        ? `/technology/${id}.svg`
        : `/api/technology-logo/${asset || id}.svg`;
  technologies.set(lookupKey(id), {
    name,
    key: name.toLowerCase(),
    logo,
    color,
    lightLogo: ["express", "nextjs", "rust"].includes(id),
  });
}
for (const [id, , , ...aliases] of catalog) {
  const technology = technologies.get(lookupKey(id))!;
  for (const alias of [
    technology.name,
    ...aliases,
    ...(extraAliases.get(id) ?? []),
  ]) {
    const key = lookupKey(alias);
    if (key && !technologies.has(key)) technologies.set(key, technology);
  }
}
technologies.set("vite", technologies.get("vitejs")!);
technologies.set("jestjs", technologies.get("jest")!);

export const technologySkill = (name: string) =>
  technologies.get(lookupKey(name));
export const canonicalSkill = (name: string) =>
  technologySkill(name)?.key ?? normalize(name);

const sourceLanguages = new Map([
  ["c", "c"],
  ["cc", "c++"],
  ["cpp", "c++"],
  ["cs", "c#"],
  ["css", "css"],
  ["cxx", "c++"],
  ["go", "go"],
  ["html", "html"],
  ["java", "java"],
  ["js", "javascript"],
  ["jsx", "javascript"],
  ["kt", "kotlin"],
  ["php", "php"],
  ["py", "python"],
  ["rb", "ruby"],
  ["rs", "rust"],
  ["sql", "sql"],
  ["svelte", "svelte"],
  ["swift", "swift"],
  ["ts", "typescript"],
  ["tsx", "typescript"],
  ["vue", "vue.js"],
]);

export function sourceFileSkill(path: string) {
  const extension = path.match(/\.([a-z]+)$/i)?.[1].toLowerCase();
  return extension
    ? sourceLanguages.get(extension.replace(/^[cm](?=[jt]s$)/, ""))
    : undefined;
}

export function skillParts(label: string) {
  const whole = [{ label, offset: 0 }];
  if (technologySkill(label)) return whole;
  const parts = [...label.matchAll(/[^/&]+/g)].map(({ 0: raw, index }) => ({
    label: raw.trim(),
    offset: index + raw.length - raw.trimStart().length,
  }));
  return parts.length > 1 &&
    parts.every((part) => technologySkill(part.label)) &&
    label.split(/[\/&]/).length === parts.length
    ? parts
    : whole;
}

export function skillKeys(labels: string[]) {
  return [
    ...new Set(
      labels.flatMap((label) =>
        skillParts(label).map((part) => canonicalSkill(part.label)),
      ),
    ),
  ];
}
