<?php
function dashboard($id){
    $date=new DateTimeImmutable(today());
    $week=$date->modify('monday this week')->format('Y-m-d');
    $dates=query('SELECT DISTINCT DT_LOCAL FROM USUARIO_CHECKIN WHERE ID_USUARIO=? ORDER BY DT_LOCAL DESC',$id)->fetchAll(PDO::FETCH_COLUMN);
    $days=0;
    if($dates && $dates[0]===today()) $date=$date->modify('+1 day');
    foreach($dates as $d){
        $date=$date->modify('-1 day');
        if($d!==$date->format('Y-m-d')) break;
        $days++;
    }
    $stats=row('SELECT COUNT(*) total,COUNT(DISTINCT CASE WHEN DT_LOCAL>=? THEN DT_LOCAL END) week FROM USUARIO_CHECKIN WHERE ID_USUARIO=? AND ID_SESSAO IS NOT NULL',$week,$id);
    $favorites=query('SELECT ID_EXERCICIO FROM EXERCICIO_FAVORITO WHERE ID_USUARIO=?',$id)->fetchAll(PDO::FETCH_COLUMN);
    return $stats+['streak'=>$days,'favorites'=>$favorites,'today'=>today()]+community('GET /me/achievements',$id);
}
function preferences($id){
    global $b;
    $goal=field('goal',60);
    if(!in_array($goal,['Emagrecimento','Hipertrofia','Recomposição corporal','Condicionamento físico','Saúde e bem-estar','Manutenção'],true)) fail(422);
    query('UPDATE USUARIO SET TX_OBJETIVO=?, QT_META=? WHERE ID=?',$goal,integer($b['weekly']??null,7),$id);
    return currentUser();
}
