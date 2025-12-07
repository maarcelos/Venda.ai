import OpenAI from "openai";
import dotenv from "dotenv";

dotenv.config();

if (!process.env.API_TOKEN) {
  throw new Error("OPENAI_API_KEY não definida no .env");
}

// Inicializa o cliente OpenAI
const client = new OpenAI({
  apiKey: process.env.API_TOKEN,
});


export async function llm_call_chat(
  messages: { role: "system" | "user" | "assistant"; content: string }[],
  model?: string,
  temperature?: number
): Promise<string> {
  const chosenModel = model || process.env.MODEL || "gpt-3.5-turbo";
  const temp = temperature ?? (Number(process.env.TEMPERATURE) || 0);

  try {
    const response = await client.chat.completions.create({
      model: chosenModel,
      messages,
      temperature: temp,
    });

    const text = response.choices?.[0]?.message?.content;
    if (!text) throw new Error("Resposta vazia do modelo");

    return text;
  } catch (err: any) {
    console.error("Erro LLM chat:", err.message || err);
    throw err;
  }
}
