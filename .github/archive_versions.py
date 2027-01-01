"""Snapshot verified stable installers before retiring older versions."""
from urllib.parse import quote
import base64,csv,datetime,hashlib,io,json,os,re,subprocess,sys
vault='NineFiveLabs/ChequePrintPH-Archive'
standard='NineFiveLabs/ChequePrintPH'
management='fixture/example-source'
delivery=management+'-Downloads'

def check(ok):
    if not ok: raise RuntimeError('Archive guard failed. Keep old versions and inspect permissions, hashes and release inventory.')

def api(repo,path='',method='GET',data=None,raw=False):
    token=os.environ[{vault:'ARCHIVE_TOKEN',delivery:'DELIVERY_TOKEN'}.get(repo,'GH_TOKEN')]
    check(bool(token))
    cmd=['gh','api','--hostname','github.com','repos/'+repo+path,'-X',method]
    if raw: cmd+=['-H','Accept: application/octet-stream']
    if data is not None: cmd+=['--input','-']
    result=subprocess.run(cmd,env={'PATH':os.environ['PATH'],'HOME':os.environ['HOME'],'GH_TOKEN':token},
        input=json.dumps(data).encode() if data is not None else None,capture_output=True,timeout=100)
    check(result.returncode==0)
    return result.stdout if raw else json.loads(result.stdout)

def safe_name(name):
    return bool(re.fullmatch(r'[\w.+ -]+',name) and name.strip(' .') and name==name.strip())

def all_assets(repo,rid):
    page=1
    result=[]
    while True:
        batch=api(repo,f'/releases/{int(rid)}/assets?per_page=100&page={page}')
        result.extend(batch)
        if len(batch)<100:return result
        page+=1

def listing(repo):
    out=[]
    page=0
    while True:
        page+=1
        rows=api(repo,f'/releases?per_page=100&page={page}')
        for row in rows:
            if len(row.get('assets',[]))>=100:
                row['assets']=all_assets(repo,row['id'])
        out+=rows
        if len(rows)<100:return out

def stable(rows,edition):
    return sorted([r for r in rows if not r['draft'] and not r['prerelease'] and
        re.fullmatch(edition.lower()+r'-v\d+\.\d+\.\d+',r['tag_name'])],
        key=lambda r:tuple(map(int,r['tag_name'].split('-v')[1].split('.'))),reverse=True)

def collect(r,edition,source):
    pro=edition=='Pro'
    tag=r['tag_name']
    check(source['tag_name']==tag)
    version=tag.split('-v')[1]
    exe='ChequePrintPH-'+('Pro-' if pro else '')+'Setup-V'+version+'.exe'
    sha='SHA256.V'+version+'.txt'
    names={exe,sha,'Release.V'+version+'.txt','Changelog.V'+version+'.txt'}
    def assets(item,expected):
        d={a['name']:a for a in item['assets']}
        check(set(d)>=expected and len(d)==len(item['assets']) and all(a['state']=='uploaded' for a in d.values()))
        return d
    src=assets(source,names)
    dest=assets(r,{exe,sha} if pro else names)
    files={}
    for name,a in {**dest,**src}.items():
        check(safe_name(name))
        check(0<a['size']<20000000)
        b=api((management if name in src else delivery) if pro else standard,'/releases/assets/'+str(int(a['id'])),raw=True)
        check(len(b)==a['size'] and 'sha256:'+hashlib.sha256(b).hexdigest()==a['digest'])
        if name in dest:check((a['size'],a['digest'])==(dest[name]['size'],dest[name]['digest']))
        files[name]=b
    check(hashlib.sha256(files[exe]).hexdigest() in files[sha].decode('utf-8-sig').lower())
    return edition+'/V'+version+'/',files

def guard():
    m=api(vault)
    check(m['id']==1520438616 and m['private'] and m['visibility']=='private' and not m['fork'] and m['default_branch']=='main')
    check(m['owner']['type']=='User' and all(u['id']==m['owner']['id'] for u in api(vault,'/collaborators?per_page=100')))

def tree(ref):
    d=api(vault,'/git/trees/'+ref+'?recursive=1')
    check(not d['truncated'])
    return {x['path']:x['sha'] for x in d['tree']}

def blobid(b):return hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()

