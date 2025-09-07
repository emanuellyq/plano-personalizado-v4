import React, { useState } from 'react';
import { Play, FileText, Download, CheckCircle, ArrowLeft } from 'lucide-react';
import { getPlanByEmail, clearPlan } from './api';

type Page = 'home' | 'onboarding' | 'form' | 'success';

interface FormData {
  name: string;
  email: string;
  profession: string;
  objective: string;
  hobbies: string;
  level: string;
  difficulty: string;
}

function App() {
  const [currentPage, setCurrentPage] = useState<Page>('home');
  const [generatedHtml, setGeneratedHtml] = useState<string>('');
  const [generatedFilename, setGeneratedFilename] = useState<string>('');
  const [isWaitingForPlan, setIsWaitingForPlan] = useState(false);
  const [formData, setFormData] = useState<FormData>({
    name: '',
    email: '',
    profession: '',
    objective: '',
    hobbies: '',
    level: '',
    difficulty: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const navigateTo = (page: Page) => {
    setCurrentPage(page);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      // Prepara os dados no formato JSON estruturado
      const webhookData = {
        nome: formData.name,
        email: formData.email,
        profissao: formData.profession,
        objetivo: formData.objective,
        hobbies: formData.hobbies,
        nivel: formData.level,
        dificuldade: formData.difficulty,
        data: new Date().toISOString(),
        origem: 'plataforma-teacher-poli'
      };

      console.log('📤 Enviando dados para n8n:', webhookData);

      const response = await fetch('https://n8nwebhook.automanuqueiroz.online/webhook/plano-personalizado', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(webhookData)
      });

      if (response.ok) {
        console.log('✅ Dados enviados com sucesso para n8n');
        setCurrentPage('waiting');
        setIsWaitingForPlan(true);

        // Inicia verificação do plano gerado
        setTimeout(() => {
          checkForGeneratedPlan();
        }, 5000); // Aguarda 5 segundos antes de começar a verificar
        
      } else {
        console.error('❌ Erro na resposta do webhook:', response.status, response.statusText);
        throw new Error(`Erro no servidor: ${response.status}`);
      }
    } catch (error) {
      console.error('❌ Erro ao enviar formulário:', error);
      setIsWaitingForPlan(false);
      
      // Mostra erro para o usuário
      alert('Erro ao enviar formulário. Tente novamente em alguns instantes.');
      setCurrentPage('form');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Função para verificar se o plano foi gerado pelo n8n
  const checkForGeneratedPlan = () => {
    console.log('🔍 Verificando se o plano foi gerado...');
    
    // Verifica localStorage primeiro (backup)
    const storedPlan = localStorage.getItem('teacherPoli_planReady');
    if (storedPlan) {
      try {
        const planData = JSON.parse(storedPlan);
        if (planData.success && planData.html_content && planData.email === formData.email) {
          console.log('✅ Plano encontrado no localStorage!');
          setGeneratedHtml(planData.html_content);
          setGeneratedFilename(planData.filename);
          setIsWaitingForPlan(false);
          setCurrentPage('success');
          localStorage.removeItem('teacherPoli_planReady'); // Limpa após usar
          return;
        }
      } catch (error) {
        console.error('Erro ao processar plano do localStorage:', error);
      }
    }

    // Verifica se ainda está aguardando
    if (isWaitingForPlan) {
      // Se não encontrou no localStorage, continua verificando
      setTimeout(checkForGeneratedPlan, 3000); // Verifica a cada 3 segundos
    }
  };

  // Listener para mensagens do popup do n8n
  React.useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      console.log('📨 Mensagem recebida:', event.data);
      
      // Verifica se a mensagem é do tipo correto
      if (event.data && event.data.type === 'PLAN_READY') {
        const planData = event.data.data;
        
        if (planData.success && planData.html_content) {
          console.log('🎉 Plano recebido via postMessage!');
          setGeneratedHtml(planData.html_content);
          setGeneratedFilename(planData.filename || `plano-estudos-${formData.name.replace(/\s+/g, '-').toLowerCase()}.html`);
          setIsWaitingForPlan(false);
          setCurrentPage('success');
        }
      }
    };

    // Listener para evento customizado
    const handleCustomEvent = (event: CustomEvent) => {
      console.log('🎯 Evento customizado recebido:', event.detail);
      
      const planData = event.detail;
      if (planData.success && planData.html_content) {
        console.log('🎉 Plano recebido via evento customizado!');
        setGeneratedHtml(planData.html_content);
        setGeneratedFilename(planData.filename || `plano-estudos-${formData.name.replace(/\s+/g, '-').toLowerCase()}.html`);
        setIsWaitingForPlan(false);
        setCurrentPage('success');
      }
    };

    window.addEventListener('message', handleMessage);
    window.addEventListener('planGenerated', handleCustomEvent as EventListener);
    
    // Cleanup
    return () => {
      window.removeEventListener('message', handleMessage);
      window.removeEventListener('planGenerated', handleCustomEvent as EventListener);
    };
  }, [formData.name, formData.email, isWaitingForPlan]);

  // Função para abrir o formulário em popup (opcional)
  const openFormInPopup = () => {
    const popupUrl = 'https://n8nwebhook.automanuqueiroz.online/form/ccd530fe-65da-43bd-889d-66f53561d740';
    const popup = window.open(
      popupUrl,
      'teacherPoliForm',
      'width=800,height=900,scrollbars=yes,resizable=yes,centerscreen=yes'
    );

    if (popup) {
      setCurrentPage('waiting');
      setIsWaitingForPlan(true);
    }
  };

  const handleInputChange = (field: keyof FormData, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const renderHomePage = () => (
    <div className="min-h-screen bg-gradient-to-br from-pink-50 to-rose-100 p-6 flex items-center justify-center">
      <div className="max-w-4xl mx-auto">
        <div className="grid md:grid-cols-2 gap-8">
          <div 
            onClick={() => navigateTo('onboarding')}
            className="bg-white rounded-2xl p-8 shadow-lg hover:shadow-xl transition-all duration-300 cursor-pointer transform hover:-translate-y-2 border-2 border-pink-100 hover:border-pink-300"
          >
            <div className="flex items-center justify-center w-16 h-16 bg-pink-100 rounded-full mb-6 mx-auto">
              <Play className="w-8 h-8 text-pink-600" />
            </div>
            <h3 className="text-2xl font-bold text-pink-800 mb-4 text-center">
              Vídeos de Onboarding
            </h3>
            <p className="text-gray-600 text-center leading-relaxed">
              Assista aos vídeos introdutórios para entender melhor como aproveitar ao máximo sua experiência na Teacher Poli.
            </p>
            <div className="mt-6 text-center">
              <span className="inline-flex items-center px-4 py-2 bg-pink-100 text-pink-700 rounded-full text-sm font-medium">
                Começar agora →
              </span>
            </div>
          </div>

          <div 
            onClick={() => navigateTo('form')}
            className="bg-white rounded-2xl p-8 shadow-lg hover:shadow-xl transition-all duration-300 cursor-pointer transform hover:-translate-y-2 border-2 border-pink-100 hover:border-pink-300"
          >
            <div className="flex items-center justify-center w-16 h-16 bg-pink-100 rounded-full mb-6 mx-auto">
              <FileText className="w-8 h-8 text-pink-600" />
            </div>
            <h3 className="text-2xl font-bold text-pink-800 mb-4 text-center">
              Plano de Estudos Personalizado
            </h3>
            <p className="text-gray-600 text-center leading-relaxed">
              Responda algumas perguntas sobre seus objetivos e receba um plano de estudos de 30 dias totalmente personalizado.
            </p>
            <div className="mt-6 text-center">
              <span className="inline-flex items-center px-4 py-2 bg-pink-100 text-pink-700 rounded-full text-sm font-medium">
                Criar meu plano →
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  const renderOnboardingPage = () => (
    <div className="min-h-screen bg-gradient-to-br from-pink-50 to-rose-100 p-6">
      <div className="max-w-4xl mx-auto">
        <button 
          onClick={() => navigateTo('home')}
          className="flex items-center text-pink-600 hover:text-pink-800 mb-8 transition-colors"
        >
          <ArrowLeft className="w-5 h-5 mr-2" />
          Voltar ao início
        </button>

        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-pink-800 mb-4">
            Vídeos de Onboarding
          </h1>
          <p className="text-lg text-gray-600">
            Assista aos vídeos para começar sua jornada da melhor forma
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-8">
          <div className="bg-white rounded-2xl p-6 shadow-lg">
            <div className="aspect-video bg-gradient-to-br from-pink-100 to-rose-100 rounded-lg mb-6 flex items-center justify-center">
              <div className="text-center">
                <Play className="w-16 h-16 text-pink-600 mx-auto mb-4" />
                <p className="text-pink-800 font-semibold">Vídeo de Boas-vindas</p>
              </div>
            </div>
            <h3 className="text-xl font-bold text-pink-800 mb-3">
              Bem-vinda à Teacher Poli
            </h3>
            <p className="text-gray-600 mb-4">
              Conheça a metodologia APA e como ela vai transformar seu aprendizado de inglês.
            </p>
            <button className="w-full bg-pink-500 text-white py-3 rounded-lg hover:bg-pink-600 transition-colors font-semibold">
              Assistir Vídeo
            </button>
          </div>

          <div className="bg-white rounded-2xl p-6 shadow-lg">
            <div className="aspect-video bg-gradient-to-br from-pink-100 to-rose-100 rounded-lg mb-6 flex items-center justify-center">
              <div className="text-center">
                <Play className="w-16 h-16 text-pink-600 mx-auto mb-4" />
                <p className="text-pink-800 font-semibold">Como Usar a Plataforma</p>
              </div>
            </div>
            <h3 className="text-xl font-bold text-pink-800 mb-3">
              Navegando pela Plataforma
            </h3>
            <p className="text-gray-600 mb-4">
              Aprenda a usar todos os recursos disponíveis: Writing, Speaking, Role Play e Input.
            </p>
            <button className="w-full bg-pink-500 text-white py-3 rounded-lg hover:bg-pink-600 transition-colors font-semibold">
              Assistir Vídeo
            </button>
          </div>

          <div className="bg-white rounded-2xl p-6 shadow-lg">
            <div className="aspect-video bg-gradient-to-br from-pink-100 to-rose-100 rounded-lg mb-6 flex items-center justify-center">
              <div className="text-center">
                <Play className="w-16 h-16 text-pink-600 mx-auto mb-4" />
                <p className="text-pink-800 font-semibold">Método APA Explicado</p>
              </div>
            </div>
            <h3 className="text-xl font-bold text-pink-800 mb-3">
              Atenção Plena Aplicada
            </h3>
            <p className="text-gray-600 mb-4">
              Entenda como aplicar mindfulness no aprendizado de inglês para resultados mais eficazes.
            </p>
            <button className="w-full bg-pink-500 text-white py-3 rounded-lg hover:bg-pink-600 transition-colors font-semibold">
              Assistir Vídeo
            </button>
          </div>

          <div className="bg-white rounded-2xl p-6 shadow-lg">
            <div className="aspect-video bg-gradient-to-br from-pink-100 to-rose-100 rounded-lg mb-6 flex items-center justify-center">
              <div className="text-center">
                <Play className="w-16 h-16 text-pink-600 mx-auto mb-4" />
                <p className="text-pink-800 font-semibold">Primeiros Passos</p>
              </div>
            </div>
            <h3 className="text-xl font-bold text-pink-800 mb-3">
              Como Começar
            </h3>
            <p className="text-gray-600 mb-4">
              Dicas práticas para dar os primeiros passos e criar uma rotina de estudos eficaz.
            </p>
            <button className="w-full bg-pink-500 text-white py-3 rounded-lg hover:bg-pink-600 transition-colors font-semibold">
              Assistir Vídeo
            </button>
          </div>
        </div>

        <div className="mt-12 text-center">
          <button 
            onClick={() => navigateTo('form')}
            className="bg-gradient-to-r from-pink-500 to-rose-500 text-white px-8 py-4 rounded-lg text-lg font-semibold hover:from-pink-600 hover:to-rose-600 transition-all transform hover:scale-105"
          >
            Criar Meu Plano de Estudos →
          </button>
        </div>
      </div>
    </div>
  );

  const renderFormPage = () => (
    <div className="min-h-screen bg-gradient-to-br from-pink-50 to-rose-100 p-6">
      <div className="max-w-2xl mx-auto">
        <button 
          onClick={() => navigateTo('home')}
          className="flex items-center text-pink-600 hover:text-pink-800 mb-8 transition-colors"
        >
          <ArrowLeft className="w-5 h-5 mr-2" />
          Voltar ao início
        </button>

        <div className="text-center mb-10">
          <h1 className="text-4xl font-bold text-pink-800 mb-4">
            Plano de Estudos Personalizado
          </h1>
          <p className="text-lg text-gray-600">
            Responda as perguntas abaixo para receber seu plano de 30 dias
          </p>
        </div>

        <div className="bg-white rounded-2xl shadow-lg p-8">
          <form onSubmit={handleFormSubmit} className="space-y-6">
            <div>
              <label className="block text-pink-800 font-semibold mb-3">
                Qual o seu nome? *
              </label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => handleInputChange('name', e.target.value)}
                className="w-full p-4 border-2 border-pink-100 rounded-lg focus:border-pink-400 focus:outline-none transition-colors"
                placeholder="Digite seu nome completo"
              />
            </div>

            <div>
              <label className="block text-pink-800 font-semibold mb-3">
                Qual o seu e-mail? *
              </label>
              <input
                type="email"
                required
                value={formData.email}
                onChange={(e) => handleInputChange('email', e.target.value)}
                className="w-full p-4 border-2 border-pink-100 rounded-lg focus:border-pink-400 focus:outline-none transition-colors"
                placeholder="seu@email.com"
              />
            </div>

            <div>
              <label className="block text-pink-800 font-semibold mb-3">
                Qual a sua profissão? *
              </label>
              <input
                type="text"
                required
                value={formData.profession}
                onChange={(e) => handleInputChange('profession', e.target.value)}
                className="w-full p-4 border-2 border-pink-100 rounded-lg focus:border-pink-400 focus:outline-none transition-colors"
                placeholder="Descreva sua profissão atual"
              />
            </div>

            <div>
              <label className="block text-pink-800 font-semibold mb-3">
                Qual o principal objetivo que você quer alcançar com a Teacher Poli? *
              </label>
              <textarea
                required
                value={formData.objective}
                onChange={(e) => handleInputChange('objective', e.target.value)}
                className="w-full p-4 border-2 border-pink-100 rounded-lg focus:border-pink-400 focus:outline-none transition-colors h-32 resize-none"
                placeholder="Descreva seus objetivos com detalhes"
              />
            </div>

            <div>
              <label className="block text-pink-800 font-semibold mb-3">
                Quais são as coisas que você mais gosta de fazer no tempo livre? *
              </label>
              <textarea
                required
                value={formData.hobbies}
                onChange={(e) => handleInputChange('hobbies', e.target.value)}
                className="w-full p-4 border-2 border-pink-100 rounded-lg focus:border-pink-400 focus:outline-none transition-colors h-32 resize-none"
                placeholder="Liste seus hobbies e interesses"
              />
            </div>

            <div>
              <label className="block text-pink-800 font-semibold mb-3">
                Em qual nível de inglês você considera que está? *
              </label>
              <select
                required
                value={formData.level}
                onChange={(e) => handleInputChange('level', e.target.value)}
                className="w-full p-4 border-2 border-pink-100 rounded-lg focus:border-pink-400 focus:outline-none transition-colors"
              >
                <option value="">Selecione seu nível</option>
                <option value="Iniciante">Iniciante</option>
                <option value="Intermediário">Intermediário</option>
                <option value="Avançado">Avançado</option>
              </select>
            </div>

            <div>
              <label className="block text-pink-800 font-semibold mb-3">
                Qual foi a sua maior dificuldade no aprendizado de inglês até agora? *
              </label>
              <textarea
                required
                value={formData.difficulty}
                onChange={(e) => handleInputChange('difficulty', e.target.value)}
                className="w-full p-4 border-2 border-pink-100 rounded-lg focus:border-pink-400 focus:outline-none transition-colors h-32 resize-none"
                placeholder="Compartilhe suas principais dificuldades"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full bg-gradient-to-r from-pink-500 to-rose-500 text-white py-4 rounded-lg text-lg font-semibold hover:from-pink-600 hover:to-rose-600 transition-all transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
            >
              {isSubmitting ? 'Enviando dados...' : 'Criar Meu Plano de Estudos'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );

  const renderSuccessPage = () => (
    <div className="min-h-screen bg-gradient-to-br from-pink-50 to-rose-100 p-6">
      <div className="max-w-2xl mx-auto">
        <div className="text-center mb-10">
          <div className="flex justify-center mb-6">
            <CheckCircle className="w-20 h-20 text-pink-500" />
          </div>
          <h1 className="text-4xl font-bold text-pink-800 mb-4">
            Plano Criado com Sucesso!
          </h1>
          <p className="text-lg text-gray-600">
            Seu plano de estudos personalizado foi gerado e será enviado para o seu e-mail em alguns minutos.
          </p>
        </div>

        <div className="bg-white rounded-2xl shadow-lg p-8 text-center">
          <div className="mb-8">
            <Download className="w-16 h-16 text-pink-500 mx-auto mb-4" />
            <h3 className="text-2xl font-bold text-pink-800 mb-4">
              Download Disponível
            </h3>
            <p className="text-gray-600 mb-6">
              Você também pode baixar seu plano personalizado em formato HTML para acessar offline a qualquer momento.
            </p>
          </div>

          <div className="space-y-4">
            <button 
              onClick={() => {
                if (!generatedHtml) {
                  alert('O plano ainda está sendo gerado. Tente novamente em alguns instantes.');
                  return;
                }
                
                const downloadUrl = `data:text/html,${encodeURIComponent(generatedHtml)}`;
                const a = document.createElement('a');
                a.href = downloadUrl;
                a.download = generatedFilename;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                
                // Limpa o plano após download
                clearPlan(formData.email);
              }}
              className={`w-full py-4 rounded-lg text-lg font-semibold transition-all transform hover:scale-105 ${
                generatedHtml 
                  ? 'bg-gradient-to-r from-pink-500 to-rose-500 text-white hover:from-pink-600 hover:to-rose-600' 
                  : 'bg-gray-300 text-gray-500 cursor-not-allowed'
              }`}
              disabled={!generatedHtml}
            >
              {generatedHtml ? 'Baixar Plano em HTML' : 'Aguardando geração do plano...'}
            </button>

            <button 
              onClick={() => navigateTo('home')}
              className="w-full bg-white text-pink-600 py-4 rounded-lg text-lg font-semibold border-2 border-pink-200 hover:bg-pink-50 transition-all"
            >
              Voltar ao Início
            </button>
          </div>
        </div>

        <div className="mt-8 text-center bg-white rounded-xl p-6 shadow-lg">
          <h3 className="text-xl font-bold text-pink-800 mb-3">
            Próximos Passos
          </h3>
          <div className="space-y-3 text-left">
            <div className="flex items-start">
              <div className="w-2 h-2 bg-pink-500 rounded-full mt-2 mr-3 flex-shrink-0"></div>
              <p className="text-gray-600">Seu plano foi gerado com IA personalizada baseada em suas respostas</p>
            </div>
            <div className="flex items-start">
              <div className="w-2 h-2 bg-pink-500 rounded-full mt-2 mr-3 flex-shrink-0"></div>
              <p className="text-gray-600">Assista aos vídeos de onboarding se ainda não viu</p>
            </div>
            <div className="flex items-start">
              <div className="w-2 h-2 bg-pink-500 rounded-full mt-2 mr-3 flex-shrink-0"></div>
              <p className="text-gray-600">Comece seu plano de estudos de 30 dias</p>
            </div>
            <div className="flex items-start">
              <div className="w-2 h-2 bg-pink-500 rounded-full mt-2 mr-3 flex-shrink-0"></div>
              <p className="text-gray-600">Use os módulos Writing, Speaking, Role Play e Input da Teacher Poli</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  switch (currentPage) {
    case 'onboarding':
      return renderOnboardingPage();
    case 'form':
      return renderFormPage();
    case 'waiting':
      return (
        <div className="min-h-screen bg-gradient-to-br from-pink-50 to-rose-100 p-6 flex items-center justify-center">
          <div className="max-w-md mx-auto text-center">
            <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-pink-500 mx-auto mb-6"></div>
            <h1 className="text-2xl font-bold text-pink-800 mb-4">
              Gerando seu plano personalizado...
            </h1>
            <p className="text-gray-600">
              Nossa IA está analisando suas respostas e criando um plano de estudos único para você. Isso pode levar de 1 a 3 minutos.
            </p>
            <div className="mt-6 text-sm text-gray-500">
              <p>✨ Analisando seus objetivos...</p>
              <p>🧠 Personalizando atividades...</p>
              <p>📚 Criando seu plano de 30 dias...</p>
            </div>
          </div>
        </div>
      );
    case 'success':
      return renderSuccessPage();
    default:
      return renderHomePage();
  }
}

export default App;