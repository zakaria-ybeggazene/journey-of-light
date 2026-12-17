"""Radiance .hdr -> tonemapped equirect JPG (for sky background + LDR environment).
usage: python hdr2jpg.py in.hdr out.jpg [width] [exposure]"""
import sys, numpy as np
from PIL import Image

def read_hdr(path):
    f = open(path, 'rb'); data = f.read(); f.close()
    i = 0
    while True:  # header
        j = data.index(b'\n', i); line = data[i:j]; i = j + 1
        if line == b'': break
    j = data.index(b'\n', i); res = data[i:j].split(); i = j + 1
    H, W = int(res[1]), int(res[3])
    img = np.zeros((H, W, 4), np.uint8)
    buf = np.frombuffer(data, np.uint8)
    p = i
    for y in range(H):
        if buf[p] == 2 and buf[p + 1] == 2 and (buf[p + 2] << 8 | buf[p + 3]) == W:
            p += 4
            for c in range(4):
                x = 0
                while x < W:
                    n = int(buf[p]); p += 1
                    if n > 128:
                        n -= 128; img[y, x:x + n, c] = buf[p]; p += 1
                    else:
                        img[y, x:x + n, c] = buf[p:p + n]; p += n
                    x += n
        else:  # flat
            img[y] = buf[p:p + W * 4].reshape(W, 4); p += W * 4
    e = img[..., 3].astype(np.float32)
    scale = np.where(img[..., 3] > 0, np.ldexp(1.0, (e - 136).astype(np.int32)), 0.0)
    return img[..., :3].astype(np.float32) * scale[..., None]

def aces(x):
    a, b, c, d, e = 2.51, 0.03, 2.43, 0.59, 0.14
    return np.clip((x * (a * x + b)) / (x * (c * x + d) + e), 0, 1)

if __name__ == '__main__':
    src, dst = sys.argv[1], sys.argv[2]
    w = int(sys.argv[3]) if len(sys.argv) > 3 else 2048
    exp = float(sys.argv[4]) if len(sys.argv) > 4 else 1.0
    rgb = read_hdr(src)
    print(src, rgb.shape, 'max', rgb.max(), 'mean', rgb.mean())
    ldr = aces(rgb * exp) ** (1 / 2.2)
    im = Image.fromarray((ldr * 255 + 0.5).astype(np.uint8)).resize((w, w // 2), Image.LANCZOS)
    im.save(dst, quality=88)
