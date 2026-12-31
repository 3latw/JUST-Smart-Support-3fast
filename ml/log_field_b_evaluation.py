"""Record the independent student-origin evaluation; no training and no raw private text."""
import argparse,json
from pathlib import Path
import mlflow

a=argparse.ArgumentParser()
a.add_argument('--result',default='ml/evidence/field-b-results.json')
a.add_argument('--output',default='ml/evidence/field-b-mlflow.json')
a.add_argument('--tracking-dir',default='work/field-b-tracking')
a.add_argument('--ollama',action='store_true',help='Log separate live-model subset evidence')
o=a.parse_args()
p=Path(o.result);r=json.loads(p.read_text());d=Path(o.tracking_dir).resolve();d.mkdir(parents=True,exist_ok=True)
mlflow.set_tracking_uri('sqlite:///'+(d/'mlflow.db').as_posix())
mlflow.set_experiment('JUST Smart Support - independent student-origin field B')
params={'frozen_commit':r['frozenCommit'],'dataset_sha256':r['datasetSha256'],'source':'team-reported actual students; de-identified','training':'none','baseline_training_run':'6d44d801a21741009d4c60f4e2520599','labels':'single mapping review before inference'}
if o.ollama:
    kind='live-ollama-subset-evaluation'
    params.update({'model':r['model'],'model_digest':r['modelDigest'],'ollama_version':r['ollamaVersion'],'records':r['summary']['sampleSize']})
    metrics={k:v for k,v in r['summary'].items() if isinstance(v,(int,float))}
else:
    kind=r['evaluationKind']
    params.update({'model_sha256':r['frozenFiles']['ml/artifacts/model.json'],'runtime_sha256':r['frozenFiles']['server/intelligence.js'],'domain_rules_sha256':r['frozenFiles']['server/ticket-intent.js'],'records':r['records'],'node':r['node']})
    metrics={'exact_normalized_overlap':r['exactNormalizedOverlap']}
    for k in ('rawSvm','hybrid'):
        m=r[k];prefix='raw_svm' if k=='rawSvm' else 'hybrid'
        for key,value in {'category_accuracy':m['accuracy'],'macro_f1_supported':m['macroF1SupportedClasses'],'category_correct':m['correct'],'routed_correct':m['routing']['correct'],'routed_incorrect':m['routing']['incorrect'],'routing_accuracy':m['routing']['accuracy'],'routing_coverage':m['routing']['coverage'],'manual_review':m['routing']['manualReview'],'priority_agreement':m['priorityRules']['accuracy']}.items():metrics[prefix+'_'+key]=value
with mlflow.start_run(run_name=kind,tags={'run_type':kind,'training':'none','student_origin':'team-reported'}) as active:
    mlflow.log_params(params);mlflow.log_metrics(metrics);mlflow.log_artifact(str(p),'evaluation');run_id=active.info.run_id
checked=mlflow.get_run(run_id)
assert checked.info.status=='FINISHED' and all(abs(checked.data.metrics[k]-v)<1e-12 for k,v in metrics.items())
summary={'run_id':run_id,'experiment_id':checked.info.experiment_id,'status':checked.info.status,'mlflow_version':mlflow.__version__,'run_type':kind,'params':checked.data.params,'metrics':checked.data.metrics,'artifact':'evaluation/'+p.name}
Path(o.output).write_text(json.dumps(summary,indent=2)+'\n')
print(json.dumps(summary,indent=2))
