"""Build a tiny database from made-up DBLP XML with the real scripts, then read it through the API."""
import os
from pathlib import Path
import shutil
import subprocess
import sys
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

import duckdb
from fastapi.testclient import TestClient

from backend.app.main import app
from backend.app.services.duckdb import clear_cache
from scripts.build_intelligence_tables import build_author_momentum

ROOT = Path(__file__).resolve().parents[2]
SCRIPTS = ('parse_dblp.py', 'build_collaboration_tables.py', 'build_intelligence_tables.py')


def article(number, title, authors, year):
    names = ''.join(f'<author>{name}</author>' for name in authors)
    return (f'<article key="journals/x/{number}"><title>{title}</title>{names}'
            f'<year>{year}</year><journal>Journal of Examples</journal></article>')


TOPIC_TITLES = (
    'Hilbert Marginal Spectrum.',
    'Robert and colleagues.',
    'BERT-based models.',
    'Learning with transformers.',
    'Applications of GPT-4.',
    'Hilbert and BERT.',
    'RoBERTa and BERT with transformers.',
)


XML = '\n'.join((
    '<?xml version="1.0" encoding="ISO-8859-1"?>',
    '<!DOCTYPE dblp SYSTEM "dblp.dtd">',
    '<dblp>',
    article(1, 'An H<sub>2</sub>O model for <i>cloud computing</i>.', ['Jos&eacute; Sample', 'Ada Example'], 2010),
    article(2, 'Schr&ouml;dinger bridges in reinforcement learning.', ['Ada Example'], 2020),
    *(article(n, f'Reinforcement learning study {n}.', ['Jos&eacute; Sample', 'Ada Example'], 2021) for n in range(3, 13)),
    *(article(n, title, ['Ada Example'], 2021) for n, title in enumerate(TOPIC_TITLES, 13)),
    '</dblp>',
))


