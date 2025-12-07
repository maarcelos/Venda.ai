import { new_rules } from "../nova_regra"
import { rules } from "../regras"
import { read_raw } from "../services/csv_service"
import { calculateStats } from "../services/data_manipulation_service"
import { evaluateConversation, generateBotResponse } from "../services/evaluate_service"
import { Conversation, RubricEvaluation, Rules } from "../types"
import pLimit from 'p-limit';

export function calculateWeightedRubricScore(evaluation: RubricEvaluation): number {
  const weights: { [key in keyof RubricEvaluation]: number } = {
    SPIN: 0.25,
    Clareza: 0.15,
    Objetividade: 0.15,
    Ferramentas: 0.15,
    Coerencia: 0.15,
    Naturalidade: 0.10,
    Regras: 0.05,
  };

  let totalScore = 0;
  let totalWeight = 0;

  for (const key in evaluation) {
    const crit = key as keyof RubricEvaluation;
    const nota = evaluation[crit].nota;
    if (nota !== null) {
      totalScore += nota * weights[crit];
      totalWeight += weights[crit];
    }
  }

  // Retorna a média ponderada normalizada de 0-10
  return totalWeight > 0 ? totalScore / totalWeight : 0;
}

export async function generateTestAnswers(
  conversations: Conversation[],
  rules: Rules,
  chunkSize = 5
) {
  const result: Conversation[] = [];

  for (let i = 0; i < conversations.length; i += chunkSize) {
    const chunk = conversations.slice(i, i + chunkSize);

    const generatedChunk = await Promise.all(
      chunk.map(async (conversation) => {
        const botMessages = await generateBotResponse(conversation.customerMessage, rules);
        return {
          ...conversation,
          botMessages,
        };
      })
    );

    result.push(...generatedChunk);
  }

  return result;
}




export async function evaluateTurns(conversations: Conversation[], rules: Rules) {
  const limit = pLimit(2); // Limite de 5 chamadas simultâneas, ajuste conforme necessário

  const evaluationPromises = conversations.map((conversation) =>
    limit(async () => {
      const result = await evaluateConversation(conversation, rules);
      return {
        ...conversation,
        rubric_evaluation: result,
        rubric_score: calculateWeightedRubricScore(result),
      };
    })
  );

  const evaluatedConversations = await Promise.all(evaluationPromises);
  return evaluatedConversations;
}


export async function evaluateResults(){
    const test = (await read_raw('test')).slice(0,20)
    const new_conversations = await generateTestAnswers(test, new_rules)
    const new_rules_eval = await evaluateTurns(new_conversations, new_rules)
    const old_rules_eval = await evaluateTurns(test, rules)

    const oldStats = calculateStats(old_rules_eval);
    const newStats = calculateStats(new_rules_eval);

    return {
        old_rules: oldStats,
        new_rules: newStats,
        comparison: {
        median_diff: newStats.median - oldStats.median,
        stddev_diff: newStats.stddev - oldStats.stddev
        }
    };


}
