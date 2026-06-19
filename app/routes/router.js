var express = require("express");
var router = express.Router();
const { body, validationResult } = require("express-validator");
// Importando o validador de CPF do seu arquivo de helpers/validacoes
var { validarCPF } = require("../helpers/validacoes");
 
// Função auxiliar para formatar os valores como moeda corrente (R$)
function formatarMoeda(valor) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(valor);
}
 
// Rota GET - Renderiza a página inicial limpa
router.get("/", function (req, res) {
  res.render("pages/index", { 
    resultado: null, 
    "listaErros": null, 
    "campos": { "nome": "", "cpf": "", "valorVenda": "" } 
  });
});
 
// Rota POST - Processa e valida os dados do vendedor e da venda
router.post(
  "/index",
  // a. & b. Validações com express-validator
  body("nome")
    .isLength({ min: 3 }).withMessage('O nome completo é obrigatório e deve ter no mínimo 3 caracteres!'),
  
  body("cpf")
    .notEmpty().withMessage('O CPF é obrigatório!')
    .custom((value) => {
      if (validarCPF(value)) {
        return true;
      } else {
        throw new Error('CPF inválido!');
      }
    }),
 
  body("valorVenda")
    .notEmpty().withMessage('O valor da venda é obrigatório!')
    .custom((value) => {
      // Converte vírgula para ponto caso o usuário digite no formato BR (ex: 1500,50)
      let valorNum = parseFloat(String(value).replace(',', '.'));
      if (isNaN(valorNum) || valorNum <= 0) {
        throw new Error('O valor da venda deve ser numérico e maior que zero!');
      }
      return true;
    }),
 
  function (req, res) {
    const errors = validationResult(req);
    
    // Se houver erros de validação, retorna os erros e mantém os campos preenchidos
    if (!errors.isEmpty()) {
      return res.render("pages/index", { 
        resultado: null, 
        "listaErros": errors, 
        "campos": req.body 
      });
    }
 
    // --- c. Cálculo da Comissão Progressiva ---
    const { nome, cpf, valorVenda } = req.body;
    let valorNum = parseFloat(String(valorVenda).replace(',', '.'));
    let percentual = 0;
 
    if (valorNum <= 5000) {
      percentual = 3;
    } else if (valorNum <= 15000) {
      percentual = 5;
    } else {
      percentual = 7;
    }
 
    let valorComissao = valorNum * (percentual / 100);
 

    let cpfLimpo = cpf.replace(/\D/g, '');
    let cpfFormatado = cpfLimpo.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4");
 
    const dadosProcessados = {
      nome: nome,
      cpf: cpfFormatado,
      valorVenda: formatarMoeda(valorNum),
      percentual: `${percentual}%`,
      valorComissao: formatarMoeda(valorComissao)
    };
 
    // Retorna a página com o resultado preenchido para ser exibido na view
    return res.render("pages/index", { 
      resultado: dadosProcessados, 
      "listaErros": errors, 
      "campos": req.body 
    });
  }
);
 
module.exports = router;
 
 