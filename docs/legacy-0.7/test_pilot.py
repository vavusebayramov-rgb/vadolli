from contextlib import contextmanager
import http.cookiejar
import json
from pathlib import Path
import tempfile
import sqlite3
import threading
import unittest
from urllib.error import HTTPError
from urllib.request import build_opener, HTTPCookieProcessor, Request

from server import serve, set_moderator, init_db

PHOTO = ('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8'
         '/x8AAwMCAO+jP1sAAAAASUVORK5CYII=')
OFFER = dict(name='Sınaq mağazası',service='Alma',area='Bakı',cat='Market',type='Sabit',price='10.50',photo=PHOTO)

@contextmanager
def running(db):
    with serve(db,0) as app:
        thread = threading.Thread(target=app.serve_forever,daemon=True)
        thread.start()
        try: yield f'http://127.0.0.1:{app.server_port}'
        finally:
            app.shutdown()
            thread.join()

class Pilot(unittest.TestCase):
    def client(self):
        return build_opener(HTTPCookieProcessor(http.cookiejar.CookieJar()))

    def req(self, client, base, path, method='GET', data=None, origin=None):
        headers={}
        if data is not None: headers['Content-Type']='application/json'
        if origin: headers['Origin']=origin
        req=Request(base+path, data=json.dumps(data).encode() if data is not None else None, headers=headers, method=method)
        try: resp=client.open(req,timeout=10)
        except HTTPError as e: resp=e
        with resp:
            body=resp.read()
            return resp.code,(json.loads(body) if resp.headers.get_content_type()=='application/json' else body)

    def register(self, client, base, name, password='testing-only-123'):
        return self.req(client,base,'/api/register','POST',dict(name=name,password=password))

    def test_coordinates(self):
        from server import validate
        self.assertIsNone(validate(OFFER)['lat'])
        self.assertEqual(validate(dict(OFFER,lat='41.01',lon='28.97'))['lon'],28.97)
        for lat,lon in [(91,0),(0,181),('nan',0),(None,1),(True,1)]:
            with self.assertRaises(ValueError): validate(dict(OFFER,lat=lat,lon=lon))

    def test_end_to_end_shared_persistent_owner_only(self):
        alice,bob,admin=self.client(),self.client(),self.client()
        with tempfile.TemporaryDirectory() as tmp:
            db=Path(tmp)/'test.db'
            with running(db) as base:
                code,page=self.req(alice,base,'/')
                self.assertEqual(code,200)
                self.assertIn(b'Vadolli 0.7',page)
                self.assertEqual(self.req(alice,base,'/api/offers','POST',OFFER)[0],401)
                self.assertEqual(self.register(alice,base,'alice')[0],201)
                self.assertEqual(self.register(bob,base,'bob')[0],201)
                code,record=self.req(alice,base,'/api/offers','POST',OFFER)
                self.assertEqual(code,201)
                created=record['id']
                self.assertTrue(record['mine'])
                self.assertEqual(record['state'],'pending')
                self.assertEqual(self.req(alice,base,'/api/offers')[1][0]['id'],created)
                self.assertEqual(self.req(bob,base,'/api/offers')[1],[])
                self.assertEqual(self.req(self.client(),base,'/api/offers')[1],[])
                review='/api/moderation/'+created
                self.assertEqual(self.req(bob,base,'/api/moderation')[0],403)
                self.assertEqual(self.req(bob,base,review,'POST',{'decision':'approved'})[0],403)
                self.assertEqual(self.register(admin,base,'admin')[0],201)
                set_moderator(db,'admin')
                self.assertTrue(self.req(admin,base,'/api/session')[1]['moderator'])
                self.assertEqual(self.req(admin,base,'/api/moderation')[1]['pending'][0]['id'],created)
                self.assertEqual(self.req(admin,base,review,'POST',{'decision':'approved'})[0],200)
                self.assertEqual(self.req(admin,base,review,'POST',{'decision':'rejected','reason':'təkrar'})[0],409)
                self.assertEqual(self.req(bob,base,'/api/offers')[1][0]['id'],created)
                self.assertFalse(self.req(bob,base,'/api/offers')[1][0]['mine'])
                self.assertEqual(self.req(bob,base,'/api/offers/'+created,'DELETE')[0],404)
                self.assertEqual(self.req(alice,base,'/api/logout','POST')[0],200)
                self.assertEqual(self.req(alice,base,'/api/session')[1],{'name':None,'moderator':False})
            with running(db) as base:
                self.assertEqual(self.req(alice,base,'/api/offers')[1][0]['id'],created)
                self.assertEqual(self.req(alice,base,'/api/login','POST',dict(name='alice',password='testing-only-123'))[0],200)
                self.assertEqual(self.req(alice,base,'/api/offers/'+created,'DELETE')[0],200)
                self.assertEqual(self.req(bob,base,'/api/offers')[1],[])
                history=self.req(admin,base,'/api/moderation')[1]['history']
                self.assertEqual(len(history),1)
                self.assertEqual(history[0]['decision'],'approved')
                self.assertGreater(history[0]['reviewed_at'],0)

    def test_reject_and_revoke_and_self_review(self):
        seller, admin, guest = self.client(), self.client(), self.client()
        with tempfile.TemporaryDirectory() as tmp:
            db=Path(tmp)/'test.db'
            with running(db) as base:
                self.assertEqual(self.register(seller,base,'seller')[0],201)
                self.assertEqual(self.register(admin,base,'reviewer')[0],201)
                set_moderator(db,'reviewer')
                created=self.req(seller,base,'/api/offers','POST',OFFER)[1]['id']
                admin_listing=self.req(admin,base,'/api/offers','POST',OFFER)[1]['id']
                pending=self.req(admin,base,'/api/moderation')[1]['pending']
                self.assertEqual([r['id'] for r in pending],[created])
                self.assertEqual(self.req(admin,base,'/api/moderation/'+admin_listing,'POST',{'decision':'approved'})[0],409)
                path='/api/moderation/'+created
                self.assertEqual(self.req(admin,base,path,'POST',{'decision':'rejected'})[0],400)
                self.assertEqual(self.req(admin,base,path,'POST',{'decision':'rejected','reason':'Şəkli yoxla'})[0],200)
                self.assertEqual(self.req(guest,base,'/api/offers')[1],[])
                self.assertEqual(self.req(seller,base,'/api/offers')[1][0]['state'],'rejected')
                set_moderator(db,'reviewer',False)
                self.assertEqual(self.req(admin,base,'/api/moderation')[0],403)

    def test_previous_database_migrates_without_publication(self):
        with tempfile.TemporaryDirectory() as tmp:
            db=Path(tmp)/'legacy.db'
            with sqlite3.connect(db) as c:
                c.execute('CREATE TABLE offers(id TEXT PRIMARY KEY,owner INTEGER,payload TEXT,created INTEGER)')
                c.execute('INSERT INTO offers VALUES(?,?,?,?)',('legacy',50,json.dumps(OFFER),123))
            init_db(db)
            init_db(db)
            with sqlite3.connect(db) as c:
                self.assertEqual(c.execute('SELECT state FROM offers').fetchone(),('pending',))
            with running(db) as base:
                self.assertEqual(self.req(self.client(),base,'/api/offers')[1],[])

    def test_reports_privacy_permissions_and_hide(self):
        owner, a, b, admin, guest = [self.client() for _ in range(5)]
        with tempfile.TemporaryDirectory() as tmp:
            db=Path(tmp)/'test.db'
            with running(db) as base:
                for client,name in zip((owner,a,b,admin),('owner','reporter_a','reporter_b','reviewer')):
                    self.assertEqual(self.register(client,base,name)[0],201)
                set_moderator(db,'reviewer')
                created=self.req(owner,base,'/api/offers','POST',OFFER)[1]['id']
                report_path='/api/offers/'+created+'/report'
                queue='/api/moderation/reports'
                payload={'category':'Yanlış məlumat','detail':'Nümunə şikayət mətni'}
                self.assertEqual(self.req(a,base,report_path,'POST',payload)[0],404)
                self.assertEqual(self.req(admin,base,'/api/moderation/'+created,'POST',{'decision':'approved'})[0],200)
                self.assertEqual(self.req(guest,base,report_path,'POST',payload)[0],401)
                self.assertEqual(self.req(owner,base,report_path,'POST',payload)[0],404)
                self.assertEqual(self.req(a,base,report_path,'POST',{'category':'bad'})[0],400)
                self.assertEqual(self.req(a,base,report_path,'POST',payload),(201,{'status':'open'}))
                self.assertEqual(self.req(a,base,report_path,'POST',payload)[0],409)
                self.assertEqual(self.req(a,base,queue)[0],403)
                self.assertNotIn('report',json.dumps(self.req(guest,base,'/api/offers')[1][0]))
                first=self.req(admin,base,queue)[1][0]
                self.assertNotIn('reporter',first)
                decision=queue+'/'+str(first['id'])
                self.assertEqual(self.req(a,base,decision,'POST',{'decision':'hide'})[0],403)
                self.assertEqual(self.req(admin,base,decision,'POST',{'decision':'dismiss'})[0],200)
                self.assertEqual(len(self.req(guest,base,'/api/offers')[1]),1)
                self.assertEqual(self.req(a,base,report_path,'POST',payload)[0],201)
                self.assertEqual(self.req(b,base,report_path,'POST',payload)[0],201)
                new=self.req(admin,base,queue)[1][0]
                self.assertEqual(self.req(admin,base,queue+'/'+str(new['id']),'POST',{'decision':'hide'}),(200,{'status':'hidden'}))
                self.assertEqual(self.req(admin,base,queue+'/'+str(new['id']),'POST',{'decision':'hide'})[0],409)
                self.assertEqual(self.req(guest,base,'/api/offers')[1],[])
                self.assertEqual(self.req(owner,base,'/api/offers')[1][0]['state'],'hidden')
                self.assertEqual(self.req(b,base,report_path,'POST',payload)[0],404)
            with running(db) as base:
                self.assertEqual(self.req(guest,base,'/api/offers')[1],[])
                history=self.req(admin,base,queue)[1]
                self.assertCountEqual([r['status'] for r in history],['hidden','hidden','dismissed'])
                self.assertTrue(all(r['resolved_at']>=r['created_at'] for r in history))
                self.assertFalse(any('reporter' in r for r in history))

    def test_invalid_offers_and_cross_origin_rejected(self):
        with tempfile.TemporaryDirectory() as tmp, running(Path(tmp)/'test.db') as base:
            client=self.client()
            self.assertEqual(self.register(client,base,'tester')[0],201)
            self.assertEqual(self.req(client,base,'/api/offers','POST',OFFER,origin='https://invalid.example')[0],403)
            for change in ({'unit':'bad'},{'price':-1},{'price':'NaN'},{'price':'1.001'},
                           {'cat':[]},{'type':'invalid'},{'photo':'data:image/svg+xml;base64,AAAA'},
                           {'photo':'data:image/png;base64,AAAA'},{'name':' '}):
                with self.subTest(change=change):
                    self.assertEqual(self.req(client,base,'/api/offers','POST',dict(OFFER,**change))[0],400)
            self.assertEqual(self.req(client,base,'/api/offers')[1],[])

    def test_duplicate_signup_and_incorrect_password(self):
        with tempfile.TemporaryDirectory() as tmp, running(Path(tmp)/'test.db') as base:
            a,b=self.client(),self.client()
            self.assertEqual(self.register(a,base,'ALICE')[0],201)
            self.assertEqual(self.register(b,base,'alice')[0],409)
            self.assertEqual(self.req(b,base,'/api/login','POST',dict(name='alice',password='not-my-password'))[0],401)
            self.assertEqual(self.req(b,base,'/api/session')[1],{'name':None,'moderator':False})

if __name__=='__main__': unittest.main()
