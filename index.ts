import { evaluateResults } from "./processors/evaluate_processor";
import { setupFiles } from "./processors/setup_processor";
import { new_rules } from "./processors/improve_processor";


async function main() {

  // await setupFiles() // gera arquivos de treino e teste

   //await new_rules() // a partir dos arquivos gerados
  
  const resp = await evaluateResults() // avalia os resultados
  console.log(resp)

}



main();
