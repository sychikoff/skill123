from pathlib import Path
import html,nbformat
p=Path(__file__).resolve().parent
n=nbformat.read(p/'Fedorina_DML_07.ipynb',as_version=4)
import re
def markdown(text):
    blocks=[]
    for block in text.strip().split('\n\n'):
        value=html.escape(block)
        value=re.sub(r'\*\*(.+?)\*\*',r'<strong>\1</strong>',value)
        value=re.sub(r'`([^`]+)`',r'<code>\1</code>',value)
        heading=re.match(r'^(#{1,6})\s+(.+)$',value)
        if heading:
            level=len(heading[1]);blocks.append(f'<h{level}>{heading[2]}</h{level}>')
        else:blocks.append('<p>'+value.replace('\n','<br>')+'</p>')
    return '\n'.join(blocks)
parts=['<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Выполненный блокнот · Федорина · Вариант 7</title><style>body{max-width:1100px;margin:35px auto;padding:0 20px;font:16px/1.6 Segoe UI,Arial;color:#173338}a{color:#086f68}pre{overflow:auto;background:#f0f4f1;padding:18px;border-radius:8px;font-size:13px;line-height:1.5}img{max-width:100%;height:auto}table{border-collapse:collapse;display:block;overflow:auto;font-size:13px}td,th{border:1px solid #d5dfd9;padding:7px}section{margin:28px 0}.output{overflow:auto}.cell-number{color:#61766d;font-size:12px}h1,h2{line-height:1.3}</style><a href="index.html#about">← Вернуться к проекту</a>']
for c in n.cells:
    parts.append('<section>')
    if c.cell_type=='markdown':parts.append(markdown(c.source))
    else:
        parts.append(f'<div class="cell-number">Ячейка [{c.execution_count}]</div><pre><code>{html.escape(c.source)}</code></pre>')
        for out in c.get('outputs',[]):
            data=out.get('data',{})
            if out.output_type=='stream':parts.append('<pre>'+html.escape(out.text)+'</pre>')
            elif 'image/png' in data:parts.append('<img alt="График результата выполненной ячейки" src="data:image/png;base64,'+data['image/png'].replace('\n','')+'">')
            elif 'text/html' in data:parts.append('<div class="output">'+data['text/html']+'</div>')
            elif 'text/markdown' in data:parts.append(markdown(data['text/markdown']))
            elif 'text/plain' in data:parts.append('<pre>'+html.escape(data['text/plain'])+'</pre>')
    parts.append('</section>')
parts.append('</html>');(p/'web/notebook.html').write_text('\n'.join(parts),encoding='utf8')
