<?php
// Isolated visual QA data. Run only from the local preview script.
if(PHP_SAPI!=='cli'||getenv('APP_ENV')!=='development'||getenv('DB_DSN')!=='mysql:host=127.0.0.1;port=33671;dbname=test;charset=utf8mb4') exit(1);
require __DIR__.'/../../services/api/app/db.php';
require __DIR__.'/../../services/api/app/community.php';
if(realpath(row('SELECT @@datadir AS dir')['dir'])!==realpath(__DIR__.'/../../.local/dev/db'))exit(1);
if(row("SELECT ID FROM USUARIO WHERE TX_EMAIL='qa@example.test'"))exit;
$password=bin2hex(random_bytes(12));
file_put_contents(__DIR__.'/../../.local/fixture-pass',$password);
$db->beginTransaction();
foreach(['Rafael Martins','Lucas M.','Marina S.','Pedro O.','Camila S.','Lara M.'] as $i=>$name){
    $id=insert("INSERT INTO USUARIO(TX_NOME,TX_EMAIL,TX_SENHA,FL_RANKING,TX_OBJETIVO) VALUES(?,?,?,1,'Hipertrofia')",$name,($i?"qa$i":"qa").'@example.test',password_hash($i?bin2hex(random_bytes(18)):$password,PASSWORD_DEFAULT));
    $first=$i===0;
    $plan=insert('INSERT INTO FICHA_TREINO(ID_USUARIO,TX_NOME,TX_TREINOS,NR_PROXIMO) VALUES(?,?,?,1)',$id,'Minha ficha ABC','[[1],[13],[60]]');
    for($n=0;$n<[10,14,8,6,5,3][$i];$n++){
        $date=(new DateTimeImmutable(today()))->modify("-$n days")->format('Y-m-d');
        $at=$date.' 15:00:00';
        $sid=insert('INSERT INTO TREINO_SESSAO(ID_USUARIO,ID_FICHA,NR_TREINO,CD_UUID,DH_CRIACAO,DH_FIM) VALUES(?,?,0,UUID(),?,?)',$id,$plan,$at,$at);
        query('INSERT INTO TREINO_SESSAO_SERIE(ID_SESSAO,ID_EXERCICIO,QT_REPETICOES,VL_CARGA,CD_UUID) VALUES(?,1,12,?,UUID())',$sid,40-$n);
        $cid=insert("INSERT INTO USUARIO_CHECKIN(ID_USUARIO,ID_SESSAO,CD_UUID,TP_ATIVIDADE,DT_LOCAL,DH_CRIACAO) VALUES(?,?,UUID(),'Musculação',?,?)",$id,$sid,$date,$at);
        foreach(['ficha'=>20,'frequencia'=>100] as $event=>$xp) query('INSERT INTO USUARIO_PONTUACAO(ID_USUARIO,ID_CHECKIN,DT_LOCAL,TP_EVENTO,VL_XP,DH_CRIACAO) VALUES(?,?,?,?,?,?)',$id,$cid,$date,$event,$xp,$at);
    }
    if($first){
        foreach(['Projeto 30 Dias','Desafio da Academia','Amigos da academia'] as $k=>$title){
            $gid=insert('INSERT INTO GRUPO(ID_USUARIO,TX_NOME,TP_GRUPO,DT_INICIO,DT_FIM) VALUES(?,?,?,DATE_SUB(?,INTERVAL 7 DAY),DATE_ADD(?,INTERVAL 22 DAY))',$id,$title,$k===2?'groups':'challenges',today(),today());
            $groups[]=$gid;
        }
    }
    foreach($groups as $gid)query('INSERT INTO GRUPO_MEMBRO(ID_GRUPO,ID_USUARIO,DH_CRIACAO) VALUES(?,?,DATE_SUB(NOW(),INTERVAL 7 DAY))',$gid,$id);
    if($i<3)query("INSERT INTO PUBLICACAO(ID_USUARIO,TX_TEXTO,TP_VISIBILIDADE) VALUES(?,?,'public')",$id,['Treino B finalizado! Mais um dia de evolução.','Fechei a semana com três treinos.','Hoje foi dia de treinar costas.'][$i]);
}
$db->commit();
