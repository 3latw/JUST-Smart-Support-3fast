"""Log frozen, newly authored classification benchmark; no training or tuning."""
import argparse
import json
from pathlib import Path
import mlflow

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--result', default='ml/evidence/fresh-authored-results.json')
    ap.add_argument('--output', default='ml/evidence/fresh-authored-mlflow.json')
    ap.add_argument('--tracking-dir', default='work/fresh-author-benchmark')
    opt = ap.parse_args()
    p = Path(opt.result)
    r = json.loads(p.read_text())
    target = Path(opt.tracking_dir).resolve()
    target.mkdir(parents=True, exist_ok=True)
    mlflow.set_tracking_uri('sqlite:///' + (target/'mlflow.db').as_posix())
    kind=r.get('evaluationKind','frozen-authored-evaluation')
    mlflow.set_experiment('JUST Smart Support - routing regression' if kind=='post-tuning-regression' else 'JUST Smart Support - frozen authored bilingual benchmark')
    params = {
        'frozen_commit': r['frozenCommit'],
        'dataset_sha256': r['datasetSha256'],
        'model_sha256': r['frozenFiles']['ml/artifacts/model.json'],
        'runtime_sha256': r['frozenFiles']['server/intelligence.js'],
        'domain_rules_sha256': r['frozenFiles']['server/ticket-intent.js'],
        'examples': r['records'], 'paired_scenario_groups': r['groups'],
        'source': 'assistant-authored; not new student responses',
        'labels': 'locked before inference; not independently adjudicated',
        'node': r['node'],
    }
    metrics = {'exact_normalized_overlap': r['exactNormalizedOverlap'],
               'routing_safety_passed': r['safety']['passed'], 'routing_safety_total': r['safety']['total']}
    for name in ('rawSvm','hybrid'):
        m=r[name]
        prefix='raw_svm' if name=='rawSvm' else 'hybrid'
        for k,value in {'accuracy':m['accuracy'],'macro_f1':m['macroF1'],
                        'correct':m['correct'],'manual_review':m['routing']['manualReview'],
                        'routed_correct':m['routing']['correct'],'routed_incorrect':m['routing']['incorrect'],
                        'routing_accuracy':m['routing']['accuracy'],'routing_coverage':m['routing']['coverage']}.items():
            metrics[prefix+'_'+k]=value
        for lang in ('ar','en'):
            metrics[prefix+'_'+lang+'_accuracy']=r['byLanguage'][lang][name]['accuracy']
    with mlflow.start_run(run_name=f"{r['records']} authored examples + {r['safety']['total']} routing checks ({kind})",
                          tags={'run_type':kind,'training':'none','student_origin':'false'}) as active:
        mlflow.log_params(params)
        mlflow.log_metrics(metrics)
        mlflow.log_artifact(str(p),'evaluation')
        run_id=active.info.run_id
    checked=mlflow.get_run(run_id)
    assert checked.info.status=='FINISHED'
    assert all(abs(checked.data.metrics[k]-v)<1e-12 for k,v in metrics.items())
    out={'run_id':run_id,'experiment_id':checked.info.experiment_id,'status':checked.info.status,
         'mlflow_version':mlflow.__version__,'run_type':kind,
         'params':checked.data.params,'metrics':checked.data.metrics,'artifact':'evaluation/'+p.name}
    Path(opt.output).write_text(json.dumps(out,indent=2)+'\n')
    print(json.dumps(out,indent=2))
if __name__=='__main__':main()
