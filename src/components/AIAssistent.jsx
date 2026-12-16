import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { fetchCategories, fetchProducts } from "../services/api";
import { formatPrice } from "../utils/format";
import ProductImage from "./ui/ProductImage";
import { PageHeader } from "./ui/Misc";
import { SendIcon, SparkIcon } from "./ui/Icons";

const STOP_WORDS = new Set("a an the i me my we need want looking look for find show suggest recommend some any good best cheap nice with and or of to in on at is are can you please something anything under below above within budget less than more rs inr rupees upto up max maximum that this it do does get buy gift under".split(" "));

// Words people use for each category → matched against the real category list
const CATEGORY_HINTS = [
  [/electronic|gadget|headphone|earphone|earbud|speaker|charger|power ?bank|band|watch|bluetooth|wireless/, "electronics"],
  [/study|office|desk|lamp|notebook|stand|laptop|stationery|work/, "study"],
  [/fashion|bag|backpack|cap|sunglass|wear|style|clothes/, "fashion"],
  [/home|living|plant|pot|decor|organi[sz]er|room/, "home"],
];

const parseBudget = (text) => {
  const match =
    text.match(/(?:under|below|less than|within|upto|up to|max(?:imum)?|budget(?: of| is)?|around)\s*(?:rs\.?|₹|inr)?\s*([\d,]+(?:\.\d+)?)\s*(k)?/i) ||
    text.match(/(?:₹|rs\.?|inr)\s*([\d,]+(?:\.\d+)?)\s*(k)?/i);
  if (!match) return null;
  const value = Number(match[1].replace(/,/g, "")) * (match[2] ? 1000 : 1);
  return Number.isFinite(value) && value > 0 ? value : null;
};

const SUGGESTIONS = ["Headphones under ₹1500", "Something for my study desk", "A gift under ₹800", "How do I sell a product?"];

async function answer(text, categories) {
  const lower = text.toLowerCase();

  if (/\b(sell|resell|resale|second ?hand|pre-?loved)\b/.test(lower)) {
    return { text: "You can resell any product from a delivered order. Open My Resale, pick the item, set a price and submit it — our team approves each listing before it goes live.", links: [["/my-resale", "Go to My Resale"], ["/marketplace", "Browse the marketplace"]] };
  }
  if (/\b(track|where is my|order status|my order|cancel)\b/.test(lower)) {
    return { text: "You can follow every order step-by-step, and cancel it while it is still placed or confirmed.", links: [["/orders", "Open my orders"]] };
  }
  if (/^(hi|hello|hey|namaste)\b/.test(lower.trim())) {
    return { text: "Hi! Tell me what you’re looking for and your budget — for example “headphones under ₹1500”." };
  }

  const budget = parseBudget(lower);
  const hint = CATEGORY_HINTS.find(([pattern]) => pattern.test(lower));
  const category = hint ? categories.find((c) => c.name.toLowerCase().includes(hint[1]))?.name : undefined;
  const words = [...new Set(lower.replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter((w) => w.length > 2 && !STOP_WORDS.has(w) && !/^\d+$/.test(w)))].slice(0, 4);

  if (!budget && !category && words.length === 0) {
    return { text: "Happy to help! What are you shopping for, and roughly what’s your budget?" };
  }

  const base = { ...(budget ? { maxPrice: budget } : {}), inStock: true, limit: 12 };
  const scored = new Map();

  // Each keyword is searched against the real catalogue; items matching more keywords rank higher.
  for (const word of words) {
    const { products } = await fetchProducts({ ...base, ...(category ? { category } : {}), q: word });
    products.forEach((p) => scored.set(p._id, { product: p, score: (scored.get(p._id)?.score || 0) + 1 }));
  }

  let results = [...scored.values()].sort((a, b) => b.score - a.score || b.product.ratingAverage - a.product.ratingAverage || a.product.price - b.product.price).map((r) => r.product);
  let relaxed = false;

  if (results.length === 0 && (category || budget)) {
    relaxed = words.length > 0;
    results = (await fetchProducts({ ...base, ...(category ? { category } : {}), sort: "rating" })).products;
  }

  if (results.length === 0) {
    return { text: `I couldn’t find in-stock products${budget ? ` under ${formatPrice(budget)}` : ""} for that. Try a higher budget or different words.`, links: [["/products", "Browse everything"]] };
  }

  const shown = results.slice(0, 4);
  const where = [category && `in ${category}`, budget && `under ${formatPrice(budget)}`].filter(Boolean).join(" ");
  return {
    text: `${relaxed ? "I didn’t find an exact match, but here are " : "Here are "}${shown.length} in-stock option${shown.length === 1 ? "" : "s"}${where ? ` ${where}` : ""}, taken from our live catalogue:`,
    products: shown,
  };
}

