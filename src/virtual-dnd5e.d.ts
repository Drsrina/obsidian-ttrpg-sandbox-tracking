declare module "virtual:dnd5e-consulta-ptbr" {
  export interface BundledMarkdownDoc {
    /** Relative path inside dnd5e-consulta-ptbr, using forward slashes */
    path: string;
    content: string;
  }

  export const DND5E_CONSULTA_DOCS: BundledMarkdownDoc[];
}
