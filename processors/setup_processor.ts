
import { parseConversationCSV, saveToAnyCSV } from "../services/csv_service";
import { splitRandomSeeded } from "../services/data_manipulation_service";
import { classifySPIN } from "../services/evaluate_service";
import {  TurnFull } from "../types";




export async function setupFiles() {
  const raw_data = await parseConversationCSV("./data/generated_conversations.csv");
  const data_with_spin = await annotateTurnsWithSPIN(raw_data)
  const {subsetA, subsetB} =  splitRandomSeeded(data_with_spin, 0.7, 42)
  await saveToAnyCSV(subsetA, './data/train.csv')
  await saveToAnyCSV(subsetB, './data/test.csv')
}


export async function annotateTurnsWithSPIN(turns: TurnFull[]) {
  for (const turn of turns) {
    const result = await classifySPIN(turn.customerMessage);
    turn.spinResult = result;
  }
  return turns;
}
