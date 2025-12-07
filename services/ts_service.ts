import fs from "fs";
import path from "path";

/**
 * Escreve um objeto JS/TS em um arquivo .ts como uma constante exportada,
 * com a tipagem explícita passada pelo chamador.
 */
export function writeObjectToTsFile<T>(
  data: T,
  filepath: string,
  exportName: string,
  typeName?: string // <--- Tipo TS opcional
) {
  const fullPath = path.resolve(filepath);

  // cria diretório se não existir
  const dir = path.dirname(fullPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  const serialized = JSON.stringify(data, null, 2);

  const headerType =
    typeName ? `export const ${exportName}: ${typeName} = ${serialized} as const;`
             : `export const ${exportName} = ${serialized} as const;`;

  const fileContents = [
    "// Arquivo gerado automaticamente – não editar manualmente",
    `// Data: ${new Date().toISOString()}`,
    "",
    typeName ? `import type { ${typeName} } from "./types";` : "",
    headerType,
    ""
  ].join("\n");

  fs.writeFileSync(fullPath, fileContents, "utf8");
  console.log(`✅ Arquivo atualizado: ${fullPath}`);
}
