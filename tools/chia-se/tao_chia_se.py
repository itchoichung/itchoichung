"""Tạo ảnh chia sẻ (Zalo, Facebook) và thẻ meta cho mọi trang; tạo sitemap.xml, robots.txt.

Chạy từ thư mục gốc repo:  python3 tools/chia-se/tao_chia_se.py
Chạy lại an toàn: khối meta nằm giữa <!-- chia-se --> và <!-- /chia-se --> được ghi đè.
Cần Pillow và 2 file font Be Vietnam Pro trong tools/chia-se/font/.
"""
import html, os, re, subprocess, sys
from datetime import date
from PIL import Image, ImageDraw, ImageFont

GOC = os.getcwd()
WEB = 'https://itchoichung.github.io/itchoichung/'
DIR = os.path.dirname(os.path.abspath(__file__))
F_DAM = os.path.join(DIR, 'font', 'BeVietnamPro-ExtraBold.ttf')
F_VUA = os.path.join(DIR, 'font', 'BeVietnamPro-Medium.ttf')
CL2027 = {f for f in os.listdir(GOC) if f.startswith('chien-luoc-2027')}  # ai có link cũng đọc được, noindex
AN = {'dang-nhap.html', 'tin-hieu.html', 'thanh-vien.html', 'watchlist.html', 'phuong-phap.html', 'slide-giao-tiep.html', 'tong-ket-phien.html', 'doc-xu-huong.html', '404.html'} | CL2027  # không đưa vào sitemap (trang noindex)
DO, DEN, XAM = (215, 25, 32), (17, 17, 17), (85, 85, 85)
W, H = 1200, 630
# Mô tả riêng cho trang chung (thẻ description, og:description). Trang mã và trang ngành tự sinh trong thong_tin().
# Không ghi số dễ cũ (lãi suất, số mã) để khỏi phải sửa lại.
MO_TA = {
    'su-kien.html': 'Lịch sự kiện doanh nghiệp niêm yết: ngày chốt quyền cổ tức, phát hành và tăng vốn, giao dịch của người nội bộ và cổ đông lớn, cảnh báo của sàn, tin pháp lý. Tự cập nhật lúc 8:00 mỗi sáng. Không phải khuyến nghị đầu tư.',
    'tin-tuc.html': 'Tin chứng khoán và vĩ mô Việt Nam trong 36 giờ gần nhất, tổng hợp từ các báo kinh tế, tự cập nhật lúc 8:00 mỗi sáng. Không phải khuyến nghị đầu tư.',
    'so-sanh.html': 'So sánh 2–4 cổ phiếu cạnh nhau: P/E, P/B, ROE ước tính, vốn hóa, hiệu suất giá 1 tháng, 3 tháng, 1 năm và biểu đồ chồng từ cùng một mốc.',
    'index.html': 'Thị trường chứng khoán Việt Nam hôm nay: bản đồ nhiệt HOSE, độ rộng, dòng tiền theo ngành, tâm lý '
                  'và nhận định VN-Index hằng ngày. Không phải khuyến nghị đầu tư.',
    'co-phieu.html': 'Bảng điện nhóm ngành HOSE: VN30, ngân hàng, chứng khoán, bất động sản, thép và các ngành khác, '
                     'giá cập nhật theo phiên; lịch chốt cổ tức 60 ngày tới. Không phải khuyến nghị đầu tư.',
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
    'video.html': 'Video chứng khoán ngắn của Hưng: Chứng khoán 101 cho người mới, đọc doanh nghiệp, vĩ mô và đầu tư gì năm 2027. '
                  'Xem ngay trên trang, tự cập nhật mỗi tối.',
    'loc-co-phieu.html': 'Lọc cổ phiếu HOSE theo kỹ thuật và định giá: xu hướng, đường trung bình, RSI, khối lượng, P/E, P/B. '
                         'Danh sách cập nhật sau mỗi phiên. Không phải khuyến nghị đầu tư.',
    'vnindex-dinh-gia.html': 'VN-Index đang rẻ hay đắt? P/E và P/B của VN-Index so với trung bình 10 năm, vùng định giá '
                             'và cách đọc. Cập nhật sau mỗi phiên. Không phải khuyến nghị đầu tư.',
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
        mo_ta = mo_ta_ma(ma, cty, nganh, san)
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


TOI_DA_MO_TA = 160   # mô tả dài hơn bị Google cắt


def mo_ta_ma(ma, cty, nganh, san):
    """Mô tả trang mã ≤ 160 ký tự: bớt dần sàn, ngành, rồi rút phần nội dung; ý chính giữ nguyên."""
    duoi = (': kết quả kinh doanh, luận điểm, rủi ro, giá mục tiêu và so sánh ngành từ báo cáo các CTCK. Không phải khuyến nghị đầu tư.',
            ': luận điểm, rủi ro, giá mục tiêu và so sánh ngành từ báo cáo các CTCK. Không phải khuyến nghị đầu tư.',
            ': luận điểm, rủi ro, giá mục tiêu. Không phải khuyến nghị đầu tư.')
    ng = ', ngành ' + nganh.lower() if nganh else ''
    sa = ', ' + san if san else ''
    for d in duoi:
        for dau in (f'{ma} ({cty}{ng}{sa})', f'{ma} ({cty}{sa})', f'{ma} ({cty})'):
            if len(dau + d) <= TOI_DA_MO_TA: return dau + d
    d = duoi[-1]
    return f'{ma} ({cty[:TOI_DA_MO_TA - len(ma) - len(d) - 4].rstrip()}…)' + d


NGUOI = {'@type': 'Person', 'name': 'Phan Minh Nhật Hưng', 'jobTitle': 'Chuyên viên tư vấn chứng khoán',
         'worksFor': {'@type': 'Organization', 'name': 'VPBankS'}, 'url': WEB + 'gioi-thieu.html',
         'sameAs': ['https://www.youtube.com/@ITchoichung', 'https://www.facebook.com/nhathung.phanminh',
                    'https://www.tiktok.com/@itchoichung']}


NGAY_CAP_NHAT = {}   # bài Kiến thức: ngày "Cập nhật dd/mm/yyyy" đọc từ trang (main() điền)


def ld_kien_thuc(title, mo_ta, url):
    """Bài Kiến thức: Article + BreadcrumbList (Trang chủ › Kiến thức › bài)."""
    ten_bai = re.split(r'\s+[—|]\s+', title)[0]
    bai = {'@type': 'Article', 'headline': ten_bai, 'description': mo_ta, 'inLanguage': 'vi', 'url': url,
           'mainEntityOfPage': url, 'image': WEB + 'assets/share/chung.png', 'author': NGUOI,
           'publisher': {'@type': 'Organization', 'name': 'itchoichung', 'url': WEB}}
    ngay = NGAY_CAP_NHAT.get(url)
    if ngay: bai['dateModified'] = ngay
    duong = {'@type': 'BreadcrumbList', 'itemListElement': [
        {'@type': 'ListItem', 'position': 1, 'name': 'Trang chủ', 'item': WEB},
        {'@type': 'ListItem', 'position': 2, 'name': 'Kiến thức', 'item': WEB + 'kien-thuc.html'},
        {'@type': 'ListItem', 'position': 3, 'name': ten_bai, 'item': url}]}
    return {'@context': 'https://schema.org', '@graph': [bai, duong]}


def ngay_git():
    """{file: ngày commit gần nhất yyyy-mm-dd} cho lastmod của sitemap (một lần git log cho cả kho)."""
    try:
        r = subprocess.run(['git', 'log', '--format=%x01%cs', '--name-only', '--', '*.html'], cwd=GOC,
                           capture_output=True, text=True, encoding='utf-8', timeout=120)
    except Exception:
        return {}
    kq, ngay = {}, None
    for dong in r.stdout.splitlines():
        if dong.startswith('\x01'): ngay = dong[1:].strip()
        elif dong and ngay and dong not in kq: kq[dong] = ngay
    return kq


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
    elif ten.startswith('kien-thuc-'):
        d = ld_kien_thuc(title, mo_ta, url)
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
        if ten.startswith('kien-thuc-'):
            m = re.search(r'Cập nhật (\d{2})/(\d{2})/(\d{4})', s)
            if m: NGAY_CAP_NHAT[WEB + ten] = f'{m.group(3)}-{m.group(2)}-{m.group(1)}'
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
    lan_cuoi = ngay_git()   # lastmod = ngày commit gần nhất của từng trang; trang chưa commit lấy hôm nay
    sm = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    for ten in trang:
        if ten in AN:
            continue
        sm.append(f'<url><loc>{WEB}{"" if ten == "index.html" else ten}</loc><lastmod>{lan_cuoi.get(ten, hom_nay)}</lastmod></url>')
    sm.append('</urlset>')
    open(os.path.join(GOC, 'sitemap.xml'), 'w', encoding='utf-8').write('\n'.join(sm) + '\n')
    open(os.path.join(GOC, 'robots.txt'), 'w', encoding='utf-8').write(
        'User-agent: *\n' + ''.join(f'Disallow: /itchoichung/{t}\n' for t in sorted(AN - {'404.html'} - CL2027)) + f'\nSitemap: {WEB}sitemap.xml\n')
    print(len(trang), 'trang')


if __name__ == '__main__':
    sys.exit(main())
