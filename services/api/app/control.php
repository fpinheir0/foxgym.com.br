<?php
function media($method,$cid,$id){
    if(!row('SELECT ID FROM USUARIO_CHECKIN WHERE ID_USUARIO=? AND ID=?',$id,$cid)) fail(404);
    if(getenv('APP_ENV')!=='development'||!extension_loaded('gd')) fail(503,'Armazenamento indisponível.');
    if($method==='GET'){
        $m=row('SELECT TX_IMAGEM FROM CHECKIN_MIDIA WHERE ID_CHECKIN=?',$cid);
        if(!$m) fail(404);
        return ['jpeg'=>base64_encode($m['TX_IMAGEM'])];
    }
    if($method==='DELETE'){
        query('DELETE FROM CHECKIN_MIDIA WHERE ID_CHECKIN=?',$cid);
        return [];
    }
    $jpg=uploadedImage(1200);
    query('INSERT INTO CHECKIN_MIDIA VALUES(?,?,?)',$cid,hash('sha256',$jpg),$jpg);
    return ['bytes'=>strlen($jpg)];
}
function uploadedImage($size){
    if(getenv('APP_ENV')!=='development'||!extension_loaded('gd')) fail(503);
    $f=$_FILES['photo']??[];
    if(($f['error']??1)!==UPLOAD_ERR_OK||!is_uploaded_file($f['tmp_name'])||$f['size']>2000000) fail(422);
    $info=@getimagesize($f['tmp_name']);
    if(!$info||!in_array($info[2],[IMAGETYPE_JPEG,IMAGETYPE_PNG],true)||$info[0]*$info[1]>8000000) fail(422);
    $img=@imagecreatefromstring(file_get_contents($f['tmp_name']));
    if(!$img) fail(422);
    if(max($info[0],$info[1])>$size) $img=imagescale($img,max(1,(int)($size*$info[0]/max($info[0],$info[1]))));
    ob_start();
    $ok=imagejpeg($img,null,82);
    $jpg=ob_get_clean();
    if(!$ok||!$jpg) fail(422);
    return $jpg;
}
function admin($route,$u){
    $role=$u['TP_PAPEL'];
    if(!in_array($role,['admin','moderador'],true)) fail(403);
    if($route==='GET /admin/posts') return query("SELECT ID,TX_TEXTO,DH_CRIACAO FROM PUBLICACAO WHERE TP_VISIBILIDADE='public' ORDER BY ID DESC LIMIT 100")->fetchAll();
    if(preg_match('~^DELETE /admin/posts/(\d+)$~',$route,$m)){
        if(!query("DELETE FROM PUBLICACAO WHERE ID=? AND TP_VISIBILIDADE='public'",$m[1])->rowCount()) fail(404);
        $event='remover_publicacao';
    }else{
        if($role!=='admin') fail(403);
        if($route==='GET /admin/leagues')return row("SELECT (SELECT COUNT(*) FROM LIGA WHERE FL_ARQUIVADA=0) leagues,(SELECT COUNT(*) FROM LIGA_TEMPORADA WHERE TP_STATUS='active') seasons,(SELECT COUNT(*) FROM LIGA_DENUNCIA WHERE FL_RESOLVIDA=0) reports");
        if($route==='GET /admin/plans')return query("SELECT * FROM PLANO ORDER BY CD_PLANO")->fetchAll();
        if($route==='GET /admin/users') return query('SELECT ID,TX_NOME,FL_ATIVO,TP_PAPEL FROM USUARIO ORDER BY ID DESC LIMIT 100')->fetchAll();
        if(!preg_match('~^POST /admin/users/(\d+)/(suspend|restore)$~',$route,$m)) fail(404);
        $event=$m[2];
        if(!query("UPDATE USUARIO SET FL_ATIVO=? WHERE ID=? AND TP_PAPEL='atleta'",(int)($event==='restore'),$m[1])->rowCount()) fail(409);
        query('DELETE FROM USUARIO_SESSAO WHERE ID_USUARIO=?',$m[1]);
    }
    query('INSERT INTO AUDITORIA(ID_USUARIO,TP_ACAO,ID_ALVO) VALUES(?,?,?)',$u['ID'],$event,$m[1]);
    return [];
}
