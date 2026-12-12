from pathlib import Path
import json, re, urllib.request, xml.etree.ElementTree as ET
root=Path(__file__).resolve().parents[1]
headers={'User-Agent':'ElPortalGamer/1.0 (+https://www.elportalgamer.com)'}
html=(root/'index.html').read_text(encoding='utf-8')
playlist=re.search(r"(?:const|let|var)\s+PLAYLIST_ID\s*=\s*[\"']([^\"']+)",html).group(1)
url='https://www.youtube.com/feeds/videos.xml?playlist_id='+playlist
with urllib.request.urlopen(urllib.request.Request(url,headers=headers),timeout=30) as response:
    feed=ET.fromstring(response.read())
ns={'a':'http://www.w3.org/2005/Atom','yt':'http://www.youtube.com/xml/schemas/2015','m':'http://search.yahoo.com/mrss/'}
items=[]
for entry in feed.findall('a:entry',ns):
    video=entry.findtext('yt:videoId',namespaces=ns)
    title=entry.findtext('a:title',namespaces=ns)
    if not video or not title:continue
    items.append({'snippet':{'title':title,'description':entry.findtext('m:group/m:description',default='',namespaces=ns),'publishedAt':entry.findtext('a:published',namespaces=ns),'resourceId':{'videoId':video},'thumbnails':{'high':{'url':'https://i.ytimg.com/vi/'+video+'/hqdefault.jpg'}}}})
if not items:raise RuntimeError('YouTube feed returned no reviews; retaining existing cache')
path=root/'reviews-latest.json'
old=json.loads(path.read_text(encoding='utf-8')).get('items',[]) if path.exists() else []
combined={v['snippet']['resourceId']['videoId']:v for v in old}
combined.update({v['snippet']['resourceId']['videoId']:v for v in items})
items=sorted(combined.values(),key=lambda v:v['snippet'].get('publishedAt',''),reverse=True)[:80]
path.write_text(json.dumps({'items':items},ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print('Updated public review cache:',len(items))