export default function AIAssistent() {
  const [messages, setMessages] = useState([{ from: "bot", text: "Hi, I’m the EVOLVO shopping assistant. Tell me what you need and your budget, and I’ll search the store for you." }]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [categories, setCategories] = useState([]);
  const endRef = useRef(null);

  useEffect(() => {
    fetchCategories().then((d) => setCategories(d.categories || [])).catch(() => {});
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, busy]);

  const send = async (raw) => {
    const text = raw.trim();
    if (!text || busy) return;
    setMessages((m) => [...m, { from: "user", text }]);
    setInput("");
    setBusy(true);
    try {
      const reply = await answer(text, categories);
      setMessages((m) => [...m, { from: "bot", ...reply }]);
    } catch (error) {
      setMessages((m) => [...m, { from: "bot", text: `Sorry, I couldn’t search the catalogue just now (${error.message}).` }]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="page narrow">
      <PageHeader eyebrow="Shopping help" title="AI shopping assistant" subtitle="Describe what you need — I search the live catalogue using your budget and keywords." />

      <div className="chat" aria-label="Chat with the shopping assistant">
        <div className="chat-log" role="log" aria-live="polite">
          {messages.map((m, i) => (
            <div key={i} className={`bubble ${m.from}`}>
              {m.from === "bot" && <span className="bot-badge"><SparkIcon size={14} /></span>}
              <div>
                <p>{m.text}</p>
                {m.products && (
                  <ul className="chat-products">
                    {m.products.map((p) => (
                      <li key={p._id}>
                        <Link to={`/products/${p._id}`}>
                          <ProductImage src={p.image} emoji={p.emoji} alt={p.name} className="cart-thumb" />
                          <span><strong>{p.name}</strong><small className="muted">{p.category} · {p.stock} in stock</small></span>
                          <b>{formatPrice(p.price)}</b>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
                {m.links && <div className="btn-row">{m.links.map(([to, label]) => <Link key={to} to={to} className="btn btn-outline btn-sm">{label}</Link>)}</div>}
              </div>
            </div>
          ))}
          {busy && <div className="bubble bot"><span className="bot-badge"><SparkIcon size={14} /></span><div className="typing" aria-label="Searching"><i /><i /><i /></div></div>}
          <div ref={endRef} />
        </div>

        <div className="chip-list pad">
          {SUGGESTIONS.map((s) => <button key={s} type="button" className="chip" onClick={() => send(s)}>{s}</button>)}
        </div>

        <form className="chat-form" onSubmit={(e) => { e.preventDefault(); send(input); }}>
          <input aria-label="Message" placeholder="e.g. headphones under ₹1500" value={input} onChange={(e) => setInput(e.target.value)} maxLength={200} />
          <button className="btn btn-primary" disabled={busy} aria-label="Send"><SendIcon size={18} /></button>
        </form>
      </div>
      <p className="note">This assistant matches your words, category and budget against real products and prices. It is not a generative AI model; a language-model upgrade needs an AI provider key and is not connected yet.</p>
    </div>
  );
}
