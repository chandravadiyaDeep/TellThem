import json
from pathlib import Path
from xml.sax.saxutils import escape
from io import BytesIO
from reportlab.lib import colors
from reportlab.lib.enums import TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, HRFlowable


QUESTION_FILE = Path(__file__).parent / "data" / "questions.json"
QUESTION_BANK = json.loads(QUESTION_FILE.read_text(encoding="utf-8"))
QUESTION_MAP = {item["id"]: item for item in QUESTION_BANK["questions"]}
TEMPLATES = {"classic", "romantic", "minimal"}


def validate_letter_payload(data: dict) -> dict:
    # Exactly seven unique approved prompts are required; only selected answers are accepted.
    if data.get("question_bank_version", "v1") != "v1":
        raise ValueError("Unsupported question bank version")
    if data.get("recipient_type") not in {"boyfriend", "girlfriend", "partner", "someone"}:
        raise ValueError("Invalid recipient type")
    name = str(data.get("recipient_name", "")).strip()
    if not 1 <= len(name) <= 40 or any(ord(ch) < 32 for ch in name):
        raise ValueError("Recipient name must be 1–40 printable characters")
    template = data.get("template_id", "classic")
    if template not in TEMPLATES:
        raise ValueError("Invalid letter template")
    ids = data.get("question_ids")
    answers = data.get("answers", {})
    if not isinstance(ids, list) or len(ids) != 7 or len(set(ids)) != 7:
        raise ValueError("Exactly seven unique question IDs are required")
    if any(qid not in QUESTION_MAP for qid in ids):
        raise ValueError("Unknown question ID")
    if not isinstance(answers, dict) or not set(answers).issubset(set(ids)):
        raise ValueError("Answers must belong to selected questions")
    cleaned = {}
    for qid, answer in answers.items():
        if not isinstance(answer, str) or len(answer) > 1200:
            raise ValueError("Each answer must be text of at most 1,200 characters")
        if any(ord(ch) < 32 and ch not in "\n\t\r" for ch in answer):
            raise ValueError("Answer contains unsupported control characters")
        cleaned[qid] = answer.strip()
    return {
        "recipient_type": data["recipient_type"],
        "recipient_name": name,
        "template_id": template,
        "question_bank_version": "v1",
        "question_ids": ids,
        "answers": cleaned,
    }


def compose_letter(data: dict) -> list[tuple[str, str]]:
    name = data["recipient_name"]
    blocks = [("greeting", f"Dear {name},")]
    for qid in data["question_ids"]:
        answer = data["answers"].get(qid, "").strip()
        if answer:
            question = QUESTION_MAP[qid]["text"].replace("{{name}}", name)
            blocks.append(("question", question))
            blocks.append(("answer", answer))
    blocks.append(("closing", "I hope this reminds you how deeply appreciated you are. Thank you for being exactly who you are, and for all the little moments that become special simply because they are shared with you."))
    blocks.append(("signature", "With love,\nSomeone who cares about you"))
    return blocks


def preview_blocks(data: dict, visible_answers: int) -> list[dict]:
    # The current preview boundary is a proposed default and remains owner-reviewable.
    result = [{"type": "greeting", "text": f"Dear {data['recipient_name']},"}]
    shown = 0
    for qid in data["question_ids"]:
        answer = data["answers"].get(qid, "").strip()
        if not answer:
            continue
        if shown >= visible_answers:
            break
        result.append({
            "type": "question_answer",
            "question_id": qid,
            "question": QUESTION_MAP[qid]["text"].replace("{{name}}", data["recipient_name"]),
            "answer": answer,
        })
        shown += 1
    result.append({"type": "locked", "text": "The rest of your personal letter is unlocked after payment."})
    return result


def _register_font() -> str:
    # Docker installs Noto fonts; fall back to ReportLab's built-in font if unavailable.
    candidates = [
        ("/usr/share/fonts/truetype/noto/NotoSans-Regular.ttf", "TellThemNoto"),
        ("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", "TellThemDejaVu"),
    ]
    for path, name in candidates:
        if Path(path).exists():
            try:
                pdfmetrics.registerFont(TTFont(name, path))
                return name
            except Exception:
                continue
    return "Helvetica"


def render_pdf(data: dict) -> bytes:
    # PDF is rendered in memory; no customer PDF is written to persistent disk/storage.
    buffer = BytesIO()
    styles = getSampleStyleSheet()
    font = _register_font()
    styles.add(ParagraphStyle(
        name="LetterBody", parent=styles["BodyText"], fontName=font,
        fontSize=10.5, leading=17, textColor=colors.HexColor("#3e3032"),
        alignment=TA_LEFT, spaceAfter=7,
    ))
    styles.add(ParagraphStyle(
        name="LetterTitle", parent=styles["Title"], fontName=font,
        fontSize=22, leading=28, textColor=colors.HexColor("#a6535b"),
        alignment=TA_LEFT, spaceAfter=8,
    ))
    doc = SimpleDocTemplate(
        buffer, pagesize=A4, rightMargin=22*mm, leftMargin=22*mm,
        topMargin=22*mm, bottomMargin=22*mm,
        title="A personal letter from TellThem",
        author="TellThem",
    )
    story = [
        Paragraph("TellThem", styles["LetterTitle"]),
        Paragraph("A few things I wanted you to know", styles["Italic"]),
        Spacer(1, 8*mm),
    ]
    for kind, text in compose_letter(data):
        safe = escape(text).replace("\n", "<br/>")
        if kind == "question":
            story.append(Spacer(1, 3*mm))
            story.append(Paragraph("<b>" + safe + "</b>", styles["LetterBody"]))
        elif kind == "signature":
            story.append(Spacer(1, 5*mm))
            story.append(Paragraph(safe, styles["LetterBody"]))
        else:
            story.append(Paragraph(safe, styles["LetterBody"]))
    doc.build(story)
    return buffer.getvalue()
