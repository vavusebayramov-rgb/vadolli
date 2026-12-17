"""Vadolli private pilot. Local demo credentials only; no public deployment."""
import argparse
import base64
import hashlib
import hmac
import json
import re
import secrets
import sqlite3
import time
from contextlib import closing
from decimal import Decimal, InvalidOperation
from http.cookies import SimpleCookie
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SCHEMA = """
CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY, name TEXT UNIQUE, salt TEXT, digest TEXT);
CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY, owner INTEGER REFERENCES users(id), expires INTEGER);
CREATE TABLE IF NOT EXISTS offers(id TEXT PRIMARY KEY, owner INTEGER REFERENCES users(id), payload TEXT,
    created INTEGER, state TEXT NOT NULL DEFAULT 'pending' CHECK(state IN ('pending','approved','rejected')));
CREATE TABLE IF NOT EXISTS moderators(user_id INTEGER PRIMARY KEY REFERENCES users(id));
CREATE TABLE IF NOT EXISTS reviews(id INTEGER PRIMARY KEY, offer_id TEXT NOT NULL, reviewer INTEGER NOT NULL REFERENCES users(id),
    decision TEXT NOT NULL CHECK(decision IN ('approved','rejected')), reason TEXT NOT NULL, reviewed_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS hidden_offers(offer_id TEXT PRIMARY KEY, moderator INTEGER NOT NULL REFERENCES users(id),
    hidden_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS reports(id INTEGER PRIMARY KEY, offer_id TEXT NOT NULL, reporter INTEGER NOT NULL REFERENCES users(id),
    category TEXT NOT NULL, detail TEXT NOT NULL, created_at INTEGER NOT NULL,
    status TEXT NOT NULL DEFAULT 'open' CHECK(status IN ('open','dismissed','hidden','withdrawn')),
    resolved_at INTEGER, resolver INTEGER REFERENCES users(id));
CREATE UNIQUE INDEX IF NOT EXISTS one_open_report ON reports(offer_id,reporter) WHERE status='open';
CREATE INDEX IF NOT EXISTS report_queue ON reports(status,created_at,id);
""" 
REPORT_CATEGORIES = ('Yanlış məlumat','Qayda pozuntusu','Digər')
CATS = {'Yemək','Bərbər','Aptek','Market','Dərzi','Avtomobil'}
KINDS = {'Sabit','Səyyar','Fərdi','Evdən'}
UNITS = ('', 'porsiya','ədəd','kq','litr','xidmət')
IMAGE = re.compile(r'data:image/(png|jpeg|webp|gif);base64,([A-Za-z0-9+/=]+)')

def derive(secret, salt):
    return hashlib.scrypt(secret.encode('utf-8'), salt=bytes.fromhex(salt), n=16384, r=8, p=1).hex()

