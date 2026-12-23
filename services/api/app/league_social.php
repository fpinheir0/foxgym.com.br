<?php
function leagueSocial($action,$lid,$user,$admin,$mod){
    global $b;
    $safe=visible($user);
    if($action==='POST/posts'){
        return ['id'=>insert('INSERT INTO LIGA_FEED(CD_LIGA,ID_USUARIO,TX_TEXTO) VALUES(?,?,?)',$lid,$user,field('text',800))];
    }
    if($action==='GET/feed'){
        $likes=visible($user,'v');
        return query("SELECT f.ID,f.TX_TEXTO,u.TX_NOME,f.DH_CRIACAO,
           (SELECT COUNT(*) FROM LIGA_INTERACAO i JOIN USUARIO v ON v.ID=i.ID_USUARIO WHERE i.ID_POST=f.ID AND FL_CURTIDA=1 AND $likes) likes,
           EXISTS(SELECT 1 FROM LIGA_INTERACAO i WHERE i.ID_POST=f.ID AND FL_CURTIDA=1 AND i.ID_USUARIO=?) liked
           FROM LIGA_FEED f JOIN USUARIO u ON u.ID=f.ID_USUARIO WHERE f.CD_LIGA=? AND f.FL_OCULTO=0 AND $safe AND f.ID<? ORDER BY f.ID DESC LIMIT 30",$user,$lid,(int)($_GET['before']??4294967296))->fetchAll();
    }
    if(preg_match('~^(GET|POST|DELETE)/posts/(\d+)/(comments|likes|report)$~',$action,$m)){
        $post=$m[2];
        if(!row("SELECT f.ID FROM LIGA_FEED f JOIN USUARIO u ON u.ID=f.ID_USUARIO WHERE f.CD_LIGA=? AND f.ID=? AND f.FL_OCULTO=0 AND $safe",$lid,$post))fail(404);
        switch($m[1].$m[3]){
            case 'GETcomments':return query("SELECT u.TX_NOME,i.TX_TEXTO FROM LIGA_INTERACAO i JOIN USUARIO u ON u.ID=i.ID_USUARIO WHERE $safe AND i.ID_POST=? AND i.FL_CURTIDA IS NULL ORDER BY i.ID DESC LIMIT 50",$post)->fetchAll();
            case 'POSTcomments':query('INSERT INTO LIGA_INTERACAO(ID_POST,ID_USUARIO,TX_TEXTO) VALUES(?,?,?)',$post,$user,field('text',400));break;
            case 'POSTlikes':query('INSERT INTO LIGA_INTERACAO(ID_POST,ID_USUARIO,FL_CURTIDA) VALUES(?,?,1)',$post,$user);break;
            case 'DELETElikes':query('DELETE FROM LIGA_INTERACAO WHERE ID_POST=? AND ID_USUARIO=? AND FL_CURTIDA=1',$post,$user);break;
            case 'POSTreport':query('INSERT INTO LIGA_DENUNCIA(ID_POST,ID_USUARIO,TX_MOTIVO) VALUES(?,?,?)',$post,$user,field('reason',250));break;
            default:fail(404);
        }
        return [];
    }
    if($action==='GET/reports'&&$mod)return query("SELECT d.ID,d.TX_MOTIVO,f.TX_TEXTO FROM LIGA_DENUNCIA d JOIN LIGA_FEED f ON d.ID_POST=f.ID JOIN USUARIO u ON u.ID=f.ID_USUARIO WHERE $safe AND f.CD_LIGA=? AND d.FL_RESOLVIDA=0",$lid)->fetchAll();
    if($action==='POST/moderation'&&$mod){
        $target=integer($b['report']??null);
        $report=row("SELECT d.ID_POST FROM LIGA_DENUNCIA d JOIN LIGA_FEED f ON d.ID_POST=f.ID JOIN USUARIO u ON u.ID=f.ID_USUARIO WHERE $safe AND f.CD_LIGA=? AND d.ID=? AND d.FL_RESOLVIDA=0",$lid,$target);
        if(!$report)fail(404);
        $decision=optionLeague($b['action']??null,['hide','dismiss']);
        if($decision==='hide')query('UPDATE LIGA_FEED SET FL_OCULTO=1 WHERE ID=?',$report['ID_POST']);
        query('UPDATE LIGA_DENUNCIA SET FL_RESOLVIDA=1 WHERE ID=?',$target);
        logLeague($lid,$user,$decision,$target);
        return [];
    }
    if($action==='GET/challenges')return query("SELECT d.*,dm.ID_USUARIO IS NOT NULL joined,
       CAST(COALESCE((SELECT SUM(p.QT_DIAS) FROM LIGA_EVENTO e JOIN LIGA_PONTUACAO p ON p.ID_EVENTO=e.ID
       WHERE e.CD_TEMPORADA=d.CD_TEMPORADA AND e.ID_USUARIO=dm.ID_USUARIO AND e.DH_CRIACAO>=dm.DH_CRIACAO),0) AS SIGNED) progress
       FROM LIGA_DESAFIO d JOIN LIGA_TEMPORADA s USING(CD_TEMPORADA) LEFT JOIN LIGA_DESAFIO_MEMBRO dm ON dm.ID_DESAFIO=d.ID AND dm.ID_USUARIO=? WHERE s.CD_LIGA=?",$user,$lid)->fetchAll();
    if($action==='POST/challenges'&&$admin){
        $sid=uuid($b['season']??null);
        $s=row("SELECT * FROM LIGA_TEMPORADA WHERE CD_LIGA=? AND CD_TEMPORADA=? AND TP_STATUS<>'closed'",$lid,$sid);
        if(!$s)fail(404);
        if($s['TP_STATUS']==='active'&&rulesFor($s)['mode']==='challenges')fail(409,'Crie os desafios competitivos antes de iniciar.');
        return ['id'=>insert('INSERT INTO LIGA_DESAFIO(CD_TEMPORADA,TX_NOME,QT_META) VALUES(?,?,?)',$sid,field('name',80),integer($b['goal']??null,366))];
    }
    if(preg_match('~^POST/challenges/(\d+)/join$~',$action,$m)){
        if(!row("SELECT d.ID FROM LIGA_DESAFIO d JOIN LIGA_TEMPORADA s USING(CD_TEMPORADA) JOIN LIGA_PARTICIPANTE p USING(CD_TEMPORADA)
            WHERE s.CD_LIGA=? AND d.ID=? AND s.TP_STATUS<>'closed' AND p.ID_USUARIO=?",$lid,$m[1],$user))fail(404);
        query('INSERT INTO LIGA_DESAFIO_MEMBRO(ID_DESAFIO,ID_USUARIO) VALUES(?,?)',$m[1],$user);
        return [];
    }
    return null;
}
