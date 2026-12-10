"""Tạo ảnh chia sẻ (Zalo, Facebook) và thẻ meta cho mọi trang; tạo sitemap.xml, robots.txt.

Chạy từ thư mục gốc repo:  python3 tools/chia-se/tao_chia_se.py
Chạy lại an toàn: khối meta nằm giữa <!-- chia-se --> và <!-- /chia-se --> được ghi đè.
Cần Pillow và 2 file font Be Vietnam Pro trong tools/chia-se/font/.
"""
import html, os, re, sys
from datetime import date
from PIL import Image, ImageDraw, ImageFont

GOC = os.getcwd()
WEB = 'https://itchoichung.github.io/itchoichung/'
DIR = os.path.dirname(os.path.abspath(__file__))
F_DAM = os.path.join(DIR, 'font', 'BeVietnamPro-ExtraBold.ttf')
F_VUA = os.path.join(DIR, 'font', 'BeVietnamPro-Medium.ttf')
AN = {'dang-nhap.html', 'tin-hieu.html', 'thanh-vien.html', '404.html'}  # không đưa vào sitemap
DO, DEN, XAM = (215, 25, 32), (17, 17, 17), (85, 85, 85)
W, H = 1200, 630
# Mô tả riêng cho trang chung (thẻ description, og:description). Trang mã và trang ngành tự sinh trong thong_tin().
# Không ghi số dễ cũ (lãi suất, số mã) để khỏi phải sửa lại.
MO_TA = {
    'bieu-do.html': 'Biểu đồ nến ngày có công cụ vẽ đường xu hướng, đường ngang, Fibonacci, ghi chú; lưu hình vẽ theo tài khoản. Không phải khuyến nghị đầu tư.',
    'so-sanh.html': 'So sánh 2–4 cổ phiếu cạnh nhau: P/E, P/B, ROE ước tính, vốn hóa, hiệu suất giá 1 tháng, 3 tháng, 1 năm và biểu đồ chồng từ cùng một mốc.',
    'index.html': 'Thị trường chứng khoán Việt Nam hôm nay: bản đồ nhiệt HOSE, độ rộng, dòng tiền theo ngành, tâm lý '
                  'và nhận định VN-Index hằng ngày. Không phải khuyến nghị đầu tư.',
    'co-phieu.html': 'Hồ sơ cổ phiếu HOSE: luận điểm, rủi ro, định giá và giá mục tiêu của các công ty chứng khoán. '
                     'Lọc theo ngành, xem mã rẻ hơn ngành và mã biến động mạnh.',
    'nganh.html': 'So sánh cổ phiếu theo ngành: ngân hàng, chứng khoán, bất động sản, thép, dầu khí, bán lẻ và nhiều ngành khác. '
                  'Định giá, lợi nhuận và vị trí ngành trong chu kỳ.',
    'vnindex.html': 'Nhận định VN-Index hằng ngày: xu hướng, hỗ trợ, kháng cự, nhóm ngành dẫn dắt và chỉ số VN-Index '
                    'không tính nhóm Vingroup. Không phải khuyến nghị đầu tư.',
    'vi-mo.html': 'Chính sách và sự kiện vĩ mô đang tác động mạnh tới chứng khoán Việt Nam (lãi suất, tỷ giá, Fed, thuế) '
                  'và ảnh hưởng tới từng nhóm ngành, ngắn hạn và dài hạn.',
    'blog.html': 'Ghi chép đầu tư của Phan Minh Nhật Hưng: phân tích doanh nghiệp, dòng tiền, vĩ mô và những điều '
                 'nhà đầu tư cá nhân nên biết.',
    'gioi-thieu.html': 'Phan Minh Nhật Hưng, chuyên viên tư vấn chứng khoán VPBankS: cách đầu tư khách quan, thuận xu hướng, '
                       'giữ vốn trước, và cách liên hệ để được hỗ trợ.',
    'san-pham.html': 'Phí giao dịch, các gói vay margin, Finvest và eMax của VPBankS: so sánh, máy tính lãi Finvest '
                     'và gợi ý chọn sản phẩm theo cách đầu tư.',
    'chinh-sach-ctv.html': 'Chính sách cộng tác viên VPBankS: hoa hồng, quyền lợi và lộ trình phát triển khi giới thiệu '
                           'khách hàng mở tài khoản chứng khoán.',
    'dang-nhap.html': 'Đăng nhập khu thành viên itchoichung để xem đầy đủ hồ sơ cổ phiếu và giá trong phiên.',
}


def chu(s):
    return html.unescape(re.sub(r'\s+', ' ', re.sub(r'<[^>]+>', ' ', s))).strip()


