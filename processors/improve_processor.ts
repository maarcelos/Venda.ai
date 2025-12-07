import { rules } from "../regras";
import { read_raw} from "../services/csv_service";
import { filterLowestPercentage } from "../services/data_manipulation_service";
import { generateImprovedRules } from "../services/improve_service";
import { writeObjectToTsFile } from "../services/ts_service";
import { Conversation, EvaluationApiReturn, RubricEvaluation, RubricSummary, Rules } from "../types";
import { evaluateTurns } from "./evaluate_processor";




export async function new_rules(){
    const train = (await read_raw('train')).slice(0,10)
    const evaluate_train = await evaluateTurns(train, rules)
    const worst_evaluated = filterLowestPercentage(evaluate_train, 1) //0.3
    const summary = summarizeFailures(worst_evaluated);
    const new_rules = await generateImprovedRules(rules, summary)
    if (!new_rules) {
        throw new Error("Rules não carregado");
        }
    await writeObjectToTsFile<Rules>(new_rules, './nova_regra.ts', 'new_rules', "Rules")


}


function summarizeFailures(conversations: Conversation[]): RubricSummary[] {
  const criterios = [
    "SPIN",
    "Clareza",
    "Objetividade",
    "Ferramentas",
    "Coerencia",
    "Naturalidade",
    "Regras"
  ];

  const summaries: RubricSummary[] = criterios.map(criterio => {
    const notas: number[] = [];
    const examples: string[] = [];

    conversations.forEach(c => {
      const rubrica = c.rubric_evaluation;
      if (!rubrica) return;

      const nota = rubrica[criterio as keyof RubricEvaluation]?.nota;
      if (typeof nota === "number") {
        notas.push(nota);

        if (nota < 7) {
          const botMessagesParsed = JSON.parse(c.botMessages)
            .map((m: any) => (m.type === "TEXT" ? m.content : `[Ferramenta: ${m.content}]`))
            .join("\n");

          examples.push(`Cliente: ${c.customerMessage}\nBOT:\n${botMessagesParsed}`);
        }
      }
    });

    const avg = notas.reduce((a, b) => a + b, 0) / (notas.length || 1);
    const failures = notas.filter(n => n < 7).length;

    return { criterio, avg, failures, examples };
  });

  return summaries;
}
