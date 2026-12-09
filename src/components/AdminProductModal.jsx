import { useState, useEffect } from "react";

export default function AdminProductModal({ productToEdit, onClose, onSave }) {
  const isEditMode = Boolean(productToEdit);

  const [name, setName] = useState("");
  const [brand, setBrand] = useState("MRF");
  const [category, setCategory] = useState("Cricket Bats");
  const [spec, setSpec] = useState("");
  const [mrp, setMrp] = useState("");
  const [price, setPrice] = useState("");
  const [rating, setRating] = useState("4.8");
  const [img, setImg] = useState("");

  useEffect(() => {
    if (productToEdit) {
      setName(productToEdit.name || "");
      setBrand(productToEdit.brand || "MRF");
      setCategory(productToEdit.category || "Cricket Bats");
      setSpec(productToEdit.spec || "");
      setMrp(productToEdit.mrp ? String(productToEdit.mrp) : String(productToEdit.price || ""));
      setPrice(String(productToEdit.price || ""));
      setRating(String(productToEdit.rating || "4.8"));
      setImg(productToEdit.img || "");
    }
  }, [productToEdit]);

  const numericMrp = Number(mrp) || 0;
  const numericPrice = Number(price) || 0;
  const discountPct =
    numericMrp > numericPrice && numericMrp > 0
      ? Math.round(((numericMrp - numericPrice) / numericMrp) * 100)
      : 0;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim() || !price) return;

    const finalPrice = Number(price);
    const finalMrp = Number(mrp) > finalPrice ? Number(mrp) : finalPrice;

    onSave({
      ...(productToEdit || {}),
      name: name.trim(),
      brand: brand.trim(),
      category,
      spec: spec.trim() || "Certified Pro Tournament Grade",
      mrp: finalMrp,
      price: finalPrice,
      rating: Number(rating) || 4.8,
      img: img.trim() || "/images/bat.jpg",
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
                <input
                  type="text"
                  className="form-control form-control-sm"
                  placeholder="e.g. MRF Genius Limited Edition Bat"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>

              <div className="row g-2 mb-2">
                <div className="col-6">
                  <label className="form-label small fw-bold">Brand</label>
                  <input
                    type="text"
                    className="form-control form-control-sm"
                    placeholder="MRF, SS, SG..."
                    value={brand}
                    onChange={(e) => setBrand(e.target.value)}
                    required
                  />
                </div>
                <div className="col-6">
                  <label className="form-label small fw-bold">Category</label>
                  <select
                    className="form-select form-select-sm"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                  >
                    <option value="Cricket Bats">Cricket Bats</option>
                    <option value="Cricket Balls">Cricket Balls</option>
                    <option value="Leg Guards">Leg Guards</option>
                    <option value="Batting Gloves">Batting Gloves</option>
                    <option value="Cricket Nets & Ground">Cricket Nets &amp; Ground</option>
                    <option value="Tournament Kits">Tournament Kits</option>
                  </select>
                </div>
              </div>

              <div className="mb-2">
                <label className="form-label small fw-bold">Technical Specification</label>
                <input
                  type="text"
                  className="form-control form-control-sm"
                  placeholder="e.g. Grade 1 English Willow • 1180g"
                  value={spec}
                  onChange={(e) => setSpec(e.target.value)}
                  required
                />
              </div>

              <div className="row g-2 mb-2">
                <div className="col-4">
                  <label className="form-label small fw-bold">MRP (₹ Strike)</label>
                  <input
                    type="number"
                    className="form-control form-control-sm"
                    placeholder="444"
                    min="1"
                    value={mrp}
                    onChange={(e) => setMrp(e.target.value)}
                  />
                </div>
                <div className="col-4">
                  <label className="form-label small fw-bold">Offer Price (₹)</label>
                  <input
                    type="number"
                    className="form-control form-control-sm"
                    placeholder="399"
                    min="1"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    required
                  />
                </div>
                <div className="col-4">
                  <label className="form-label small fw-bold">Rating</label>
                  <input
                    type="number"
                    step="0.1"
                    min="1"
                    max="5"
                    className="form-control form-control-sm"
                    value={rating}
                    onChange={(e) => setRating(e.target.value)}
                  />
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
                <input
                  type="text"
                  className="form-control form-control-sm"
                  placeholder="/images/bat.jpg or https://..."
                  value={img}
                  onChange={(e) => setImg(e.target.value)}
                />
              </div>

              <div className="d-flex justify-content-end gap-2">
                <button type="button" className="btn btn-secondary btn-sm" onClick={onClose}>
                  Cancel
                </button>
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