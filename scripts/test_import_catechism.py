import importlib.util
import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

SPEC = importlib.util.spec_from_file_location('catechism_import', Path(__file__).with_name('import_catechism.py'))
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)


class ImportCatechismTests(unittest.TestCase):
    def test_vietnamese_filename_and_slide_order(self):
        self.assertEqual(MODULE.lesson_number('ĐBTT- BÀI 26.pptx'), 26)
        self.assertIsNone(MODULE.lesson_number('HỘI THÁNH THIẾU NHI.pptx'))
        source = next(p for p in MODULE.SOURCE.glob('*.pptx') if MODULE.lesson_number(p.name) == 1)
        lesson = MODULE.extract(source)
        self.assertEqual(lesson['lessonNumber'], 1)
        self.assertEqual([s['number'] for s in lesson['slides']], list(range(1, len(lesson['slides']) + 1)))
        self.assertIn('THIÊN CHÚA', lesson['content'])
        self.assertTrue(all(b['slideNumber'] == slide['number'] for slide in lesson['slides'] for b in slide['blocks']))

    def test_imported_hash_matches_unchanged_source(self):
        lesson = json.loads((MODULE.OUTPUT / 'lesson-01.json').read_text())
        source = MODULE.SOURCE / lesson['sourceFile']
        self.assertEqual(lesson['sourceHash'], MODULE.hashlib.sha256(source.read_bytes()).hexdigest())
        self.assertEqual(lesson['reviewStatus'], 'needs_review')

    def test_idempotent_and_preserves_approved_content(self):
        source = next(p for p in MODULE.SOURCE.glob('*.pptx') if MODULE.lesson_number(p.name) == 1)
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            source_dir = root / 'source'
            output_dir = root / 'output'
            source_dir.mkdir()
            (source_dir / source.name).write_bytes(source.read_bytes())
            with patch.object(MODULE, 'SOURCE', source_dir), patch.object(MODULE, 'OUTPUT', output_dir), patch.object(MODULE, 'REPORT', output_dir / 'import-report.json'):
                self.assertEqual(MODULE.main(), 0)
                lesson_file = output_dir / 'lesson-01.json'
                first = lesson_file.read_bytes()
                self.assertEqual(MODULE.main(), 0)
                self.assertEqual(lesson_file.read_bytes(), first)
                lesson = json.loads(first)
                lesson['reviewStatus'] = 'approved'
                lesson['content'] = 'Giáo lý viên đã duyệt và chỉnh sửa.'
                lesson_file.write_text(json.dumps(lesson, ensure_ascii=False))
                self.assertEqual(MODULE.main(), 0)
                self.assertEqual(json.loads(lesson_file.read_text())['content'], 'Giáo lý viên đã duyệt và chỉnh sửa.')


if __name__ == '__main__':
    unittest.main()
