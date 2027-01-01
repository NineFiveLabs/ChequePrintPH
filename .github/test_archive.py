import archive_versions as a
import os,sys,json,hashlib,base64
from pathlib import Path
def exercise(pro):
    edition='Pro' if pro else 'Standard'
    os.environ['GITHUB_REPOSITORY']=a.management if pro else a.standard
    files,blobs,assets={},{},{}
    src=[];dest=[];others=[];hidden=[]
    for i in (1,2):
        v='9.0.'+str(i)
        tag=edition.lower()+'-v'+v
        exe='ChequePrintPH-'+('Pro-' if pro else '')+'Setup-V'+v+'.exe'
        data={exe:b'test', 'SHA256.V'+v+'.txt':hashlib.sha256(b'test').hexdigest().encode(),'Changelog.V'+v+'.txt':b'notes','Release.V'+v+'.txt':b'example'}
        aa=[]
        for k,b in data.items():
            n=len(assets)+1
            assets[n]=b
            aa.append(dict(name=k,id=n,state='uploaded',digest='sha256:'+hashlib.sha256(b).hexdigest(),size=len(b),download_count=12))
        r=dict(body='notes',published_at='2026-12-28',tag_name=tag,id=i,draft=False,prerelease=False,assets=aa)
        src.append(r)
        dest.append(dict(r,assets=aa[:2] if pro else aa))
    releases=[]
    def upload(rid,name,b):
        assert rid==42
        releases[0]['assets'].append(dict(name=name,size=len(b),state='uploaded',digest='sha256:'+hashlib.sha256(b).hexdigest()))
    a.upload_native=upload
    def fake(repo,path='',method='GET',data=None,raw=False):
        if repo==a.vault:
            if path.startswith('/releases?'):return releases
            if path=='/releases' and method=='POST':
                releases.append(dict(data,id=42,assets=[]));return releases[0]
            if path=='/releases/42':
                if data:releases[0].update(data)
                return releases[0]
            if not path:return dict(id=1520438616,private=True,visibility='private',fork=False,default_branch='main',owner=dict(id=10,type='User'))
            if path.startswith('/collaborators'):return others
            if path.startswith('/git/ref/'):return {'object':{'sha':'111'}}
            if path.startswith('/git/trees/'):return dict(truncated=False,tree=[dict(path=p,sha=s) for p,s in files.items()])
            if path.startswith('/git/blobs/'):return blobs[path.split('/')[-1]]
            if path=='/git/blobs':
                s=a.blobid(base64.b64decode(data['content']));blobs[s]=data;return dict(sha=s)
            if path.startswith('/git/commits/'):return dict(tree=dict(sha='111'))
            if path=='/git/trees':files.update({x['path']:x['sha'] for x in data['tree']});return dict(sha='222')
            if path=='/git/commits':return dict(sha='333')
            if path=='/git/refs/heads/main':assert not data['force'];return {}
        if path.startswith('/releases?'):return src if repo==a.management else dest
        if path.startswith('/releases/assets/'):return assets[int(path.split('/')[-1])]
        if path=='/releases/latest':return src[-1]
        if repo==a.management and not path:return dict(private=True)
        if repo==a.delivery and not path:return dict(id=99999999,private=True)
        if repo==a.delivery and path=='/releases/1' and method=='PATCH' and data=={'draft':True}:hidden.append(1);return data
        raise AssertionError(path)
    a.api=fake
    sys.argv=['test',edition,'plan.json']
    Path('plan.json').write_text(json.dumps(dict(plans=[dict(edition='standard',keep=dest[1],old=[dest[0]])])))
    def blocked():
        try:a.run(edition)
        except RuntimeError:return
        raise AssertionError('unsafe')
    others.append(dict(id=20));blocked();others.clear()
    assets[1]=b'bad';blocked();assets[1]=b'test'
    assert not files and not hidden
    a.run(edition)
    assert len(files)==1 and all(k.endswith("README.md") for k in files) and not any("V9.0.2/" in p for p in files) and hidden==([1] if pro else [])
    view=base64.b64decode(blobs[files[edition+'/V9.0.1/README.md']]['content']).decode()
    assert view.count('/download/')==4 and view.count('```text')==4 and '/releases/tag/'+edition.lower()+'-v9.0.1)' in view
    a.run(edition)
    assert len(releases)==1 and len(releases[0]['assets'])==4 and not releases[0]['draft']
    assert releases[0]['body'].count('| 12 |')==(6 if pro else 4)
    if pro:assert releases[0]['body'].count('管理仓库')==4
    original=releases[0]['assets'][0]['digest']
    releases[0]['assets'][0]['digest']='bad'
    hidden.clear();blocked();assert not hidden
    assert set(files)=={edition+'/V9.0.1/README.md'}
    txt=dict(tag_name='previous-txt-'+edition.lower()+'-v9.0.1',draft=False,prerelease=False)
    releases[0]['assets'][0]['digest']=original
    name='SHA256.V9.0.1.txt'
    txt['assets']=[dict(name=name,size=27,digest='sha256:'+'a'*64)]
    txt['body']=f'| sample | {name} | 1 | 4 |'
    if pro:txt['body']+=f'\n| sample-Downloads | {name} | 2 | 5 |'
    def page(rows):return a.folder_pages(rows)[edition+'/V9.0.1/README.md'].decode()
    old=page([txt])
    combined=page([txt]+releases)
    assert combined==page(releases+[txt]) and combined.count('/tag/')==2
    assert old.split('## 旧版')[1] in combined and combined.count('/download/')==5
    assert combined.count('```text')==5 and 'a'*64 in combined
    for row in [txt]+releases:
        assert '/download/'+row['tag_name']+'/'+name in combined
    assert ('| 5 | 4 | **9** |' if pro else '| 4 | — | **4** |') in combined
    assert ('| 12 | 12 | **24** |' if pro else '| 12 | — | **12** |') in combined
    assert ('授权下载' if pro else '公开下载')+' | 管理下载 | 合计' in combined
    assert '管理仓库' not in combined
    full_record=releases.pop()
    files.clear()
    records=[]
    for kind in [x['name'] for x in src[0]['assets']]:
        part=a.snapshot(edition,'9.0.1',kind)
        assert part==a.snapshot(edition,'9.0.1',kind)
        assert len(releases)==1 and not hidden
        records.append(releases.pop())
        files.clear()
    assert len({x['tag_name'] for x in records})==4
    many=page(records+[txt,full_record])
    assert many.count('/download/')==9 and many.count('/tag/')==6
    assert all('/download/'+x['tag_name']+'/' in many for x in records)
    assert page(records+[txt,full_record])==page([full_record,txt]+records[::-1])
    extra=dict(src[0]['assets'][0],name='Guide-v9.pdf',download_count=0)
    src[0]['assets'].append(extra)
    if not pro and dest[0]['assets'] is not src[0]['assets']:dest[0]['assets'].append(extra)
    assert len(a.collect(dest[0],edition,src[0])[1])==5
    a.snapshot(edition,'9.0.1',extra['name'])
    pdf=releases.pop()
    assert ('| — | 0 | **0** |' if pro else '| 0 | — | **0** |') in page([pdf])
    assert page(records+[pdf,txt,full_record]).count('/download/')==10
    assert 'Guide-v9.pdf' in page([pdf])
    assert not a.safe_name('../a') and not a.safe_name('a|b')
    print('PASS',edition,'extra PDF, missing source and zero')
    print('PASS',edition,'four staged assets and prior TXT plus full release')
    print('PASS',edition,'counts, hashes, conflict, access, retire guard')
exercise(False)
exercise(True)