def folder_pages(rows):
    url='https://github.com/'+vault+'/releases'
    docs={}
    for title in ['Standard · 标准版','Pro · 专业版']:
        ed=title.split()[0]
        versions={}
        for row in rows:
            tag=row['tag_name']
            m=re.fullmatch(r'(previous-txt-|part-[0-9]+-[0-9]+-)?'+ed.lower()+r'-v(\d+\.\d+\.\d+)',tag)
            if not m or row['draft'] or row['prerelease']:continue
            label='旧版 SHA-256 TXT' if m[1] else '完整发行文件'
            versions.setdefault(m[2],[]).append((not m[1],label,tag,row))
        for version in sorted(versions,key=lambda v:tuple(map(int,v.split('.'))),reverse=True):
            lines=[f'# ChequePrintPH {ed} V{version}']
            for full,label,tag,row in sorted(versions[version],key=lambda e:(e[0],e[2]),reverse=True):
                body=row['body'].replace('\r\n','\n')
                if full:
                    notes,sep,history=body.partition('### Download history · 历史下载次数')
                    date=re.search(r'原发布日 (\d{4}-\d{2}-\d{2})',history)
                    check(sep and date)
                    lines.extend(['',f'🏷️ `{tag}`　·　'+date[1],'',notes.strip()])
                else:
                    history=body
                    if tag.startswith('part-'):
                        lines.extend(['','## 单独归档 · '+row['assets'][0]['name']])
                    else:lines.extend(['','## 旧版 SHA-256 TXT','','下方哈希值对应旧版 TXT 文件本身。'])
                assets=row['assets']
                check(len(assets)>=4 if full else len(assets)==1)
                lines.extend(['','---','',f'### Assets · 附件　`{len(assets)}`','',
                              '| 文件 | SHA-256 | 大小 | '+('授权下载' if ed=='Pro' else '公开下载')+' | 管理下载 | 合计 |','|---|---|---:|---:|---:|---:|'])
                blocks=[]
                for asset in sorted(assets,key=lambda x:x['name']):
                    name=asset['name']
                    check(safe_name(name))
                    digest=asset['digest']
                    check(re.fullmatch('sha256:[0-9a-f]{64}',digest))
                    sha=digest[7:]
                    counts={}
                    for line in history.splitlines():
                        fields=[s.strip() for s in line.strip('|').split('|')]
                        if (full or tag.startswith("part-")) and len(fields)==3 and fields[0]==name and fields[1].isdigit():
                            source,num=fields[2],fields[1]
                            check(source in ('管理仓库','授权下载页','公开下载页'))
                        elif not full and len(fields)==4 and fields[1]==name and fields[3].isdigit():
                            source=('授权下载页' if fields[0].endswith('Downloads') else '管理仓库') if ed=='Pro' else '公开下载页'
                            num=fields[3]
                        else:continue
                        check(source not in counts)
                        counts[source]=int(num)
                    check(counts)
                    primary='授权下载页' if ed=='Pro' else '公开下载页'
                    check(set(counts)<={primary,'管理仓库'})
                    count=str(counts.get(primary,'—'))+' | '+str(counts.get('管理仓库','—'))+' | **'+str(sum(counts.values()))+'**'
                    size=asset['size']
                    display=f'{size//1024} KiB' if size and size%1024==0 else f'{size} B'
                    lines.append(f'| 📦 [{name}]({url}/download/{tag}/{quote(name)}) | `{sha[:16]}…` | {display} | {count} |')
                    blocks.extend(['',f'**{name}**','','```text',sha,'```'])
                note='下载次数为归档前的累计记录。— 表示该来源没有记录，0 表示该来源记录为零。'
                lines.extend(['',note,'','<details>','<summary>完整 SHA-256</summary>',*blocks,'','</details>','',
                              f'[查看原生 Release 及归档后下载次数 ↗]({url}/tag/{tag})'])
            docs[f'{ed}/V{version}/README.md']=('\n'.join(lines)+'\n').encode()
    return docs

