<?php
declare(strict_types=1);
ini_set('display_errors','0');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
$request=bin2hex(random_bytes(16));
header("X-Request-ID: $request");
function fail($code,$msg='Verifique a solicitação e suas permissões.'): never {
    throw new DomainException($msg,$code);
}
function field($key,$max){
    global $b;
    $v=$b[$key]??null;
    if(!is_string($v)||!trim($v)||strlen($v)>$max*4||mb_strlen($v)>$max||str_contains($v,"\0")) fail(422,"Campo inválido ($key).");
    return $v;
}
function handle($route){
    global $b;
    if($route==='GET /health') return ['ok'=>true];
    if(in_array($route,['POST /auth/login','POST /auth/register','POST /auth/refresh'])) return auth($route);
    require_once __DIR__.'/../app/email.php';
    if($route==='POST /auth/forgot-password') return sendCode(strtolower(trim(field('email',190))),'recuperar');
    if($route==='POST /auth/reset-password') return confirmCode('recuperar');
    if($route==='POST /auth/verify-email') return confirmCode('verificar');
    $u=currentUser();
    $id=$u['ID'];
    if($route==='POST /auth/request-verification') return sendCode(row('SELECT TX_EMAIL FROM USUARIO WHERE ID=?',$id)['TX_EMAIL'],'verificar');
    if($route==='GET /me') return $u;
    if($route==='POST /me/export'){
        require_once __DIR__.'/../app/training.php';
        if(!password_verify(field('password',72),row('SELECT TX_SENHA FROM USUARIO WHERE ID=?',$id)['TX_SENHA'])) fail(403);
        $export=['profile'=>$u,'email'=>row('SELECT TX_EMAIL FROM USUARIO WHERE ID=?',$id)['TX_EMAIL'],'measurements'=>measurements($id,false,true)];
        foreach(['FICHA_TREINO','TREINO_SESSAO','USUARIO_CHECKIN','USUARIO_PONTUACAO','PUBLICACAO','PUBLICACAO_COMENTARIO','PUBLICACAO_CURTIDA','USUARIO_SEGUIDOR','USUARIO_BLOQUEIO','GRUPO_MEMBRO','LIGA_MEMBRO','LIGA_PARTICIPANTE','LIGA_EVENTO','LIGA_RESULTADO','LIGA_FEED','LIGA_INTERACAO','LIGA_DESAFIO_MEMBRO'] as $table){
            $export[$table]=query("SELECT * FROM $table WHERE ID_USUARIO=?",$id)->fetchAll();
        }
        $export['leaguePoints']=query('SELECT p.* FROM LIGA_PONTUACAO p JOIN LIGA_EVENTO e ON e.ID=p.ID_EVENTO WHERE e.ID_USUARIO=?',$id)->fetchAll();
        $export['sets']=query('SELECT t.* FROM TREINO_SESSAO_SERIE t JOIN TREINO_SESSAO s ON t.ID_SESSAO=s.ID WHERE s.ID_USUARIO=?',$id)->fetchAll();
        return $export;
    }
    if($route==='PATCH /me'){
        if(!is_bool($b['ranking']??null)) fail(422);
        query('UPDATE USUARIO SET TX_NOME=?,FL_RANKING=? WHERE ID=?',trim(field('name',70)),(int)$b['ranking'],$id);
        return currentUser();
    }
    if($route==='DELETE /me'){
        if(!password_verify(field('password',72),row('SELECT TX_SENHA FROM USUARIO WHERE ID=?',$id)['TX_SENHA'])) fail(403);
        foreach(query('SELECT CD_LIGA FROM LIGA WHERE ID_DONO=? ORDER BY CD_LIGA FOR UPDATE',$id)->fetchAll() as $owned){
            $lid=$owned['CD_LIGA'];
            $next=row("SELECT m.ID_USUARIO FROM LIGA_MEMBRO m JOIN USUARIO u ON u.ID=m.ID_USUARIO WHERE m.CD_LIGA=? AND m.ID_USUARIO<>? AND m.TP_STATUS='active' AND u.FL_ATIVO=1 ORDER BY FIELD(m.TP_PAPEL,'admin','moderator','member'),m.DH_CRIACAO,m.ID_USUARIO LIMIT 1",$lid,$id);
            if($next){
                query('UPDATE LIGA SET ID_DONO=? WHERE CD_LIGA=?',$next['ID_USUARIO'],$lid);
                query("UPDATE LIGA_MEMBRO SET TP_PAPEL='owner' WHERE CD_LIGA=? AND ID_USUARIO=?",$lid,$next['ID_USUARIO']);
            }else query('UPDATE LIGA SET FL_ARQUIVADA=1 WHERE CD_LIGA=?',$lid);
            query('UPDATE LIGA_CONVITE SET FL_REVOGADO=1 WHERE CD_LIGA=?',$lid);
        }
        query('DELETE FROM USUARIO WHERE ID=?',$id);
        return [];
    }
    if($route==='GET /auth/sessions') return query('SELECT ID,DH_CRIACAO,DH_EXPIRA FROM USUARIO_SESSAO WHERE ID_USUARIO=? AND DH_EXPIRA>NOW()',$id)->fetchAll();
    if($route==='POST /auth/logout'||preg_match('~^DELETE /auth/sessions/(\d+)$~',$route,$m)){
        query('DELETE FROM USUARIO_SESSAO WHERE ID_USUARIO=? AND ID=?',$id,$m[1]??$u['session_id']);
        return [];
    }
    require_once __DIR__.'/../app/control.php';
    if(str_contains($route,' /admin/')) return admin($route,$u);
    if(preg_match('~^(GET|POST|DELETE) /checkins/(\d+)/media$~',$route,$m)) return media($m[1],$m[2],$id);
    require_once __DIR__."/../app/training.php";
    require_once __DIR__."/../app/community.php";
    require_once __DIR__.'/../app/dashboard.php';
    require_once __DIR__.'/../app/leagues.php';
    require_once __DIR__.'/../app/league_social.php';
    if(preg_match('~ /(?:leagues|seasons|invites)(?:/|$)~',$route))return leagueRoutes($route,$id);
    if($route==='GET /me/dashboard') return dashboard($id);
    if($route==='PATCH /me/preferences') return preferences($id);
    if(preg_match('~^(POST|DELETE) /exercises/(\d+)/favorite$~',$route,$m)){
        if(!row('SELECT ID FROM EXERCICIO WHERE ID=?',$m[2])) fail(404);
        if($m[1]==='POST') query('INSERT INTO EXERCICIO_FAVORITO VALUES(?,?) ON DUPLICATE KEY UPDATE ID_EXERCICIO=ID_EXERCICIO',$id,$m[2]);
        else query('DELETE FROM EXERCICIO_FAVORITO WHERE ID_USUARIO=? AND ID_EXERCICIO=?',$id,$m[2]);
        return [];
    }
    $result=training($route,$id);
    if($result!==null) return $result;
    return community($route,$id);
}
try {
    require __DIR__.'/../app/db.php';
    require __DIR__.'/../app/auth.php';
    if(getenv('APP_ENV')!=='development' && ($_SERVER['HTTPS']??'')!=='on') fail(403);
    $uri=parse_url($_SERVER['REQUEST_URI'],PHP_URL_PATH);
    if(!str_starts_with($uri,'/api/v1/')) fail(404);
    $route=$_SERVER['REQUEST_METHOD'].' '.substr($uri,7);
    $key=hash('sha256',$_SERVER['REMOTE_ADDR'].'|'.date('YmdHi').'|'.(str_contains($route,'/auth/')?'auth':'api'));
    query('INSERT INTO LIMITE(CD_ORIGEM) VALUES(?) ON DUPLICATE KEY UPDATE QT_USO=QT_USO+1',$key);
    if(row('SELECT QT_USO FROM LIMITE WHERE CD_ORIGEM=?',$key)['QT_USO']>(str_contains($route,'/auth/')?30:240)) fail(429);
    $raw=file_get_contents('php://input',false,null,0,65537);
    if(strlen($raw)>65536) fail(413);
    $b=$raw===''?[]:json_decode($raw,true,16);
    if($route==='POST /posts/photo') $b=$_POST;
    if(!is_array($b)) fail(400);
    $db->exec('SET TRANSACTION ISOLATION LEVEL READ COMMITTED');
    $db->beginTransaction();
    $data=handle($route);
    $db->commit();
    echo json_encode(['success'=>true,'message'=>'OK','data'=>$data,'meta'=>(object)[]],JSON_THROW_ON_ERROR);
} catch(Throwable $e){
    if(isset($db)&&$db->inTransaction()) $db->rollBack();
    $status=$e instanceof DomainException?$e->getCode():(($e->errorInfo[1]??0)===1062?409:500);
    if($status===500) error_log(json_encode(['request'=>$request,'type'=>get_class($e),'line'=>$e->getLine(),'file'=>basename($e->getFile()),'code'=>$e->getCode()]));
    http_response_code($status);
    echo json_encode(['success'=>false,'message'=>$e instanceof DomainException?$e->getMessage():($status===409?'Registro duplicado.':'Falha interna.'),'code'=>"HTTP_$status",'errors'=>(object)[],'request_id'=>$request]);
}


