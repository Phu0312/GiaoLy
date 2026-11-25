#!/usr/bin/env python3
"""Import PowerPoint text from OOXML without modifying the source presentations."""
import hashlib
import json
import re
import sys
import unicodedata
import xml.etree.ElementTree as ET
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'src/doc/ĐẾN_BÀN_TIỆC_THÁNH'
OUTPUT = ROOT / 'data/catechism'
REPORT = OUTPUT / 'import-report.json'
NS = {'a': 'http://schemas.openxmlformats.org/drawingml/2006/main',
      'p': 'http://schemas.openxmlformats.org/presentationml/2006/main'}
SLIDE_RE = re.compile(r'ppt/slides/slide(\d+)\.xml$')
NOTE_RE = re.compile(r'ppt/notesSlides/notesSlide(\d+)\.xml$')
LESSON_RE = re.compile(r'(?:bai|bài)\s*[_ -]*(\d{1,2})(?!\d)', re.I)


def clean(value):
    return re.sub(r'\s+', ' ', unicodedata.normalize('NFC', value)).strip()


def lesson_number(filename):
    plain = unicodedata.normalize('NFKD', filename)
    plain = ''.join(c for c in plain if not unicodedata.combining(c)).replace('đ', 'd').replace('Đ', 'D')
    match = LESSON_RE.search(plain)
    return int(match.group(1)) if match else None


def cover_lesson_number(text):
    plain = unicodedata.normalize('NFKD', text)
    plain = ''.join(c for c in plain if not unicodedata.combining(c)).lower()
    match = re.search(r'\bbai\s+(\d{1,2})(?:\s+(\d)(?!\d))?', plain)
    if not match:
        return None
    return int(match.group(1) + (match.group(2) or ''))


def text_from_shape(shape):
    paragraphs = []
    for p in shape.findall('.//a:p', NS):
        line = clean(''.join(t.text or '' for t in p.findall('.//a:t', NS)))
        if line:
            paragraphs.append(line)
    return '\n'.join(paragraphs)


def extract(path):
    digest = hashlib.sha256(path.read_bytes()).hexdigest()
    slides = []
    with zipfile.ZipFile(path) as archive:
        names = archive.namelist()
        slide_names = sorted((n for n in names if SLIDE_RE.fullmatch(n)),
                             key=lambda n: int(SLIDE_RE.fullmatch(n).group(1)))
        for slide_name in slide_names:
            number = int(SLIDE_RE.fullmatch(slide_name).group(1))
            root = ET.fromstring(archive.read(slide_name))
            blocks = []
            images = []
            for shape in root.findall('.//p:sp', NS) + root.findall('.//p:graphicFrame', NS):
                value = text_from_shape(shape)
                if value:
                    blocks.append({'id': f's{number}-b{len(blocks)+1}',
                                   'slideNumber': number, 'text': value})
            for pic in root.findall('.//p:pic', NS):
                prop = pic.find('./p:nvPicPr/p:cNvPr', NS)
                images.append({'slideNumber': number, 'name': prop.get('name', '') if prop is not None else ''})
            note_name = f'ppt/notesSlides/notesSlide{number}.xml'
            notes = []
            if note_name in names:
                note_root = ET.fromstring(archive.read(note_name))
                for shape in note_root.findall('.//p:sp', NS):
                    placeholder = shape.find('./p:nvSpPr/p:nvPr/p:ph', NS)
                    if placeholder is not None and placeholder.get('type') in ('sldImg', 'sldNum', 'hdr', 'ftr'):
                        continue
                    value = text_from_shape(shape)
                    if value:
                        notes.append(value)
            slides.append({'number': number, 'blocks': blocks, 'notes': notes,
                           'images': images,
                           'status': 'extracted' if blocks or notes else 'Chưa trích xuất được nội dung'})
    title = next((b['text'].split('\n')[0] for s in slides for b in s['blocks'] if len(b['text']) > 5), path.stem)
    return {'id': '', 'bookId': 'den-ban-tiec-thanh', 'lessonNumber': lesson_number(path.name),
            'title': clean(title)[:200], 'content': '\n\n'.join(b['text'] for s in slides for b in s['blocks']),
            'sourceFile': path.name, 'sourceHash': digest, 'sourceSlides': [s['number'] for s in slides],
            'images': [image for s in slides for image in s['images']], 'slides': slides,
            'reviewStatus': 'needs_review', 'contentVersion': 1}