def save(items):
    guard()
    head=api(vault,'/git/ref/heads/main')['object']['sha']
    paths=tree(head)
    targets={prefix+'README.md' for prefix,_,_,_ in items}
    docs={p:b for p,b in folder_pages(listing(vault)).items() if p in targets}
    for prefix,files,r,repo in items:
        check(('/tag/'+r['tag_name']+')').encode() in docs[prefix+'README.md'])
    wanted={}
    entries=[]
    for path,b in docs.items():
        wanted[path]=blobid(b)
        if paths.get(path)==wanted[path]:continue
        if path in paths:
            old=base64.b64decode(api(vault,'/git/blobs/'+paths[path])['content'])
            check(old.startswith(b'# '))
            check(all(link in b for link in re.findall(rb'/releases/tag/[^)]+\)',old)))
        sha=api(vault,'/git/blobs','POST',dict(content=base64.b64encode(b).decode(),encoding='base64'))['sha']
        check(sha==wanted[path])
        entries.append(dict(path=path,mode='100644',type='blob',sha=sha))
    if not entries:return
    base=api(vault,'/git/commits/'+head)['tree']['sha']
    t=api(vault,'/git/trees','POST',dict(base_tree=base,tree=entries))['sha']
    c=api(vault,'/git/commits','POST',dict(tree=t,parents=[head],message='Index verified private Releases [skip ci]'))['sha']
    api(vault,'/git/refs/heads/main','PATCH',dict(sha=c,force=False))
    after=tree('main')
    check(all(after.get(p)==sha for p,sha in wanted.items()))
    guard()


def upload_native(rid,name,b):
    from urllib.request import Request,build_opener,HTTPRedirectHandler
    class NoRedirect(HTTPRedirectHandler):
        def redirect_request(self,*args):return None
    url='https://uploads.github.com/repos/'+vault+'/releases/'+str(int(rid))+'/assets?name='+quote(name)
    req=Request(url,data=b,headers={'Authorization':'Bearer '+os.environ['ARCHIVE_TOKEN'],'Content-Type':'application/octet-stream'})
    with build_opener(NoRedirect).open(req,timeout=60) as res:
        check(json.load(res)['digest']=='sha256:'+hashlib.sha256(b).hexdigest())

def native(prefix,files,r,repo,part=None):
    guard()
    edition,v=prefix.rstrip('/').split('/')
    tag=edition.lower()+'-v'+v[1:]
    check(r['tag_name']==tag and re.fullmatch(r'(Standard|Pro)/V\d+\.\d+\.\d+/',prefix))
    check((len(files)==1 if part else len(files)>=4) and all(safe_name(n) for n in files))
    title='ChequePrintPH '+edition+' '+v
    if part:
        tag=part+tag
        title+=' · '+next(iter(files))
    notes=r.get('_notes') or (r.get('body') or '').split('<a href=')[0].strip()
    dest={x['name']:x for x in r['assets']}
    source={x['name']:x for x in r.get('_extra',[])}
    lines=[notes,'','### Download history · 历史下载次数','', '原发布日 '+r['published_at'][:10]+' · 归档前累计次数','','| 文件 | 下载次数 | 来源 |','|---|---:|---|']
    if part:lines=[title,'','| 文件 | 下载次数 | 来源 |','|---|---:|---|']
    for name in sorted(files):
        a=dest.get(name) or source.get(name)
        check(a and a['digest']=='sha256:'+hashlib.sha256(files[name]).hexdigest())
        for table,origin in [(dest,'授权下载页' if edition=='Pro' else '公开下载页'),(source,'管理仓库')]:
            if name not in table:continue
            check(table[name]['digest']==a['digest'])
            lines.append(f"| {name} | {int(table[name]['download_count'])} | {origin} |")
    body='\n'.join(lines)+'\n\n下方 Assets 的下载次数自归档后单独累计。'
    matches=[x for x in listing(vault) if x['tag_name']==tag]
    check(len(matches)<=1)
    cur=matches[0] if matches else api(vault,'/releases','POST',dict(tag_name=tag,name=title,body=body,draft=True,prerelease=False,target_commitish='main'))
    path='/releases/'+str(int(cur['id']))
    def inspect(x,complete):
        if len(files)>=100:x['assets']=all_assets(vault,x['id'])
        check(x['tag_name']==tag and x['name']==title and not x['prerelease'])
        seen=set()
        for a in x['assets']:
            name=a['name']
            check(name in files and name not in seen and a['state']=='uploaded' and a['size']==len(files[name]) and a['digest']=='sha256:'+hashlib.sha256(files[name]).hexdigest())
            seen.add(name)
        if complete:check(seen==set(files))
        return seen
    seen=inspect(cur,not cur['draft'])
    for n in sorted(set(files)-seen):upload_native(cur['id'],n,files[n])
    inspect(api(vault,path),True)
    guard()
    if part and not cur['draft']:
        check(cur['body'].splitlines()[0]==title)
        body=cur['body'].replace('\r\n','\n')
    if cur['draft'] or cur['body'].replace('\r\n','\n')!=body:
        api(vault,path,'PATCH',dict(body=body,draft=False,make_latest='false'))
    final=api(vault,path)
    inspect(final,True)
    check(not final['draft'] and final['body'].replace('\r\n','\n')==body)
    print('PASS private native release and verified assets')
    return tag

