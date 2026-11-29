#!/usr/bin/env python3
"""chromium 실행에 필요한 공유 라이브러리를 Debian 패키지에서 받아 로컬 폴더에 푼다.
(root 없이 headless 브라우저를 띄우기 위한 검수용 보조 스크립트 — 앱과 무관)"""
import gzip, io, lzma, os, re, sys, tarfile, urllib.request, subprocess, shutil

BASE = "/workspace/.tmp/browserlibs"
CACHE = "/workspace/.tmp/libfetch/cache"
CHROME = "/workspace/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell"
MIRROR = "https://deb.debian.org/debian"
CONTENTS = f"{MIRROR}/dists/trixie/main/Contents-amd64.gz"
PACKAGES = f"{MIRROR}/dists/trixie/main/binary-amd64/Packages.xz"
os.makedirs(BASE, exist_ok=True)
os.makedirs(CACHE, exist_ok=True)


def fetch(url, binary=True):
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (X11; Linux x86_64)"})
    with urllib.request.urlopen(req, timeout=120) as r:
        return r.read()


def cached(url, name):
    p = os.path.join(CACHE, name)
    if not os.path.exists(p):
        data = fetch(url)
        open(p, "wb").write(data)
        return data
    return open(p, "rb").read()


def soname_map():
    raw = cached(CONTENTS, "Contents-amd64.gz")
    text = gzip.decompress(raw).decode("utf-8", "ignore")
    m = {}
    for line in text.splitlines():
        if not line.strip():
            continue
        mm = re.match(r"^(\S+)\s+(\S+)$", line)
        if not mm:
            continue
        path, pkgs = mm.group(1), mm.group(2)
        if not path.startswith("usr/lib/x86_64-linux-gnu/"):
            continue
        base = path.rsplit("/", 1)[-1]
        if ".so" not in base:
            continue
        names = [base]
        if ".so." in base:
            names.append(base.split(".so.")[0] + ".so")
        for n in names:
            m.setdefault(n, []).extend([x.split("/")[-1] for x in pkgs.split(",")])
    return m


def pkg_index():
    raw = cached(PACKAGES, "Packages.xz")
    text = lzma.decompress(raw).decode("utf-8", "ignore")
    idx = {}
    for stanza in text.split("\n\n"):
        if not stanza.strip():
            continue
        f = {}
        for line in stanza.splitlines():
            if line.startswith(" ") or ":" not in line:
                continue
            k, v = line.split(":", 1)
            f[k.strip()] = v.strip()
        pkg = f.get("Package")
        fn = f.get("Filename")
        if pkg and fn:
            idx.setdefault(pkg, []).append(fn)
    return idx


def ar_members(blob):
    off, out = 8, []
    while off + 60 <= len(blob):
        hdr = blob[off:off + 60]
        name = hdr[0:16].decode().strip().rstrip("/")
        size = int(hdr[48:58].decode().strip())
        out.append((name, blob[off + 60: off + 60 + size]))
        off += 60 + size + (size % 2)
    return out


def extract(deb_blob, dest):
    got = 0
    for name, data in ar_members(deb_blob):
        if not name.startswith("data.tar"):
            continue
        mode = "r:xz" if name.endswith(".xz") else "r:gz" if name.endswith(".gz") else None
        if not mode:
            print("  ! unsupported tar:", name)
            continue
        with tarfile.open(fileobj=io.BytesIO(data), mode=mode) as tf:
            for m in tf:
                if not (m.isfile() or m.issym()):
                    continue
                p = m.name
                if "x86_64-linux-gnu/" not in p:
                    continue
                if ".so" not in os.path.basename(p):
                    continue
                rel = p.split("x86_64-linux-gnu/", 1)[1]
                target = os.path.join(dest, rel)
                os.makedirs(os.path.dirname(target), exist_ok=True)
                if m.issym():
                    link = m.linkname
                    if os.path.lexists(target):
                        os.remove(target)
                    os.symlink(os.path.basename(link), target)
                    got += 1
                    continue
                f = tf.extractfile(m)
                if f:
                    with open(target, "wb") as o:
                        shutil.copyfileobj(f, o)
                    got += 1
    return got


def missing():
    env = dict(os.environ)
    env["LD_LIBRARY_PATH"] = BASE + ":" + os.path.join(BASE, "nss")
    out = subprocess.run(["ldd", CHROME], capture_output=True, text=True, env=env).stdout
    return [l.strip().split(" ")[0] for l in out.splitlines() if "not found" in l]


def main():
    smap = soname_map()
    idx = pkg_index()
    print(f"Contents {len(smap)} sonames, Packages {len(idx)} pkgs")
    for rnd in range(6):
        miss = missing()
        if not miss:
            print("라이브러리 확보 완료")
            return 0
        print(f"[round {rnd}] missing {len(miss)}: {miss}")
        progressed = False
        for so in miss:
            cands = smap.get(so, [])
            chosen = None
            for c in cands:
                if c in idx:
                    chosen = c
                    break
            if not chosen:
                print(f"  - {so}: 패키지 못 찾음 ({cands[:3]})")
                continue
            fn = idx[chosen][0]
            name = os.path.basename(fn)
            try:
                blob = cached(MIRROR + "/" + fn, name)
            except Exception as e:
                print(f"  ! {so}: {name} 다운로드 실패 {e}")
                continue
            n = extract(blob, BASE)
            print(f"  + {so}: {chosen} → {n} libs")
            progressed = True
        if not progressed:
            print("진행 불가")
            return 1
    print("남은:", missing())
    return 1


if __name__ == "__main__":
    sys.exit(main())
