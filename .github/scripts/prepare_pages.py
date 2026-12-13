"""Use the configured Pages mode without competing with branch-based builds."""
import json
import os
import urllib.request

base = 'https://api.github.com/repos/' + os.environ['GITHUB_REPOSITORY']
headers = {
    'Authorization': 'Bearer ' + os.environ['GH_TOKEN'],
    'Accept': 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2026-03-10',
    'User-Agent': 'coursework-pages',
}

def request(path, method='GET'):
    req = urllib.request.Request(base + path, headers=headers, method=method)
    with urllib.request.urlopen(req, timeout=30) as response:
        data = response.read()
        return json.loads(data) if data else None

site = request('/pages')
mode = site.get('build_type', 'legacy')
with open(os.environ['GITHUB_OUTPUT'], 'a', encoding='utf8') as output:
    output.write('mode=' + mode + '\n')
print('Configured Pages mode:', mode)

if mode == 'legacy':
    print('GitHub publishes the configured branch automatically; root index opens web/.')