def thong_tin(ten, s):
    """Trả về (loại, tiêu đề, mô tả, dòng lớn, dòng phụ, dòng nhỏ)."""
    title = chu(re.search(r'<title>(.*?)</title>', s, re.S).group(1))
    title_ngan = re.sub(r'\s*\|\s*itchoichung$', '', title)
    if re.fullmatch(r'[a-z][a-z0-9]{2}\.html', ten):
        i = s.find('<h1')
        manh = [chu(x) for x in re.split(r'<[^>]+>', s[i:i + 6000])]
        manh = [x for x in manh if x]
        ma, cty = manh[0], manh[1]
        j = next(k for k, x in enumerate(manh) if re.match(r'(Nội dung )?[Cc]ập nhật', x))
        tag = manh[2:j]
        nganh = re.sub(r'^Ngành\s+', '', tag[0]) if tag else ''  # nhãn đầu tiên là ngành
        nganh = nganh[:1].upper() + nganh[1:]
        san = next((x for x in tag if x in ('HOSE', 'HNX', 'UPCoM', 'UPCOM')), '')
        mo_ta = (f'{ma} ({cty}{", ngành " + nganh.lower() if nganh else ""}{", " + san if san else ""}): kết quả kinh doanh, '
                 'luận điểm đầu tư, rủi ro, giá mục tiêu và so sánh ngành, tổng hợp từ báo cáo các công ty chứng khoán. '
                 'Không phải khuyến nghị đầu tư.')
        return 'ma', f'{ma} — {cty} | itchoichung', mo_ta, ma, cty, ' · '.join(x for x in (nganh, san) if x)
    m = re.search(r'name="description" content="([^"]*)"', s)
    mo_ta = html.unescape(m.group(1)) if m else ''
    if ten.startswith('nganh-'):
        mo_ta = (f'{title_ngan}: so sánh các cổ phiếu cùng ngành (định giá, lợi nhuận, chỉ tiêu đặc thù), vị trí ngành '
                 'trong chu kỳ và chính sách liên quan. Không phải khuyến nghị đầu tư.')
        return 'nganh', title, mo_ta, title_ngan, 'So sánh các mã, chu kỳ ngành và chính sách', ''
    return 'chung', title, MO_TA.get(ten, mo_ta), '', '', ''


def font(p, c):
    return ImageFont.truetype(p, c)


def vua(d, txt, p, c, wmax):
    while c > 20 and d.textlength(txt, font=font(p, c)) > wmax:
        c -= 2
    return font(p, c)


def ve(duong, loai, lon, phu, nho):
    im = Image.new('RGB', (W, H), 'white')
    d = ImageDraw.Draw(im)
    d.rectangle([0, 0, W, 12], fill=DO)
    logo = Image.open(os.path.join(GOC, 'assets', 'logo.png')).convert('RGBA').resize((84, 84))
    im.paste(logo, (72, 64), logo)
    d.text((172, 80), 'it', font=font(F_DAM, 46), fill=DO)
    d.text((172 + d.textlength('it', font=font(F_DAM, 46)), 80), 'choichung', font=font(F_DAM, 46), fill=DEN)
    if loai == 'ma':
        d.text((72, 190), lon, font=font(F_DAM, 170), fill=DEN)
        d.text((72, 400), phu, font=vua(d, phu, F_DAM, 52, W - 144), fill=DEN)
        if nho:
            d.text((72, 474), nho, font=font(F_VUA, 34), fill=XAM)
    elif loai == 'nganh':
        d.text((72, 230), lon, font=vua(d, lon, F_DAM, 96, W - 144), fill=DEN)
        d.text((72, 370), phu, font=vua(d, phu, F_VUA, 38, W - 144), fill=XAM)
    else:
        d.text((72, 215), 'Phân tích cổ phiếu', font=font(F_DAM, 84), fill=DEN)
        d.text((72, 315), 'gọn, khách quan', font=font(F_DAM, 84), fill=DO)
        d.text((72, 440), 'Tổng hợp từ báo cáo của các công ty chứng khoán', font=font(F_VUA, 34), fill=XAM)
    d.rectangle([0, H - 64, W, H], fill=DEN)
    d.text((72, H - 50), 'Không phải khuyến nghị đầu tư', font=font(F_VUA, 26), fill=(220, 220, 220))
    im.save(duong, optimize=True)


def khoi_meta(ten, title, mo_ta, anh):
    url = WEB + ('' if ten == 'index.html' else ten)
    e = lambda x: html.escape(x, quote=True)
    return ('<!-- chia-se -->\n'
            f'<link rel="canonical" href="{url}">\n'
            '<meta property="og:type" content="website">\n'
            '<meta property="og:site_name" content="itchoichung">\n'
            '<meta property="og:locale" content="vi_VN">\n'
            f'<meta property="og:title" content="{e(title)}">\n'
            f'<meta property="og:description" content="{e(mo_ta)}">\n'
            f'<meta property="og:url" content="{url}">\n'
            f'<meta property="og:image" content="{WEB}{anh}">\n'
            f'<meta property="og:image:width" content="{W}"><meta property="og:image:height" content="{H}">\n'
            '<meta name="twitter:card" content="summary_large_image">\n'
            + ld_json(ten, title, mo_ta, url) +
            '<!-- /chia-se -->')


