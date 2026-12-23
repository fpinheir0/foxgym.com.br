<?php
declare(strict_types=1);

function leagueToday(array $season): string {
    return (new DateTimeImmutable('now',new DateTimeZone($season['TX_FUSO'])))->format('Y-m-d');
}

function logLeague(string $league,?int $actor,string $action,string|int $reference): void {
    query('INSERT INTO LIGA_AUDITORIA(CD_LIGA,ID_AUTOR,TP_ACAO,TX_REFERENCIA) VALUES(?,?,?,?)',$league,$actor,$action,$reference);
}

function rulesFor(array $season): array {
    return json_decode($season['TX_REGRA'],true,16,JSON_THROW_ON_ERROR);
}

// Caller locks the season. Every accepted event has at most one credit and one reversal.
function creditEvent(array $s,array $event): int {
    $rules=rulesFor($s);
    $stats=row("SELECT COALESCE(SUM(p.QT_DIAS),0) daysUsed,
        COALESCE(SUM(IF(e.DT_LOCAL=?,p.QT_DIAS,0)),0) attendance,
        COALESCE(SUM(IF(e.DT_LOCAL=? AND c.ID_SESSAO IS NOT NULL,p.VL_XP-?*p.QT_DIAS,0)),0) bonus
        FROM LIGA_EVENTO e JOIN LIGA_PONTUACAO p ON p.ID_EVENTO=e.ID
        JOIN USUARIO_CHECKIN c ON c.ID=e.ID_CHECKIN
        WHERE e.CD_TEMPORADA=? AND e.ID_USUARIO=? AND e.DT_SEMANA=?",
        $event['DT_LOCAL'],$event['DT_LOCAL'],$rules['daily'],$s['CD_TEMPORADA'],$event['ID_USUARIO'],$event['DT_SEMANA']);
    $day=(int)($stats['attendance']==0 && $stats['daysUsed']<$rules['cap']);
    $bonus=$event['ID_SESSAO'] && !$stats['bonus'] && ($day||$stats['attendance']) ? $rules['bonus'] : 0;
    $xp=$day*$rules['daily']+$bonus;
    query('UPDATE LIGA_EVENTO SET TP_STATUS=?,TX_MOTIVO=? WHERE ID=?',$xp?'valid':'limited',$xp?'Elegível':'Limite diário ou semanal',$event['ID']);
    if($xp) query("INSERT INTO LIGA_PONTUACAO(ID_EVENTO,TP_EVENTO,VL_XP,QT_DIAS,TX_MOTIVO) VALUES(?,'credito',?,?,'Regra congelada')",$event['ID'],$xp,$day);
    return $xp;
}