class BuildFromXml(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.temp = TemporaryDirectory()
        root = Path(cls.temp.name)
        for folder in ('data', 'scripts'):
            (root / folder).mkdir()
        (root / 'data' / 'dblp.xml').write_text(XML, encoding='latin-1')
        shutil.copy(ROOT / 'data' / 'dblp.dtd', root / 'data')
        env = {key: value for key, value in os.environ.items() if key != 'DBLP_DB_PATH'}
        for script in SCRIPTS:
            shutil.copy(ROOT / 'scripts' / script, root / 'scripts')
            subprocess.run([sys.executable, str(root / 'scripts' / script)], check=True,
                           capture_output=True, cwd=root, env={**env, 'PYTHONUTF8': '1'})
        cls.database = root / 'database' / 'dblp.duckdb'

    @classmethod
    def tearDownClass(cls):
        cls.temp.cleanup()

    def rows(self, sql):
        with duckdb.connect(str(self.database), read_only=True) as db:
            return db.execute(sql).fetchall()

    def test_markup_and_accents_survive_in_titles_and_names(self):
        titles = [row[0] for row in self.rows('SELECT title FROM publications ORDER BY publication_id LIMIT 2')]
        self.assertEqual(titles, ['An H2O model for cloud computing.', 'Schrödinger bridges in reinforcement learning.'])
        self.assertEqual(self.rows('SELECT name FROM authors ORDER BY name'), [('Ada Example',), ('José Sample',)])

    def test_sample_build_keeps_the_published_author_order(self):
        with TemporaryDirectory() as folder:
            database = Path(folder) / 'sample.duckdb'
            subprocess.run([sys.executable, str(ROOT / 'scripts' / 'build_sample.py')], check=True, capture_output=True,
                           env={**os.environ, 'DBLP_DB_PATH': str(database)})
            with duckdb.connect(str(database), read_only=True) as db:
                stored = dict(db.execute("""SELECT publication_id, string_agg(a.name, '|||' ORDER BY pa.rowid)
                    FROM publication_authors pa JOIN authors a USING (author_id) GROUP BY 1""").fetchall())
                published = dict(db.execute("SELECT id, authors FROM raw_publications WHERE authors <> ''").fetchall())
        self.assertGreater(len(published), 9000)
        self.assertEqual(stored, published)

    def test_derived_tables(self):
        self.assertEqual(self.rows('SELECT weight FROM author_collaboration'), [(11,)])
        self.assertEqual(self.rows('SELECT weight FROM author_collaboration_dashboard_named'), [(11,)])
        self.assertEqual(self.rows('SELECT * FROM dashboard_summary'), [(19, 2, 1, 2010, 2021)])

    def test_standalone_momentum_rebuild_uses_requested_database(self):
        expected = self.rows('SELECT * FROM author_momentum ORDER BY author_id')
        self.assertEqual(len(expected), 2)
        with TemporaryDirectory() as folder:
            root = Path(folder)
            scripts = root / 'scripts'
            scripts.mkdir()
            for script in ('build_momentum.py', 'build_intelligence_tables.py'):
                shutil.copy(ROOT / 'scripts' / script, scripts)
            default = root / 'database' / 'dblp.duckdb'
            default.parent.mkdir()
            shutil.copy(self.database, default)
            before = default.read_bytes()
            target = root / 'other database.duckdb'
            shutil.copy(self.database, target)
            with duckdb.connect(str(target)) as db:
                db.execute('DROP TABLE author_momentum')
            env = {**os.environ, 'DBLP_DB_PATH': str(target), 'PYTHONUTF8': '1'}
            subprocess.run([sys.executable, str(scripts / 'build_momentum.py')],
                           check=True, capture_output=True, cwd=root, env=env)
            with duckdb.connect(str(target), read_only=True) as db:
                actual = db.execute('SELECT * FROM author_momentum ORDER BY author_id').fetchall()
            self.assertEqual(actual, expected)
            self.assertEqual(default.read_bytes(), before)

    def test_topic_keywords_match_at_word_starts(self):
        titles = {row[0] for row in self.rows("""
            SELECT p.title FROM publications p
            JOIN publication_topics pt USING (publication_id)
            JOIN topics t USING (topic_id)
            WHERE t.topic_name = 'Large Language Models'
        """)}
        self.assertEqual(titles, set(TOPIC_TITLES[2:]))

    def test_a_paper_counts_once_for_each_topic(self):
        self.assertEqual(self.rows('SELECT count(*) - count(DISTINCT (publication_id, topic_id)) FROM publication_topics'), [(0,)])
        self.assertEqual(self.rows("SELECT publication_count FROM topics WHERE topic_name = 'Large Language Models'"), [(5,)])

    def test_no_generated_tables(self):
        tables = {row[0] for row in self.rows('SELECT table_name FROM duckdb_tables()')}
        self.assertFalse(tables & {'publication_citations', 'author_impact_stats', 'institutions', 'author_institutions'})

    def test_every_page_loads_from_a_fresh_build(self):
        clear_cache()
        with patch.dict(os.environ, {'DBLP_DB_PATH': str(self.database)}), TestClient(app) as client:
            for url in ('/api/overview', '/api/publications/timeline', '/api/publications/types',
                        '/api/publications/search', '/api/publications/2', '/api/authors/catalog',
                        '/api/authors/1', '/api/authors/1/similar', '/api/authors/momentum',
                        '/api/venues/top', '/api/venues/1', '/api/topics', '/api/topics/5',
                        '/api/network/stats', '/api/collaboration?author_id=1', '/api/insights',
                        '/api/trends/decades', '/api/data-quality', '/api/search?q=learning'):
                with self.subTest(url=url):
                    response = client.get(url)
                    self.assertEqual(response.status_code, 200, response.text)
        clear_cache()


    def test_momentum_ties_use_author_id(self):
        with TemporaryDirectory() as folder:
            target = Path(folder) / 'momentum.duckdb'
            shutil.copy(self.database, target)
            with duckdb.connect(str(target)) as db:
                # Give every author the same eight papers and store the authors in reverse.
                db.execute('DELETE FROM authors')
                db.execute("INSERT INTO authors SELECT i, 'Author ' || i FROM range(8, 0, -1) a(i)")
                db.execute('DELETE FROM publication_authors')
                db.execute('''INSERT INTO publication_authors
                    SELECT publication_id, author_id FROM publications CROSS JOIN authors
                    WHERE publication_id BETWEEN 3 AND 10 ORDER BY author_id DESC''')
                build_author_momentum(db)
                ranks = db.execute('SELECT author_id, momentum_rank FROM author_momentum ORDER BY momentum_rank').fetchall()
        self.assertEqual(ranks, [(i, i) for i in range(1, 9)])

    def test_related_topic_ties_use_topic_id_before_limit(self):
        with TemporaryDirectory() as folder:
            target = Path(folder) / 'related.duckdb'
            shutil.copy(self.database, target)
            with duckdb.connect(str(target)) as db:
                db.execute('CREATE TEMP TABLE reversed_topics AS SELECT * FROM topics')
                db.execute('DELETE FROM topics')
                db.execute('INSERT INTO topics SELECT * FROM reversed_topics ORDER BY topic_id DESC')
                db.execute('DELETE FROM publication_topics')
                # Topic 9 shares two papers. Seven others tie for the five remaining places.
                for paper, topic in enumerate([9, 9, 8, 7, 6, 5, 4, 3, 2], start=1):
                    db.execute('INSERT INTO publication_topics VALUES (?, 1, 1), (?, ?, 1)', [paper, paper, topic])
            clear_cache()
            with patch.dict(os.environ, {'DBLP_DB_PATH': str(target)}), TestClient(app) as client:
                related = client.get('/api/topics/1').json()['related_topics']
            clear_cache()
        self.assertEqual([topic['topic_id'] for topic in related], [9, 2, 3, 4, 5, 6])

    def test_tied_topics_pick_same_primary_topic_everywhere(self):
        with TemporaryDirectory() as folder:
            target = Path(folder) / 'tied.duckdb'
            shutil.copy(self.database, target)
            with duckdb.connect(str(target)) as db:
                topics = db.execute('SELECT topic_id, topic_name FROM topics ORDER BY topic_id LIMIT 2').fetchall()
                low_id, low_name = topics[0]
                high_id, _high_name = topics[1]
                # Store the topics in reverse, or an unordered tie happens to pick low_id anyway.
                db.execute('CREATE TEMP TABLE reversed_topics AS SELECT * FROM topics')
                db.execute('DELETE FROM topics')
                db.execute('INSERT INTO topics SELECT * FROM reversed_topics ORDER BY topic_id DESC')
                db.execute('DELETE FROM author_topics WHERE author_id = 1')
                db.execute('DELETE FROM publication_topics')
                db.execute('INSERT INTO author_topics VALUES (1, ?, 10, 50.0)', [high_id])
                db.execute('INSERT INTO author_topics VALUES (1, ?, 10, 50.0)', [low_id])
                db.execute('DROP TABLE author_momentum')
            env = {**os.environ, 'DBLP_DB_PATH': str(target), 'PYTHONUTF8': '1'}
            subprocess.run([sys.executable, str(ROOT / 'scripts' / 'build_momentum.py')],
                           check=True, capture_output=True, cwd=ROOT, env=env)
            with duckdb.connect(str(target), read_only=True) as db:
                momentum_topic = db.execute('SELECT primary_topic FROM author_momentum WHERE author_id = 1').fetchone()[0]
            clear_cache()
            with patch.dict(os.environ, {'DBLP_DB_PATH': str(target)}), TestClient(app) as client:
                profile = client.get('/api/authors/1').json()
            clear_cache()
        self.assertEqual(momentum_topic, low_name)
        self.assertEqual(profile['primary_topics'][0]['topic_name'], low_name)
        self.assertIn(low_name, profile['career_intelligence']['narrative'])

    def test_researcher_without_a_topic_gets_none(self):
        with TemporaryDirectory() as folder:
            target = Path(folder) / 'no-topic.duckdb'
            shutil.copy(self.database, target)
            with duckdb.connect(str(target)) as db:
                db.execute('DELETE FROM author_topics WHERE author_id = 1')
            env = {**os.environ, 'DBLP_DB_PATH': str(target), 'PYTHONUTF8': '1'}
            subprocess.run([sys.executable, str(ROOT / 'scripts' / 'build_momentum.py')],
                           check=True, capture_output=True, cwd=ROOT, env=env)
            clear_cache()
            with patch.dict(os.environ, {'DBLP_DB_PATH': str(target)}), TestClient(app) as client:
                response = client.get('/api/authors/momentum')
            clear_cache()
        self.assertEqual(response.status_code, 200)
        items = {item['author_id']: item for item in response.json()['items']}
        self.assertIsNone(items[1]['primary_topic'])
        self.assertTrue(items[1]['explanation'].endswith(' researcher.'))
        self.assertIn(f" researcher active in {items[2]['primary_topic']}.", items[2]['explanation'])


if __name__ == '__main__':
    unittest.main()
