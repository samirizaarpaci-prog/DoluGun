"""Denemeler için sahte Firebase (Nefes'in denemesinden)."""
import json
import time
import uuid
from urllib.parse import parse_qs, urlparse

API_ANAHTARI = 'AIzaSyBBkKrSm7xFkXMC9lMcPPxJEpLQKNDO-0o'


class SahteFirebase:
    """Denemeler için sahte Firebase; Bilgi Odası'nın test/fake_firebase.py'sinden (eşzamanlı Playwright için) uyarlandı.
    Identity Toolkit, securetoken ve Firestore'un DoluGün'ün kullandığı kadarı.
    users/{uid}: üye yalnızca kendi kaydını kendi e-postasıyla yazar (ad en çok 40 harf, en çok 5 eski ad, since ve last 10 harf,
    updatedAt sunucu saatiyle), kendi kaydını okur ve siler; firestore.rules'taki users/ bölümünün denetimi.
    stats/{uid} ve interest/{uid}: üye yalnızca kendi belgesini siler. Başka her Firestore isteği reddedilir ve sayılır."""
    CORS = {'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': 'GET,POST,PATCH,DELETE,OPTIONS'}
    RED = {'error': {'code': 403, 'status': 'PERMISSION_DENIED', 'message': 'Missing or insufficient permissions.'}}

    def __init__(self):
        self.users = {}      # e-posta -> {uid, password, name, verified, created}
        self.tokens = {}     # idToken -> e-posta
        self.refresh = {}    # refreshToken -> e-posta
        self.members = {}    # uid -> Firestore alanları (yöneticinin üye listesi)
        self.oob = []
        self.silinen = []
        self.uye_yazma = 0
        self.red = 0
        self.diger = []      # DoluGün'ün dokunmaması gereken Firestore istekleri
        self.istek_sayisi = 0
        self.created_ms = 1795683600000  # 2026-11-26 09:00 UTC (lookup'ta createdAt)

    def kullanici_ekle(self, email, password, name, verified=False):
        self.users[email] = {'uid': 'u' + uuid.uuid4().hex[:10], 'password': password, 'name': name, 'verified': verified, 'created': self.created_ms}
        return self.users[email]['uid']

    def issue(self, email):
        tid, rt = 'id-' + uuid.uuid4().hex, 'rt-' + uuid.uuid4().hex
        self.tokens[tid] = email
        self.refresh[rt] = email
        return tid, rt

    def auth_json(self, email):
        u = self.users[email]
        tid, rt = self.issue(email)
        return {'localId': u['uid'], 'email': email, 'displayName': u['name'], 'idToken': tid, 'refreshToken': rt, 'expiresIn': '3600'}

    def reply(self, route, status, body):
        route.fulfill(status=status, body=json.dumps(body), headers=dict(self.CORS, **{'Content-Type': 'application/json'}))

    def err(self, route, msg, status=400):
        self.reply(route, status, {'error': {'code': status, 'message': msg}})

    def isle(self, route):
        rq = route.request
        if rq.method == 'OPTIONS':
            route.fulfill(status=204, headers=self.CORS, body='')
            return
        self.istek_sayisi += 1
        u = urlparse(rq.url)
        if parse_qs(u.query).get('key', [''])[0] != API_ANAHTARI:
            return self.err(route, 'API_KEY_INVALID')
        if u.netloc == 'securetoken.googleapis.com':
            rt = parse_qs(rq.post_data or '').get('refresh_token', [''])[0]
            email = self.refresh.get(rt)
            if not email or email not in self.users:
                return self.err(route, 'INVALID_REFRESH_TOKEN')
            tid, nrt = self.issue(email)
            return self.reply(route, 200, {'id_token': tid, 'refresh_token': nrt, 'expires_in': '3600', 'user_id': self.users[email]['uid']})
        if u.netloc == 'firestore.googleapis.com':
            if not u.path.startswith('/v1/projects/bilgi-odasi/databases/(default)/documents'):
                self.diger.append((rq.method, u.path))
                return self.reply(route, 403, self.RED)
            email = self.tokens.get((rq.headers.get('authorization') or '').replace('Bearer ', ''))
            uid = self.users[email]['uid'] if email in self.users else None
            yol = u.path.split('/documents')[-1]
            if yol == ':commit':
                w = json.loads(rq.post_data)['writes']
                ad = w[0].get('update', {}).get('name', '') if len(w) == 1 else ''
                if '/documents/users/' not in ad:
                    self.diger.append(('commit', ad))
                    return self.reply(route, 403, self.RED)
                doc_uid = ad.split('/documents/users/')[-1]
                f = w[0]['update'].get('fields') or {}
                tr = w[0].get('updateTransforms') or []
                names = ((f.get('names') or {}).get('arrayValue') or {}).get('values')
                sv = lambda k: (f.get(k) or {}).get('stringValue')
                iyi = (uid and doc_uid == uid and set(f) <= {'name', 'email', 'names', 'since', 'last'}
                       and sv('name') is not None and len(sv('name')) <= 40 and sv('email') == (email or '').lower()
                       and 'names' in f and len(names or []) <= 5 and len(sv('since') or '') == 10 and len(sv('last') or '') == 10
                       and any(t.get('fieldPath') == 'updatedAt' and t.get('setToServerValue') == 'REQUEST_TIME' for t in tr))
                if not iyi:
                    self.red += 1
                    return self.reply(route, 403, self.RED)
                self.members[doc_uid] = dict(f, updatedAt={'timestampValue': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime())})
                self.uye_yazma += 1
                return self.reply(route, 200, {'writeResults': [{}], 'commitTime': 'now'})
            parca = yol.strip('/').split('/')
            if len(parca) == 2 and parca[0] == 'users' and rq.method == 'GET':
                if not uid or parca[1] != uid:
                    return self.reply(route, 403, self.RED)
                if parca[1] not in self.members:
                    return self.reply(route, 404, {'error': {'code': 404, 'status': 'NOT_FOUND', 'message': 'not found'}})
                return self.reply(route, 200, {'name': 'projects/bilgi-odasi/databases/(default)/documents/users/' + parca[1], 'fields': self.members[parca[1]]})
            if len(parca) == 2 and parca[0] in ('users', 'stats', 'interest') and rq.method == 'DELETE':
                if not uid or parca[1] != uid:
                    return self.reply(route, 403, self.RED)
                self.silinen.append(parca[0] + '/' + parca[1])
                if parca[0] == 'users':
                    self.members.pop(parca[1], None)
                return self.reply(route, 200, {})
            self.diger.append((rq.method, yol))
            return self.reply(route, 403, self.RED)
        op = u.path.split('accounts:')[-1]
        b = json.loads(rq.post_data or '{}')
        if op == 'signUp':
            e = b['email'].lower()
            if e in self.users:
                return self.err(route, 'EMAIL_EXISTS')
            if len(b['password']) < 6:
                return self.err(route, 'WEAK_PASSWORD : Password should be at least 6 characters')
            self.kullanici_ekle(e, b['password'], '')
            return self.reply(route, 200, self.auth_json(e))
        if op == 'signInWithPassword':
            e = b['email'].lower()
            if e not in self.users or self.users[e]['password'] != b['password']:
                return self.err(route, 'INVALID_LOGIN_CREDENTIALS')
            return self.reply(route, 200, self.auth_json(e))
        tok_email = self.tokens.get(b.get('idToken', ''))
        if op == 'update':
            if not tok_email or tok_email not in self.users:
                return self.err(route, 'INVALID_ID_TOKEN')
            if 'displayName' in b:
                self.users[tok_email]['name'] = b.get('displayName', '')
            if b.get('password'):
                self.users[tok_email]['password'] = b['password']
            return self.reply(route, 200, self.auth_json(tok_email))
        if op == 'sendOobCode':
            loc = rq.headers.get('x-firebase-locale')
            if b['requestType'] == 'VERIFY_EMAIL':
                if not tok_email:
                    return self.err(route, 'INVALID_ID_TOKEN')
                self.oob.append(('VERIFY_EMAIL', tok_email, loc))
                return self.reply(route, 200, {'email': tok_email})
            self.oob.append(('PASSWORD_RESET', b['email'].lower(), loc))
            return self.reply(route, 200, {'email': b['email']})
        if op == 'lookup':
            if not tok_email or tok_email not in self.users:
                return self.err(route, 'USER_NOT_FOUND')
            x = self.users[tok_email]
            return self.reply(route, 200, {'users': [{'localId': x['uid'], 'email': tok_email, 'emailVerified': x['verified'], 'displayName': x['name'], 'createdAt': str(x['created'])}]})
        if op == 'delete':
            if not tok_email or tok_email not in self.users:
                return self.err(route, 'INVALID_ID_TOKEN')
            del self.users[tok_email]
            return self.reply(route, 200, {})
        self.err(route, 'UNKNOWN_OP')


def alanlar(d):
    """Firestore alan biçimine çevir (denemelerde hazır üye kaydı için)."""
    out = {}
    for k, v in d.items():
        if isinstance(v, list):
            out[k] = {'arrayValue': {'values': [{'stringValue': x} for x in v]}} if v else {'arrayValue': {}}
        else:
            out[k] = {'stringValue': v}
    return out


def oku(f):
    """Firestore alanlarından düz sözlük."""
    out = {}
    for k, v in f.items():
        if 'stringValue' in v:
            out[k] = v['stringValue']
        elif 'arrayValue' in v:
            out[k] = [x.get('stringValue') for x in v['arrayValue'].get('values', [])]
        else:
            out[k] = v
    return out
