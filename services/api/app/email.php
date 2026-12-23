<?php
function sendCode($email,$purpose){
    $sandbox=getenv('APP_ENV')==='development';
    $dir=getenv('MAIL_TEST_DIR');
    if($sandbox?(!$dir||!is_dir($dir)):getenv('MAIL_ENABLED')!=='1') fail(503,'Envio de e-mail não configurado.');
    $u=row('SELECT ID FROM USUARIO WHERE TX_EMAIL=? AND FL_ATIVO=1 FOR UPDATE',$email);
    if(!$u) return [];
    $code=bin2hex(random_bytes(24));
    query('DELETE FROM USUARIO_CODIGO WHERE ID_USUARIO=? AND TP_USO=?',$u['ID'],$purpose);
    query('INSERT INTO USUARIO_CODIGO VALUES(?,?,?,NOW()+INTERVAL 20 MINUTE)',$u['ID'],$purpose,hash('sha256',$code));
    if($sandbox){
        if(!file_put_contents($dir.'/'.hash('sha256',$email).'.'.$purpose,$code,LOCK_EX)) fail(503);
    }elseif(!mail($email,'TreinoLiga - '.$purpose,"Código de uso único válido por 20 minutos para $purpose no TreinoLiga.\n$code")) fail(503);
    return [];
}
function confirmCode($purpose){
    $key=hash('sha256',field('code',48));
    $c=row('SELECT ID_USUARIO FROM USUARIO_CODIGO WHERE CD_HASH=? AND TP_USO=? AND DH_EXPIRA>NOW() FOR UPDATE',$key,$purpose);
    if(!$c) fail(422,'Código inválido ou expirado.');
    $id=$c['ID_USUARIO'];
    if($purpose==='verificar'){
        query('UPDATE USUARIO SET FL_VERIFICADO=1 WHERE ID=?',$id);
    }else{
        $password=field('password',72);
        if(strlen($password)<10||strlen($password)>72) fail(422);
        query('UPDATE USUARIO SET TX_SENHA=? WHERE ID=?',password_hash($password,defined('PASSWORD_ARGON2ID')?PASSWORD_ARGON2ID:PASSWORD_BCRYPT),$id);
        query('DELETE FROM USUARIO_SESSAO WHERE ID_USUARIO=?',$id);
    }
    query('DELETE FROM USUARIO_CODIGO WHERE CD_HASH=?',$key);
    return [];
}
