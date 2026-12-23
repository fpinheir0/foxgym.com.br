async function panel() {
  const posts = await api('admin/posts')
  const people = me.TP_PAPEL === 'admin' ? await api('admin/users') : []
  const stats = me.TP_PAPEL === 'admin' ? await api('admin/leagues') : null
  view.innerHTML =
    title('Moderação') +
    (stats
      ? card(
          stats.leagues +
            ' ligas • ' +
            stats.seasons +
            ' temporadas ativas • ' +
            stats.reports +
            ' denúncias abertas',
        )
      : '') +
    '<h2>Publicações públicas</h2>' +
    list(posts, (p) => card(escape(p.TX_TEXTO) + btn('moderate:' + p.ID, 'Remover publicação'))) +
    (me.TP_PAPEL === 'admin'
      ? '<h2>Contas recentes</h2>' +
        list(people, (u) =>
          card(
            escape(u.TX_NOME) +
              ' · ' +
              escape(u.TP_PAPEL) +
              (u.TP_PAPEL === 'atleta'
                ? btn(
                    (u.FL_ATIVO ? 'suspend:' : 'restore:') + u.ID,
                    u.FL_ATIVO ? 'Suspender' : 'Reativar',
                  )
                : ''),
          ),
        )
      : '')
}
async function photos() {
  const rows = await api('checkins')
  view.innerHTML =
    title('Fotos privadas') +
    '<p>Desenvolvimento local · JPEG ou PNG até 2 MB e 8 megapixels. Uma foto por atividade.</p>' +
    list(rows, (r) =>
      card(
        r.DT_LOCAL +
          ' · ' +
          escape(r.TP_ATIVIDADE) +
          (r.photo
            ? btn('photo:' + r.ID, 'Ver foto') +
              btn('erase:' + r.ID, 'Excluir foto') +
              '<div id="img' +
              r.ID +
              '"></div>'
            : form(
                'upload-' + r.ID,
                '<input type="file" accept="image/png,image/jpeg" name="photo" required>',
                'Anexar',
              )),
      ),
    )
}
