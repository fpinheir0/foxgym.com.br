// Local editorial copy. No account, photo or workout data leaves the device.
const styles = {
  Foco: [
    'A última repetição de hoje já ficou pra trás. A próxima começa quando eu voltar.',
    'Fechei o treino de hoje. O melhor da rotina é ver o que antes parecia difícil virar parte do dia.',
    'Hoje eu cumpri o combinado comigo.',
    'Um treino de cada vez. Hoje foi mais um.',
    'A meta de hoje era aparecer e fazer o meu. Feito.',
    'Treino na conta. Agora é descansar e voltar com vontade.',
    'Do aquecimento à última série, hoje eu treinei no meu ritmo.',
    'Mais um dia em que tirei o treino do papel.',
    'O treino terminou. A constância continua.',
    'Hoje foi dia de cuidar do meu próximo passo.',
    'Reservei um tempo pra mim e usei pra treinar. Valeu a pena.',
    'A melhor parte do treino de hoje foi poder dizer que eu fiz.',
  ],
  Humor: [
    'Treino feito. Agora aceito propostas de lanche.',
    'Última série concluída. Próximo exercício é achar a tampa da garrafa.',
    'Hoje o botão de concluir treino foi o meu favorito.',
    'Treino entregue. Minha garrafa de água também trabalhou bastante.',
    'Se escolher a playlist contasse como aquecimento, eu já chegava voando.',
    'O treino acabou bem na hora em que a playlist ficou boa.',
    'Terminei o treino e já estou no meu esporte favorito. Descansar.',
    'Treino em dia. Falta só convencer a roupa a ir sozinha pra máquina.',
    'O cronômetro de descanso e eu temos opiniões diferentes sobre quanto dura um minuto.',
    'Minha parte eu fiz. Agora é com o chuveiro.',
    'Mais um treino pra conta e mais uma camiseta pra lavar.',
    'Fechei o treino. Cadê o troféu de guardar tudo no lugar?',
  ],
  Turma: [
    'Minha parte de hoje está feita. Quem vem treinar comigo na próxima?',
    'Mais um treino pra conta! Qual exercício vocês mais curtiram hoje?',
    'Treino feito por aqui. Como foi o de vocês?',
    'Hoje eu marquei presença. Quem mais apareceu por aqui?',
    'Fechei o treino! Me indiquem uma música pra próxima sessão.',
    'Já fiz o meu de hoje. Quem topa combinar o próximo?',
    'Um salve pra quem também tirou um tempo pra treinar hoje.',
    'Treino em dia por aqui. Vocês preferem treinar cedo ou no fim do dia?',
    'Minha sessão de hoje terminou. Qual foi a pequena vitória de vocês?',
    'Mais um dia de treino. Quem aí também gosta de acompanhar cada série?',
    'Feito! Hoje deixo um incentivo pra quem está começando.',
    'Treino na conta. Qual exercício não pode faltar na ficha de vocês?',
  ],
}
function createCaptions() {
  const decks = {},
    last = {}
  function next(style) {
    const options = styles[style]
    if (!Array.isArray(options)) throw Error('Estilo inválido.')
    if (!decks[style]?.length) {
      const deck = [...options]
      for (let i = deck.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1))
        ;[deck[i], deck[j]] = [deck[j], deck[i]]
      }
      if (deck[deck.length - 1] === last[style]) deck.reverse()
      decks[style] = deck
    }
    return (last[style] = decks[style].pop())
  }
  return { styles: Object.keys(styles), next }
}
if (typeof module !== 'undefined') module.exports = { createCaptions }
else window.createCaptions = createCaptions
