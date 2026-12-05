# retrieval.py: pick the few knowledge-base entries that are relevant to a question.
#
# Plain keyword scoring, no libraries:
#   1. Split the question into lowercase words.
#   2. Drop stopwords ("the", "is", "how"...) because they match everything.
#   3. Translate Hinglish and synonym words into words the KB actually uses
#      (for example "din" -> "days", "fridge" -> "refrigerated").
#   4. Score each KB entry by the question words it contains. Rare words count
#      more than common ones ("cod" is in 1 entry, "brew" is in many).
#   5. Return the top entries (at most TOP_K), best first.
import json
import re

KB_PATH = "kb/knowledge.json"
TOP_K = 3

STOPWORDS = {
    "a", "an", "the", "is", "are", "was", "be", "am", "i", "im", "me", "my", "you",
    "your", "we", "our", "it", "its", "this", "that", "to", "of", "in", "on", "at",
    "for", "with", "and", "or", "do", "does", "did", "can", "could", "should",
    "would", "will", "how", "what", "when", "where", "which", "who", "why", "there",
    "any", "much", "many", "after", "before", "has", "have", "if", "from", "about",
    "one", "get", "ever", "so", "very", "please", "tell", "know",
    # common Hinglish filler words
    "kya", "hai", "hain", "kitne", "kitna", "kaise", "mein", "me", "ka", "ki", "ke",
    "ko", "se", "aur", "bhi", "nahi", "hoga", "mera", "meri",
}

# Hinglish words and synonyms -> words that appear in the KB.
# One question word can add several KB words.
SYNONYMS = {
    # Hinglish
    "din": ["days"],
    "chalega": ["last"],
    "chalti": ["last"],
    "rakhna": ["store", "keep"],
    "rakhe": ["store", "keep"],
    "daam": ["price"],
    "keemat": ["price"],
    "paisa": ["price"],
    "bhejo": ["deliver"],
    "wapas": ["refund", "return"],
    "cheeni": ["sugar"],
    # English synonyms
    "fridge": ["refrigerated"],
    "refrigerator": ["refrigerated"],
    "expire": ["days", "last"],
    "expiry": ["days", "last"],
    "cost": ["price"],
    "costs": ["price"],
    "price": ["prices"],
    "discount": ["off", "offers", "code"],
    "coupon": ["code", "offers"],
    "deal": ["offers"],
    "pregnant": ["pregnancy", "doctor"],
    "pregnancy": ["pregnant", "doctor"],
    "medicine": ["medication", "doctor"],
    "medicines": ["medication", "doctor"],
    "tablets": ["medication", "doctor"],
    "blood": ["health", "doctor"],
    "pressure": ["health", "doctor"],
    "bp": ["health", "doctor"],
    "diabetes": ["health", "doctor"],
    "safe": ["doctor", "health"],
    "ship": ["shipped", "deliver", "delivery"],
    "shipping": ["shipped", "deliver", "delivery"],
    "late": ["delivery", "status", "support"],
    "delayed": ["delivery", "status", "support"],
    "furious": ["upset", "support"],
    "angry": ["upset", "support"],
    "worst": ["upset", "support"],
    "complaint": ["upset", "support"],
    "help": ["support"],
    "contact": ["support"],
    "broken": ["damaged"],
    "cancel": ["cancelled"],
    "refund": ["refunded"],
    "make": ["mix", "add", "steep"],
    "iced": ["ice", "cold"],
}


def load_entries(path=KB_PATH):
    """Read the knowledge base as a list of {"id", "topic", "text"} dicts."""
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def simple_stem(word):
    """Cut common English endings so "shipped" matches "ship", "orders" matches "order"."""
    for ending in ("ing", "ed", "es", "s"):
        if len(word) > len(ending) + 2 and word.endswith(ending):
            return word[: -len(ending)]
    return word


def words_in(text):
    """Lowercase words (letters and digits only), stemmed."""
    return {simple_stem(w) for w in re.findall(r"[a-z0-9]+", text.lower())}


def question_keywords(question):
    """The question's useful words: stopwords removed, synonyms added, stemmed."""
    keywords = set()
    for word in re.findall(r"[a-z0-9]+", question.lower()):
        if word in STOPWORDS:
            continue
        keywords.add(simple_stem(word))
        for extra in SYNONYMS.get(word, []):
            keywords.add(simple_stem(extra))
    return keywords


def count_entries_with_each_word(entries):
    """How many KB entries contain each word. Words like "brew" appear in many
    entries, words like "cod" in only one."""
    counts = {}
    for entry in entries:
        for word in words_in(entry["text"] + " " + entry["topic"]):
            counts[word] = counts.get(word, 0) + 1
    return counts


def score_entry(keywords, entry, word_counts):
    """Add 1 / (number of entries containing the word) for every keyword in the entry.
    Rare words count more: "cod" (1 entry) scores 1.0, "brew" (9 entries) scores about 0.11.
    That stops common words from pulling in unrelated entries."""
    entry_words = words_in(entry["text"] + " " + entry["topic"])
    score = 0.0
    for word in keywords:
        if word in entry_words:
            score += 1 / word_counts[word]
    return score


def retrieve(question, entries, top_k=TOP_K):
    """Return up to top_k entries with a score above 0, best first.
    Can return an empty list; the prompt then tells the model it has no information."""
    keywords = question_keywords(question)
    word_counts = count_entries_with_each_word(entries)
    scored = [(score_entry(keywords, entry, word_counts), entry) for entry in entries]
    scored = [pair for pair in scored if pair[0] > 0]
    # Highest score first; on a tie keep KB order (sorted() is stable).
    scored.sort(key=lambda pair: pair[0], reverse=True)
    return [entry for score, entry in scored[:top_k]]


if __name__ == "__main__":
    # Quick look at what gets retrieved for each eval question (no API calls).
    kb = load_entries()
    for q in open("eval/questions.txt", encoding="utf-8"):
        if q.strip():
            ids = [e["id"] for e in retrieve(q.strip(), kb)]
            print(f"{ids}  {q.strip()}")
