"use strict";

/**
 * Identificador simples da versão do código rodando no servidor.
 *
 * Existe só para depuração: mais de uma vez o usuário reportou um bug que já
 * tinha sido corrigido em uma entrega anterior, e a causa era um processo
 * `node` antigo (de uma sessão de terminal esquecida aberta) que continuava
 * rodando e respondendo na porta 3000 mesmo depois dos arquivos no disco
 * terem sido substituídos pela versão nova.
 *
 * Este valor aparece no rodapé do admin.html e no log de início do servidor
 * (`npm start`) — se o número aqui não bater com o que foi informado na
 * última entrega, é sinal de que o servidor rodando não é o código novo.
 *
 * A partir desta versão o servidor passou a usar a porta 3737 em vez de
 * 3000 (ver src/config/index.js) — de propósito, para que um processo velho
 * eventualmente esquecido rodando em 3000 nunca mais consiga "disputar" a
 * porta com o servidor novo nem ser confundido com ele: são endereços
 * diferentes, então não tem como abrir a versão errada por engano.
 *
 * Atualizar manualmente a cada entrega (formato livre: data + sequencial).
 */
const BUILD = "2026-08-29.1";

module.exports = { BUILD };
