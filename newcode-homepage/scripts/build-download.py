# Builds one self-contained HTML file of the fusion prototype (every asset inlined) for sending around.
#   node scripts/pack-concept.mjs fusion "Newcode Homepage Fusion" && python3 scripts/build-download.py
import base64, json, os, re

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
repo = os.path.dirname(root)
mt = {'.webp': 'image/webp', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg',
      '.woff2': 'font/woff2', '.mp4': 'video/mp4', '.webm': 'video/webm', '.mov': 'video/quicktime'}
b64 = lambda p: 'data:%s;base64,%s' % (mt[os.path.splitext(p)[1]], base64.b64encode(open(p, 'rb').read()).decode())

files = json.load(open(os.path.join(root, 'dist/artifact/files-fusion.json')))
html = open(os.path.join(root, 'dist/artifact/fusion.html')).read()

# The hero and the CTA share the crystal videos: store each once and let the shape script resolve it.
html = html.replace('data-webm="assets/hero/brandmark.webm"', 'data-webm="#v-webm"').replace('data-mov="assets/hero/brandmark.mov"', 'data-mov="#v-mov"')
hook = "var src = shape.getAttribute(useMov ? 'data-mov' : 'data-webm') || shape.getAttribute('data-webm');"
assert html.count(hook) == 1, 'shape script changed; update the hook'
html = html.replace(hook, hook + " if (src && src.charAt(0) === '#') src = window.__NC_VIDEO[src.slice(1)];")
videos = '<script>window.__NC_VIDEO={"v-webm":"%s","v-mov":"%s"};</script>\n' % (
    b64(os.path.join(root, 'assets/hero/brandmark.webm')), b64(os.path.join(root, 'assets/hero/brandmark.mov')))

for key, src in sorted(files.items(), key=lambda kv: -len(kv[0])):
    if not key.endswith('.mov'):
        html = html.replace(key, b64(os.path.join(repo, src)))
left = re.findall(r'assets/[\w./-]+\.\w+', html)
assert not left, left

title = re.search(r'<title>.*?</title>', html).group(0)
out = ('<!doctype html>\n<html lang="en-US">\n<head>\n<meta charset="utf-8">\n'
       '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n'
       + title + '\n<meta name="robots" content="noindex, nofollow">\n' + videos + '</head>\n<body>\n'
       + html.replace(title, '', 1) + '\n</body>\n</html>\n')
os.makedirs(os.path.join(root, 'download'), exist_ok=True)
path = os.path.join(root, 'download/newcode-homepage-prototype.html')
open(path, 'w').write(out)
print(path, round(os.path.getsize(path) / 1e6, 1), 'MB')
