"""Respect the repository's Pages mode and recover its interrupted publication."""
import json
import os
import urllib.error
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

# Only this previously interrupted deployment is targeted, never a new build.
interrupted = '2aa4185e547319e67de6b54de77273c9bb2a6094'
try:
    request('/pages/deployments/' + interrupted + '/cancel', 'POST')
    print('Previous interrupted deployment cancelled.')
except urllib.error.HTTPError as error:
    if error.code not in (400, 404, 409):
        raise
    print('Previous deployment no longer needs cancellation; HTTP', error.code)

if mode == 'legacy':
    request('/pages/builds', 'POST')
    print('Requested a branch-based Pages rebuild; root index opens web/.')
