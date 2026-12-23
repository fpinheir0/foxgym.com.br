# FEATURE_STATUS

| Área | Estado | Limite da evidência |
|---|---|---|
| Ligas e temporadas | Testada em parte | API, convites, inscrição, regras, pontuação, histórico, equipes e fechamento CLI em MariaDB descartável. Faltam QR, notificações e testes de escala |
| Interface TreinoLiga | Em desenvolvimento | Assistente em sete etapas e classificação em Expo Web. A exportação iOS e Android não valida aparelhos físicos |
| Mural e desafios de liga | Em desenvolvimento | Comentários, curtidas, denúncias e dias ativos. Galeria, mídia de liga e notificações pendentes |
| Planos | Estrutura inicial | Catálogo e limite configurável de ligas por dono. Sem cobrança, contratação, permissões avançadas ou painel empresarial |
| Banco, HTTP, cadastro, login, refresh e revogação | Testada | PHP 8.5 e MariaDB 11.4 em Windows |
| Verificação e recuperação | Testada | Caixa sandbox, transporte externo dependente de configuração |
| Perfil e privacidade | Em desenvolvimento | Nome, opção de ranking, medidas, exportação parcial e exclusão. Faltam consentimentos e onboarding completo |
| Catálogo | Em desenvolvimento | 104 exercícios, filtros, favoritos e duas fotos ilustrativas. Sem instruções revisadas |
| Fichas e séries | Testada | Criação pessoal, sequência, carga, reps, histórico e conclusão. Sem editor avançado ou versionamento |
| Cronômetro | Implementada | Pausa e restauração testadas no Android. Sem notificações locais |
| Offline | Em desenvolvimento | SQLite e fila com backoff em primeiro plano. API, lógica e sincronização após desconexão testadas no emulador Android. Sem detecção dedicada de rede ou resolução visual |
| Check-in e XP | Testada | Manual, automático e limites diários. Sem bônus semanais, estorno e análise antifraude completa |
| Ranking | Testada | Geral, períodos básicos, grupo e desafio. Sem cidade, empresa, amigos ou página pessoal |
| Conquistas | Em desenvolvimento | Níveis e marcos calculados. Faltam medalhas persistentes e notificações |
| Comunidade | Testada | Textos, seguidores mútuos, comentários, likes, exclusão e bloqueio. Feed nativo com foto em desenvolvimento local. Sem denúncias |
| Grupos e desafios | Em desenvolvimento | Convite, renovação, entrada, placar. Sem equipes, QR, metas ou fechamento por job |
| Medidas | Testada | Peso e cintura privados com histórico. Gráfico nativo de evolução. Fotos comparativas pendentes |
| Foto privada do check-in | Testada | GD em desenvolvimento. Câmera e galeria implementadas, sem teste físico. Falta B2 |
| Painel | Em desenvolvimento | Acesso por Perfil. Admin e moderador, sem painel analítico ou todos os papéis |
| Web | Testada | Fluxo prioritário Chrome móvel. Estado da sessão web em memória |
| Landing | Em desenvolvimento | Apresentação, benefícios, FAQ e CTA. Sem captação ou seções de módulos futuros |
| Expo | Em desenvolvimento | Typecheck, Android emulado e Expo Web. iOS exportado sem execução. Ver UI_UX_VALIDATION.md |
| E-mail real, EAS e hospedagem | Dependente de configuração externa | Credenciais e homologação pendentes |
| IA, Business, pagamentos, wearables, nutrição, hidratação, push | Não iniciada | Ausentes da interface. Sem serviços falsos |
| CI e documentação | Em desenvolvimento | Workflow inicial, OpenAPI parcial, sem deploy ou execução no GitHub |
| Lançamento comercial | Bloqueada | Critérios incompletos, revisões profissional, jurídica e de segurança pendentes |

