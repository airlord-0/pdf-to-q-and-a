import os
import zipfile
import xml.etree.ElementTree as ET
import pymupdf


def _extract_docx(file_path: str) -> str:
    """Extract text from a Word .docx document using standard library zipfile and XML parser."""
    try:
        with zipfile.ZipFile(file_path, 'r') as z:
            if 'word/document.xml' not in z.namelist():
                return ""
            xml_content = z.read('word/document.xml')
            tree = ET.fromstring(xml_content)
            
            paragraphs = []
            for p in tree.iter('{http://schemas.openxmlformats.org/wordprocessingml/2006/main}p'):
                texts = [
                    node.text
                    for node in p.iter('{http://schemas.openxmlformats.org/wordprocessingml/2006/main}t')
                    if node.text
                ]
                if texts:
                    paragraphs.append("".join(texts))
            return "\n\n".join(paragraphs).strip()
    except Exception as e:
        print(f"DOCX extraction warning: {e}")
        return ""


def _extract_pptx(file_path: str) -> str:
    """Extract text from a PowerPoint .pptx presentation using standard library zipfile and XML parser."""
    try:
        slides_text = []
        with zipfile.ZipFile(file_path, 'r') as z:
            slide_names = [
                name for name in z.namelist()
                if name.startswith('ppt/slides/slide') and name.endswith('.xml')
            ]
            # Natural numeric sort for slides: slide1.xml, slide2.xml, ...
            slide_names.sort(
                key=lambda s: int(''.join(filter(str.isdigit, s)) or 0)
            )

            for slide_name in slide_names:
                slide_xml = z.read(slide_name)
                tree = ET.fromstring(slide_xml)
                texts = [
                    node.text for node in tree.iter('{http://schemas.openxmlformats.org/drawingml/2006/main}t')
                    if node.text
                ]
                if texts:
                    slides_text.append(" ".join(texts).strip())

        return "\n\n".join(slides_text).strip()
    except Exception as e:
        print(f"PPTX extraction warning: {e}")
        return ""


def _extract_plain_text(file_path: str) -> str:
    """Extract text from plain text, markdown, source code, and structured text files."""
    encodings = ['utf-8', 'utf-8-sig', 'latin-1', 'cp1252', 'iso-8859-1']
    for enc in encodings:
        try:
            with open(file_path, 'r', encoding=enc) as f:
                content = f.read()
                if content:
                    return content
        except UnicodeDecodeError:
            continue
        except Exception:
            break

    # Fallback to UTF-8 with character replacement
    try:
        with open(file_path, 'r', encoding='utf-8', errors='replace') as f:
            return f.read()
    except Exception as e:
        print(f"Text reading error: {e}")
        return ""


def _extract_pymupdf(file_path: str) -> str:
    """Extract text using PyMuPDF (supports PDF, EPUB, MOBI, XPS, OXPS, FB2, etc.)."""
    try:
        doc = pymupdf.open(file_path)
        out = []
        for page in doc:
            page_text = page.get_text()
            if page_text:
                out.append(page_text)
        doc.close()
        return "\n\n".join(out).strip()
    except Exception as e:
        print(f"PyMuPDF extraction note: {e}")
        return ""


def pdf_extractor(file_path: str) -> str:
    """
    Universal document extractor that accepts any kind of document:
    - PDF (.pdf)
    - Microsoft Word (.docx)
    - Microsoft PowerPoint (.pptx)
    - E-books (.epub, .mobi, .fb2, .xps, .oxps)
    - Plain text & Markdown (.txt, .md, .markdown, .rst, .rtf)
    - Data files (.csv, .tsv, .json, .xml, .html, .htm, .yaml, .yml)
    - Source code (.py, .js, .jsx, .ts, .tsx, .java, .c, .cpp, .h, .cs, .go, .rs, .sql, .sh, etc.)
    - Universal fallback for any other text/document format
    """
    if not os.path.exists(file_path):
        raise FileNotFoundError(f"File not found: {file_path}")

    ext = os.path.splitext(file_path)[1].lower()

    # 1. Word Document
    if ext == '.docx':
        text = _extract_docx(file_path)
        if text.strip():
            return text

    # 2. PowerPoint Presentation
    if ext == '.pptx':
        text = _extract_pptx(file_path)
        if text.strip():
            return text

    # 3. Known plain text, markdown, code, and structured data extensions
    text_extensions = {
        '.txt', '.md', '.markdown', '.rst', '.rtf',
        '.csv', '.tsv', '.json', '.xml', '.html', '.htm', '.yaml', '.yml',
        '.py', '.js', '.jsx', '.ts', '.tsx', '.java', '.c', '.cpp', '.h', '.hpp',
        '.cs', '.go', '.rs', '.php', '.rb', '.swift', '.kt', '.sql', '.sh',
        '.css', '.scss', '.ini', '.cfg', '.conf', '.env', '.log'
    }
    if ext in text_extensions:
        text = _extract_plain_text(file_path)
        if text.strip():
            return text

    # 4. PyMuPDF (PDF, EPUB, MOBI, XPS, OXPS, FB2, etc.)
    text = _extract_pymupdf(file_path)
    if text.strip():
        return text

    # 5. Fallback: try plain text decoding for any other text-like format
    text = _extract_plain_text(file_path)
    if text.strip():
        return text

    # 6. Fallback: try PyMuPDF auto-detect
    text = _extract_pymupdf(file_path)
    if text.strip():
        return text

    return text or ""


# Backward-compatible alias
document_extractor = pdf_extractor
