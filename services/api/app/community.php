<?php
function today(){
    return (new DateTimeImmutable('now',new DateTimeZone('America/Sao_Paulo')))->format('Y-m-d');
}
function checkin($id,$key,$session=null){
    global $b;
    $type=$session?'Musculação':field('activity',40);
    $minutes=$session?null:integer($b['minutes']??null,720);
    if(!$session && !in_array($type,['Musculação','Corrida','Caminhada','Ciclismo','Funcional','Cross training','Natação','Esportes','Outra'],true)) fail(422);
    $old=row('SELECT * FROM USUARIO_CHECKIN WHERE ID_USUARIO=? AND CD_UUID=?',$id,$key);
    if($old){
        if($old['ID_SESSAO']!=$session||$old['TP_ATIVIDADE']!==$type||$old['QT_MINUTOS']!=$minutes) fail(409);
        return ['checkin'=>$old['ID'],'xp'=>0,'replayed'=>true];
    }
    $date=today();
    $cid=insert('INSERT INTO USUARIO_CHECKIN(ID_USUARIO,ID_SESSAO,CD_UUID,TP_ATIVIDADE,QT_MINUTOS,DT_LOCAL) VALUES(?,?,?,?,?,?)',$id,$session,$key,$type,$minutes,$date);
    $xp=0;
    $rules=['frequencia'=>100];
    if($session) $rules['ficha']=20;
    foreach($rules as $event=>$points){
        if(row('SELECT ID FROM USUARIO_PONTUACAO WHERE ID_USUARIO=? AND DT_LOCAL=? AND TP_EVENTO=?',$id,$date,$event)) continue;
        query('INSERT INTO USUARIO_PONTUACAO(ID_USUARIO,ID_CHECKIN,DT_LOCAL,TP_EVENTO,VL_XP) VALUES(?,?,?,?,?)',$id,$cid,$date,$event,$points);
        $xp+=$points;
    }
    return ['checkin'=>$cid,'xp'=>$xp,'leagues'=>applyLeagues($id,$cid,$type,$session===null?null:(int)$session,$session?($b['occurredAt']??null):null)];
}
function visible($id,$alias='u'){
    $id=(int)$id;
    return "NOT EXISTS(SELECT 1 FROM USUARIO_BLOQUEIO x WHERE (x.ID_USUARIO=$id AND x.ID_ALVO=$alias.ID) OR (x.ID_ALVO=$id AND x.ID_USUARIO=$alias.ID))";
}
function ranking($id,$group=null){
    $date=new DateTimeImmutable(today());
    $from=match($_GET['period']??'all'){
        'day'=>today(),'week'=>$date->modify('monday this week')->format('Y-m-d'),
        'month'=>$date->format('Y-m-01'),'year'=>$date->format('Y-01-01'),'all'=>'1900-01-01',default=>fail(422)
    };
    $join=$group?'JOIN GRUPO_MEMBRO m ON m.ID_USUARIO=u.ID AND m.ID_GRUPO='.(int)$group['ID']:'';
    $limit=$group?'AND p.DH_CRIACAO>=m.DH_CRIACAO':'';
    return query("SELECT u.ID,u.TX_NOME,MAX(u.TX_AVATAR) TX_AVATAR,CAST(SUM(p.VL_XP) AS SIGNED) xp,COUNT(DISTINCT p.DT_LOCAL) dias,
        RANK() OVER(ORDER BY SUM(p.VL_XP) DESC) posicao
        FROM USUARIO u $join JOIN USUARIO_PONTUACAO p ON p.ID_USUARIO=u.ID
        WHERE u.FL_ATIVO=1 AND u.FL_RANKING=1 AND ".visible($id)." $limit AND p.DT_LOCAL BETWEEN ? AND ?
        GROUP BY u.ID,u.TX_NOME ORDER BY xp DESC,u.ID LIMIT 100",max($from,$group['DT_INICIO']??$from),$group['DT_FIM']??today())->fetchAll();
}
function community($route,$id){
    global $b;
    if($route==='POST /checkins') return checkin($id,uuid($b['uuid']??null));
    if($route==='GET /checkins') return query('SELECT *, EXISTS(SELECT 1 FROM CHECKIN_MIDIA WHERE ID_CHECKIN=USUARIO_CHECKIN.ID) photo FROM USUARIO_CHECKIN WHERE ID_USUARIO=? ORDER BY ID DESC LIMIT 100',$id)->fetchAll();
    if($route==='GET /points/history') return query('SELECT * FROM USUARIO_PONTUACAO WHERE ID_USUARIO=? ORDER BY ID DESC LIMIT 100',$id)->fetchAll();
    if($route==='GET /rankings') return ranking($id);
    if($route==='GET /me/achievements'){
        $stats=row('SELECT COUNT(*) total,COUNT(ID_SESSAO) treinos,COALESCE(SUM(0),0) xp FROM USUARIO_CHECKIN WHERE ID_USUARIO=?',$id);
        $xp=(int)row('SELECT SUM(VL_XP) xp FROM USUARIO_PONTUACAO WHERE ID_USUARIO=?',$id)['xp'];
        $badges=$stats['total']?['Primeiro check-in']:[];
        foreach([1,10,25,50,100] as $n) if($stats['treinos']>=$n) $badges[]=$n===1?'Primeiro treino':"$n treinos";
        foreach([0=>'Iniciante',1000=>'Bronze',3000=>'Prata',7500=>'Ouro',15000=>'Platina',30000=>'Diamante',50000=>'Fox Elite'] as $min=>$name) if($xp>=$min) $level=$name;
        return compact('xp','badges','level');
    }
    $safe=visible($id);
    if($route==='GET /users/search'){
        $q=$_GET['q']??'';
        if(!is_string($q)||mb_strlen(trim($q))<2) fail(422);
        return query("SELECT u.ID,u.TX_NOME FROM USUARIO u WHERE $safe AND u.ID<>? AND LOCATE(?,u.TX_NOME)>0 LIMIT 30",$id,$q)->fetchAll();
    }
    if(preg_match('~^(POST|DELETE) /users/(\d+)/(follow|block)$~',$route,$m)){
        $target=(int)$m[2];
        $block=$m[3]==='block';
        if($id===$target||!row('SELECT ID FROM USUARIO u WHERE ID=?'.($block?'':" AND $safe"),$target)) fail(404);
        $table=$block?'USUARIO_BLOQUEIO':'USUARIO_SEGUIDOR';
        if($m[1]==='DELETE') query("DELETE FROM $table WHERE ID_USUARIO=? AND ID_ALVO=?",$id,$target);
        else {
            query("INSERT INTO $table VALUES(?,?)",$id,$target);
            if($block) query('DELETE FROM USUARIO_SEGUIDOR WHERE (ID_USUARIO=? AND ID_ALVO=?) OR (ID_ALVO=? AND ID_USUARIO=?)',$id,$target,$id,$target);
        }
        return [];
    }
    if($route==='POST /me/avatar'){
        query('UPDATE USUARIO SET TX_AVATAR=? WHERE ID=?',base64_encode(uploadedImage(180)),$id);
        return currentUser();
    }
    if($route==='DELETE /me/avatar'){
        query('UPDATE USUARIO SET TX_AVATAR=NULL WHERE ID=?',$id);
        return currentUser();
    }
    if($route==='POST /posts/photo'){
        $jpeg=base64_encode(uploadedImage(960));
        $post=insert("INSERT INTO PUBLICACAO(ID_USUARIO,TX_TEXTO,TP_VISIBILIDADE) VALUES(?,?,'public')",$id,field('text',800));
        query('INSERT INTO PUBLICACAO_MIDIA VALUES(?,?)',$post,$jpeg);
        return ['id'=>$post];
    }
    if($route==='POST /posts'){
        $scope=$b['visibility']??'private';
        if(!in_array($scope,['public','private','following'],true)) fail(422);
        return ['id'=>insert('INSERT INTO PUBLICACAO(ID_USUARIO,TX_TEXTO,TP_VISIBILIDADE) VALUES(?,?,?)',$id,field('text',800),$scope)];
    }
    $feed="FROM PUBLICACAO p JOIN USUARIO u ON u.ID=p.ID_USUARIO WHERE $safe AND
        (u.ID=$id OR p.TP_VISIBILIDADE='public' OR (p.TP_VISIBILIDADE='following' AND EXISTS(SELECT 1 FROM USUARIO_SEGUIDOR f WHERE f.ID_USUARIO=$id AND f.ID_ALVO=u.ID) AND EXISTS(SELECT 1 FROM USUARIO_SEGUIDOR f WHERE f.ID_ALVO=$id AND f.ID_USUARIO=u.ID)))";
    if(preg_match('~^GET /posts/(\\d+)/media$~',$route,$m)){
        if(!row("SELECT p.ID $feed AND p.ID=?",$m[1])) fail(404);
        return row('SELECT TX_JPEG AS jpeg FROM PUBLICACAO_MIDIA WHERE ID_POST=?',$m[1])?:fail(404);
    }
    if($route==='GET /feed') return query("SELECT p.*,u.TX_NOME,u.TX_AVATAR,EXISTS(SELECT 1 FROM PUBLICACAO_MIDIA WHERE ID_POST=p.ID) photo,EXISTS(SELECT 1 FROM PUBLICACAO_CURTIDA WHERE ID_POST=p.ID AND ID_USUARIO=$id) liked,EXISTS(SELECT 1 FROM USUARIO_SEGUIDOR WHERE ID_USUARIO=$id AND ID_ALVO=u.ID) following,(SELECT COUNT(*) FROM PUBLICACAO_CURTIDA c JOIN USUARIO a ON a.ID=c.ID_USUARIO WHERE c.ID_POST=p.ID AND ".visible($id,'a').") likes $feed AND p.ID<? ORDER BY p.ID DESC LIMIT 20",(int)($_GET['before']??4294967296))->fetchAll();
    if(preg_match('~^(GET|POST|DELETE) /posts/(\d+)(/likes|/comments)?$~',$route,$m)){
        $pid=$m[2];
        $post=row("SELECT p.* $feed AND p.ID=?",$pid);
        if(!$post) fail(404);
        switch($m[1].($m[3]??'')){
            case 'GET':return $post;
            case 'DELETE':if($post['ID_USUARIO']!==$id) fail(403);
                query('DELETE FROM PUBLICACAO WHERE ID=?',$pid);break;
            case 'POST/likes':query('INSERT INTO PUBLICACAO_CURTIDA VALUES(?,?)',$id,$pid);break;
            case 'DELETE/likes':query('DELETE FROM PUBLICACAO_CURTIDA WHERE ID_USUARIO=? AND ID_POST=?',$id,$pid);break;
            case 'POST/comments':query('INSERT INTO PUBLICACAO_COMENTARIO(ID_USUARIO,ID_POST,TX_TEXTO) VALUES(?,?,?)',$id,$pid,field('text',400));break;
            case 'GET/comments':return query("SELECT u.TX_NOME,c.* FROM PUBLICACAO_COMENTARIO c JOIN USUARIO u ON u.ID=c.ID_USUARIO WHERE $safe AND ID_POST=? ORDER BY c.ID DESC LIMIT 100",$pid)->fetchAll();
            default:fail(404);
        }
        return [];
    }
    if(preg_match('~^(GET|POST) /(groups|challenges)(?:/(\d+)/(invites|join|ranking))?$~',$route,$m)){
        $type=$m[2];
        $gid=(int)($m[3]??0);
        $action=$m[4]??'';
        if(!$action&&$m[1]==='GET') return query("SELECT g.ID,g.TX_NOME,g.DT_INICIO,g.DT_FIM,g.ID_USUARIO,(SELECT COUNT(*) FROM GRUPO_MEMBRO z WHERE z.ID_GRUPO=g.ID) participants FROM GRUPO g JOIN GRUPO_MEMBRO m ON m.ID_GRUPO=g.ID JOIN USUARIO u ON u.ID=g.ID_USUARIO WHERE $safe AND m.ID_USUARIO=? AND g.TP_GRUPO=?",$id,$type)->fetchAll();
        if($action==='ranking'&&$m[1]==='GET'){
            $g=row("SELECT g.* FROM GRUPO g JOIN GRUPO_MEMBRO m ON m.ID_GRUPO=g.ID JOIN USUARIO u ON u.ID=g.ID_USUARIO WHERE $safe AND m.ID_USUARIO=? AND g.ID=? AND g.TP_GRUPO=?",$id,$gid,$type);
            if(!$g) fail(404);
            return ranking($id,$g);
        }
        if($m[1]!=='POST') fail(404);
        if(!$action){
            $days=$type==='challenges'?integer($b['days']??null,365)-1:null;
            $gid=insert('INSERT INTO GRUPO(ID_USUARIO,TX_NOME,TP_GRUPO,DT_INICIO,DT_FIM) VALUES(?,?,?,?,DATE_ADD(?,INTERVAL ? DAY))',$id,field('name',80),$type,today(),today(),$days);
            query('INSERT INTO GRUPO_MEMBRO(ID_USUARIO,ID_GRUPO) VALUES(?,?)',$id,$gid);
        }elseif($action==='join'){
            if(!row("SELECT g.ID FROM GRUPO g JOIN USUARIO u ON u.ID=g.ID_USUARIO WHERE $safe AND g.ID=? AND g.TP_GRUPO=? AND g.CD_CONVITE=? AND DH_EXPIRA>NOW() AND (DT_FIM IS NULL OR DT_FIM>=?) FOR UPDATE",$gid,$type,hash('sha256',field('code',64)),today())) fail(404);
            query('INSERT INTO GRUPO_MEMBRO(ID_USUARIO,ID_GRUPO) VALUES(?,?)',$id,$gid);
            return [];
        }elseif($action!=='invites') fail(404);
        $code=bin2hex(random_bytes(16));
        if(!query('UPDATE GRUPO SET CD_CONVITE=?,DH_EXPIRA=NOW()+INTERVAL 48 HOUR WHERE ID=? AND ID_USUARIO=? AND TP_GRUPO=?',hash('sha256',$code),$gid,$id,$type)->rowCount()) fail(404);
        return compact('gid','code');
    }
    fail(404);
}

