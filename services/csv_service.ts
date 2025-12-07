import fs from "fs";
import csv from "csv-parser";
import { createObjectCsvWriter } from 'csv-writer';
import path from 'path';
import { Conversation, RawMessage, TurnFull } from "../types";

export async function parseConversationCSV(path: string): Promise<TurnFull[]> {
  const rows: { conversation_id: string; messages: string }[] = [];

  return new Promise((resolve, reject) => {
    fs.createReadStream(path)
      .pipe(csv())
      .on("data", (data) => rows.push(data))
      .on("end", () => {
        try {
          // Para cada linha (conversa), parseamos e achatamos os turnos
          const allTurns = rows.flatMap(parseSingleConversation);
          resolve(allTurns);
        } catch (err) {
          reject(err);
        }
      });
  });
}

function parseSingleConversation(row: { conversation_id: string; messages: string }) {
  // Converte conversationId para número
  const conversationId = Number(row.conversation_id);

  // Limpa JSON escapado do CSV
  const cleanJson = row.messages
    .replace(/""/g, '"')
    .replace(/^"|"$/g, "");

  let messages: RawMessage[];
  try {
    messages = JSON.parse(cleanJson);
  } catch (err) {
    console.error("Erro ao parsear mensagens da conversa", conversationId);
    throw err;
  }

  const turnsFull: TurnFull[] = [];
  let currentBotMessages: RawMessage[] = [];
  let customerMessage: RawMessage | null = null;
  let turnIndex = 0;

  for (const msg of messages) {
    if (msg.sender === "CUSTOMER") {
      // Fecha turno anterior, se existir
      if (customerMessage) {
        turnsFull.push({
          conversationId,
          turnIndex,
          customerMessage: customerMessage.content,
          botMessages: [...currentBotMessages],
        });
        turnIndex++;
        currentBotMessages = [];
      }
      customerMessage = msg;
    } else if (msg.sender === "BOT") {
      currentBotMessages.push(msg);
    }
  }

  // Fecha último turno
  if (customerMessage) {
    turnsFull.push({
      conversationId,
      turnIndex,
      customerMessage: customerMessage.content,
      botMessages: [...currentBotMessages],
    });
  }

  return turnsFull;
}

export async function read_raw(file: 'train' | 'test'): Promise<Conversation[]> {
  const csvFilePath = file === 'train' ? "./data/train.csv": "./data/test.csv";
  const conversations: Conversation[] = [];

  return new Promise((resolve, reject) => {
    fs.createReadStream(csvFilePath)
      .pipe(csv())
      .on("data", (row: Record<string, string>) => {
        const conv: Conversation = {
          conversationId: row["conversationId"],
          turnIndex: Number(row["turnIndex"]),
          customerMessage: row["customerMessage"],
          botMessages: row["botMessages"],

          // spinResult vem com JSON string
          spinStage: JSON.parse(row["spinResult"]).SPIN_stage,
          justification: JSON.parse(row["spinResult"]).justification,
        };

        conversations.push(conv);
      })
      .on("end", () => {
        console.log("CSV lido com sucesso!");
        resolve(conversations);
      })
      .on("error", (err) => {
        console.error("Erro ao ler CSV:", err);
        reject(err);
      });
  });
}


export async function saveToAnyCSV<T extends Record<string, any>>(
  data: T[],
  filename: string,
  headers?: { id: keyof T; title: string }[]
) {
  if (!data.length) {
    console.warn("No data provided to save to CSV.");
    return;
  }

  // Generate CSV headers
  const csvHeaders =
    headers?.map(h => ({ id: String(h.id), title: h.title })) || // convert id to string
    Object.keys(data[0]).map(key => ({ id: key, title: key }));

  const csvWriter = createObjectCsvWriter({
    path: path.resolve(filename),
    header: csvHeaders,
  });

  // Stringify any objects/arrays automatically
  const records = data.map(item =>
    Object.fromEntries(
      Object.entries(item).map(([key, value]) => [
        key,
        typeof value === "object" ? JSON.stringify(value) : value,
      ])
    )
  );

  await csvWriter.writeRecords(records);
  console.log(`CSV saved to ${filename}`);
}

