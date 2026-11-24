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

// Reviewed concept questions for the full-sheet Quiz player. The earlier
// symbolic generator remains available for previously issued practice sessions.
export const pythonConcepts = [
  {
    subtopic: "values and types",
    prompt:
      "Which Python type represents a value that is either true or false?",
    options: ["Boolean", "String", "Integer", "Floating-point number"],
    correct: 0,
    explanation: "A Boolean represents a logical value: true or false.",
  },
  {
    subtopic: "control flow",
    prompt:
      "You want to repeat an operation as long as a condition remains true. Which kind of Python loop fits this task?",
    options: [
      "A while loop",
      "A for loop over a fixed list",
      "An if statement",
      "A function definition",
    ],
    correct: 0,
    explanation:
      "A while loop checks its condition before each iteration and continues while it is true.",
  },
  {
    subtopic: "collections",
    prompt:
      "You need to look up each user's email address by a unique username. Which Python collection fits best?",
    options: [
      "A dictionary",
      "A list of email addresses",
      "A set of email addresses",
      "A tuple of email addresses",
    ],
    correct: 0,
    explanation:
      "A dictionary associates each key with a value for lookup by key.",
  },
  {
    subtopic: "functions",
    prompt: "What is the purpose of a return value in a Python function?",
    options: [
      "To pass a result back to the caller",
      "To display a message automatically",
      "To rename the input",
      "To repeat the function",
    ],
    correct: 0,
    explanation:
      "A return value makes a result available to the caller for further use.",
  },
  {
    subtopic: "values and types",
    prompt:
      "A user enters digits into a plain text field. What needs to happen before Python can use that input for integer arithmetic?",
    options: [
      "Convert the text to an integer",
      "Remove all whitespace from the text",
      "Store the text in a list",
      "Compare the input to an empty string",
    ],
    correct: 0,
    explanation:
      "Input represented as text must be converted to an integer before it can be used as one in arithmetic.",
  },
  {
    subtopic: "control flow",
    prompt: "Which Python statement ends the current loop immediately?",
    options: ["Break", "Continue", "Pass", "Else"],
    correct: 0,
    explanation:
      "Break exits the nearest enclosing loop. Continue moves on to its next iteration.",
  },
  {
    subtopic: "collections",
    prompt:
      "You need to keep one copy of each distinct tag and do not care about their order. Which Python collection fits best?",
    options: ["A set", "A string", "A list", "A tuple"],
    correct: 0,
    explanation:
      "A set stores unique elements and does not preserve a sequence order.",
  },
  {
    subtopic: "functions",
    prompt: "When does Python use a parameter's default value?",
    options: [
      "When the caller omits an argument for that parameter",
      "Whenever the caller passes an empty string",
      "After every return",
      "Only when the function takes no other parameters",
    ],
    correct: 0,
    explanation:
      "A default supplies the value when the call does not provide an argument for that parameter.",
  },
];
