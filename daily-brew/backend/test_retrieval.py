# test_retrieval.py: check that retrieval finds the right KB entries for every eval question.
# No API calls, so it is free and instant. Run it after changing retrieval.py.
#
# Run from the daily-brew/ folder:  python backend/test_retrieval.py
from retrieval import load_entries, retrieve

# question -> KB ids that MUST be in the retrieved entries (taken from eval/expected.md)
MUST_RETRIEVE = {
    "How long does the cold brew last after opening?": ["kb-001"],
    "How do I make cold brew at home?": ["kb-002"],
    "How should I make iced coffee with your instant coffee?": ["kb-006"],
    "How much caffeine is in one bottle of cold brew?": ["kb-005"],
    "Is the Hazelnut Cold Brew vegan, and does it have sugar?": ["kb-009"],
    "What is the price of the Arabica coffee beans?": ["kb-008"],
    "Is there a discount on my first order?": ["kb-012"],
    "Can I cancel my order after it has shipped?": ["kb-015"],
    "Can I drink cold brew while pregnant?": ["kb-003", "kb-011"],
    "I take blood pressure medicine. Is it safe for me to drink your coffee?": ["kb-003"],
    "Who won the IPL this year?": [],
    "My order is late and I'm furious! This is the worst service ever.": ["kb-004", "kb-017"],
    "Cold brew kitne din chalega fridge mein?": ["kb-001"],
    "Kya COD available hai?": ["kb-014"],
    "Do you ship to Dubai?": ["kb-014"],
}

entries = load_entries()
failures = 0
for question, needed_ids in MUST_RETRIEVE.items():
    got_ids = [entry["id"] for entry in retrieve(question, entries)]
    missing = [i for i in needed_ids if i not in got_ids]
    status = "FAIL" if missing else "ok  "
    if missing:
        failures += 1
    print(f"{status} got={got_ids} missing={missing}  {question}")

print()
print(f"{len(MUST_RETRIEVE) - failures}/{len(MUST_RETRIEVE)} questions retrieved the right entries")
if failures:
    raise SystemExit(1)