def validate(data):
    required = {'name':80, 'service':120, 'area':160}
    fields = {}
    for k, limit in (required | {'hours':100,'notes':500}).items():
        value = data.get(k, '')
        if not isinstance(value, str) or len(value.strip()) > limit or (k in required and not value.strip()):
            raise ValueError('Elan məlumatlarını yoxla.')
        fields[k] = value.strip()
    cat, kind = data.get('cat'), data.get('type')
    if not isinstance(cat, str) or cat not in CATS or not isinstance(kind, str) or kind not in KINDS:
        raise ValueError('Kateqoriya və fəaliyyət növünü yoxla.')
    try:
        price = Decimal(str(data.get('price')))
        if not price.is_finite() or not 0 <= price <= 1_000_000 or price != price.quantize(Decimal('.01')):
            raise ValueError()
    except (InvalidOperation, ValueError):
        raise ValueError('Qiyməti yoxla.') from None
    photo = data.get('photo')
    match = IMAGE.fullmatch(photo) if isinstance(photo, str) else None
    if not match:
        raise ValueError('PNG, JPEG, GIF və ya WebP şəkli seç.')
    try:
        raw = base64.b64decode(match[2], validate=True)
    except ValueError:
        raise ValueError('Şəkil oxunmadı.') from None
    prefix = {'png':b'\x89PNG\r\n\x1a\n','jpeg':b'\xff\xd8\xff','gif':b'GIF8','webp':b'RIFF'}[match[1]]
    if len(raw) > 1048576 or not raw.startswith(prefix) or (match[1]=='webp' and raw[8:12]!=b'WEBP'):
        raise ValueError('Şəkil etibarsızdır və ya 1 MB həddini keçir.')
    unit = data.get('unit','')
    if unit not in UNITS:
        raise ValueError('Qiymət vahidini yoxla.')
    lat, lon = data.get('lat'), data.get('lon')
    if lat in (None, '') and lon in (None, ''):
        lat = lon = None
    else:
        try:
            if isinstance(lat, bool) or isinstance(lon, bool): raise ValueError()
            lat, lon = float(lat), float(lon)
            if not (-90 <= lat <= 90 and -180 <= lon <= 180): raise ValueError()
        except (ValueError, TypeError, OverflowError):
            raise ValueError('Məkan koordinatlarını yoxla.') from None
    return dict(fields, cat=cat, type=kind, price=float(price), photo=photo, unit=unit, lat=lat, lon=lon)

