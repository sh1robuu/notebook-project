export const parameterNames = ["a", "b", "c", "m", "k"] as const;
export type GraphValues = Partial<
  Record<(typeof parameterNames)[number], number>
>;
export type GraphParameters = { template: string; values: GraphValues };
export const defaults = { a: 1, b: 0, c: 0, m: 0, k: 1 };
// Match whole identifiers so that abs, acos and other functions keep their names.
export function bindParameters(template: string, input: GraphValues) {
  const values: GraphValues = {};
  const source = template.replace(/[a-zA-Z_][a-zA-Z_0-9]*/g, (word) => {
    if (!/^[abcmkx]+$/.test(word)) return word;
    return word.replace(/[abcmk]/g, (key) => {
      const k = key as keyof GraphValues;
      const number = input[k] ?? defaults[k];
      values[k] = number;
      return "(" + number + ")";
    });
  });
  return { source, values };
}
