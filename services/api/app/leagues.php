<?php
declare(strict_types=1);
require_once __DIR__.'/league_points.php';

function publicId(): string {
    $v=random_bytes(16);
    $v[6]=chr((ord($v[6])&15)|64);
    $v[8]=chr((ord($v[8])&63)|128);
    return vsprintf('%s%s-%s-%s-%s-%s%s%s',str_split(bin2hex($v),4));
}
function optionLeague($value,array $choices){
    if(!in_array($value,$choices,true)) fail(422);
    return $value;
}
function shortText($value,int $length): string {
    if(!is_string($value)||mb_strlen($value)>$length)fail(422);
    return trim($value);
}
function seasonInput(array $input): array {
    $name=shortText($input['name']??'',80);
    $zone=optionLeague($input['timezone']??'America/Sao_Paulo',DateTimeZone::listIdentifiers());
    $today=leagueToday(['TX_FUSO'=>$zone]);
    $start=shortText($input['start']??$today,10);
    $end=shortText($input['end']??(new DateTimeImmutable($today))->modify('+29 days')->format('Y-m-d'),10);
    foreach([$start,$end] as $d){
        $date=DateTimeImmutable::createFromFormat('!Y-m-d',$d);
        if(!$date||$date->format('Y-m-d')!==$d)fail(422,'Confira as datas da temporada.');
    }
    if(!$name||$end<$start||$end<$today) fail(422,'Confira o nome e o intervalo da temporada.');
    $activities=$input['activities']??[];
    if(!is_array($activities)||!array_is_list($activities)||count($activities)>9)fail(422);
    foreach($activities as $a)optionLeague($a,['Musculação','Corrida','Caminhada','Ciclismo','Funcional','Cross training','Natação','Esportes','Outra']);
    $rules=[
        'activities'=>$activities,'cap'=>integer($input['cap']??7,7),
        'mode'=>optionLeague($input['mode']??'xp',['xp','frequency','consistency','teams','challenges']),
        'validation'=>optionLeague($input['validation']??'self',['workout','review','self']),
        'daily'=>integer($input['daily']??100,100),'bonus'=>integer($input['bonus']??20,20),
        'description'=>shortText($input['rules']??'',600)
    ];
    return [$name,$start,$end,$zone,json_encode($rules,JSON_UNESCAPED_UNICODE)];
}
function enrollSeason(string $sid,int $user): void {
    query('INSERT INTO LIGA_PARTICIPANTE(CD_TEMPORADA,ID_USUARIO,QT_META) SELECT ?,ID,QT_META FROM USUARIO WHERE ID=? ON DUPLICATE KEY UPDATE CD_TEMPORADA=VALUES(CD_TEMPORADA)',$sid,$user);
}
function newSeason(string $lid,int $user,array $input): array {
    $sid=publicId();
    $values=seasonInput($input);
    query("INSERT INTO LIGA_TEMPORADA(CD_TEMPORADA,CD_LIGA,TP_STATUS,TX_NOME,DT_INICIO,DT_FIM,TX_FUSO,TX_REGRA) VALUES(?,?,'draft',?,?,?,?,?)",$sid,$lid,...$values);
    enrollSeason($sid,$user);
    logLeague($lid,$user,'season',$sid);
    return ['id'=>$sid];
}
function inviteLeague(string $lid,int $user,array $input): array {
    $code=bin2hex(random_bytes(16));
    $iid=insert('INSERT INTO LIGA_CONVITE(CD_LIGA,CD_HASH,QT_LIMITE,DH_EXPIRA) VALUES(?,?,?,DATE_ADD(NOW(),INTERVAL ? HOUR))',
        $lid,hash('sha256',$code),integer($input['uses']??20,1000),integer($input['hours']??48,720));
    logLeague($lid,$user,'invite',$iid);
    return ['id'=>$iid,'code'=>$code];
}
function assertRoom(array $l): void {
    if(row("SELECT COUNT(*) n FROM LIGA_MEMBRO WHERE CD_LIGA=? AND TP_STATUS='active'",$l['CD_LIGA'])['n']>=$l['QT_LIMITE'])fail(409,'Liga lotada.');
}
function leagueAccess(string $lid,int $user,bool $joining=false): array {
    $l=row("SELECT l.* FROM LIGA l WHERE CD_LIGA=? FOR UPDATE",$lid);
    if(!$l||!$l['ID_DONO']||!row('SELECT ID FROM USUARIO u WHERE ID=? AND '.visible($user),$l['ID_DONO']))fail(404);
    $m=row("SELECT * FROM LIGA_MEMBRO WHERE CD_LIGA=? AND ID_USUARIO=?",$lid,$user);
    if(!$joining&&(!$m||$m['TP_STATUS']!=='active'))fail(404);
    return $l+['role'=>$m['TP_PAPEL']??null,'membership'=>$m['TP_STATUS']??null];
}
function joinLeague(array $l,int $user,?string $code): array {
    $lid=$l['CD_LIGA'];
    if(in_array($l['membership'],['removed','active'],true))fail(409);
    if(!$code&&$l['TP_ENTRADA']==='private')fail(404);
    $state=$code||$l['TP_ENTRADA']==='public'?'active':'pending';
    if($state==='active')assertRoom($l);
    if($code&&!query("UPDATE LIGA_CONVITE SET QT_USOS=QT_USOS+1 WHERE CD_LIGA=? AND CD_HASH=? AND FL_REVOGADO=0 AND QT_USOS<QT_LIMITE AND DH_EXPIRA>NOW()",$lid,hash('sha256',$code))->rowCount())fail(404);
    query("INSERT INTO LIGA_MEMBRO(CD_LIGA,ID_USUARIO,TP_PAPEL,TP_STATUS) VALUES(?,?,'member',?) ON DUPLICATE KEY UPDATE TP_PAPEL='member',TP_STATUS=VALUES(TP_STATUS),DH_CRIACAO=NOW()",$lid,$user,$state);
    logLeague($lid,$user,$state,$user);
    return ['id'=>$lid,'status'=>$state];
}
function leaguePage(array $items): array {
    $page=max(1,min(10000,(int)($_GET['page']??1)));
    return array_slice($items,($page-1)*50,50);
}
function leagueRoutes(string $route,int $user){
    global $b;
    $safe=visible($user);
    if(in_array($route,['GET /leagues','GET /leagues/discover'],true)){
        $filter=$route==='GET /leagues'?"m.TP_STATUS='active'":"l.TP_ENTRADA<>'private' AND m.ID_USUARIO IS NULL AND l.FL_ARQUIVADA=0";
        return query("SELECT l.*,m.TP_PAPEL role,(SELECT COUNT(*) FROM LIGA_MEMBRO q WHERE q.CD_LIGA=l.CD_LIGA AND q.TP_STATUS='active') participants
            FROM LIGA l JOIN USUARIO u ON u.ID=l.ID_DONO LEFT JOIN LIGA_MEMBRO m ON m.CD_LIGA=l.CD_LIGA AND m.ID_USUARIO=?
            WHERE $filter AND $safe ORDER BY l.DH_CRIACAO DESC,l.CD_LIGA LIMIT 100",$user)->fetchAll();
    }
    if($route==='POST /leagues'){
        $quota=row('SELECT p.QT_LIGAS FROM PLANO p JOIN USUARIO u USING(CD_PLANO) WHERE u.ID=?',$user)['QT_LIGAS'];
        if($quota!==null&&row('SELECT COUNT(*) n FROM LIGA WHERE ID_DONO=? AND FL_ARQUIVADA=0',$user)['n']>=$quota)fail(403);
        $lid=publicId();
        $name=trim(field('name',80));
        $slug=trim(preg_replace('/[^a-z0-9]+/','-',strtolower(iconv('UTF-8','ASCII//TRANSLIT',$name))),'-').'-'.$lid;
        $color=$b['color']??'#FF7900';
        if(!is_string($color)||!preg_match('/^#[0-9a-f]{6}$/iD',$color))fail(422);
        query("INSERT INTO LIGA(CD_LIGA,ID_DONO,TX_NOME,TX_SLUG,TX_DESCRICAO,TP_ENTRADA,TX_COR,QT_LIMITE) VALUES(?,?,?,?,?,?,?,?)",
            $lid,$user,$name,$slug,shortText($b['description']??'',600),optionLeague($b['access']??'private',['private','public','approval']),$color,integer($b['limit']??50,10000));
        query("INSERT INTO LIGA_MEMBRO(CD_LIGA,ID_USUARIO,TP_PAPEL,TP_STATUS) VALUES(?,?,'owner','active')",$lid,$user);
        $season=isset($b['season'])?newSeason($lid,$user,is_array($b['season'])?$b['season']:fail(422)):null;
        return ['id'=>$lid,'season'=>$season,'invite'=>inviteLeague($lid,$user,$b)];
    }
    $code=null;
    if(preg_match('~^POST /invites/([a-f0-9]{32})/accept$~',$route,$match)){
        $code=$match[1];
        $target=row('SELECT CD_LIGA FROM LIGA_CONVITE WHERE CD_HASH=?',hash('sha256',$code));
        if(!$target)fail(404);
        $route='POST /leagues/'.$target['CD_LIGA'].'/join';
    }
    if(!preg_match('~^(GET|POST|PATCH|DELETE) /(leagues|seasons)/([a-f0-9-]{36})(/.*)?$~D',$route,$parts))fail(404);
    [, $verb,$kind,$key]=$parts;
    $action=$verb.($parts[4]??'');
    $lid=$kind==='leagues'?$key:(row('SELECT CD_LIGA FROM LIGA_TEMPORADA WHERE CD_TEMPORADA=?',$key)['CD_LIGA']??fail(404));
    $l=leagueAccess($lid,$user,$kind==='leagues'&&$action==='POST/join');
    if($l['FL_ARQUIVADA']&&$verb!=='GET')fail(409);
    $owner=$l['role']==='owner';
    $admin=$owner||$l['role']==='admin';
    $mod=$admin||$l['role']==='moderator';
    if($kind==='leagues'){
        if($action==='POST/join')return joinLeague($l,$user,$code);
        if($action==='GET')return $l;
        if($action==='GET/members')return query("SELECT u.ID,u.TX_NOME,m.TP_PAPEL,m.TP_STATUS FROM LIGA_MEMBRO m JOIN USUARIO u ON u.ID=m.ID_USUARIO WHERE m.CD_LIGA=? AND $safe AND (m.TP_STATUS='active' OR (m.TP_STATUS='pending' AND ?=1))",$lid,(int)$admin)->fetchAll();
        if($action==='POST/leave'){
            if($owner)fail(409,'Transfira a propriedade primeiro.');
            query("UPDATE LIGA_MEMBRO SET TP_STATUS='left' WHERE CD_LIGA=? AND ID_USUARIO=?",$lid,$user);
            return [];
        }
        if($action==='GET/seasons')return query("SELECT s.*,p.ID_USUARIO IS NOT NULL joined FROM LIGA_TEMPORADA s LEFT JOIN LIGA_PARTICIPANTE p ON p.CD_TEMPORADA=s.CD_TEMPORADA AND p.ID_USUARIO=? WHERE s.CD_LIGA=? ORDER BY s.TP_STATUS='active' DESC,s.DH_CRIACAO DESC",$user,$lid)->fetchAll();
        if($action==='GET/ranking'){
            $season=row("SELECT * FROM LIGA_TEMPORADA WHERE CD_LIGA=? ORDER BY TP_STATUS='active' DESC,DH_CRIACAO DESC LIMIT 1",$lid);
            return $season?leaguePage(leagueStandings($season,$user)):[];
        }
        if($action==='GET/achievements')return query("SELECT s.TX_NOME,r.NR_POSICAO,r.VL_XP,u.TX_NOME athlete FROM LIGA_RESULTADO r JOIN LIGA_TEMPORADA s USING(CD_TEMPORADA) JOIN USUARIO u ON u.ID=r.ID_USUARIO WHERE s.CD_LIGA=? AND $safe AND r.NR_POSICAO<=3 AND r.VL_PONTOS>0 ORDER BY s.DH_FIM DESC,r.NR_POSICAO",$lid)->fetchAll();
        $social=leagueSocial($action,$lid,$user,$admin,$mod);
        if($social!==null)return $social;
        if(!$admin)fail(403);
        if($action==='POST/seasons')return newSeason($lid,$user,$b);
        if($action==='POST/invites')return inviteLeague($lid,$user,$b);
        if($action==='GET/invites')return query('SELECT ID,QT_USOS,QT_LIMITE,DH_EXPIRA,FL_REVOGADO FROM LIGA_CONVITE WHERE CD_LIGA=?',$lid)->fetchAll();
        if(preg_match('~^DELETE/invites/(\d+)$~',$action,$m)){
            if(!query('UPDATE LIGA_CONVITE SET FL_REVOGADO=1 WHERE CD_LIGA=? AND ID=?',$lid,$m[1])->rowCount())fail(404);
            return [];
        }
        if(preg_match('~^(PATCH|DELETE)/members/(\d+)$~',$action,$m)){
            $target=(int)$m[2];
            $member=row("SELECT * FROM LIGA_MEMBRO WHERE CD_LIGA=? AND ID_USUARIO=? AND TP_STATUS IN ('active','pending')",$lid,$target);
            if(!$member||$member['TP_PAPEL']==='owner'||(!$owner&&$member['TP_PAPEL']==='admin'))fail(403);
            $role=optionLeague($b['role']??'member',['member','moderator','admin','owner']);
            if(!$owner&&$role!=='member')fail(403);
            if($verb==='PATCH'&&$member['TP_STATUS']==='pending')assertRoom($l);
            if($role==='owner'&&$verb==='PATCH'){
                if($member['TP_STATUS']!=='active')fail(409);
                query("UPDATE LIGA_MEMBRO SET TP_PAPEL='admin' WHERE CD_LIGA=? AND ID_USUARIO=?",$lid,$user);
                query('UPDATE LIGA SET ID_DONO=? WHERE CD_LIGA=?',$target,$lid);
            }
            query('UPDATE LIGA_MEMBRO SET TP_STATUS=?,TP_PAPEL=? WHERE CD_LIGA=? AND ID_USUARIO=?',$verb==='DELETE'?'removed':'active',$role,$lid,$target);
            logLeague($lid,$user,$verb==='DELETE'?'remove':$role,$target);
            return [];
        }
        if(!$owner)fail(403);
        if($action==='PATCH'){
            query('UPDATE LIGA SET TX_NOME=?,TX_DESCRICAO=? WHERE CD_LIGA=?',field('name',80),shortText($b['description']??$l['TX_DESCRICAO'],600),$lid);
            return [];
        }
        if($action==='DELETE'){
            if(row("SELECT 1 FROM LIGA_TEMPORADA WHERE CD_LIGA=? AND TP_STATUS='active'",$lid))fail(409);
            query('UPDATE LIGA SET FL_ARQUIVADA=1 WHERE CD_LIGA=?',$lid);
            return [];
        }
        fail(404);
    }
    $sid=$key;
    $s=row('SELECT * FROM LIGA_TEMPORADA WHERE CD_TEMPORADA=? FOR UPDATE',$sid);
    $today=leagueToday($s);
    if($action==='GET')return $s;
    if($action==='POST/join'){
        if($s['TP_STATUS']==='closed'||$today>$s['DT_FIM'])fail(409);
        enrollSeason($sid,$user);
        return [];
    }
    if($action==='GET/points')return query('SELECT e.ID_CHECKIN,e.DT_LOCAL,e.TP_STATUS,e.NR_VERSAO,p.TP_EVENTO,p.VL_XP FROM LIGA_EVENTO e LEFT JOIN LIGA_PONTUACAO p ON p.ID_EVENTO=e.ID WHERE e.ID_USUARIO=? AND e.CD_TEMPORADA=? ORDER BY e.ID DESC,p.ID',$user,$sid)->fetchAll();
    if(in_array($action,['GET/ranking','GET/ranking/me','GET/ranking/teams','GET/champions'],true)){
        $rows=leagueStandings($s,$user,$action==='GET/champions'?'all':($_GET['period']??'all'),$action==='GET/ranking/teams');
        if($action==='GET/ranking/me')return array_values(array_filter($rows,fn($v)=>$v['id']===$user))[0]??null;
        if($action==='GET/champions')return $s['TP_STATUS']==='closed'?array_values(array_filter($rows,fn($v)=>$v['positionNo']<=3&&$v['score']>0)):[];
        return leaguePage($rows);
    }
    if($action==='GET/teams')return query('SELECT ID,TX_NOME FROM LIGA_EQUIPE WHERE CD_TEMPORADA=?',$sid)->fetchAll();
    if($action==='POST/teams/join'){
        $team=integer($b['team']??null);
        if($s['TP_STATUS']==='closed'||!row('SELECT ID FROM LIGA_EQUIPE WHERE CD_TEMPORADA=? AND ID=?',$sid,$team)||row('SELECT ID FROM LIGA_EVENTO WHERE CD_TEMPORADA=? AND ID_USUARIO=?',$sid,$user))fail(409);
        if(!query('UPDATE LIGA_PARTICIPANTE SET ID_EQUIPE=? WHERE CD_TEMPORADA=? AND ID_USUARIO=? AND ID_EQUIPE IS NULL',$team,$sid,$user)->rowCount())fail(409);
        return [];
    }
    if($action==='GET/reviews'&&$mod)return query("SELECT e.ID_CHECKIN,e.TP_STATUS,e.DT_LOCAL,u.TX_NOME FROM LIGA_EVENTO e JOIN USUARIO u ON u.ID=e.ID_USUARIO WHERE e.CD_TEMPORADA=? AND $safe AND e.TP_STATUS IN ('pending','valid') ORDER BY e.ID DESC",$sid)->fetchAll();
    if(preg_match('~^POST/checkins/(\d+)/review$~',$action,$m)&&$mod)return reviewEvent($s,$user,(int)$m[1]);
    if(!$admin)fail(403);
    if($action==='POST/teams'){
        if($s['TP_STATUS']==='closed')fail(409);
        return ['id'=>insert('INSERT INTO LIGA_EQUIPE(CD_TEMPORADA,TX_NOME) VALUES(?,?)',$sid,field('name',60))];
    }
    if($action==='POST/finish')return finishSeason($s,$user);
    if($action==='POST/duplicate')return newSeason($lid,$user,$b+['name'=>$s['TX_NOME'],'timezone'=>$s['TX_FUSO']]+rulesFor($s));
    if($s['TP_STATUS']!=='draft')fail(409,'As regras estão congeladas.');
    if($action==='PATCH'){
        $values=seasonInput($b+['name'=>$s['TX_NOME'],'timezone'=>$s['TX_FUSO'],'start'=>$s['DT_INICIO'],'end'=>$s['DT_FIM']]+rulesFor($s));
        query('UPDATE LIGA_TEMPORADA SET TX_NOME=?,DT_INICIO=?,DT_FIM=?,TX_FUSO=?,TX_REGRA=?,NR_VERSAO=NR_VERSAO+1 WHERE CD_TEMPORADA=?',...array_merge($values,[$sid]));
        return [];
    }
    if($action==='POST/start'){
        if($today<$s['DT_INICIO']||$today>$s['DT_FIM']||row("SELECT 1 FROM LIGA_TEMPORADA WHERE CD_LIGA=? AND TP_STATUS='active'",$lid))fail(409);
        query("UPDATE LIGA_TEMPORADA SET TP_STATUS='active',DH_INICIO=NOW() WHERE CD_TEMPORADA=?",$sid);
        logLeague($lid,$user,'start',$sid);
        return ['status'=>'active'];
    }
    fail(404);
}
