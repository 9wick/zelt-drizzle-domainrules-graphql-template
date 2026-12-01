/** Reads a text input the form itself declares; a missing one means markup and code disagree. */
export const textField = (form: FormData, name: string): string => {
  const value = form.get(name);
  if (typeof value !== 'string') throw new Error(`Form field "${name}" is missing`);
  return value;
};