NGUOI = {'@type': 'Person', 'name': 'Phan Minh Nhật Hưng', 'jobTitle': 'Chuyên viên tư vấn chứng khoán',
         'worksFor': {'@type': 'Organization', 'name': 'VPBankS'}, 'url': WEB + 'gioi-thieu.html',
         'sameAs': ['https://www.youtube.com/@ITchoichung', 'https://www.facebook.com/nhathung.phanminh',
                    'https://www.tiktok.com/@itchoichung']}


def ld_json(ten, title, mo_ta, url):
    """JSON-LD: WebSite ở trang chủ, Person ở trang giới thiệu, BreadcrumbList cho trang mã/ngành."""
    import json
    if ten == 'index.html':
        d = {'@context': 'https://schema.org', '@type': 'WebSite', 'name': 'itchoichung', 'url': WEB,
             'inLanguage': 'vi', 'description': mo_ta, 'author': NGUOI}
    elif ten == 'gioi-thieu.html':
        d = dict(NGUOI, **{'@context': 'https://schema.org', 'description': mo_ta})
    elif re.fullmatch(r'[a-z][a-z0-9]{2}\.html', ten) or ten.startswith('nganh-'):
        cha = ('Cổ phiếu', 'co-phieu.html') if not ten.startswith('nganh-') else ('Ngành', 'nganh.html')
        d = {'@context': 'https://schema.org', '@type': 'BreadcrumbList', 'itemListElement': [
            {'@type': 'ListItem', 'position': 1, 'name': 'Trang chủ', 'item': WEB},
            {'@type': 'ListItem', 'position': 2, 'name': cha[0], 'item': WEB + cha[1]},
            {'@type': 'ListItem', 'position': 3, 'name': re.sub(r'\s*\|\s*itchoichung$', '', title), 'item': url}]}
    else:
        return ''
    return '<script type="application/ld+json">' + json.dumps(d, ensure_ascii=False).replace('</', '<\\/') + '</script>\n'


def main():
    os.makedirs(os.path.join(GOC, 'assets', 'share'), exist_ok=True)
    trang = sorted(f for f in os.listdir(GOC) if f.endswith('.html'))
    ve(os.path.join(GOC, 'assets', 'share', 'chung.png'), 'chung', '', '', '')
    for ten in trang:
        if ten == '404.html':
            continue
        p = os.path.join(GOC, ten)
        s = open(p, encoding='utf-8').read()
        loai, title, mo_ta, lon, phu, nho = thong_tin(ten, s)
        anh = 'assets/share/chung.png'
        if loai != 'chung':
            anh = f'assets/share/{ten[:-5]}.png'
            ve(os.path.join(GOC, anh), loai, lon, phu, nho)
        if loai != 'chung' or ten in MO_TA:  # mô tả riêng cho trang mã, trang ngành và trang chung có trong MO_TA
            s = re.sub(r'(<meta name="description" content=")[^"]*(")', lambda m: m.group(1) + html.escape(mo_ta, quote=True) + m.group(2), s, count=1)
        k = khoi_meta(ten, title, mo_ta, anh)
        if '<!-- chia-se -->' in s:
            s = re.sub(r'<!-- chia-se -->.*?<!-- /chia-se -->', lambda m: k, s, count=1, flags=re.S)
        else:
            s = re.sub(r'(<link rel="icon"[^>]*>)', lambda m: k + '\n' + m.group(1), s, count=1)
            assert '<!-- chia-se -->' in s, ten
        open(p, 'w', encoding='utf-8').write(s)
    hom_nay = date.today().isoformat()
    sm = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    for ten in trang:
        if ten in AN:
            continue
        sm.append(f'<url><loc>{WEB}{"" if ten == "index.html" else ten}</loc><lastmod>{hom_nay}</lastmod></url>')
    sm.append('</urlset>')
    open(os.path.join(GOC, 'sitemap.xml'), 'w', encoding='utf-8').write('\n'.join(sm) + '\n')
    open(os.path.join(GOC, 'robots.txt'), 'w', encoding='utf-8').write(
        'User-agent: *\n' + ''.join(f'Disallow: /itchoichung/{t}\n' for t in sorted(AN - {'404.html'})) + f'\nSitemap: {WEB}sitemap.xml\n')
    print(len(trang), 'trang')


if __name__ == '__main__':
    sys.exit(main())
