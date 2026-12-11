import { useState } from "react";

const CATEGORIES = [
  "Cricket Bats",
  "Cricket Balls",
  "Leg Guards",
  "Batting Gloves",
  "Cricket Nets & Ground",
  "Tournament Kits"
];

const getInitialForm = (p) => ({
  name: p?.name || "",
  brand: p?.brand || "MRF",
  category: p?.category || "Cricket Bats",
  spec: p?.spec || "",
  mrp: p?.mrp ? String(p.mrp) : String(p?.price || ""),
  price: String(p?.price || ""),
  rating: String(p?.rating || "4.8"),
  img: p?.img || ""
});

export default function AdminProductModal({ productToEdit, onClose, onSave }) {
  const isEditMode = Boolean(productToEdit);
  const [form, setForm] = useState(() => getInitialForm(productToEdit));

  const setField = (key) => (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }));

  const numericMrp = Number(form.mrp) || 0;
  const numericPrice = Number(form.price) || 0;
  const discountPct =
    numericMrp > numericPrice && numericMrp > 0
      ? Math.round(((numericMrp - numericPrice) / numericMrp) * 100)
      : 0;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.price) return;

    const finalPrice = Number(form.price);
    onSave({
      ...(productToEdit || {}),
      name: form.name.trim(),
      brand: form.brand.trim(),
      category: form.category,
      spec: form.spec.trim() || "Certified Pro Tournament Grade",
      mrp: Number(form.mrp) > finalPrice ? Number(form.mrp) : finalPrice,
      price: finalPrice,
      rating: Number(form.rating) || 4.8,
      img: form.img.trim() || "/images/bat.jpg",
      fallbackType: productToEdit?.fallbackType || "bat",
      fallbackColor: productToEdit?.fallbackColor || "#d32f2f"
    });
    onClose();
  };

  return (
    <div className="modal d-block" style={{ backgroundColor: "rgba(0,0,0,0.65)", zIndex: 1065 }} tabIndex="-1">
      <div className="modal-dialog modal-dialog-centered">
        <div className="modal-content border-0 shadow-lg">
          <div className="modal-header bg-dark text-white">
            <h5 className="modal-title fw-bold text-warning">
              <i className="bi bi-shield-lock-fill me-2"></i>
              {isEditMode ? "Admin: Edit Cricket Gear" : "Admin: Add New Cricket Gear"}
            </h5>
            <button type="button" className="btn-close btn-close-white" onClick={onClose}></button>
          </div>
          <div className="modal-body">
            <form onSubmit={handleSubmit}>
              <div className="mb-2">
                <label className="form-label small fw-bold">Product Title</label>
                <input type="text" className="form-control form-control-sm" placeholder="e.g. MRF Genius Limited Edition Bat" value={form.name} onChange={setField("name")} required />
              </div>

              <div className="row g-2 mb-2">
                <div className="col-6">
                  <label className="form-label small fw-bold">Brand</label>
                  <input type="text" className="form-control form-control-sm" placeholder="MRF, SS, SG..." value={form.brand} onChange={setField("brand")} required />
                </div>
                <div className="col-6">
                  <label className="form-label small fw-bold">Category</label>
                  <select className="form-select form-select-sm" value={form.category} onChange={setField("category")}>
                    {CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="mb-2">
                <label className="form-label small fw-bold">Technical Specification</label>
                <input type="text" className="form-control form-control-sm" placeholder="e.g. Grade 1 English Willow • 1180g" value={form.spec} onChange={setField("spec")} required />
              </div>

              <div className="row g-2 mb-2">
                <div className="col-4">
                  <label className="form-label small fw-bold">MRP (₹ Strike)</label>
                  <input type="number" className="form-control form-control-sm" placeholder="444" min="1" value={form.mrp} onChange={setField("mrp")} />
                </div>
                <div className="col-4">
                  <label className="form-label small fw-bold">Offer Price (₹)</label>
                  <input type="number" className="form-control form-control-sm" placeholder="399" min="1" value={form.price} onChange={setField("price")} required />
                </div>
                <div className="col-4">
                  <label className="form-label small fw-bold">Rating</label>
                  <input type="number" step="0.1" min="1" max="5" className="form-control form-control-sm" value={form.rating} onChange={setField("rating")} />
                </div>
              </div>

              {discountPct > 0 && (
                <div className="alert alert-success py-1 px-2 small mb-2">
                  Preview: <del className="text-muted">₹{numericMrp.toLocaleString("en-IN")}</del>{" "}
                  <strong className="text-danger">₹{numericPrice.toLocaleString("en-IN")}</strong>{" "}
                  <span className="badge bg-success ms-1">{discountPct}% OFF</span>
                </div>
              )}

              <div className="mb-3">
                <label className="form-label small fw-bold">Image Path or URL</label>
                <input type="text" className="form-control form-control-sm" placeholder="/images/bat.jpg or https://..." value={form.img} onChange={setField("img")} />
              </div>

              <div className="d-flex justify-content-end gap-2">
                <button type="button" className="btn btn-secondary btn-sm" onClick={onClose}>Cancel</button>
                <button type="submit" className="btn btn-warning btn-sm fw-bold">
                  {isEditMode ? "Save Changes" : "Add to Store"}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}