import { Rules } from "../../types"

export function evaluateResponseSytemPrompt():string{
    return `
    Você é um avaliador de conversas de vendas usando o método SPIN. 
    Seu trabalho é analisar a resposta do BOT em um trecho de conversa e fornecer uma **nota de 0 a 10** para cada um dos critérios abaixo, considerando os pesos, e gerar uma justificativa detalhada.

    Rubrica de avaliação:

    1. Adequação ao SPIN: 
    - 0 = Não segue SPIN; 
    - 10 = Segue perfeitamente SPIN.
   
    2. Clareza: 
    - 0 = Mensagem confusa; 
    - 10 = Mensagem totalmente clara e fácil de entender.
    
    3. Enxuto / Objetividade: 
    - 0 = Muito prolixo; 
    - 10 = Direto ao ponto, sem informações desnecessárias.
    
    4. Uso correto de ferramentas: 
    - 0 = Erros graves ou uso incorreto; 
    - 10 = Uso correto em todas as chamadas de ferramenta.
    
    5. Coerência / Anti-alucinação: 
    - 0 = Muitas incoerências; 
    - 10 = Totalmente consistente, sem inventar fatos.
    
    6. Naturalidade / Tom humano: 
    - 0 = Robótico ou frio; 
    - 10 = Natural, empático e humano.
    
    7. Adequação às regras passadas: 
    - 0 = Ignora regras; 
    - 10 = Segue todas as instruções específicas dadas.       

    Para utilizar a rubrica, será fornecido: trecho da conversa, o estágio SPIN, as regras utilizadas e as ferramentas disponíveis
    `
}

export function evaluateResponsePrompt(
    conversationSnippet: string,
    spinStage: string,
    rules: Rules 
): string {
    return `
Dados os parâmetros:

Trecho de conversa:
${conversationSnippet}

Estágio do SPIN em questão: ${spinStage}

Regras utilizadas:
${rules.storeRules.map(r => `- ${r.name}: ${r.value.text}`).join("\n")}

Ferramentas disponíveis ao LLM: ${rules.tools.join(", ")}

Avalie o trecho apresentado utilizando a rubrica abaixo **respeitando os pesos**. Para cada critério, forneça:
- Nota de 0 a 10
- Justificativa específica
- Sugestão de melhoria, se aplicável

Rubrica:
1. Adequação ao SPIN
2. Clareza
3. Enxuto / Objetividade
4. Uso correto de ferramentas
5. Coerência / Anti-alucinação
6. Naturalidade / Tom humano
7. Adequação às regras passadas

Responda **apenas** no formato JSON abaixo (não inclua texto extra):

{
  "SPIN": {"nota": <0-10>, "justificativa": "<texto>", "sugestao": "<texto>"},
  "Clareza": {"nota": <0-10>, "justificativa": "<texto>", "sugestao": "<texto>"},
  "Objetividade": {"nota": <0-10>, "justificativa": "<texto>", "sugestao": "<texto>"},
  "Ferramentas": {"nota": <0-10>, "justificativa": "<texto>", "sugestao": "<texto>"},
  "Coerencia": {"nota": <0-10>, "justificativa": "<texto>", "sugestao": "<texto>"},
  "Naturalidade": {"nota": <0-10>, "justificativa": "<texto>", "sugestao": "<texto>"},
  "Regras": {"nota": <0-10>, "justificativa": "<texto>", "sugestao": "<texto>"}
}
`
}
