import pytest
from app.letters import validate_letter_payload, preview_blocks, compose_letter


def sample():
    return {
        "recipient_type": "partner",
        "recipient_name": "Alex",
        "template_id": "classic",
        "question_ids": ["love-001", "love-002", "love-003", "love-004", "love-005", "love-006", "love-007"],
        "answers": {"love-001": "I admire their kindness.", "love-002": "They make me smile."},
    }


def test_accepts_seven_unique_approved_questions():
    data = validate_letter_payload(sample())
    assert len(data["question_ids"]) == 7


def test_rejects_duplicate_question_ids():
    payload = sample()
    payload["question_ids"][1] = payload["question_ids"][0]
    with pytest.raises(ValueError):
        validate_letter_payload(payload)


def test_rejects_answer_for_unselected_question():
    payload = sample()
    payload["answers"]["love-070"] = "not selected"
    with pytest.raises(ValueError):
        validate_letter_payload(payload)


def test_preview_contains_only_visible_answers():
    data = validate_letter_payload(sample())
    blocks = preview_blocks(data, 1)
    assert sum(block["type"] == "question_answer" for block in blocks) == 1
    assert blocks[-1]["type"] == "locked"


def test_letter_omits_empty_answers():
    payload = sample()
    payload["answers"] = {"love-001": "A real answer"}
    data = validate_letter_payload(payload)
    text = str(compose_letter(data))
    assert "A real answer" in text
    assert "They make me smile." not in text
