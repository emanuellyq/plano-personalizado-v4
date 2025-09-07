// Simulação de um endpoint para receber dados do n8n
// Em produção, isso seria um servidor real

interface PlanData {
  success: boolean;
  html_content: string;
  filename: string;
  email: string;
}

// Armazenamento temporário dos planos gerados
const generatedPlans = new Map<string, PlanData>();

// Simula o endpoint que recebe dados do n8n
export const receivePlanFromN8n = (data: PlanData) => {
  generatedPlans.set(data.email, data);
  
  // Notifica o frontend que o plano está pronto
  window.dispatchEvent(new CustomEvent('planReady', { 
    detail: data 
  }));
};

// Função para buscar plano por email
export const getPlanByEmail = (email: string): PlanData | undefined => {
  return generatedPlans.get(email);
};

// Limpa plano após download
export const clearPlan = (email: string) => {
  generatedPlans.delete(email);
};