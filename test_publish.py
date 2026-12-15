import io,json,os,unittest
from unittest.mock import patch
from publish import submit

class StoreTest(unittest.TestCase):
    def run_case(self, check, live, state, expected):
        calls=[]
        def fake(req,timeout):
            op=req.full_url.split(':')[-1]
            calls.append(op)
            reply={'fetchStatus':{'publishedItemRevisionStatus':{'state':live},'submittedItemRevisionStatus':{'state':state}},
                   'upload':{'uploadState':'SUCCEEDED'},'publish':{'state':'PENDING_REVIEW'}}[op]
            return io.BytesIO(json.dumps(reply).encode())
        with patch.dict(os.environ,dict(CHECK_ONLY=check,PUBLISHER='sample',ITEM='a'*32,ACCESS_TOKEN='dummy')),patch('urllib.request.urlopen',fake):
            if expected=='blocked':
                with self.assertRaisesRegex(RuntimeError,'No upload'):submit()
            else:submit()
        self.assertEqual(calls,['fetchStatus','upload','publish'] if expected=='submit' else ['fetchStatus'])
    def test_guard(self):
        self.run_case('true','PUBLISHED',None,'read')
        self.run_case('false',None,'PENDING_REVIEW','blocked')
        self.run_case('false','PUBLISHED','PENDING_REVIEW','blocked')
        self.run_case('false','PUBLISHED','STAGED','blocked')
        self.run_case('false','PUBLISHED',None,'submit')
