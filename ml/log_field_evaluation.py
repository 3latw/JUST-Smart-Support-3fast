"""Record an executed student-origin evaluation in MLflow; never logs ticket text."""
import argparse
import json
from pathlib import Path
import mlflow

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--result', default='ml/evidence/student-field-results.json')
    ap.add_argument('--output', default='ml/evidence/student-field-mlflow.json')
    ap.add_argument('--tracking-dir', default='work/field-evaluation/evaluation-tracking')
    a = ap.parse_args()
    d = Path(a.tracking_dir).resolve()
    d.mkdir(parents=True, exist_ok=True)
    mlflow.set_tracking_uri('sqlite:///' + (d/'mlflow.db').as_posix())
    result = json.loads(Path(a.result).read_text())
    tuned = result.get('evaluationKind') == 'tuned-regression'
    kind = 'tuned-regression' if tuned else 'evaluation-only'
    mlflow.set_experiment('JUST Smart Support - tuned regression' if tuned else 'JUST Smart Support - independent student-origin evaluation')
    c, p, r = result['category'],result['priorityRules'], result['routing']
    with mlflow.start_run(run_name=('hybrid routing - same inspected examples' if tuned else 'deployed SVM - de-identified Arabic field examples'), tags={'run_type':kind,'student_provenance':'project-team-reported','baseline_training_run':'6d44d801a21741009d4c60f4e2520599'}) as run:
        mlflow.log_params({'records':result['records'],'language':'ar','model':result['model'],'training_source':result['trainingSource'],'model_sha256':result['modelSha256'],'dataset_sha256':result['inputSha256'],'node':result['node'],'reference_label_review':'single mapping review; no independent adjudication','priority_source':'rules only'})
        metrics={'category_accuracy':c['accuracy'],'category_macro_f1_supported':c['macroF1SupportedClasses'],'priority_label_agreement':p['accuracy'],'routing_coverage':r['coverage'],'accepted_category_accuracy':r['acceptedCategoryAccuracy'],'manual_review_count':r['manualReview'],'category_correct':c['correct']}
        mlflow.log_metrics(metrics)
        mlflow.log_artifact(a.result, 'evaluation')
        run_id=run.info.run_id
    checked=mlflow.get_run(run_id)
    assert checked.info.status=='FINISHED'
    assert all(abs(checked.data.metrics[k]-v)<1e-12 for k,v in metrics.items())
    summary={'run_id':run_id,'experiment_id':checked.info.experiment_id,'status':checked.info.status,'mlflow_version':mlflow.__version__,'run_type':kind,'baseline_training_run':'6d44d801a21741009d4c60f4e2520599','params':checked.data.params,'metrics':checked.data.metrics,'artifact':'evaluation/'+Path(a.result).name}
    Path(a.output).write_text(json.dumps(summary,indent=2)+'\n')
    print(json.dumps(summary,indent=2))
if __name__=='__main__': main()
