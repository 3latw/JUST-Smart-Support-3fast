"""Convert approved de-identified evaluation JSON to the training CSV format."""
import argparse
import csv
import json
from pathlib import Path
from train import read_dataset, ROOT

ap = argparse.ArgumentParser()
ap.add_argument('--input', default=str(ROOT/'evidence/student-field-evaluation.json'))
ap.add_argument('--output', default='work/field-evaluation/field-evaluation.csv')
args = ap.parse_args()
data = json.loads(Path(args.input).read_text(encoding='utf-8'))
path = Path(args.output)
path.parent.mkdir(parents=True, exist_ok=True)
fields = ['id','description','category','priority','department','language','source','consent','group_id']
with path.open('w', newline='', encoding='utf-8') as f:
    writer = csv.DictWriter(f, fieldnames=fields, lineterminator='\n')
    writer.writeheader()
    writer.writerows(data['records'])
assert len(read_dataset([ROOT/'data/synthetic.csv', path])) == 960 + len(data['records'])
print(f'Prepared {len(data["records"])} approved and de-identified examples at {path}')