function applyLeagues(int $user,int $checkin,string $activity,?int $session,mixed $occurredAt=null): array {
    $now=time();
    if($occurredAt!==null&&(!is_int($occurredAt)||$occurredAt<($now-86400)*1000||$occurredAt>($now+60)*1000))return [];
    $instant=$occurredAt===null?$now:min($now,intdiv($occurredAt,1000));
    $result=[];
    $seasons=query("SELECT s.*,p.DH_CRIACAO enrolled FROM LIGA_TEMPORADA s JOIN LIGA_PARTICIPANTE p USING(CD_TEMPORADA)
        JOIN LIGA l USING(CD_LIGA) JOIN LIGA_MEMBRO m ON m.CD_LIGA=l.CD_LIGA AND m.ID_USUARIO=p.ID_USUARIO
        WHERE p.ID_USUARIO=? AND m.TP_STATUS='active' AND l.FL_ARQUIVADA=0 AND s.TP_STATUS='active'
        ORDER BY s.CD_TEMPORADA FOR UPDATE",$user)->fetchAll();
    foreach($seasons as $s){
        if($instant<max(strtotime($s['enrolled'].' UTC'),strtotime($s['DH_INICIO'].' UTC')))continue;
        $day=(new DateTimeImmutable('@'.$instant))->setTimezone(new DateTimeZone($s['TX_FUSO']))->format('Y-m-d');
        $rules=rulesFor($s);
        if($day<$s['DT_INICIO']||$day>$s['DT_FIM']||($rules['activities']&&!in_array($activity,$rules['activities'],true))) continue;
        if($rules['validation']==='workout'&&!$session) continue;
        $week=(new DateTimeImmutable($day))->modify('monday this week')->format('Y-m-d');
        $sid=$s['CD_TEMPORADA'];
        $eid=insert("INSERT INTO LIGA_EVENTO(CD_TEMPORADA,ID_USUARIO,ID_CHECKIN,DT_LOCAL,DT_SEMANA,TP_STATUS,NR_VERSAO) VALUES(?,?,?,?,?,'pending',?)",
            $sid,$user,$checkin,$day,$week,$s['NR_VERSAO']);
        $xp=0;
        if($rules['validation']!=='review'){
            $event=row('SELECT * FROM LIGA_EVENTO WHERE ID=?',$eid);
            $xp=creditEvent($s,$event+['ID_SESSAO'=>$session]);
        }
        $status=row('SELECT TP_STATUS FROM LIGA_EVENTO WHERE ID=?',$eid)['TP_STATUS'];
        logLeague($s['CD_LIGA'],$user,$status,$eid);
        $result[]=['league'=>$s['CD_LIGA'],'season'=>$sid,'name'=>$s['TX_NOME'],'xp'=>$xp,'status'=>$status];
    }
    return $result;
}

function reviewEvent(array $s,int $actor,int $checkin): array {
    if($s['TP_STATUS']!=='active') fail(409);
    $e=row('SELECT e.*,c.ID_SESSAO FROM LIGA_EVENTO e JOIN USUARIO_CHECKIN c ON c.ID=e.ID_CHECKIN WHERE e.CD_TEMPORADA=? AND e.ID_CHECKIN=? FOR UPDATE',$s['CD_TEMPORADA'],$checkin);
    if(!$e||!row('SELECT ID FROM USUARIO u WHERE ID=? AND '.visible($actor),$e['ID_USUARIO'])) fail(404);
    if($e['ID_USUARIO']===$actor) fail(403,'Outra pessoa deve revisar sua atividade.');
    $reason=field('reason',250);
    $action=field('action',12);
    if($action==='reverse'&&$e['TP_STATUS']==='valid'){
        query("INSERT INTO LIGA_PONTUACAO(ID_EVENTO,TP_EVENTO,VL_XP,QT_DIAS,TX_MOTIVO)
        SELECT ID_EVENTO,'estorno',-VL_XP,-QT_DIAS,? FROM LIGA_PONTUACAO WHERE ID_EVENTO=? AND TP_EVENTO='credito'",$reason,$e['ID']);
        query("UPDATE LIGA_EVENTO SET TP_STATUS='reversed',TX_MOTIVO=? WHERE ID=?",$reason,$e['ID']);
    }elseif($e['TP_STATUS']==='pending'&&in_array($action,['approve','reject'],true)){
        if($action==='approve') creditEvent($s,$e);
        else query("UPDATE LIGA_EVENTO SET TP_STATUS='rejected' WHERE ID=?",$e['ID']);
        query('UPDATE LIGA_EVENTO SET TX_MOTIVO=? WHERE ID=?',$reason,$e['ID']);
    }else fail(409);
    logLeague($s['CD_LIGA'],$actor,$action,$e['ID']);
    return ['id'=>$e['ID']];
}

function leagueStandings(array $s,?int $viewer,string $period='all',bool $teams=false): array {
    $sid=$s['CD_TEMPORADA'];
    $rule=rulesFor($s);
    $date=new DateTimeImmutable(leagueToday($s));
    $from=match($period){
        'week'=>$date->modify('monday this week')->format('Y-m-d'),
        'month'=>$date->format('Y-m-01'),'all'=>$s['DT_INICIO'],default=>fail(422)
    };
    $safe=$viewer?visible($viewer):'1=1';
    if($teams && $s['TP_STATUS']==='closed' && $period==='all'){
        return query("SELECT r.ID_EQUIPE id,t.TX_NOME name,r.NR_POSICAO positionNo,r.VL_PONTOS score,r.QT_MEMBROS membersCount FROM LIGA_RESULTADO_EQUIPE r JOIN LIGA_EQUIPE t ON t.ID=r.ID_EQUIPE WHERE r.CD_TEMPORADA=? ORDER BY r.NR_POSICAO,r.ID_EQUIPE",$sid)->fetchAll();
    }
    if(!$teams && $s['TP_STATUS']==='closed' && $period==='all'){
        return query("SELECT r.ID_USUARIO id,u.TX_NOME name,r.NR_POSICAO positionNo,r.VL_XP xp,r.QT_DIAS daysCount,r.VL_PONTOS score FROM LIGA_RESULTADO r JOIN USUARIO u ON u.ID=r.ID_USUARIO WHERE r.CD_TEMPORADA=? AND $safe ORDER BY r.NR_POSICAO,r.ID_USUARIO",$sid)->fetchAll();
    }
    $metric=match($rule['mode']){
        'frequency'=>'daysCount',
        'consistency'=>'percentGoal',
        'challenges'=>'completed',
        default=>'xp'
    };
    $sql="WITH weeks AS (
        SELECT e.ID_USUARIO,e.DT_SEMANA,SUM(p.QT_DIAS) d,SUM(p.VL_XP) x FROM LIGA_EVENTO e
        JOIN LIGA_PONTUACAO p ON p.ID_EVENTO=e.ID WHERE e.CD_TEMPORADA=? AND e.DT_LOCAL>=?
        GROUP BY e.ID_USUARIO,e.DT_SEMANA
    ), scores AS (
        SELECT p.ID_USUARIO id,u.TX_NOME name,p.ID_EQUIPE team,
        CAST(COALESCE(SUM(w.d),0) AS SIGNED) daysCount,CAST(COALESCE(SUM(w.x),0) AS SIGNED) xp,
        ROUND(100*COALESCE(SUM(LEAST(w.d,p.QT_META)),0)/p.QT_META/?,2) percentGoal,
        (SELECT COUNT(*) FROM LIGA_DESAFIO d JOIN LIGA_DESAFIO_MEMBRO dm ON dm.ID_DESAFIO=d.ID
          WHERE d.CD_TEMPORADA=p.CD_TEMPORADA AND dm.ID_USUARIO=p.ID_USUARIO AND
          (SELECT SUM(lp.QT_DIAS) FROM LIGA_EVENTO le JOIN LIGA_PONTUACAO lp ON lp.ID_EVENTO=le.ID
           WHERE le.ID_USUARIO=dm.ID_USUARIO AND le.CD_TEMPORADA=d.CD_TEMPORADA AND le.DH_CRIACAO>=dm.DH_CRIACAO AND le.DT_LOCAL>=?)>=d.QT_META) completed
        FROM LIGA_PARTICIPANTE p JOIN USUARIO u ON u.ID=p.ID_USUARIO
        JOIN LIGA_MEMBRO m ON m.CD_LIGA=? AND m.ID_USUARIO=u.ID
        LEFT JOIN weeks w ON w.ID_USUARIO=u.ID WHERE p.CD_TEMPORADA=? AND m.TP_STATUS='active' AND u.FL_ATIVO=1
        GROUP BY p.CD_TEMPORADA,p.ID_USUARIO,u.TX_NOME,p.ID_EQUIPE,p.QT_META
    ) ";
    $start=new DateTimeImmutable(max($from,$s['DT_INICIO']));
    $end=new DateTimeImmutable(min(leagueToday($s),$s['DT_FIM']));
    $count=$end<$start?1:1+intdiv($start->modify('monday this week')->diff($end)->days,7);
    if($teams){
        $sql.="SELECT t.ID id,t.TX_NOME name,ROUND(AVG(sc.$metric),2) score,COUNT(*) membersCount,
            RANK() OVER(ORDER BY ROUND(AVG(sc.$metric),2) DESC) positionNo FROM scores sc JOIN LIGA_EQUIPE t ON t.ID=sc.team GROUP BY t.ID,t.TX_NOME ORDER BY positionNo,id";
    }else{
        $sql.=", standings AS (SELECT scores.*, $metric score,RANK() OVER(ORDER BY $metric DESC) positionNo FROM scores)
        SELECT r.* FROM standings r JOIN USUARIO u ON u.ID=r.id WHERE $safe ORDER BY positionNo,r.id";
    }
    return query($sql,$sid,$from,$count,$from,$s['CD_LIGA'],$sid)->fetchAll();
}

function finishSeason(array $s,?int $user): array {
    if($s['TP_STATUS']==='closed')return ['status'=>'closed','replayed'=>true];
    if($s['TP_STATUS']!=='active')fail(409);
    $sid=$s['CD_TEMPORADA'];
    if(row("SELECT ID FROM LIGA_EVENTO WHERE CD_TEMPORADA=? AND TP_STATUS='pending'",$sid))fail(409,'Resolva as revisões primeiro.');
    foreach(leagueStandings($s,null,'all',true) as $team){
        query('INSERT INTO LIGA_RESULTADO_EQUIPE(CD_TEMPORADA,ID_EQUIPE,NR_POSICAO,VL_PONTOS,QT_MEMBROS) VALUES(?,?,?,?,?)',$sid,$team['id'],$team['positionNo'],$team['score'],$team['membersCount']);
    }
    foreach(leagueStandings($s,null) as $r){
        query('INSERT INTO LIGA_RESULTADO(CD_TEMPORADA,ID_USUARIO,NR_POSICAO,VL_XP,QT_DIAS,VL_PONTOS) VALUES(?,?,?,?,?,?)',$sid,$r['id'],$r['positionNo'],$r['xp'],$r['daysCount'],$r['score']);
    }
    query("UPDATE LIGA_TEMPORADA SET TP_STATUS='closed',DH_FIM=NOW() WHERE CD_TEMPORADA=?",$sid);
    logLeague($s['CD_LIGA'],$user,'finish',$sid);
    return ['status'=>'closed'];
}
