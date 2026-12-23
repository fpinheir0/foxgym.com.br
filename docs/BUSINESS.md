# TreinoLiga Business • proposta

O [protótipo offline](academias-demo.html) usa pessoas fictícias e reinicia ao recarregar. O seletor de perfis só existe para a demonstração. Ele não concede acesso à API.

## Jornada comercial

1. O master da StartFox cria uma organização com razão social, nome fantasia, CNPJ normalizado, contato, plano, limite de usuários, situação e unidades. Cada filial pode ter seu próprio CNPJ. Um convite nominal inicia o primeiro administrador. O cadastro manual não pressupõe consulta oficial de CNPJ.
2. O administrador da academia escolhe a unidade, convida coaches e alunos, acompanha convites e define os responsáveis. Um aluno com conta existente entra com ela. Outro pode se cadastrar e voltar ao aceite. Para matrícula presencial, um QR de aluno pode iniciar uma solicitação que exige aprovação. Convites privilegiados sempre nominais.
3. O coach abre somente a carteira atribuída, cria a ficha por dia, define séries, repetições, pausas, instruções e revisão. Pode duplicar um modelo da unidade. O painel mostra quem está sem ficha, aguardando aceite, com ficha ativa ou aguardando revisão.
4. O aluno confere academia, autor, programa e compartilhamento antes de aceitar. Cada versão aceita gera uma ficha pessoal imutável compatível com o treino guiado. Não interromper treino ativo. Uma nova versão assume após o término e preserva a anterior. Recusar uma versão mantém a atual.
5. O coach acompanha apenas sessões ligadas ao programa da unidade com acesso autorizado. O administrador acompanha adesão, frequência agregada e pendências. Dados de saúde, fotos privadas, outras academias e treinos pessoais ficam fora dessa visão.

## Autorizações propostas

Manter USUARIO como identidade única. Separar o papel master do admin global atual. ACADEMIA, ACADEMIA_UNIDADE, ACADEMIA_VINCULO e ACADEMIA_PAPEL delimitam os acessos. Uma pessoa pode ser coach em uma unidade e aluna em outra. ACADEMIA_RESPONSAVEL liga dois vínculos ativos da mesma unidade. Separar ACADEMIA_CONVITE, ACADEMIA_FICHA, ACADEMIA_FICHA_VERSAO, ACADEMIA_ENTREGA e ACADEMIA_AUDITORIA. Usar chaves compostas que incluam academia e unidade para prevenir referências cruzadas.

Validar no servidor identidade, unidade ativa, papel, atribuição e recurso em cada operação, inclusive listas, buscas, exportação, anexos e sincronização. Não reutilizar o painel global de usuários para gestão da unidade. O master gerencia contratos e acessos sem leitura automática das fichas. Convites com token aleatório armazenado por hash, validade UTC, uso único, e-mail verificado compatível e revogação. Bloquear a remoção do último administrador sem sucessor. Registrar ator, unidade, ação e referência sem segredos ou dados de saúde.

Desvincular revoga permissões e convites pendentes imediatamente, preserva a conta pessoal e interrompe novos compartilhamentos. Reatribuir alunos de um coach desligado. Após a reconexão, invalidar dados de gestão em cache e revalidar permissões. Sessões pessoais offline continuam pessoais.

## Piloto e testes

Primeiro validar cadastro master, unidades, convites e autorização. Depois implementar distribuição versionada e painel do coach. Antes de uso real, testar duas academias e duas filiais com troca de identificadores, coach sem atribuição, token expirado, concorrência no aceite, remoção durante a sessão e histórico pessoal preservado. Cobranças, integrações e publicação ficam fora do protótipo.
