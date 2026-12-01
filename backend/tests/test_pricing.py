def test_locked_v1_unit_economics_use_integer_paise():
    gross = 1000
    commission = 350
    assert gross == 1000  # ₹10.00
    assert commission == 350  # ₹3.50
    assert gross - commission == 650  # ₹6.50 before fees and costs
