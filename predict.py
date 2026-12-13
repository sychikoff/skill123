"""Прогноз сохранённой ANN для таблицы с исходными признаками Ames."""
import os
os.environ.setdefault('TF_CPP_MIN_LOG_LEVEL', '2')
os.environ.setdefault('TF_ENABLE_ONEDNN_OPTS', '0')
from pathlib import Path
import argparse
import joblib
import numpy as np
import pandas as pd
from tensorflow import keras

def predict(frame, model_dir=None):
    model_dir=Path(model_dir or Path(__file__).parent/'models')
    bundle=joblib.load(model_dir/'preprocessing.joblib')
    missing=sorted(set(bundle['features'])-set(frame.columns))
    if missing:
        raise ValueError('Не хватает полей: '+', '.join(missing))
    x=frame[bundle['features']].copy()
    for c in bundle['numeric_source']:
        if c in x and c!='MSSubClass':
            x[c]=pd.to_numeric(x[c],errors='coerce')
    x['MSSubClass']=x['MSSubClass'].astype(str)
    x['Electrical']=x['Electrical'].replace({'NA':'Unknown','':'Unknown'})
    x['TotalArea']=x['TotalBsmtSF']+x['1stFlrSF']+x['2ndFlrSF']
    x['TotalBath']=x['FullBath']+.5*x['HalfBath']+x['BsmtFullBath']+.5*x['BsmtHalfBath']
    values=bundle['preprocessor'].transform(x).astype('float32')
    model=keras.models.load_model(model_dir/'best_ann.keras',compile=False)
    z=model(values,training=False).numpy()
    price=np.maximum(0,np.expm1(bundle['target_scaler'].inverse_transform(z).ravel()))
    if not np.isfinite(price).all():
        raise ValueError('Получен нечисловой прогноз: проверьте входные значения.')
    result=pd.DataFrame({'PredictedSalePrice_USD':price})
    if 'Id' in frame:result.insert(0,'Id',frame['Id'].to_numpy())
    return result

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('input',type=Path)
    parser.add_argument('--output',type=Path,default=Path('predictions.csv'))
    args=parser.parse_args()
    frame=pd.read_csv(args.input,keep_default_na=False)
    result=predict(frame)
    result.to_csv(args.output,index=False,encoding='utf-8-sig')
    print(result.to_string(index=False))
    print('Сохранено:',args.output)
