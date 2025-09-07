// Adicione este Code node ANTES do HTTP Request
// Nome: "Prepare JSON for HTTP"

const htmlContent = $input.first().json.html || '';
const email = $('Edit Fields').first().json.email || '';
const nome = $('Edit Fields').first().json.nome || 'usuario';

const filename = `plano-estudos-${nome.replace(/\s+/g, '-').toLowerCase()}.html`;

return [{
  json: {
    success: true,
    html_content: htmlContent,
    filename: filename,
    email: email
  }
}];