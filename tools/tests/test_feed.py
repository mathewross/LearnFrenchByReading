import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import build_feed


class FeedTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.f = build_feed.Feed()
        cls.cards, cls.chats = cls.f.cards(), cls.f.chats()

    def test_every_word_has_a_meaning(self):
        self.assertEqual((self.f.missing, self.f.errors), ({}, []))

    def test_cards_are_complete(self):
        for c in self.cards:
            self.assertTrue(c["front"], c)
            if c["t"] in ("joke", "riddle", "twist"):
                self.assertTrue(c.get("back"), c)
            if c["t"] == "dilemma":
                self.assertEqual(len(c["pick"]), 2)

    def test_chats_end_on_a_line_not_a_choice(self):
        for s in self.chats:
            for e in s["eps"]:
                self.assertNotIn("pick", e["m"][-1])
                self.assertTrue(any("pick" in m for m in e["m"]), (s["id"], e["title"]))


if __name__ == "__main__":
    unittest.main()
