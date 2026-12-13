"""Export the fitted preprocessing and seven regressors without retraining."""
from pathlib import Path
import json
import numpy as np
import pandas as pd

def export_web(prep, target_scaler, features, numeric_source, networks, baselines,
               median_price, frame, train_idx, test_idx, summary, output='web'):
    out=Path(output);out.mkdir(parents=True,exist_ok=True)
    numeric=prep.named_transformers_['numeric']
    imputer=numeric.named_steps['impute'];scale=numeric.named_steps['scale']
    encoder=prep.named_transformers_['category'].named_steps['encode']
    numcols=list(prep.transformers_[0][2]);catcols=list(prep.transformers_[1][2])
    trees=[]
    for estimator in baselines['RandomForest'].estimators_:
        tree=estimator.tree_
        trees.append({'left':tree.children_left.tolist(),'right':tree.children_right.tolist(),
                      'feature':tree.feature.tolist(),'threshold':tree.threshold.tolist(),
                      'value':tree.value.reshape(-1).tolist()})
    bounds={}
    for c in features:
        if c in numeric_source and c!='MSSubClass':
            v=pd.to_numeric(frame.iloc[train_idx][c],errors='coerce')
            bounds[c]={'min':float(v.min()),'max':float(v.max())}
    examples=[]
    for i,ix in enumerate(test_idx[:5]):
        row=frame.iloc[int(ix)]
        values={c:(None if pd.isna(row[c]) else row[c].item() if isinstance(row[c],np.generic) else row[c]) for c in features}
        examples.append({'id':int(row.Id),'name':f'Дом {i+1}','values':values,'actual':float(row.SalePrice)})
    payload={'version':1,'features':list(features),'numericSource':list(numeric_source),
      'preprocessing':{'numeric':numcols,'categorical':catcols,
        'median':imputer.statistics_.tolist(),'indicators':imputer.indicator_.features_.tolist(),
        'mean':scale.mean_.tolist(),'scale':scale.scale_.tolist(),
        'categories':[v.tolist() for v in encoder.categories_],
        'targetMean':float(target_scaler.mean_[0]),'targetScale':float(target_scaler.scale_[0])},
      'models':{'Медиана':{'kind':'constant','price':float(median_price)},
        'Ridge':{'kind':'linear','coef':baselines['Ridge'].coef_.tolist(),'intercept':float(baselines['Ridge'].intercept_)},
        'RandomForest':{'kind':'forest','trees':trees}},
      'examples':examples,'bounds':bounds,'summary':summary}
    for name,weights in networks.items():
        payload['models'][name]={'kind':'ann','layers':[{'weights':weights[k].tolist(),'bias':weights[k+1].tolist()} for k in range(0,len(weights),2)]}
    text=json.dumps(payload,ensure_ascii=False,separators=(',',':'),allow_nan=False)
    (out/'model.json').write_text(text,encoding='utf8')
    src=out/'src'
    html=(src/'index.html').read_text(encoding='utf8')
    html=html.replace('/* INLINE_STYLES */',(src/'style.css').read_text(encoding='utf8'))
    html=html.replace('/* INLINE_MODEL */',text.replace('</',r'<\/'))
    html=html.replace('/* INLINE_ENGINE */',(src/'engine.js').read_text(encoding='utf8'))
    html=html.replace('/* INLINE_APP */',(src/'app.js').read_text(encoding='utf8'))
    (out/'index.html').write_text(html,encoding='utf8')
    expected_file=out.parent/'results/10_test_predictions.csv'
    if expected_file.exists():
        expected=pd.read_csv(expected_file).set_index('Id')
        fixtures=[]
        for ix in test_idx:
            row=frame.iloc[int(ix)]
            values={c:(None if pd.isna(row[c]) else row[c].item() if isinstance(row[c],np.generic) else row[c]) for c in features}
            fixtures.append({'id':int(row.Id),'values':values,
                'expected':expected.loc[int(row.Id)].drop('Факт').to_dict()})
        tests=out.parent/'tests';tests.mkdir(exist_ok=True)
        (tests/'parity-fixtures.json').write_text(json.dumps(fixtures,ensure_ascii=False,allow_nan=False),encoding='utf8')
    return {'models':len(payload['models']),'inputs':len(features),'html_bytes':len(html.encode('utf8'))}
