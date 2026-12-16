import { useState } from "react";
import useAsync from "../../hooks/useAsync";
import { useToast } from "../../context/toast";
import { adminCreateProduct, adminProducts, adminUpdateProduct } from "../../services/api";
import { formatPrice } from "../../utils/format";
import ProductImage from "../ui/ProductImage";
import { ErrorState, ListSkeleton } from "../ui/States";
import { Field, Modal, Pagination } from "../ui/Misc";

const BLANK = { name: "", category: "", price: "", stock: "", emoji: "", image: "", description: "" };

function ProductForm({ product, onDone, onClose }) {
  const toast = useToast();
  const [form, setForm] = useState(product ? { ...BLANK, ...product, price: product.price, stock: product.stock } : BLANK);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setSaving(true);
    try {
      const body = { name: form.name, category: form.category, description: form.description, price: Number(form.price), stock: Number(form.stock || 0), emoji: form.emoji || undefined, image: form.image || undefined };
      if (product) await adminUpdateProduct(product._id, body);
      else await adminCreateProduct(body);
      toast.success(product ? "Product updated" : "Product created");
      onDone();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title={product ? "Edit product" : "New product"} onClose={onClose}>
      <form className="stack" onSubmit={submit}>
        <h2>{product ? "Edit product" : "New product"}</h2>
        {error && <div className="alert alert-error" role="alert">{error}</div>}
        <Field label="Name" id="p-name"><input id="p-name" required value={form.name} onChange={set("name")} /></Field>
        <div className="form-grid">
          <Field label="Category" id="p-cat"><input id="p-cat" required list="cats" value={form.category} onChange={set("category")} /><datalist id="cats"><option>Electronics</option><option>Study &amp; Office</option><option>Fashion</option><option>Home &amp; Living</option></datalist></Field>
          <Field label="Emoji" id="p-emoji"><input id="p-emoji" maxLength="4" value={form.emoji} onChange={set("emoji")} /></Field>
          <Field label="Price (₹)" id="p-price"><input id="p-price" type="number" min="0" required value={form.price} onChange={set("price")} /></Field>
          <Field label="Stock" id="p-stock"><input id="p-stock" type="number" min="0" required value={form.stock} onChange={set("stock")} /></Field>
        </div>
        <Field label="Image URL" id="p-img" hint="https:// link to a product photo"><input id="p-img" value={form.image} onChange={set("image")} /></Field>
        <Field label="Description" id="p-desc"><textarea id="p-desc" rows="3" required value={form.description} onChange={set("description")} /></Field>
        <div className="btn-row"><button className="btn btn-primary" disabled={saving}>{saving ? "Saving…" : "Save product"}</button><button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button></div>
      </form>
    </Modal>
  );
}

export default function AdminProducts() {
  const toast = useToast();
  const [page, setPage] = useState(1);
  const [q, setQ] = useState("");
  const [modal, setModal] = useState(null);
  const { data, loading, error, reload } = useAsync(() => adminProducts({ page, q, limit: 10 }), [page, q]);

  const toggleActive = async (p) => {
    try {
      await adminUpdateProduct(p._id, { isActive: !p.isActive });
      toast.success(p.isActive ? "Product archived" : "Product restored");
      reload();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="stack">
      <div className="toolbar">
        <input type="search" aria-label="Search products" placeholder="Search products" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
        <button type="button" className="btn btn-primary" onClick={() => setModal({})}>+ New product</button>
      </div>
      {error ? <ErrorState error={error} onRetry={reload} /> : loading && !data ? <ListSkeleton /> : (
        <>
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Product</th><th>Category</th><th>Price</th><th>Stock</th><th>Status</th><th /></tr></thead>
              <tbody>
                {data.products.map((p) => (
                  <tr key={p._id} className={p.isActive ? "" : "dim"}>
                    <td><div className="cell-product"><ProductImage src={p.image} emoji={p.emoji} alt="" className="cart-thumb" />{p.name}</div></td>
                    <td>{p.category}</td><td>{formatPrice(p.price)}</td>
                    <td className={p.stock <= 5 ? "warn" : ""}>{p.stock}</td>
                    <td>{p.isActive ? "Active" : "Archived"}</td>
                    <td className="actions"><button type="button" className="btn btn-ghost btn-sm" onClick={() => setModal({ product: p })}>Edit</button><button type="button" className="btn btn-ghost btn-sm" onClick={() => toggleActive(p)}>{p.isActive ? "Archive" : "Restore"}</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={data.pagination.page} totalPages={data.pagination.totalPages} onChange={setPage} />
        </>
      )}
      {modal && <ProductForm product={modal.product} onClose={() => setModal(null)} onDone={() => { setModal(null); reload(); }} />}
    </div>
  );
}
