<?php
function issue(int $user): array {
    $a=bin2hex(random_bytes(32));
    $r=bin2hex(random_bytes(48));
    query('INSERT INTO USUARIO_SESSAO(ID_USUARIO,CD_ACESSO,CD_REFRESH,DH_ACESSO,DH_EXPIRA)
        VALUES(?,?,?,NOW()+INTERVAL 15 MINUTE,NOW()+INTERVAL 30 DAY)',
        $user,hash('sha256',$a),hash('sha256',$r));
    return ['access_token'=>$a,'refresh_token'=>$r,'expires_in'=>900];
}
function auth($route){
    global $b;
    if($route==='POST /auth/refresh'){
        $s=row('SELECT * FROM USUARIO_SESSAO WHERE CD_REFRESH=? AND DH_EXPIRA>NOW() FOR UPDATE',hash('sha256',field('refresh_token',96)));
        if(!$s) fail(401);
        query('DELETE FROM USUARIO_SESSAO WHERE ID=?',$s['ID']);
        return issue($s['ID_USUARIO']);
    }
    $email=strtolower(trim(field('email',190)));
    $password=field('password',72);
    if(!filter_var($email,FILTER_VALIDATE_EMAIL)) fail(422);
    if($route==='POST /auth/register'){
        $birth=DateTimeImmutable::createFromFormat('!Y-m-d',field('birth',10),new DateTimeZone('America/Sao_Paulo'));
        if(!$birth || $birth->format('Y-m-d')!==$b['birth'] || $birth->modify('+18 years')>new DateTimeImmutable() || $b['birth']<'1900-01-01') fail(422,'Cadastro restrito a maiores de 18 anos.');
        if(strlen($password)>72 || strlen($password)<10 || str_contains($password,"\0")) fail(422,'Use de 10 a 72 bytes na senha.');
        $hash=password_hash($password,defined('PASSWORD_ARGON2ID')?PASSWORD_ARGON2ID:PASSWORD_BCRYPT);
        return ['id'=>insert('INSERT INTO USUARIO(TX_NOME,TX_EMAIL,TX_SENHA) VALUES(?,?,?)',trim(field('name',70)),$email,$hash)];
    }
    $u=row('SELECT * FROM USUARIO WHERE TX_EMAIL=? AND FL_ATIVO=1 FOR UPDATE',$email);
    if(!$u || !password_verify($password,$u['TX_SENHA'])) fail(401,'E-mail ou senha inválidos.');
    return issue($u['ID']);
}
function currentUser(){
    $token=$_SERVER['HTTP_AUTHORIZATION']??'';
    if(!preg_match('/^Bearer ([a-f0-9]{64})$/D',$token,$m)) fail(401);
    $u=row('SELECT u.ID,u.TX_NOME,u.FL_RANKING,u.TP_PAPEL,u.FL_VERIFICADO,u.TX_AVATAR,u.TX_OBJETIVO,u.QT_META,s.ID AS session_id FROM USUARIO u JOIN USUARIO_SESSAO s ON s.ID_USUARIO=u.ID WHERE FL_ATIVO=1 AND CD_ACESSO=? AND DH_ACESSO>NOW() FOR UPDATE',hash('sha256',$m[1]));
    if(!$u) fail(401);
    return $u;
}

