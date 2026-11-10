// Reviewed symbolic generator v1: only arithmetic/list/control/function semantics below are scored.
// No Python interpreter or learner-supplied program is executed.
export const basicPythonSubtopics = [
  "values and types",
  "control flow",
  "collections",
  "functions",
] as const;
export type GeneratedItem = {
  prompt: string;
  options: string[];
  criterion: string;
  subtopic: string;
  correct: number;
  explanation: string;
  generator: string;
};
export function pythonItem(
  subtopic: string,
  seed: number,
  remedial: boolean,
): GeneratedItem {
  const a = 2 + (seed % 7),
    b = 2 + (Math.floor(seed / 7) % 5);
  let prompt: string,
    correct: string,
    alternatives: string[],
    explanation: string;
  if (subtopic === "values and types") {
    prompt = remedial
      ? `What does print(${a} + ${b}) output in Python?`
      : `What does print(${a * b + 1} // ${b}) output in Python?`;
    correct = String(remedial ? a + b : a);
    alternatives = [String(Number(correct) + 1), String(Number(correct) - 1)];
    explanation = remedial
      ? "Adding integers produces their sum."
      : "Integer floor division rounds this positive quotient down to the whole number.";
  } else if (subtopic === "control flow") {
    prompt = remedial
      ? `How many times does this loop run?\nfor i in range(${a}):\n    print(i)`
      : `What does this output?\ntotal = 0\nfor i in range(1, ${a + 1}):\n    total += i\nprint(total)`;
    correct = String(remedial ? a : (a * (a + 1)) / 2);
    alternatives = [String(Number(correct) + a), String(Number(correct) - 1)];
    explanation = remedial
      ? "range(n) yields n integers, from zero through n minus one."
      : "The stop value is excluded; the loop adds the integers from 1 through the displayed bound.";
  } else if (subtopic === "collections") {
    prompt = remedial
      ? `What does print([${a}, ${b}, ${a + b}][0]) output?`
      : `What does this output?\nitems = [${a}, ${b}, ${a + b}]\ncopy = items[:]\ncopy.append(${a * b})\nprint(len(items))`;
    correct = String(remedial ? a : 3);
    alternatives = remedial ? [String(a + b), String(a + 1)] : ["4", "2"];
    explanation = remedial
      ? "List indices start at zero."
      : "A full slice creates a separate list; appending to the copy does not change the original list length.";
  } else if (subtopic === "functions") {
    prompt = remedial
      ? `What does this output?\ndef increment(x):\n    return x + 1\nprint(increment(${a}))`
      : `What does this output?\ndef add(x, y=${b}):\n    return x + y\nprint(add(${a}))`;
    correct = String(remedial ? a + 1 : a + b);
    alternatives = [String(Number(correct) + 1), String(Number(correct) - 1)];
    explanation = remedial
      ? "The function returns its argument plus one."
      : "The call uses the default value for y and returns the sum.";
  } else throw new Error("Outside basic Python policy.");
  const choices = [correct, ...alternatives];
  const rotate = seed % 3;
  const options = [...choices.slice(rotate), ...choices.slice(0, rotate)];
  return {
    prompt,
    options,
    correct: options.indexOf(correct),
    criterion: `Trace basic Python ${subtopic} semantics`,
    subtopic,
    explanation,
    generator: "python-symbolic-v1",
  };
}
