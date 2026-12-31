"""Exercise a virtual LAN match with a controlled monotonic clock. No socket needed."""
from pathlib import Path
import sys
import unittest
sys.path.insert(0,str(Path(__file__).resolve().parent.parent))
from lan import Match, checked_pose, TRACKS

class LocalMatchTests(unittest.TestCase):
    def setUp(self):
        self.now=100
        self.game=Match()
        self.send('a','join')
        self.send('b','join')

    def send(self, who, act='', **fields):
        packet={'token':who*32,'round':self.game.round,'act':act}
        packet.update(fields)
        return self.game.poll(packet,self.now)

    def step(self,seconds):
        while seconds>0:
            delta=min(3,seconds)
            self.now+=delta
            seconds-=delta
            self.send('a')
            self.send('b')

    def ready(self):
        self.send('a','ready')
        self.assertEqual(self.send('b','ready')['phase'],'go')
        self.step(3.65)

    def test_only_host_can_pick_track_and_ready_is_reset(self):
        self.assertEqual(self.send('c','join')['error'],'full')
        self.assertEqual(self.send('b','track',track='east')['track'],'classic')
        self.assertEqual(self.send('a','track',track='invalid')['track'],'classic')
        for track in TRACKS:
            prev=self.send('b','ready')
            now=self.send('a','track',track=track)
            self.assertEqual(now['track'],track)
            self.assertEqual(now['ready'],[False,False])
            self.assertEqual(self.send('b','ready',round=prev['round'])['ready'],[False,False])

    def test_pause_and_score_timeout(self):
        self.ready()
        self.step(2)
        result=self.send('a','pause')
        self.assertEqual(result['phase'],'hold')
        self.step(14)
        self.assertAlmostEqual(self.send('b')['at'],2)
        self.ready()
        self.assertAlmostEqual(self.send('b')['elapsed'],2)
        self.step(77)
        self.assertEqual(self.send('a')['phase'],'wait')

    def test_scores_and_rematch(self):
        self.ready()
        self.step(4)
        pose=[4,0,8,-5,0,0,0,1,145]
        self.send('a',pose=pose)
        for bad in [[400]+pose[1:], [2]+pose[1:],pose[:-1]+[12],pose[:7]+[5,999]]:
            self.send('a',pose=bad)
            self.assertEqual(self.send('b')['peer'],pose)
        self.step(66)
        self.send('a',pose=[70]+pose[1:])
        result=self.send('b',pose=[70]+pose[1:-1]+[399])
        self.assertEqual((result['phase'],result['scores']),('done',[145,399]))
        self.ready()
        self.assertEqual(self.send('a')['scores'],[0,0])
        self.assertIsNone(self.send('b')['peer'])

    def test_disconnect_and_handover(self):
        self.ready()
        self.now+=6
        self.send('b')
        self.now+=3
        self.assertEqual(self.send('b')['index'],0)
        self.assertEqual(self.send('b')['phase'],'wait')
        self.assertEqual(self.send('a')['error'],'expired')
        self.assertEqual(self.send('c','join')['index'],1)
        self.send('b','leave')
        self.assertEqual(self.send('c')['index'],0)

    def test_invalid_pose(self):
        for v in [None,'bad',[],[False]*9,[0,0,4,7,0,0,0,1,-1],[0,0,float('nan'),7,0,0,0,1,0],
                  [0,0,5,0,0,0,0,0,15],[0,0,5,0,0,0,0,1,False]]:
            self.assertFalse(checked_pose(v))

if __name__=='__main__':
    unittest.main()
