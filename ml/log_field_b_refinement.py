"""Log post-inspection regression evidence separately from frozen evaluation."""
import argparse,json
from pathlib import Path
import mlflow
p=argparse.ArgumentParser()
p.add_argument('--result',default='ml/evidence/field-b-refinement-results.json')
p.add_argument('--output',default='ml/evidence/field-b-refinement-mlflow.json')
p.add_argument('--tracking-dir',default='work/field-b-tracking')
args=p.parse_args();source=Path(args.result);result=json.loads(source.read_text());d=Path(args.tracking_dir).resolve();d.mkdir(parents=True,exist_ok=True)
mlflow.set_tracking_uri('sqlite:///'+(d/'mlflow.db').as_posix())
mlflow.set_experiment('JUST Smart Support - post-inspection field B regression')
params={'dataset_sha256':result['datasetSha256'],'baseline_commit':result['baselineCommit'],'training':'none','evaluation_kind':result['evaluationKind'],'model_sha256':result['files']['ml/artifacts/model.json'],'rules_sha256':result['files']['server/ticket-intent.js'],'guides_sha256':result['files']['server/field-support.js']}
metrics={k:v for k,v in result['summary'].items() if isinstance(v,(int,float))}
if 'modelDigest' in result:params.update({'ollama_model':result['model'],'ollama_digest':result['modelDigest']})
with mlflow.start_run(run_name=result['evaluationKind'],tags={'independent_holdout':'false','training':'none'}) as run:
    mlflow.log_params(params);mlflow.log_metrics(metrics);mlflow.log_artifact(str(source),'evaluation');rid=run.info.run_id
check=mlflow.get_run(rid);assert check.info.status=='FINISHED' and all(abs(check.data.metrics[k]-v)<1e-12 for k,v in metrics.items())
Path(args.output).write_text(json.dumps({'run_id':rid,'experiment_id':check.info.experiment_id,'status':check.info.status,'mlflow_version':mlflow.__version__,'params':check.data.params,'metrics':check.data.metrics,'artifact':'evaluation/'+source.name},indent=2)+'\n')
print('MLflow run',rid)
