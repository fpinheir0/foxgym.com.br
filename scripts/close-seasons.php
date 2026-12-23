<?php
declare(strict_types=1);
if(PHP_SAPI!=='cli')exit(1);
require __DIR__.'/../services/api/app/db.php';
require __DIR__.'/../services/api/app/league_points.php';
function fail(int $status,string $message=''):never{throw new DomainException($message,$status);}
$closed=$pending=0;
foreach(query("SELECT CD_TEMPORADA,CD_LIGA FROM LIGA_TEMPORADA WHERE TP_STATUS='active' AND DT_FIM<=UTC_DATE() ORDER BY CD_LIGA")->fetchAll() as $candidate){
    try{
        $db->beginTransaction();
        row('SELECT CD_LIGA FROM LIGA WHERE CD_LIGA=? FOR UPDATE',$candidate['CD_LIGA']);
        $season=row("SELECT * FROM LIGA_TEMPORADA WHERE CD_TEMPORADA=? AND TP_STATUS='active' FOR UPDATE",$candidate['CD_TEMPORADA']);
        if($season && leagueToday($season)>$season['DT_FIM']){
            finishSeason($season,null);
            $closed++;
        }
        $db->commit();
    }catch(DomainException $e){
        $db->rollBack();
        if($e->getCode()!==409)throw $e;
        $pending++;
    }
}
echo "Encerradas $closed • aguardando revisão $pending\n";
