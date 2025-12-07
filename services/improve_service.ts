import { improveRulesSystemPrompt, improveRulesUserPrompt } from "../prompts/Rules/new_rules_prompt";
import { RubricSummary, Rules } from "../types";
import { llm_call_chat } from "./llm_service";
import fs from 'fs';

/**
 * Gera alterações ou novas regras baseado nas avaliações ruins
 * e agrega ao conjunto de regras existente, com log estruturado das alterações.
 */
export async function generateImprovedRules(oldRules: Rules, summary: RubricSummary[]): Promise<Rules | null> {
  try {
    // 1. Preparar prompts
    const systemPrompt = improveRulesSystemPrompt();
    const userPrompt = improveRulesUserPrompt(oldRules, summary);

    const messages: { role: "system" | "user" | "assistant"; content: string }[] = [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt }
    ];

    const jsonString = JSON.stringify(messages, null, 2); // o 2 é para identação

    // 2. Chamada ao modelo
    const responseText = await llm_call_chat(messages);
    fs.writeFile('prompt.json', jsonString, (err) => {
  if (err) {
    console.error('Erro ao salvar arquivo:', err);
  } else {
    console.log('Arquivo salvo com sucesso!');
  }
});

    if (!responseText || typeof responseText !== "string") {
      //console.error("❌ LLM retornou vazio ou inválido:", responseText);
      return null;
    }

    // 3. Parse do JSON retornado pelo LLM
    let parsed: any;
    try {
      parsed = eval(`(${responseText.trim()})`);
    } catch (err) {
      //console.error("❌ Erro ao interpretar o objeto JS retornado pelo modelo:");
      //console.error(responseText);
      throw new Error("O modelo não retornou um objeto JS válido.");
    }

    // 4. Log estruturado das alterações pedidas
    if (Array.isArray(parsed.updatedRules)) {
      console.log("📝 Alterações e novas regras solicitadas pelo LLM:");
      parsed.updatedRules.forEach((rule: any) => {
        console.log(`\n- Tipo: ${rule.type}`);
        console.log(`- Nome: ${rule.name}`);
        console.log(`- Categoria: ${rule.value?.categoria || "fluxo"}`);
        console.log(`- Ordem: ${rule.value?.ordem || "não definido"}`);
        console.log(`- Descrição: ${rule.value?.text}\n`);
      });
    }

    // 5. Inicializar arrays caso não existam
    const mergedRules: Rules = {
      storeRules: [...oldRules.storeRules],
      tools: Array.from(new Set([...oldRules.tools, ...(parsed.newTools || [])]))
    };

    // 6. Agregar alterações ou novas regras
    for (const rule of parsed.updatedRules || []) {
      if (!rule.name || !rule.value || typeof rule.value.text !== "string") continue;

      rule.value.ordem = rule.value.ordem || "99";
      rule.value.categoria = rule.value.categoria === "politica" || rule.value.categoria === "fluxo"
        ? rule.value.categoria
        : "fluxo";

      if (rule.type === "ALTERACAO") {
        const index = mergedRules.storeRules.findIndex(r => r.name === rule.name);
        if (index >= 0) {
          mergedRules.storeRules[index] = { name: rule.name, value: rule.value };
        } else {
          mergedRules.storeRules.push({ name: rule.name, value: rule.value });
        }
      } else if (rule.type === "NOVO") {
        mergedRules.storeRules.push({ name: rule.name, value: rule.value });
      }
    }

    // 7. Retornar resultado final
    return mergedRules;

  } catch (error) {
    console.error("❌ generateAndMergeImprovedRules falhou:", error);
    return null;
  }
}
