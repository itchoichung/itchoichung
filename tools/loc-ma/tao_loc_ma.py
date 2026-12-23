"""Tạo assets/data/loc-ma.json cho bảng lọc mã ở co-phieu.html.

Đọc phần đầu (công khai) của từng trang mã: mã, tên, ngành, sàn, giá ngày gốc, vốn hóa, P/E, P/B.
Không đọc khối dành cho thành viên. Trên web, assets/loc-ma.js nhân P/E, P/B theo giá mới nhất
(trang-chu.json, hoặc file giá riêng của mã nếu mã không thuộc HOSE), giống giamoi.js.

Chạy từ thư mục gốc repo web:  python3 tools/loc-ma/tao_loc_ma.py
(build.py của repo công cụ tự chạy bước này sau khi dựng.)
"""
import html, json, os, re

GOC = os.getcwd()


def chu(s):
    return html.unescape(re.sub(r'\s+', ' ', re.sub(r'<[^>]+>', ' ', s))).strip()


def so(t):  # "169.281 tỷ" -> 169281 ; "6,2" -> 6.2 ; "—" -> None
    t = re.sub(r'[^\d,.\-−]', '', t).replace('−', '-').replace('.', '').replace(',', '.')
    try:
        return float(t)
    except ValueError:
        return None


def mot_ma(ten_file):
    s = open(os.path.join(GOC, ten_file), encoding='utf-8').read()
    i = s.find('<h1')
    e = s.find('</header>', i)
    m = [x for x in (chu(x) for x in re.split(r'<[^>]+>', s[i:e])) if x]
    ma, cty = m[0], m[1]
    j = next(k for k, x in enumerate(m) if re.match(r'(Nội dung )?[Cc]ập nhật', x))
    nhan = m[2:j]
    nganh = re.sub(r'^Ngành\s+', '', nhan[0]) if nhan else ''
    nganh = nganh[:1].upper() + nganh[1:]
    san = next((x for x in nhan if x in ('HOSE', 'HNX', 'UPCoM', 'UPCOM')), '')
    hst = next((x for x in nhan if x.startswith('Hệ sinh thái')), '')
    kv = dict(zip(m[j + 1::2], m[j + 2::2]))
    gia_key = next(k for k in kv if re.match(r'Giá (đóng cửa )?\(?\d\d/\d\d', k))
    dd, mm = re.search(r'(\d\d)/(\d\d)', gia_key).groups()
    nam = re.search(r'(\d{4})', m[j]).group(1)  # năm của ngày cập nhật
    # giá đóng cửa thường mới hơn ngày nội dung; chỉ lệch năm khi cách nhau quá nửa năm
    thang_nd = int(re.search(r'\d\d/(\d\d)', m[j]).group(1))
    if int(mm) - thang_nd > 6: nam = str(int(nam) - 1)  # giá tháng 12, nội dung tháng 1 năm sau
    elif thang_nd - int(mm) > 6: nam = str(int(nam) + 1)  # nội dung tháng 12, giá tháng 1 năm sau
    return {
        'ma': ma, 'ten': cty, 'nganh': nganh, 'san': san, 'hst': hst,
        'trang': ten_file, 'ngay_goc': f'{nam}-{mm}-{dd}',
        'gia': so(kv[gia_key]), 'vh': so(kv.get('Vốn hóa', '')), 'pe': so(kv.get('P/E', kv.get('P/E (12 tháng)', ''))), 'pb': so(kv.get('P/B', '')),
    }


def main():
    trang = [f for f in sorted(os.listdir(GOC)) if re.fullmatch(r'[a-z][a-z0-9]{2}\.html', f)]
    duoi = [f for f in trang if 'data-duoi-nguong' in open(os.path.join(GOC, f), encoding='utf-8').read()]
    ds = [mot_ma(f) for f in trang if f not in duoi]  # mã dưới ngưỡng theo dõi: không vào bảng mã, So sánh
    san = json.load(open(os.path.join(GOC, 'assets', 'data', 'thong-tin-ma.json'), encoding='utf-8'))['ma']  # sàn theo bảng giá; nhãn ở đầu trang có mã ghi sai
    for d in ds: d['san'] = san.get(d['ma'], {}).get('san') or d['san']
    ra = {'ghi_chu': 'Số tại ngày gốc lấy từ đầu mỗi trang mã; trang web tự quy đổi theo giá mới nhất. Không phải khuyến nghị đầu tư.',
          'cot': ['ma', 'ten', 'nganh', 'san', 'hst', 'trang', 'ngay_goc', 'gia', 'vh', 'pe', 'pb'],
          'ma': [[d[k] for k in ['ma', 'ten', 'nganh', 'san', 'hst', 'trang', 'ngay_goc', 'gia', 'vh', 'pe', 'pb']] for d in ds],
          # mã có trang nhưng dưới ngưỡng theo dõi (không vào bảng, So sánh): web ghi "dưới ngưỡng theo dõi" + link trang
          'duoi_nguong': {f[:-5].upper(): f for f in duoi}}
    p = os.path.join(GOC, 'assets', 'data', 'loc-ma.json')
    json.dump(ra, open(p, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    thieu = [d['ma'] for d in ds if None in (d['gia'], d['pe'], d['pb'])]
    print(len(ds), 'mã ->', os.path.relpath(p, GOC), ('; thiếu số: ' + ', '.join(thieu)) if thieu else '')


if __name__ == '__main__':
    main()
