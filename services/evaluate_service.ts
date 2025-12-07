import { llm_call_chat } from "./llm_service";
import { SPINCheckMessagePrompt, SPINCheckSystemPrompt } from "../prompts/SPIN/spin_check_prompt";
import { Conversation, RubricEvaluation, Rules, SpinResult } from "../types";
import { evaluateResponsePrompt, evaluateResponseSytemPrompt } from "../prompts/Evaluate/evaluate_prompt";
import { generateResponseSystemPrompt, generateResponseUserPrompt } from "../prompts/Evaluate/chat_prompt";


export async function classifySPIN(message: string): Promise<SpinResult> {
  const systemPrompt = SPINCheckSystemPrompt();
  const messagePrompt = SPINCheckMessagePrompt(message)

  const messages:{ role: "system" | "user" | "assistant"; content: string }[] = [
    { role: "system", content: systemPrompt },
    { role: "user", content: messagePrompt }
  ];


  try {
    const responseText = await llm_call_chat(messages);
    const result: SpinResult = JSON.parse(responseText);

    if (!["S", "P", "I", "N", "Undetermined"].includes(result.SPIN_stage)) {
      return { SPIN_stage: "Undetermined", justification: result.justification || "Formato inválido retornado pelo modelo" };
    }

    return result;
  } catch (err) {
    console.error("Erro classifySPIN:", err);
    return { SPIN_stage: "Undetermined", justification: "Erro ao processar a mensagem" };
  }
}

export async function generateBotResponse(
  customerMessage: string,
  rules: Rules
): Promise<string> {
  // 1. Preparar os prompts
  const systemPrompt = generateResponseSystemPrompt();
  const userPrompt = generateResponseUserPrompt(customerMessage, rules);

  const messages: { role: "system" | "user" | "assistant"; content: string }[] = [
    { role: "system", content: systemPrompt },
    { role: "user", content: userPrompt }
  ];

  try {
    // 2. Chamada ao modelo
    const responseText = await llm_call_chat(messages);

    if (!responseText || typeof responseText !== "string") {
      console.error("❌ LLM retornou resposta vazia ou inválida:", responseText);
      return "[]"; // Retorna array vazio como fallback
    }

    // 3. Tentar parsear apenas para validar JSON
    try {
      const parsed = JSON.parse(responseText);
      if (!Array.isArray(parsed)) {
        console.warn("⚠️ Retorno do LLM não é array, convertendo para array vazio.");
        return "[]";
      }
    } catch (err) {
      console.error("❌ Erro ao interpretar JSON retornado pelo modelo:", err);
      return "[]";
    }

    // 4. Retorna como string (JSON)
    return responseText.trim();

  } catch (err) {
    console.error("❌ generateBotResponse falhou:", err);
    return "[]"; // fallback
  }
}

export async function evaluateConversation(
  conversation: Conversation,
  rules: Rules
): Promise<RubricEvaluation> {
  // Inicializa o resultado com null
  let result: RubricEvaluation = {
    SPIN: { nota: null, justificativa: "" },
    Clareza: { nota: null, justificativa: "" },
    Objetividade: { nota: null, justificativa: "" },
    Ferramentas: { nota: null, justificativa: "" },
    Coerencia: { nota: null, justificativa: "" },
    Naturalidade: { nota: null, justificativa: "" },
    Regras: { nota: null, justificativa: "" },
  };

  let conversationSnippet = "";

  try {
    const botMessagesParsed = JSON.parse(conversation.botMessages);

    conversationSnippet = `
Cliente: ${conversation.customerMessage}
BOT:
${botMessagesParsed
      .map((m: any) => (m.type === "TEXT" ? m.content : `[Ferramenta: ${m.content}]`))
      .join("\n")}
    `;
  } catch (err) {
    console.error("Erro ao parsear botMessages:", err);
    conversationSnippet = `Cliente: ${conversation.customerMessage}\nBOT: [Erro ao parsear mensagens do bot]`;
  }

  const systemPrompt = evaluateResponseSytemPrompt();
  const userPrompt = evaluateResponsePrompt(conversationSnippet, conversation.spinStage, rules);

  const messages: { role: "system" | "user" | "assistant"; content: string }[] = [
    { role: "system", content: systemPrompt },
    { role: "user", content: userPrompt },
  ];

  try {
    const responseText = await llm_call_chat(messages);
    // Parseando o JSON retornado pelo modelo
    const parsed = JSON.parse(responseText);

    // Valida cada critério e popula o resultado
    result = {
      SPIN: { nota: parsed.SPIN?.nota ?? null, justificativa: parsed.SPIN?.justificativa ?? "" },
      Clareza: { nota: parsed.Clareza?.nota ?? null, justificativa: parsed.Clareza?.justificativa ?? "" },
      Objetividade: { nota: parsed.Objetividade?.nota ?? null, justificativa: parsed.Objetividade?.justificativa ?? "" },
      Ferramentas: { nota: parsed.Ferramentas?.nota ?? null, justificativa: parsed.Ferramentas?.justificativa ?? "" },
      Coerencia: { nota: parsed.Coerencia?.nota ?? null, justificativa: parsed.Coerencia?.justificativa ?? "" },
      Naturalidade: { nota: parsed.Naturalidade?.nota ?? null, justificativa: parsed.Naturalidade?.justificativa ?? "" },
      Regras: { nota: parsed.Regras?.nota ?? null, justificativa: parsed.Regras?.justificativa ?? "" },
    };
  } catch (err: any) {
    console.error("Erro ao parsear JSON do LLM:", err);
    result = {
      SPIN: { nota: null, justificativa: err.message || "Erro desconhecido" },
      Clareza: { nota: null, justificativa: err.message || "Erro desconhecido" },
      Objetividade: { nota: null, justificativa: err.message || "Erro desconhecido" },
      Ferramentas: { nota: null, justificativa: err.message || "Erro desconhecido" },
      Coerencia: { nota: null, justificativa: err.message || "Erro desconhecido" },
      Naturalidade: { nota: null, justificativa: err.message || "Erro desconhecido" },
      Regras: { nota: null, justificativa: err.message || "Erro desconhecido" },
    };
  }

  return result;
}