def main():
    OUTPUT.mkdir(parents=True, exist_ok=True)
    previous = json.loads(REPORT.read_text()) if REPORT.exists() else {'files': {}}
    report = {'bookId': 'den-ban-tiec-thanh', 'files': {}, 'unclassified': [],
              'duplicates': [], 'errors': [], 'unsupported': [], 'warnings': []}
    files = sorted((p for p in SOURCE.iterdir() if p.is_file()), key=lambda p: p.name)
    pptx_files = [p for p in files if p.suffix.lower() == '.pptx']
    seen_hashes = {}
    seen_numbers = {}
    for path in files:
        if path.suffix.lower() == '.ppt':
            report['unsupported'].append({'file': path.name, 'reason': 'Không có công cụ chuyển đổi .ppt trong môi trường này'})
    for path in pptx_files:
        try:
            digest = hashlib.sha256(path.read_bytes()).hexdigest()
            number = lesson_number(path.name)
            if number is None:
                report['unclassified'].append(path.name)
                report['files'][path.name] = {'status': 'unclassified', 'sha256': digest}
                continue
            if digest in seen_hashes:
                report['duplicates'].append({'file': path.name, 'sameAs': seen_hashes[digest], 'reason': 'identical_content'})
                report['files'][path.name] = {'status': 'duplicate', 'sha256': digest}
                continue
            seen_hashes[digest] = path.name
            if number in seen_numbers:
                report['duplicates'].append({'file': path.name, 'sameAs': seen_numbers[number], 'reason': 'same_lesson_number'})
                report['files'][path.name] = {'status': 'duplicate_lesson', 'sha256': digest}
                continue
            seen_numbers[number] = path.name
            target = OUTPUT / f'lesson-{number:02d}.json'
            if target.exists():
                existing = json.loads(target.read_text())
                first_slide_text = ' '.join(b['text'] for b in existing['slides'][0]['blocks']) if existing.get('slides') else ''
                cover_number = cover_lesson_number(first_slide_text)
                if cover_number is not None and cover_number != number:
                    report['warnings'].append({'file': path.name,
                        'reason': f'Tên tệp ghi bài {number}, slide đầu ghi bài {cover_number}; cần giáo lý viên xác minh.'})
                if existing.get('reviewStatus') == 'approved' or existing.get('manuallyEdited'):
                    report['files'][path.name] = {'status': 'preserved_manual', 'sha256': digest, 'lessonNumber': number}
                    continue
                if existing.get('sourceHash') == digest:
                    report['files'][path.name] = {'status': 'unchanged', 'sha256': digest, 'lessonNumber': number,
                                                  'slideCount': len(existing['slides'])}
                    continue
            lesson = extract(path)
            lesson['id'] = f'dbtt-{number:02d}'
            first_slide_text = ' '.join(b['text'] for b in lesson['slides'][0]['blocks']) if lesson['slides'] else ''
            cover_number = cover_lesson_number(first_slide_text)
            if cover_number is not None and cover_number != number:
                report['warnings'].append({'file': path.name,
                    'reason': f'Tên tệp ghi bài {number}, slide đầu ghi bài {cover_number}; cần giáo lý viên xác minh.'})
            target.write_text(json.dumps(lesson, ensure_ascii=False, indent=2) + '\n')
            report['files'][path.name] = {'status': 'imported', 'sha256': digest,
                                          'lessonNumber': number, 'slideCount': len(lesson['slides']),
                                          'unreadableSlides': [s['number'] for s in lesson['slides'] if not s['blocks'] and not s['notes']]}
        except Exception as exc:
            report['errors'].append({'file': path.name, 'error': str(exc)})
    REPORT.write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n')
    summary = {key: len(report[key]) for key in ('unclassified', 'duplicates', 'errors', 'unsupported')}
    summary['lessons'] = len(list(OUTPUT.glob('lesson-*.json')))
    print(json.dumps(summary, ensure_ascii=False))
    return 1 if report['errors'] else 0


if __name__ == '__main__':
    sys.exit(main())
