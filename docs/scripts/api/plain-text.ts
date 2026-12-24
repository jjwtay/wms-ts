/**
 * Doc comments of generated modules come from `xs:documentation` in the
 * schemas: prose, not Markdown, which mentions elements as `<Layer>`.
 */

/** `text` with what Markdown and Vue would read as markup escaped. */
export function plainText(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/\{\{/g, "&#123;&#123;");
}
