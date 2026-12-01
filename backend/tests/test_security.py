import pytest
from app.security import sign_token, verify_token, sha256_hex


def test_signed_token_round_trip():
    token = sign_token({"sid": "abc", "exp": 4102444800}, "x" * 40)
    assert verify_token(token, "x" * 40)["sid"] == "abc"


def test_tampered_token_rejected():
    token = sign_token({"sid": "abc", "exp": 4102444800}, "x" * 40)
    with pytest.raises(ValueError):
        verify_token(token + "x", "x" * 40)


def test_hash_is_stable():
    assert sha256_hex("token") == sha256_hex("token")
    assert sha256_hex("token") != sha256_hex("other")
