from concurrent.futures import ThreadPoolExecutor
from html.parser import HTMLParser
from urllib.request import Request, urlopen


ORIGIN = "https://abitek.su:18443"
BASE = "/itheurasia"


def get(path, language="ru"):
    request = Request(ORIGIN + path, headers={"Accept-Language": language})
    with urlopen(request, timeout=12) as response:
        return response.status, response.geturl(), response.read()


class Assets(HTMLParser):
    def __init__(self):
        super().__init__()
        self.urls = set()

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "script":
            path = attrs.get("src", "")
        elif tag == "link" and attrs.get("rel") == "stylesheet":
            path = attrs.get("href", "")
        else:
            return
        if path.startswith(("/", "http")):
            assert path.startswith(BASE + "/_next/"), path
            self.urls.add(path)


pages = {
    BASE: "Проекты Евразии",
    BASE + "/projects": "Каталог проектов",
    BASE + "/projects/p-1": "Оставить заявку",
    BASE + "/en/projects/p-1": "Send an inquiry",
    BASE + "/kk": "Еуразия жобалары",
    BASE + "/zh": "欧亚项目",
    BASE + "/app/investor/catalog": "Каталог проектов",
    "/absolut": "/absolut/_next/",
}
assets = Assets()
for path, marker in pages.items():
    status, url, body = get(path)
    html = body.decode("utf-8")
    assert status == 200 and marker in html, (path, status, url)
    if path.startswith(BASE):
        assets.feed(html)
    print(status, path, len(body))

assert assets.urls, "No JS/CSS assets found"


def verify_asset(path):
    status, url, body = get(path)
    assert status == 200 and url == ORIGIN + path and body, (status, url)


with ThreadPoolExecutor(max_workers=8) as pool:
    list(pool.map(verify_asset, sorted(assets.urls)))
print(f"{len(assets.urls)} JS/CSS assets returned HTTP 200")
