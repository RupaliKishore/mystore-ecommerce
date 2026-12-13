import { useRef, useState } from "react";
import { api, galleryOf, imageSrc, rupees } from "../api";
import { PencilIcon, TrashIcon } from "../components/Icons";
import ProductCard from "../components/ProductCard";
import { useProducts } from "../hooks/useProducts";
import { useToast } from "../state/toast-context";

const LIST_SIZE = 30;
const MAX_IMAGES = 8;
const EMPTY = { name: "", description: "", price: "", stockQuantity: "", category: "" };

export default function AddProductPage() {
  const { products, reload } = useProducts();
  const toast = useToast();

  const [form, setForm] = useState(EMPTY);
  // Each picture: { key, url, src, file }. url = stored value (null until an uploaded file is saved),
  // src = what to display, file = a File waiting to be uploaded. The first picture is the cover.
  const [images, setImages] = useState([]);
  const [link, setLink] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [editingId, setEditingId] = useState(null); // null = adding a new product
  const [filter, setFilter] = useState("");
  const [listLimit, setListLimit] = useState({ key: "", limit: LIST_SIZE });
  const nextKey = useRef(1);

  const term = filter.trim().toLowerCase();
  const matching = products.filter(
    (p) => !term || p.name.toLowerCase().includes(term) || (p.category || "").toLowerCase().includes(term)
  );
  const shownLimit = listLimit.key === term ? listLimit.limit : LIST_SIZE;
  const categories = [...new Set(products.map((p) => p.category).filter(Boolean))];

  const set = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const releaseBlobs = (list) => list.forEach((i) => i.file && URL.revokeObjectURL(i.src));

  // ---------- pictures ----------
  const addFiles = (e) => {
    const room = MAX_IMAGES - images.length;
    const picked = [...(e.target.files || [])].slice(0, Math.max(room, 0));
    if (e.target.files?.length > picked.length) toast.show(`Only ${MAX_IMAGES} pictures per product`, "error");
    setImages((list) => [
      ...list,
      ...picked.map((file) => ({ key: nextKey.current++, url: null, src: URL.createObjectURL(file), file })),
    ]);
    e.target.value = ""; // lets you pick the same file again
  };

  const addLink = () => {
    const url = link.trim();
    if (!url) return;
    if (!/^(https?:\/\/|\/api\/)/i.test(url)) {
      setError("Image links must start with https:// (or http://)");
      return;
    }
    if (images.length >= MAX_IMAGES) {
      setError(`Only ${MAX_IMAGES} pictures per product`);
      return;
    }
    setError("");
    setImages((list) => [...list, { key: nextKey.current++, url, src: imageSrc(url), file: null }]);
    setLink("");
  };

  const removeImage = (key) => {
    setImages((list) => {
      releaseBlobs(list.filter((i) => i.key === key));
      return list.filter((i) => i.key !== key);
    });
  };

  const makeCover = (key) =>
    setImages((list) => {
      const picked = list.find((i) => i.key === key);
      return picked ? [picked, ...list.filter((i) => i.key !== key)] : list;
    });

  // ---------- form ----------
  const resetForm = () => {
    releaseBlobs(images);
    setForm(EMPTY);
    setImages([]);
    setLink("");
    setEditingId(null);
    setError("");
  };

  const startEdit = (p) => {
    releaseBlobs(images);
    setForm({
      name: p.name,
      description: p.description || "",
      price: String(p.price),
      stockQuantity: String(p.stockQuantity),
      category: p.category || "",
    });
    setImages(galleryOf(p).map((url) => ({ key: nextKey.current++, url, src: imageSrc(url), file: null })));
    setLink("");
    setEditingId(p.id);
    setError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      // Upload new files one by one, keeping the order the pictures are shown in
      const urls = [];
      for (const img of images) {
        if (img.file) {
          const body = new FormData();
          body.append("file", img.file);
          const uploaded = await api("/api/products/images", { method: "POST", body });
          urls.push(uploaded.url);
        } else {
          urls.push(img.url);
        }
      }
      await api(editingId ? `/api/products/${editingId}` : "/api/products", {
        method: editingId ? "PUT" : "POST",
        body: JSON.stringify({
          name: form.name,
          description: form.description,
          price: Number(form.price),
          stockQuantity: Number(form.stockQuantity),
          category: form.category.trim() || null,
          imageUrl: urls[0] || null,
          images: urls,
        }),
      });
      toast.show(editingId ? `${form.name} updated` : `${form.name} added to the catalogue`);
      resetForm();
      await reload();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const remove = async (p) => {
    if (!window.confirm(`Delete "${p.name}"? This cannot be undone.`)) return;
    try {
      await api(`/api/products/${p.id}`, { method: "DELETE" });
      if (editingId === p.id) resetForm();
      toast.show(`${p.name} deleted`);
      await reload();
    } catch (err) {
      toast.show(err.message, "error");
    }
  };

  const previewProduct = {
    id: 0,
    name: form.name || "Product name",
    description: form.description || "Your description appears here.",
    price: Number(form.price) || 0,
    stockQuantity: Number(form.stockQuantity) || 0,
    category: form.category || "Category",
    images: images.map((i) => i.src),
  };

  return (
    <div className="container section">
      <h1 className="page-title">{editingId ? "Edit product" : "Add a product"}</h1>

      <div className="admin">
        <form className="form admin__form" onSubmit={submit}>
          <label className="field">Product name
            <input name="name" required maxLength={200} value={form.name} onChange={set} placeholder="Wireless headphones" />
          </label>
          <label className="field">Description
            <textarea name="description" rows={3} maxLength={2000} value={form.description} onChange={set} placeholder="What makes it worth buying?" />
          </label>
          <div className="form__row">
            <label className="field">Price (₹)
              <input name="price" type="number" required min="0.01" step="0.01" value={form.price} onChange={set} placeholder="1499" />
            </label>
            <label className="field">Stock
              <input name="stockQuantity" type="number" required min="0" step="1" value={form.stockQuantity} onChange={set} placeholder="25" />
            </label>
          </div>
          <label className="field">Category
            <input name="category" list="categories" maxLength={100} value={form.category} onChange={set} placeholder="Electronics" />
            <datalist id="categories">{categories.map((c) => <option key={c} value={c} />)}</datalist>
          </label>

          <fieldset className="methods">
            <legend>Pictures ({images.length} of {MAX_IMAGES}). The first one is the cover.</legend>

            <label className="field">
              <span className="muted">Upload one or more files (JPG, PNG, WEBP or GIF, up to 5 MB each)</span>
              <input type="file" multiple accept="image/png,image/jpeg,image/webp,image/gif"
                onChange={addFiles} disabled={images.length >= MAX_IMAGES} />
            </label>

            <div className="field">
              <span className="muted">Or add an image link</span>
              <div className="linkrow">
                <input type="text" value={link} onChange={(e) => setLink(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addLink(); } }}
                  placeholder="https://example.com/photo.jpg" aria-label="Image link" />
                <button type="button" className="btn btn--ghost btn--sm" onClick={addLink}>Add link</button>
              </div>
            </div>

            {images.length > 0 && (
              <ul className="pics">
                {images.map((img, i) => (
                  <li key={img.key} className="pic">
                    <img src={img.src} alt={`Picture ${i + 1}`} />
                    {i === 0 && <span className="pic__cover">Cover</span>}
                    <div className="pic__actions">
                      {i > 0 && <button type="button" onClick={() => makeCover(img.key)}>Make cover</button>}
                      <button type="button" onClick={() => removeImage(img.key)} aria-label={`Remove picture ${i + 1}`}>Remove</button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </fieldset>

          <button type="submit" className="btn btn--primary btn--block" disabled={saving}>
            {saving ? "Saving..." : editingId ? "Save changes" : "Add product"}
          </button>
          {editingId && (
            <button type="button" className="btn btn--ghost btn--block" onClick={resetForm} disabled={saving}>
              Cancel editing
            </button>
          )}
          {error && <p className="msg msg--err">{error}</p>}
        </form>

        <div className="admin__preview">
          <p className="muted">Preview (hover to see the second picture)</p>
          <ProductCard product={previewProduct} preview />
        </div>
      </div>

      <h2 className="section-title">Catalogue ({products.length})</h2>
      <input
        type="search"
        className="catalog__filter"
        value={filter}
        onChange={(e) => setFilter(e.target.value)}
        placeholder="Find a product by name or category"
        aria-label="Find a product in the catalogue"
      />
      {term && matching.length === 0 && <p className="muted">No products match "{filter}".</p>}
      <ul className="catalog">
        {matching.slice(0, shownLimit).map((p) => {
          const pics = galleryOf(p);
          return (
            <li key={p.id} className={`catalog__row ${editingId === p.id ? "is-editing" : ""}`}>
              <div className="catalog__img">
                {pics[0] ? <img src={imageSrc(pics[0])} alt="" /> : <span>{p.name.charAt(0)}</span>}
              </div>
              <div className="catalog__info">
                <strong>{p.name}</strong>
                <span className="muted">
                  {p.category || "General"} · {p.stockQuantity} in stock · {pics.length} {pics.length === 1 ? "picture" : "pictures"}
                </span>
              </div>
              <span className="price">{rupees(p.price)}</span>
              <div className="catalog__actions">
                <button className="link-btn link-btn--edit" onClick={() => startEdit(p)} aria-label={`Edit ${p.name}`}>
                  <PencilIcon width={16} height={16} /> Edit
                </button>
                <button className="link-btn" onClick={() => remove(p)} aria-label={`Delete ${p.name}`}>
                  <TrashIcon width={16} height={16} /> Delete
                </button>
              </div>
            </li>
          );
        })}
      </ul>
      {matching.length > shownLimit && (
        <div className="more">
          <p className="muted">Showing {shownLimit} of {matching.length}</p>
          <button className="btn btn--ghost" onClick={() => setListLimit({ key: term, limit: shownLimit + LIST_SIZE })}>
            Show {Math.min(LIST_SIZE, matching.length - shownLimit)} more
          </button>
        </div>
      )}
    </div>
  );
}
