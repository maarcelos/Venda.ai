export interface SpinResult {
  SPIN_stage: "S" | "P" | "I" | "N" | "Undetermined";
  justification: string;
}

export interface RawMessage {
  type: string;
  origin: string;
  sender: "CUSTOMER" | "BOT";
  content: string;
  mediaUrl: string | null;
  createdAt: string;
}
export interface RubricEvaluation {
  SPIN: { nota: number | null; justificativa: string };
  Clareza: { nota: number | null; justificativa: string };
  Objetividade: { nota: number | null; justificativa: string };
  Ferramentas: { nota: number | null; justificativa: string };
  Coerencia: { nota: number | null; justificativa: string };
  Naturalidade: { nota: number | null; justificativa: string };
  Regras: { nota: number | null; justificativa: string };
}

export interface EvaluationApiReturn {
  nota: number | null;
  justificativa: string;
}

export interface SpinResult {
  SPIN_stage: "S" | "P" | "I" | "N" | "Undetermined";
  justification: string;
}

export interface TurnFull {
  conversationId: number; // ex: NaN (ou um número válido)
  turnIndex: number;
  customerMessage: string;
  botMessages: RawMessage[];
  spinResult?: SpinResult;
  
}

export interface TurnClientOnly {
  conversationId: string;
  turnIndex: number;
  customerMessage: string;
}

export type LocalIssueType =
  | "insuficiente"
  | "ambigua"
  | "contraditoria"
  | "incompleta"
  | "desatualizada"
  | "incentiva_erro"
  | "ausente";

export type LocalIssue = {
  ruleName: string;   // nome da regra violada
  type: LocalIssueType;
  problem: string;    // explicação objetiva do erro
  evidence: string;   // trecho da conversa ou justificativa da avaliação
};

export type ConversationDiagnostics = {
  localIssues: LocalIssue[];
  globalInsights: string; // resumo geral dos padrões observados na conversa
};

export interface RubricSummary {
  avg: number;         // média das notas do critério
  failures: number;    // quantidade de interações com nota < 7
  examples: string[];  // exemplos de mensagens problemáticas
  criterio: string;
}

export interface Conversation {
  conversationId: string;
  turnIndex: number;
  customerMessage: string;
  botMessages: string;
  spinStage: string;
  justification: string;
  rubric_evaluation?: RubricEvaluation
  rubric_score?:number
}
export type BotMessageType = "TEXT" | "AI_TOOL";

export interface BotMessage {
  type: BotMessageType;           // Tipo da mensagem: texto ou ação de ferramenta
  origin: "SYSTEM" | "USER";      // Quem originou a mensagem (aqui sempre SYSTEM)
  sender: "BOT" | "CUSTOMER";    // Remetente da mensagem
  content: string;                // Texto ou nome da ferramenta executada
  mediaUrl: string | null;        // URL de mídia, se houver
  createdAt: string;              // Timestamp ISO
}

export type RuleCategory = 'politica' | 'fluxo';

export interface RuleValue {
  text: string;
  ordem: string;       // poderia ser number, mas no seu objeto está como string
  categoria: RuleCategory;
}

export interface StoreRule {
  name: string;
  value: RuleValue;
}

export interface Rules {
  storeRules: StoreRule[];
  tools: string[];
}