def snapshot(edition,version,kind):
    pro=edition=='Pro'
    check(edition in ('Standard','Pro') and re.fullmatch(r'\d+\.\d+\.\d+',version))
    check(os.environ['GITHUB_REPOSITORY'].lower()==(management if pro else standard).lower())
    guard()
    if pro:check(api(delivery)['private'] and api(management)['private'])
    tag=edition.lower()+'-v'+version
    name=kind
    check(safe_name(name))
    def find(repo):
        rows=[r for r in stable(listing(repo),edition) if r['tag_name']==tag]
        check(len(rows)<=1)
        return [a for r in rows for a in r['assets'] if a['name']==name]
    src=find(management) if pro else []
    dest=find(delivery if pro else standard)
    check(len(src)<=1 and len(dest)<=1 and bool(src or dest))
    ref=(src or dest)[0]
    check(0<ref['size']<20000000)
    for asset in src+dest:
        check(asset['state']=='uploaded' and asset['digest']==ref['digest'] and asset['size']==ref['size'])
    repo=(management if src else delivery) if pro else standard
    data=api(repo,'/releases/assets/'+str(int(ref['id'])),raw=True)
    check(len(data)==ref['size'] and 'sha256:'+hashlib.sha256(data).hexdigest()==ref['digest'])
    part='part-'+str(int(dest[0]['id']) if dest else 0)+'-'+str(int(src[0]['id']) if src else 0)+'-'
    item=dict(tag_name=tag,assets=dest,_extra=src,published_at='')
    prefix=edition+'/V'+version+'/'
    files={name:data}
    item['tag_name']=native(prefix,files,item,repo,part)
    save([(prefix,files,item,repo)])
    return item['tag_name']


def run(edition):
    check(edition in ('Standard','Pro'))
    pro=edition=='Pro'
    repo=delivery if pro else standard
    check(os.environ['GITHUB_REPOSITORY'].lower()==(management if pro else standard).lower())
    rows=stable(listing(repo),edition)
    check(rows)
    if len(rows)==1:
        print('No superseded release to archive')
        return
    sources={s['tag_name']:s for s in listing(management)} if pro else {}
    items=[]
    for r in rows[1:]:
        prefix,files=collect(r,edition,sources[r['tag_name']] if pro else r)
        item=dict(r)
        if pro:
            item['_notes']=sources[r['tag_name']]['body'].strip()
            item['_extra']=sources[r['tag_name']]['assets']
        items.append((prefix,files,item,repo))
    for item in items:native(*item)
    save(items)
    if not pro:
        plan=json.load(open(sys.argv[2],encoding='utf-8'))
        p=next((p for p in plan['plans'] if p['edition']=='standard'),None)
        if p:
            check(rows[0]['id']==p['keep']['id'])
            check({r['id'] for r in rows[1:]}=={r['id'] for r in p['old']})
    if pro and len(rows)>1:
        check(api(delivery)['id']==99999999 and api(delivery)['private'])
        check(api(management,'/releases/latest')['tag_name']==rows[0]['tag_name'])
        for old in rows[1:]:
            current=stable(listing(delivery),edition)
            check(current[0]==rows[0] and old in current and old['tag_name']!=current[0]['tag_name'])
            guard()
            check(api(delivery,'/releases/'+str(int(old['id'])),'PATCH',{'draft':True})['draft'])
    print('Verified private archive for '+edition)

if __name__=='__main__':run(sys.argv[1])