class Handler(BaseHTTPRequestHandler):
    server_version = 'VadolliPilot'
    def log_message(self, *_): pass

    def reply(self, status, data, *headers):
        if isinstance(data, bytes):
            body, kind = data, 'text/html; charset=utf-8'
        else:
            body, kind = json.dumps(data, ensure_ascii=False).encode(), 'application/json; charset=utf-8'
        self.send_response(status)
        self.send_header('Content-Type', kind)
        self.send_header('Content-Length', str(len(body)))
        self.send_header('Cache-Control', 'no-store')
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.send_header('X-Frame-Options', 'DENY')
        self.send_header('Referrer-Policy', 'no-referrer')
        self.send_header('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self'; img-src data:; form-action 'none'; frame-ancestors 'none'; base-uri 'none'")
        for k,v in headers: self.send_header(k,v)
        self.end_headers()
        self.wfile.write(body)

    def fail(self, status, message):
        self.reply(status, {'error':message})

    def read_json(self):
        if self.headers.get_content_type() != 'application/json':
            raise ValueError('Məlumat formatı dəstəklənmir.')
        try:
            n = int(self.headers.get('Content-Length', '0'))
            if not 0 < n <= 1_450_000: raise ValueError()
            result = json.loads(self.rfile.read(n))
            if isinstance(result, dict): return result
        except (ValueError, OverflowError): pass
        raise ValueError('Məlumat oxunmadı.')

    def do_GET(self): self.run_route('GET')
    def do_POST(self): self.run_route('POST')
    def do_DELETE(self): self.run_route('DELETE')

    def run_route(self, method):
        if self.headers.get('Host') not in self.server.allowed_hosts:
            return self.fail(403,'Bu ünvan dəstəklənmir.')
        origin = self.headers.get('Origin')
        if method != 'GET' and (self.headers.get('Sec-Fetch-Site') == 'cross-site' or
                                (origin and origin != 'http://' + self.headers['Host'])):
            return self.fail(403,'Bu sorğuya icazə verilmir.')
        try:
            with closing(sqlite3.connect(self.server.db_path)) as db, db:
                db.row_factory = sqlite3.Row
                db.execute('PRAGMA foreign_keys=ON')
                self.route(method, db)
        except ValueError as e:
            self.fail(400, str(e))

    def route(self, method, db):
        path = self.path
        if method == 'GET' and path in ('/', '/index.html'):
            return self.reply(200,(ROOT/'index.html').read_bytes())
        cookie = SimpleCookie(self.headers.get('Cookie',''))
        token = cookie['vad_session'].value if 'vad_session' in cookie else ''
        token_key = hashlib.sha256(token.encode()).hexdigest()
        user = db.execute('SELECT u.id,u.name FROM sessions s JOIN users u ON s.owner=u.id WHERE token=? AND expires>?', (token_key,int(time.time()))).fetchone()
        moderator = bool(user and db.execute('SELECT 1 FROM moderators WHERE user_id=?',(user['id'],)).fetchone())
        if method == 'GET' and path == '/api/session':
            return self.reply(200, {'name':user['name'] if user else None,'moderator':moderator})
        if method == 'POST' and path in ('/api/register','/api/login'):
            body = self.read_json()
            name, pwd = body.get('name'), body.get('password')
            if not isinstance(name,str) or not re.fullmatch(r'[a-zA-Z0-9_]{3,24}',name) or not isinstance(pwd,str) or not 12 <= len(pwd) <= 128:
                return self.fail(400,'3–24 simvolluq hesab adı və ən azı 12 simvolluq sınaq şifrəsi seç.')
            name = name.lower()
            if path == '/api/register':
                salt = secrets.token_hex(16)
                try:
                    user_id = db.execute('INSERT INTO users(name,salt,digest) VALUES(?,?,?)',(name,salt,derive(pwd,salt))).lastrowid
                except sqlite3.IntegrityError:
                    return self.fail(409,'Bu sınaq hesabı adı artıq istifadə olunur.')
            else:
                row = db.execute('SELECT * FROM users WHERE name=?',(name,)).fetchone()
                calculated = derive(pwd, row['salt'] if row else '0'*32)
                if not row or not hmac.compare_digest(calculated,row['digest']):
                    return self.fail(401,'Hesab adı və ya şifrə yanlışdır.')
                user_id = row['id']
            new_token = secrets.token_urlsafe(32)
            db.execute('DELETE FROM sessions WHERE token=? OR expires<=?',(token_key,int(time.time())))
            db.execute('INSERT INTO sessions VALUES(?,?,?)',(hashlib.sha256(new_token.encode()).hexdigest(),user_id,int(time.time())+28800))
            db.commit()
            return self.reply(201 if path=='/api/register' else 200, {'name':name},
                ('Set-Cookie',f'vad_session={new_token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=28800'))
        if method == 'POST' and path == '/api/logout':
            db.execute('DELETE FROM sessions WHERE token=?',(token_key,))
            db.commit()
            return self.reply(200, {},('Set-Cookie','vad_session=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0'))
        if path == '/api/offers' and method == 'GET':
            who = user['id'] if user else None
            rows = db.execute('''
                SELECT o.*,h.offer_id IS NOT NULL AS hidden
                FROM offers o LEFT JOIN hidden_offers h ON h.offer_id=o.id
                WHERE (o.state=? AND h.offer_id IS NULL) OR o.owner=?
                ORDER BY o.created DESC LIMIT 100
                ''',('approved',who)).fetchall()
            return self.reply(200,[self.offer(r,who) for r in rows])
        if path == '/api/offers' and method == 'POST':
            if not user: return self.fail(401,'Əvvəl sınaq hesabına daxil ol.')
            listing = validate(self.read_json())
            id_ = secrets.token_hex(16)
            updated = time.time_ns()//1_000_000
            db.execute('INSERT INTO offers(id,owner,payload,created) VALUES(?,?,?,?)',(id_,user['id'],json.dumps(listing),updated))
            db.commit()
            return self.reply(201,dict(listing,id=id_,updated=updated,mine=True,state='pending'))
        if method=='DELETE' and re.fullmatch(r'/api/offers/[a-f0-9]{32}',path):
            if not user: return self.fail(401,'Əvvəl sınaq hesabına daxil ol.')
            id_ = path.rsplit('/',1)[1]
            changed = db.execute('DELETE FROM offers WHERE id=? AND owner=?',(id_,user['id'])).rowcount
            if not changed: return self.fail(404,'Silə biləcəyin belə bir elan tapılmadı.')
            db.execute("UPDATE reports SET status='withdrawn', resolved_at=? WHERE offer_id=? AND status='open'",
                       (time.time_ns()//1_000_000,id_))
            db.commit()
            return self.reply(200,{})
        if method=='POST' and (match_report:=re.fullmatch(r'/api/offers/([a-f0-9]{32})/report',path)):
            if not user: return self.fail(401,'Şikayət üçün sınaq hesabına daxil ol.')
            body = self.read_json()
            category, detail = body.get('category'),body.get('detail','')
            if category not in REPORT_CATEGORIES or not isinstance(detail,str) or len(detail.strip())>500:
                return self.fail(400,'Şikayət səbəbini seç. İzahat maksimum 500 simvol ola bilər.')
            try:
                changed = db.execute('''
                    INSERT INTO reports(offer_id,reporter,category,detail,created_at)
                    SELECT o.id,?,?,?,? FROM offers o LEFT JOIN hidden_offers h ON h.offer_id=o.id
                    WHERE o.id=? AND o.state='approved' AND h.offer_id IS NULL AND o.owner<>?
                    ''',(user['id'],category,detail.strip(),time.time_ns()//1_000_000,match_report[1],user['id'])).rowcount
            except sqlite3.IntegrityError:
                return self.fail(409,'Bu elanla bağlı açıq şikayətin artıq var.')
            if not changed: return self.fail(404,'Şikayət edilə bilən belə bir elan yoxdur.')
            db.commit()
            return self.reply(201,{'status':'open'})
        if (method=='GET' and path=='/api/moderation/reports') or (method=='POST' and (match_id:=re.fullmatch(r'/api/moderation/reports/([1-9][0-9]{0,17})',path))):
            if not moderator: return self.fail(403,'Yalnız sınaq administratoru baxa bilər.')
            if method=='GET':
                rows = db.execute('''
                    SELECT r.id,r.offer_id,r.category,r.detail,r.created_at,r.resolved_at,r.status,o.payload
                    FROM reports r LEFT JOIN offers o ON o.id=r.offer_id
                    WHERE r.status<>'open' OR o.owner<>?
                    ORDER BY (r.status='open') DESC,
                    CASE WHEN r.status='open' THEN r.created_at END ASC,r.id DESC LIMIT 100
                    ''',(user['id'],)).fetchall()
                data = []
                for row in rows:
                    item = dict(row)
                    value = json.loads(item.pop('payload') or '{}')
                    item['offer_title'] = value.get('name','Silinmiş elan')
                    item['offer_service'] = value.get('service','')
                    data.append(item)
                return self.reply(200,data)
            body = self.read_json()
            action = body.get('decision')
            if action not in ('dismiss','hide'): return self.fail(400,'Qərarı seç.')
            db.execute('BEGIN IMMEDIATE')
            item = db.execute('''
                SELECT r.offer_id FROM reports r JOIN offers o ON o.id=r.offer_id
                LEFT JOIN hidden_offers h ON h.offer_id=o.id
                WHERE r.id=? AND r.status='open' AND o.state='approved' AND h.offer_id IS NULL AND o.owner<>?
                ''',(int(match_id[1]),user['id'])).fetchone()
            if not item: return self.fail(409,'Şikayət artıq açıq deyil və ya bu elana qərar verə bilməzsən.')
            now = time.time_ns()//1_000_000
            if action=='hide':
                db.execute('INSERT INTO hidden_offers VALUES(?,?,?)',(item['offer_id'],user['id'],now))
                db.execute("UPDATE reports SET status='hidden',resolved_at=?,resolver=? WHERE offer_id=? AND status='open'",
                           (now,user['id'],item['offer_id']))
            else:
                db.execute("UPDATE reports SET status='dismissed',resolved_at=?,resolver=? WHERE id=?",
                           (now,user['id'],int(match_id[1])))
            db.commit()
            return self.reply(200,{'status':'hidden' if action=='hide' else 'dismissed'})
        reviews_path = '/api/moderation'
        match = re.fullmatch(r'/api/moderation/([a-f0-9]{32})',path)
        if (method=='GET' and path==reviews_path) or (method=='POST' and match):
            if not moderator:
                return self.fail(403,'Yalnız sınaq administratoru baxa bilər.')
            if method=='GET':
                who = user['id']
                rows = db.execute('SELECT * FROM offers WHERE state=? AND owner<>? ORDER BY created ASC LIMIT 50',('pending',who)).fetchall()
                history = db.execute('SELECT offer_id, decision, reason, reviewed_at FROM reviews ORDER BY id DESC LIMIT 50').fetchall()
                return self.reply(200, {'pending':[self.offer(r,who) for r in rows], 'history':[dict(r) for r in history]})
            body = self.read_json()
            decision, reason = body.get('decision'),body.get('reason','')
            if decision not in ('approved','rejected') or not isinstance(reason,str) or len(reason.strip())>250 or (decision=='rejected' and not reason.strip()):
                return self.fail(400,'Qərarı yoxla. İmtina səbəbi məcburidir (maksimum 250 simvol).')
            id_ = match[1]
            changed = db.execute('UPDATE offers SET state=? WHERE id=? AND state=? AND owner<>?',(decision,id_,'pending',user['id'])).rowcount
            if not changed: return self.fail(409,'Elan gözləmədə deyil və ya bu elana qərar verə bilməzsən.')
            now = time.time_ns()//1_000_000
            db.execute('INSERT INTO reviews(offer_id,reviewer,decision,reason,reviewed_at) VALUES(?,?,?,?,?)',(id_,user['id'],decision,reason.strip(),now))
            db.commit()
            return self.reply(200,{'id':id_,'state':decision})
        return self.fail(404,'Səhifə tapılmadı.')

    @staticmethod
    def offer(row, user):
        state = 'hidden' if 'hidden' in row.keys() and row['hidden'] else row['state']
        return dict(json.loads(row['payload']),id=row['id'],updated=row['created'],mine=row['owner']==user,state=state)

def init_db(db_path):
    with closing(sqlite3.connect(db_path)) as db, db:
        db.executescript(SCHEMA)
        if 'state' not in {c[1] for c in db.execute('PRAGMA table_info(offers)')}:
            db.execute("ALTER TABLE offers ADD COLUMN state TEXT NOT NULL DEFAULT 'pending' CHECK(state IN ('pending','approved','rejected'))")

def set_moderator(db_path, name, enable=True):
    init_db(db_path)
    with closing(sqlite3.connect(db_path)) as db, db:
        user = db.execute('SELECT id FROM users WHERE name=?',(name.lower(),)).fetchone()
        if not user: raise ValueError('Belə sınaq hesabı yoxdur. Əvvəl hesabı yarat.')
        if enable:
            db.execute('INSERT OR IGNORE INTO moderators VALUES(?)',user)
        else:
            db.execute('DELETE FROM moderators WHERE user_id=?',user)

def serve(db_path, port=8000):
    init_db(db_path)
    server = ThreadingHTTPServer(('127.0.0.1',port),Handler)
    n = server.server_port
    server.allowed_hosts = {f'localhost:{n}',f'127.0.0.1:{n}'}
    server.db_path = db_path
    return server

if __name__ == '__main__':
    p=argparse.ArgumentParser()
    p.add_argument('--port', type=int, default=8000)
    p.add_argument('--db', type=Path, default=ROOT/'vadolli.sqlite3')
    roles = p.add_mutually_exclusive_group()
    roles.add_argument('--grant-moderator',metavar='ACCOUNT')
    roles.add_argument('--revoke-moderator',metavar='ACCOUNT')
    args=p.parse_args()
    if args.grant_moderator or args.revoke_moderator:
        try:
            set_moderator(args.db,args.grant_moderator or args.revoke_moderator,bool(args.grant_moderator))
        except ValueError as error:
            p.exit(1,str(error)+'\n')
        p.exit(0,'Sınaq administratorunun icazəsi yeniləndi.\n')
    with serve(args.db,args.port) as app:
        print(f'Vadolli: http://127.0.0.1:{app.server_port}',flush=True)
        app.serve_forever()
